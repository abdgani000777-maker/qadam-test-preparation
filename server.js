"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const vm = require("node:vm");
const { promisify } = require("node:util");
const { DatabaseSync } = require("node:sqlite");

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data");
const DATABASE_PATH = process.env.QADAM_DB_PATH || path.join(DATA_DIR, "qadam.sqlite");
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || (process.env.RENDER === "true" ? "0.0.0.0" : "127.0.0.1");
const SESSION_DAYS = 7;
const COOKIE_NAME = "qadam_session";
const scrypt = promisify(crypto.scrypt);
const RATE_LIMIT_WINDOW = 10 * 60 * 1000;
const MAX_AUTH_ATTEMPTS = 10;
const authAttempts = new Map();
const TOPICS = {
  algorithms: ["C++ бағдарламалау тілі", "Функциялар", "Рекурсия", "Алгоритмдердің күрделілігі", "Массивтер", "Сұрыптау алгоритмдері", "Графтар", "Деректер құрылымдары"],
  databases: ["SQL сұраныстары", "SELECT, INSERT, UPDATE, DELETE", "JOIN, UNION, EXCEPT", "Реляциялық алгебра", "Деректер қорының нормализациясы", "Кілттер", "Деректер модельдері"]
};
const SECTION_NAMES = {
  algorithms: "Алгоритмдер",
  databases: "Деректер қоры"
};

fs.mkdirSync(path.dirname(DATABASE_PATH), { recursive: true });
const database = new DatabaseSync(DATABASE_PATH);
database.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('student', 'teacher')),
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS questions (
    id TEXT PRIMARY KEY,
    section TEXT NOT NULL,
    topic TEXT NOT NULL,
    text TEXT NOT NULL,
    options_json TEXT NOT NULL,
    correct_index_json TEXT,
    selection_type TEXT NOT NULL DEFAULT 'single',
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS custom_sections (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    topics_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS attempts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mode TEXT NOT NULL CHECK (mode IN ('study', 'exam', 'retry')),
    section_key TEXT NOT NULL,
    question_ids_json TEXT NOT NULL,
    started_at TEXT NOT NULL,
    completed_at TEXT
  );
  CREATE TABLE IF NOT EXISTS results (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    attempt_id TEXT,
    section TEXT NOT NULL,
    section_key TEXT NOT NULL,
    mode TEXT NOT NULL,
    date TEXT NOT NULL,
    duration INTEGER NOT NULL,
    correct INTEGER NOT NULL,
    wrong INTEGER NOT NULL,
    ungraded INTEGER NOT NULL,
    graded INTEGER NOT NULL,
    percent INTEGER NOT NULL,
    entries_json TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS results_user_date ON results(user_id, date DESC);
`);
const attemptsSchema = database.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'attempts'").get();
if (attemptsSchema && attemptsSchema.sql.includes("section_key IN")) {
  database.exec(`
    BEGIN;
    ALTER TABLE attempts RENAME TO attempts_legacy;
    CREATE TABLE attempts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      mode TEXT NOT NULL CHECK (mode IN ('study', 'exam', 'retry')),
      section_key TEXT NOT NULL,
      question_ids_json TEXT NOT NULL,
      started_at TEXT NOT NULL,
      completed_at TEXT
    );
    INSERT INTO attempts SELECT * FROM attempts_legacy;
    DROP TABLE attempts_legacy;
    COMMIT;
  `);
}
const resultColumns = database.prepare("PRAGMA table_info(results)").all().map(column => column.name);
if (!resultColumns.includes("attempt_id")) database.exec("ALTER TABLE results ADD COLUMN attempt_id TEXT");
database.exec("CREATE UNIQUE INDEX IF NOT EXISTS results_attempt_unique ON results(attempt_id)");

function readSeedQuestions() {
  const sandbox = { window: {} };
  const source = fs.readFileSync(path.join(ROOT, "questions.js"), "utf8");
  vm.runInNewContext(source, sandbox, { timeout: 1000 });
  return sandbox.window.QADAM_SEED_QUESTIONS || [];
}

function parseQuestion(row) {
  return {
    id: row.id,
    section: row.section,
    topic: row.topic,
    text: row.text,
    options: JSON.parse(row.options_json),
    correctIndex: row.correct_index_json === null ? null : JSON.parse(row.correct_index_json),
    selectionType: row.selection_type
  };
}

const insertQuestionStatement = database.prepare(`
  INSERT INTO questions (id, section, topic, text, options_json, correct_index_json, selection_type, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`);

function storeQuestion(question) {
  insertQuestionStatement.run(
    question.id,
    question.section,
    question.topic,
    question.text,
    JSON.stringify(question.options),
    question.correctIndex === null ? null : JSON.stringify(question.correctIndex),
    question.selectionType || (Array.isArray(question.correctIndex) ? "multiple" : "single"),
    new Date().toISOString()
  );
}

if (database.prepare("SELECT COUNT(*) AS count FROM questions").get().count === 0) {
  const seedQuestions = readSeedQuestions();
  database.exec("BEGIN");
  try {
    seedQuestions.forEach(storeQuestion);
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

function sendJson(response, status, value, headers = {}) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers
  });
  response.end(JSON.stringify(value));
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    request.on("data", chunk => {
      body += chunk;
      if (body.length > 64 * 1024) {
        reject(Object.assign(new Error("Request body is too large."), { status: 413 }));
        request.destroy();
      }
    });
    request.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(Object.assign(new Error("Invalid JSON body."), { status: 400 }));
      }
    });
    request.on("error", reject);
  });
}

function cleanUser(row) {
  return { id: row.id, name: row.name, email: row.email, role: row.role };
}

function cookieValue(request, name) {
  const cookies = String(request.headers.cookie || "").split(";");
  const entry = cookies.map(cookie => cookie.trim()).find(cookie => cookie.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : "";
}

function tokenHash(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function findUser(request) {
  const token = cookieValue(request, COOKIE_NAME);
  if (!/^[\w-]{30,100}$/.test(token)) return null;
  const row = database.prepare(`
    SELECT users.id, users.name, users.email, users.role
    FROM sessions JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ? AND sessions.expires_at > ?
  `).get(tokenHash(token), new Date().toISOString());
  return row ? cleanUser(row) : null;
}

function setSession(response, userId) {
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  database.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(tokenHash(token), userId, expiresAt);
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader("Set-Cookie", `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 24 * 60 * 60}${secure}`);
}

function clearSession(response) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader("Set-Cookie", `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`);
}

function requireUser(request, response) {
  const user = findUser(request);
  if (!user) {
    sendJson(response, 401, { error: "Жүйеге кіру қажет." });
    return null;
  }
  return user;
}

function requireTeacher(user, response) {
  if (user.role === "teacher") return true;
  sendJson(response, 403, { error: "Бұл әрекет мұғалімге ғана қолжетімді." });
  return false;
}

function checkOrigin(request) {
  const origin = request.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.host;
  } catch {
    return false;
  }
}

function allowAuthAttempt(request) {
  const now = Date.now();
  const key = request.socket.remoteAddress || "unknown";
  const entry = authAttempts.get(key);
  if (!entry || now - entry.startedAt > RATE_LIMIT_WINDOW) {
    authAttempts.set(key, { startedAt: now, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= MAX_AUTH_ATTEMPTS;
}

function validInviteCode(provided) {
  const expected = process.env.TEACHER_INVITE_CODE || "";
  if (!expected || typeof provided !== "string") return false;
  const actualBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);
  return actualBuffer.length === expectedBuffer.length && crypto.timingSafeEqual(actualBuffer, expectedBuffer);
}

async function passwordHash(password) {
  const salt = crypto.randomBytes(16);
  const derived = await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return `${salt.toString("hex")}:${derived.toString("hex")}`;
}

async function verifyPassword(password, savedHash) {
  const [saltHex, hashHex] = savedHash.split(":");
  if (!saltHex || !hashHex) return false;
  const saved = Buffer.from(hashHex, "hex");
  const derived = await scrypt(password, Buffer.from(saltHex, "hex"), saved.length, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return saved.length === derived.length && crypto.timingSafeEqual(saved, derived);
}

function getSectionDefinition(id) {
  if (typeof id !== "string") return null;
  if (Object.prototype.hasOwnProperty.call(TOPICS, id)) {
    return { id, name: SECTION_NAMES[id], topics: TOPICS[id] };
  }
  const row = database.prepare("SELECT id, name, topics_json FROM custom_sections WHERE id = ?").get(id);
  return row ? { id: row.id, name: row.name, topics: JSON.parse(row.topics_json) } : null;
}

function listSectionDefinitions() {
  const builtIn = Object.keys(TOPICS).map(id => getSectionDefinition(id));
  const custom = database.prepare("SELECT id, name, topics_json FROM custom_sections ORDER BY created_at, name").all()
    .map(row => ({ id: row.id, name: row.name, topics: JSON.parse(row.topics_json) }));
  return [...builtIn, ...custom];
}

function validateQuestion(question) {
  const section = question && typeof question.section === "string" ? getSectionDefinition(question.section) : null;
  return question &&
    section &&
    section.topics.includes(question.topic) &&
    typeof question.text === "string" && question.text.trim().length > 0 &&
    Array.isArray(question.options) && question.options.length >= 4 &&
    question.options.every(option => typeof option === "string" && option.trim().length > 0) &&
    (question.correctIndex === null ||
      Number.isInteger(question.correctIndex) && question.correctIndex >= 0 && question.correctIndex < question.options.length ||
      Array.isArray(question.correctIndex) && question.correctIndex.length > 0 &&
      question.correctIndex.every(index => Number.isInteger(index) && index >= 0 && index < question.options.length));
}

function questionExists(question) {
  const rows = database.prepare("SELECT section, topic, text, options_json FROM questions").all();
  return rows.some(row =>
    row.section === question.section &&
    row.topic === question.topic &&
    row.text.trim().replace(/\s+/g, " ").toLocaleLowerCase("kk-KZ") === question.text.trim().replace(/\s+/g, " ").toLocaleLowerCase("kk-KZ") &&
    JSON.stringify(JSON.parse(row.options_json)) === JSON.stringify(question.options)
  );
}

function validateOrder(order, length) {
  return Array.isArray(order) && order.length === length &&
    new Set(order).size === length &&
    order.every(index => Number.isInteger(index) && index >= 0 && index < length);
}

function calculateResult(body, user, attempt) {
  if (!body || !Array.isArray(body.entries) || body.entries.length !== attempt.questionIds.length) {
    throw Object.assign(new Error("Тест нәтижесі жарамсыз."), { status: 400 });
  }
  const submittedIds = body.entries.map(entry => entry && entry.questionId).filter(id => typeof id === "string");
  if (submittedIds.length !== attempt.questionIds.length ||
      new Set(submittedIds).size !== submittedIds.length ||
      submittedIds.some(id => !attempt.questionIds.includes(id))) {
    throw Object.assign(new Error("Тест сұрақтарының тізімі өзгертілген."), { status: 400 });
  }
  const sectionKey = attempt.sectionKey;
  const mode = { study: "Оқу режимі", exam: "Емтихан режимі", retry: "Қате сұрақтарды қайталау" }[attempt.mode];
  const duration = Number.isInteger(body.duration) ? Math.max(0, Math.min(body.duration, 86400)) : 0;
  const getQuestion = database.prepare("SELECT * FROM questions WHERE id = ?");
  const entries = body.entries.map(entry => {
    if (!entry || typeof entry.questionId !== "string") {
      throw Object.assign(new Error("Тест сұрағы табылмады."), { status: 400 });
    }
    const row = getQuestion.get(entry.questionId);
    if (!row) throw Object.assign(new Error("Сұрақ сұрақтар қорынан табылмады."), { status: 400 });
    const question = parseQuestion(row);
    const order = entry.optionOrder || question.options.map((_, index) => index);
    if (!validateOrder(order, question.options.length)) {
      throw Object.assign(new Error("Жауап нұсқаларының реті жарамсыз."), { status: 400 });
    }
    const displayOptions = order.map(index => question.options[index]);
    const correctOriginal = question.correctIndex === null ? [] : Array.isArray(question.correctIndex) ? question.correctIndex : [question.correctIndex];
    const correctDisplay = correctOriginal.map(index => order.indexOf(index));
    const submitted = entry.answer === undefined ? null : entry.answer;
    const submittedDisplay = submitted === null ? null : Array.isArray(submitted) ? submitted : [submitted];
    if (submittedDisplay && submittedDisplay.some(index => !Number.isInteger(index) || index < 0 || index >= order.length)) {
      throw Object.assign(new Error("Таңдалған жауап жарамсыз."), { status: 400 });
    }
    const submittedOriginal = submittedDisplay === null ? null : submittedDisplay.map(index => order[index]);
    let status = "ungraded";
    if (submittedOriginal !== null && correctOriginal.length > 0) {
      const selectedSorted = [...submittedOriginal].sort((a, b) => a - b);
      const correctSorted = [...correctOriginal].sort((a, b) => a - b);
      status = selectedSorted.length === correctSorted.length && selectedSorted.every((index, position) => index === correctSorted[position]) ? "correct" : "wrong";
    }
    return {
      question: {
        id: question.id,
        section: question.section,
        topic: question.topic,
        text: question.text,
        options: displayOptions,
        correctIndex: question.correctIndex === null
          ? null
          : Array.isArray(question.correctIndex) ? correctDisplay : correctDisplay[0],
        selectionType: question.selectionType
      },
      answer: submitted === null ? null : Array.isArray(submitted) ? submittedDisplay : submittedDisplay[0],
      status
    };
  });
  const correct = entries.filter(entry => entry.status === "correct").length;
  const wrong = entries.filter(entry => entry.status === "wrong").length;
  const ungraded = entries.length - correct - wrong;
  const graded = correct + wrong;
  const sectionDefinition = sectionKey === "all" ? null : getSectionDefinition(sectionKey);
  if (sectionKey !== "all" && !sectionDefinition) {
    throw Object.assign(new Error("Тест бөлімі табылмады."), { status: 400 });
  }
  return {
    id: crypto.randomUUID(),
    attemptId: attempt.id,
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    sectionKey,
    section: sectionDefinition ? sectionDefinition.name : "Барлық пәндер",
    mode,
    date: new Date().toISOString(),
    duration,
    correct,
    wrong,
    ungraded,
    graded,
    percent: graded ? Math.round((correct / graded) * 100) : 0,
    entries
  };
}

async function handleApi(request, response, url) {
  const { pathname } = url;
  const method = request.method;

  if (method === "GET" && pathname === "/api/me") {
    return sendJson(response, 200, { user: findUser(request) });
  }

  if (["POST", "DELETE"].includes(method) && !checkOrigin(request)) {
    return sendJson(response, 403, { error: "Сұраудың шығу көзі рұқсат етілмеді." });
  }

  if (method === "POST" && pathname === "/api/auth/register") {
    if (!allowAuthAttempt(request)) return sendJson(response, 429, { error: "Көп әрекет жасалды. Кейін қайталап көріңіз." });
    const body = await readJson(request);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const role = body.role === "teacher" ? "teacher" : body.role === "student" ? "student" : "";
    if (name.length < 2 || name.length > 80 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10 || password.length > 128 || !role) {
      return sendJson(response, 400, { error: "Аты-жөнін, жарамды email мен кемінде 10 таңбалы құпиясөзді енгізіңіз." });
    }
    if (role === "teacher" && !validInviteCode(body.inviteCode)) {
      return sendJson(response, 403, { error: "Мұғалімге арналған шақыру коды қате немесе серверде бапталмаған." });
    }
    const id = crypto.randomUUID();
    const hash = await passwordHash(password);
    try {
      database.prepare("INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)")
        .run(id, name, email, hash, role, new Date().toISOString());
    } catch (error) {
      if (String(error.message).includes("UNIQUE")) return sendJson(response, 409, { error: "Бұл email бұрын тіркелген." });
      throw error;
    }
    setSession(response, id);
    return sendJson(response, 201, { user: { id, name, email, role } });
  }

  if (method === "POST" && pathname === "/api/auth/login") {
    if (!allowAuthAttempt(request)) return sendJson(response, 429, { error: "Көп әрекет жасалды. Кейін қайталап көріңіз." });
    const body = await readJson(request);
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const row = database.prepare("SELECT * FROM users WHERE email = ?").get(email);
    if (!row || !(await verifyPassword(password, row.password_hash))) {
      return sendJson(response, 401, { error: "Email немесе құпиясөз қате." });
    }
    setSession(response, row.id);
    database.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(new Date().toISOString());
    return sendJson(response, 200, { user: cleanUser(row) });
  }

  if (method === "POST" && pathname === "/api/auth/logout") {
    const token = cookieValue(request, COOKIE_NAME);
    if (token) database.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash(token));
    clearSession(response);
    return sendJson(response, 200, { ok: true });
  }

  const user = requireUser(request, response);
  if (!user) return;

  if (method === "GET" && pathname === "/api/sections") {
    return sendJson(response, 200, { sections: listSectionDefinitions() });
  }

  if (method === "POST" && pathname === "/api/sections") {
    if (!requireTeacher(user, response)) return;
    const body = await readJson(request);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const topics = Array.isArray(body.topics)
      ? body.topics.map(topic => typeof topic === "string" ? topic.trim() : "")
      : [];
    if (name.length < 2 || name.length > 80 || topics.length === 0 || topics.length > 30 ||
        topics.some(topic => topic.length < 2 || topic.length > 80) ||
        new Set(topics.map(topic => topic.toLocaleLowerCase("kk-KZ"))).size !== topics.length) {
      return sendJson(response, 400, { error: "Бөлім атауын және қайталанбайтын 1–30 тақырып енгізіңіз." });
    }
    const normalizedName = name.toLocaleLowerCase("kk-KZ");
    const existingNames = listSectionDefinitions().map(section => section.name.toLocaleLowerCase("kk-KZ"));
    if (existingNames.includes(normalizedName)) {
      return sendJson(response, 409, { error: "Бұл бөлім атауы бұрыннан бар." });
    }
    const section = { id: crypto.randomUUID(), name, topics };
    database.prepare("INSERT INTO custom_sections (id, name, topics_json, created_at) VALUES (?, ?, ?, ?)")
      .run(section.id, section.name, JSON.stringify(section.topics), new Date().toISOString());
    return sendJson(response, 201, { section });
  }

  if (method === "GET" && pathname === "/api/questions") {
    const questions = database.prepare("SELECT * FROM questions ORDER BY section, id").all().map(row => {
      const question = parseQuestion(row);
      if (user.role === "student") {
        question.hasAnswerKey = question.correctIndex !== null;
        question.correctIndex = null;
      }
      return question;
    });
    return sendJson(response, 200, { questions });
  }

  if (method === "POST" && pathname === "/api/attempts") {
    const body = await readJson(request);
    const modes = ["study", "exam", "retry"];
    const sectionKey = body.sectionKey;
    if (!modes.includes(body.mode) || (sectionKey !== "all" && !getSectionDefinition(sectionKey)) ||
        !Array.isArray(body.questionIds) || body.questionIds.length === 0 || body.questionIds.length > 100 ||
        body.questionIds.some(id => typeof id !== "string") ||
        new Set(body.questionIds).size !== body.questionIds.length) {
      return sendJson(response, 400, { error: "Тест бастау деректері жарамсыз." });
    }
    const questions = body.questionIds.map(id => database.prepare("SELECT id, section FROM questions WHERE id = ?").get(id));
    if (questions.some(question => !question) ||
        sectionKey !== "all" && questions.some(question => question.section !== sectionKey)) {
      return sendJson(response, 400, { error: "Тестте жарамсыз сұрақтар бар." });
    }
    const attemptId = crypto.randomUUID();
    database.prepare(`
      INSERT INTO attempts (id, user_id, mode, section_key, question_ids_json, started_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(attemptId, user.id, body.mode, sectionKey, JSON.stringify(body.questionIds), new Date().toISOString());
    return sendJson(response, 201, { attemptId });
  }

  const checkMatch = pathname.match(/^\/api\/questions\/([a-z0-9_-]+)\/check$/i);
  if (method === "POST" && checkMatch) {
    const body = await readJson(request);
    const attempt = typeof body.attemptId === "string"
      ? database.prepare("SELECT mode, question_ids_json FROM attempts WHERE id = ? AND user_id = ? AND completed_at IS NULL").get(body.attemptId, user.id)
      : null;
    if (!attempt || attempt.mode !== "study" || !JSON.parse(attempt.question_ids_json).includes(checkMatch[1])) {
      return sendJson(response, 403, { error: "Жауапты тек белсенді оқу режимінде тексеруге болады." });
    }
    const row = database.prepare("SELECT * FROM questions WHERE id = ?").get(checkMatch[1]);
    if (!row) return sendJson(response, 404, { error: "Сұрақ табылмады." });
    const question = parseQuestion(row);
    const order = body.optionOrder || question.options.map((_, index) => index);
    if (!validateOrder(order, question.options.length)) return sendJson(response, 400, { error: "Жауап нұсқаларының реті жарамсыз." });
    const selected = body.answer === null ? [] : Array.isArray(body.answer) ? body.answer : [body.answer];
    if (selected.some(index => !Number.isInteger(index) || index < 0 || index >= order.length)) {
      return sendJson(response, 400, { error: "Таңдалған жауап жарамсыз." });
    }
    const correctOriginal = question.correctIndex === null ? [] : Array.isArray(question.correctIndex) ? question.correctIndex : [question.correctIndex];
    const selectedOriginal = selected.map(index => order[index]).sort((a, b) => a - b);
    const correctSorted = [...correctOriginal].sort((a, b) => a - b);
    const status = correctOriginal.length === 0
      ? "ungraded"
      : selectedOriginal.length === correctSorted.length && selectedOriginal.every((index, position) => index === correctSorted[position])
        ? "correct"
        : "wrong";
    const correctDisplay = correctOriginal.map(index => order.indexOf(index));
    return sendJson(response, 200, {
      status,
      correctIndex: question.correctIndex === null
        ? null
        : Array.isArray(question.correctIndex) ? correctDisplay : correctDisplay[0]
    });
  }

  if (method === "POST" && pathname === "/api/questions") {
    if (!requireTeacher(user, response)) return;
    const body = await readJson(request);
    const question = {
      id: crypto.randomUUID(),
      text: typeof body.text === "string" ? body.text.trim() : "",
      section: body.section,
      topic: body.topic,
      options: Array.isArray(body.options) ? body.options.map(option => typeof option === "string" ? option.trim() : "") : [],
      correctIndex: body.correctIndex === undefined ? null : body.correctIndex,
      selectionType: body.selectionType === "multiple" || Array.isArray(body.correctIndex) ? "multiple" : "single"
    };
    if (!validateQuestion(question)) return sendJson(response, 400, { error: "Сұрақ немесе жауап нұсқалары жарамсыз." });
    if (questionExists(question)) return sendJson(response, 409, { error: "Бұл сұрақ сұрақтар қорында бар." });
    storeQuestion(question);
    return sendJson(response, 201, { question });
  }

  if (method === "POST" && pathname === "/api/questions/import") {
    if (!requireTeacher(user, response)) return;
    const body = await readJson(request);
    if (!Array.isArray(body.questions) || body.questions.length > 500) return sendJson(response, 400, { error: "Импорт файлы жарамсыз." });
    let added = 0;
    let duplicates = 0;
    let invalid = 0;
    database.exec("BEGIN");
    try {
      body.questions.forEach(item => {
        if (!item || typeof item !== "object") {
          invalid += 1;
          return;
        }
        const question = {
          id: crypto.randomUUID(),
          text: typeof item.text === "string" ? item.text.trim() : "",
          section: item.section,
          topic: item.topic,
          options: Array.isArray(item.options) ? item.options.map(option => typeof option === "string" ? option.trim() : "") : [],
          correctIndex: item.correctIndex === undefined ? null : item.correctIndex,
          selectionType: item.selectionType === "multiple" || Array.isArray(item.correctIndex) ? "multiple" : "single"
        };
        if (!validateQuestion(question)) {
          invalid += 1;
          return;
        }
        if (questionExists(question)) {
          duplicates += 1;
          return;
        }
        storeQuestion(question);
        added += 1;
      });
      database.exec("COMMIT");
    } catch (error) {
      database.exec("ROLLBACK");
      throw error;
    }
    return sendJson(response, 200, { added, duplicates, invalid });
  }

  const questionMatch = pathname.match(/^\/api\/questions\/([a-z0-9_-]+)$/i);
  if (method === "DELETE" && questionMatch) {
    if (!requireTeacher(user, response)) return;
    const result = database.prepare("DELETE FROM questions WHERE id = ?").run(questionMatch[1]);
    return result.changes ? sendJson(response, 200, { ok: true }) : sendJson(response, 404, { error: "Сұрақ табылмады." });
  }

  if (method === "GET" && pathname === "/api/results") {
    const rows = user.role === "teacher"
      ? database.prepare(`
        SELECT results.*, users.name AS user_name, users.email AS user_email
        FROM results JOIN users ON users.id = results.user_id
        ORDER BY results.date DESC LIMIT 500
      `).all()
      : database.prepare("SELECT * FROM results WHERE user_id = ? ORDER BY date DESC LIMIT 100").all(user.id);
    const results = rows.map(row => ({
      id: row.id,
      userId: row.user_id,
      userName: row.user_name || user.name,
      userEmail: row.user_email || user.email,
      section: row.section,
      sectionKey: row.section_key,
      mode: row.mode,
      date: row.date,
      duration: row.duration,
      correct: row.correct,
      wrong: row.wrong,
      ungraded: row.ungraded,
      graded: row.graded,
      percent: row.percent,
      entries: JSON.parse(row.entries_json)
    }));
    return sendJson(response, 200, { results });
  }

  if (method === "POST" && pathname === "/api/results") {
    const body = await readJson(request);
    const attemptRow = typeof body.attemptId === "string"
      ? database.prepare("SELECT * FROM attempts WHERE id = ? AND user_id = ? AND completed_at IS NULL").get(body.attemptId, user.id)
      : null;
    if (!attemptRow) return sendJson(response, 403, { error: "Тест сеансы белсенді емес немесе аяқталған." });
    const attempt = {
      id: attemptRow.id,
      mode: attemptRow.mode,
      sectionKey: attemptRow.section_key,
      questionIds: JSON.parse(attemptRow.question_ids_json)
    };
    const result = calculateResult(body, user, attempt);
    database.exec("BEGIN");
    try {
      database.prepare(`
        INSERT INTO results (id, user_id, attempt_id, section, section_key, mode, date, duration, correct, wrong, ungraded, graded, percent, entries_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        result.id, result.userId, result.attemptId, result.section, result.sectionKey, result.mode, result.date,
        result.duration, result.correct, result.wrong, result.ungraded, result.graded, result.percent,
        JSON.stringify(result.entries)
      );
      database.prepare("UPDATE attempts SET completed_at = ? WHERE id = ? AND completed_at IS NULL")
        .run(result.date, attempt.id);
      database.exec("COMMIT");
    } catch (error) {
      database.exec("ROLLBACK");
      throw error;
    }
    return sendJson(response, 201, { result });
  }

  const resultMatch = pathname.match(/^\/api\/results\/([a-f0-9-]+)$/i);
  if (method === "DELETE" && resultMatch) {
    const result = database.prepare("SELECT user_id FROM results WHERE id = ?").get(resultMatch[1]);
    if (!result) return sendJson(response, 404, { error: "Нәтиже табылмады." });
    if (user.role !== "teacher" && result.user_id !== user.id) return sendJson(response, 403, { error: "Бұл нәтижені жоюға рұқсат жоқ." });
    database.prepare("DELETE FROM results WHERE id = ?").run(resultMatch[1]);
    return sendJson(response, 200, { ok: true });
  }

  return sendJson(response, 404, { error: "API жолы табылмады." });
}

const STATIC_FILES = {
  "/": ["index.html", "text/html; charset=utf-8"],
  "/index.html": ["index.html", "text/html; charset=utf-8"],
  "/app.js": ["app.js", "text/javascript; charset=utf-8"],
  "/styles.css": ["styles.css", "text/css; charset=utf-8"]
};

function serveStatic(pathname, response) {
  const file = STATIC_FILES[pathname];
  if (!file) return sendJson(response, 404, { error: "Файл табылмады." });
  const content = fs.readFileSync(path.join(ROOT, file[0]));
  response.writeHead(200, {
    "Content-Type": file[1],
    "Cache-Control": "no-cache",
    "X-Content-Type-Options": "nosniff"
  });
  response.end(content);
}

const server = http.createServer(async (request, response) => {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("X-Frame-Options", "DENY");
  response.setHeader("Referrer-Policy", "same-origin");
  response.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'");
  try {
    const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
    if (url.pathname.startsWith("/api/")) {
      await handleApi(request, response, url);
      return;
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return sendJson(response, 405, { error: "HTTP әдісі рұқсат етілмеді." });
    }
    serveStatic(url.pathname, response);
  } catch (error) {
    if (!response.headersSent) sendJson(response, error.status || 500, { error: error.status ? error.message : "Сервер қатесі." });
    else response.destroy();
    if (!error.status) console.error(error);
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Qadam is running on ${HOST}:${PORT}`);
  if (!process.env.TEACHER_INVITE_CODE) console.warn("Set TEACHER_INVITE_CODE in .env to enable teacher registration.");
});

function closeDatabase() {
  database.close();
}
process.on("SIGINT", () => server.close(() => { closeDatabase(); process.exit(0); }));
process.on("SIGTERM", () => server.close(() => { closeDatabase(); process.exit(0); }));
