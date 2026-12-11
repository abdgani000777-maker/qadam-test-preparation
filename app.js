"use strict";

const STORAGE_KEYS = { theme: "qadam.theme.v1" };
const SECTIONS = {
  algorithms: {
    name: "Алгоритмдер",
    topics: ["C++ бағдарламалау тілі", "Функциялар", "Рекурсия", "Алгоритмдердің күрделілігі", "Массивтер", "Сұрыптау алгоритмдері", "Графтар", "Деректер құрылымдары"]
  },
  databases: {
    name: "Деректер қоры",
    topics: ["SQL сұраныстары", "SELECT, INSERT, UPDATE, DELETE", "JOIN, UNION, EXCEPT", "Реляциялық алгебра", "Деректер қорының нормализациясы", "Кілттер", "Деректер модельдері"]
  }
};
const BUILTIN_SECTION_IDS = new Set(Object.keys(SECTIONS));
const MODE_INFO = {
  study: { title: "Оқу режимі", copy: "Жауаптан кейін түсіндірме" },
  exam: { title: "Емтихан режимі", copy: "Жауаптар тест соңында көрсетіледі" },
  retry: { title: "Қате сұрақтарды қайталау", copy: "Тек бұрын қате жауап берілгендер" }
};

const state = {
  questions: [],
  history: [],
  user: null,
  activeSection: "all",
  mode: "exam",
  quizSection: "all",
  quizAttemptId: null,
  quizQuestions: [],
  answers: [],
  currentIndex: 0,
  pendingSelections: [],
  startedAt: 0,
  timerId: null,
  lastResult: null,
  toastTimer: null
};

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

async function apiRequest(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const init = { ...options, headers, credentials: "same-origin" };
  if (options.body && typeof options.body !== "string") {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(options.body);
  }
  const response = await fetch(path, init);
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Серверден жарамсыз жауап келді.");
  }
  if (!response.ok) throw new Error(payload.error || "Сұрауды орындау мүмкін болмады.");
  return payload;
}

function setAuthMode(mode) {
  const registering = mode === "register";
  document.getElementById("auth-form").dataset.mode = mode;
  document.getElementById("auth-title").textContent = registering ? "Аккаунт ашу" : "Қош келдіңіз!";
  document.getElementById("auth-subtitle").textContent = registering
    ? "Рөліңізді таңдап, тіркелу деректерін толтырыңыз."
    : "Жалғастыру үшін аккаунтыңызға кіріңіз.";
  document.getElementById("auth-submit").innerHTML = registering ? "Тіркелу <span>→</span>" : "Кіру <span>→</span>";
  document.getElementById("auth-switch-copy").textContent = registering ? "Аккаунтыңыз бар ма?" : "Аккаунтыңыз жоқ па?";
  document.getElementById("auth-switch-button").textContent = registering ? "Кіру" : "Тіркелу";
  document.getElementById("name-field").hidden = !registering;
  document.getElementById("role-field").hidden = !registering;
  document.getElementById("auth-name").required = registering;
  document.getElementById("auth-password").autocomplete = registering ? "new-password" : "current-password";
  updateInviteField();
  document.getElementById("auth-error").hidden = true;
}

function updateInviteField() {
  const registering = document.getElementById("auth-form").dataset.mode === "register";
  const needsInvite = registering && document.getElementById("auth-role").value === "teacher";
  document.getElementById("invite-field").hidden = !needsInvite;
  document.getElementById("auth-invite").required = needsInvite;
}

function applyRoleUI() {
  const isTeacher = state.user && state.user.role === "teacher";
  document.querySelectorAll(".teacher-only").forEach(element => {
    element.hidden = !isTeacher;
  });
  document.getElementById("profile-name").textContent = state.user.name;
  document.querySelector(".avatar").textContent = state.user.name.trim().charAt(0).toLocaleUpperCase("kk-KZ");
  document.getElementById("profile-role").textContent = isTeacher ? "Мұғалім кабинеті" : "Студент кабинеті";
  document.getElementById("role-badge").textContent = isTeacher ? "МҰҒАЛІМ" : "СТУДЕНТ";
  document.getElementById("welcome-eyebrow").textContent = isTeacher ? "ҚОШ КЕЛДІҢІЗ, МҰҒАЛІМ!" : "СӘЛЕМ, СТУДЕНТ!";
  document.getElementById("history-link").innerHTML = `<span class="side-link-icon">◷</span>${isTeacher ? "Студент нәтижелері" : "Нәтижелер тарихы"}`;
  document.querySelector("#history-view .page-heading p").textContent = isTeacher
    ? "Тіркелген студенттердің тест нәтижелері."
    : "Тест нәтижелеріңіз аккаунтыңызда сақталады.";
  document.querySelector("#history-view .page-heading h1").textContent = isTeacher ? "Студент нәтижелері" : "Нәтижелер тарихы";
}

async function openUserSession(user) {
  const [questionPayload, resultPayload, sectionPayload] = await Promise.all([
    apiRequest("/api/questions"),
    apiRequest("/api/results"),
    apiRequest("/api/sections")
  ]);
  state.user = user;
  state.questions = questionPayload.questions;
  state.history = resultPayload.results;
  Object.keys(SECTIONS).forEach(id => {
    if (!BUILTIN_SECTION_IDS.has(id)) delete SECTIONS[id];
  });
  sectionPayload.sections.forEach(section => {
    SECTIONS[section.id] = { name: section.name, topics: section.topics };
  });
  document.getElementById("auth-screen").hidden = true;
  document.getElementById("app-shell").hidden = false;
  applyRoleUI();
  updateDashboard();
  renderBank();
}

async function checkSession() {
  try {
    const { user } = await apiRequest("/api/me");
    if (user) {
      await openUserSession(user);
      return;
    }
    document.getElementById("auth-screen").hidden = false;
  } catch (error) {
    const message = error instanceof TypeError
      ? "Серверге қосылмады. Терминалда npm start командасымен іске қосыңыз."
      : error.message;
    const errorBox = document.getElementById("auth-error");
    errorBox.textContent = message;
    errorBox.hidden = false;
  }
}

function getFilteredQuestions(section = state.activeSection) {
  return state.questions.filter(question => section === "all" || question.section === section);
}

function showView(viewId, breadcrumb) {
  document.querySelectorAll(".view").forEach(view => view.classList.toggle("active", view.id === viewId));
  document.getElementById("breadcrumb-current").textContent = breadcrumb;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function updateDashboard() {
  const algorithmCount = state.questions.filter(question => question.section === "algorithms").length;
  const databaseCount = state.questions.filter(question => question.section === "databases").length;
  const sectionAverage = section => {
    const results = state.history.filter(entry => entry.sectionKey === section && entry.graded > 0);
    return results.length ? `${Math.round(results.reduce((sum, entry) => sum + entry.percent, 0) / results.length)}% орташа` : "Нәтиже: —";
  };
  document.getElementById("all-count").textContent = state.questions.length;
  document.getElementById("algorithms-count").textContent = algorithmCount;
  document.getElementById("databases-count").textContent = databaseCount;
  document.getElementById("stat-questions").innerHTML = `${state.questions.length} <span>сұрақ</span>`;
  document.getElementById("stat-tests").innerHTML = `${state.history.length} <span>тест</span>`;
  document.getElementById("stat-questions-foot").textContent = state.questions.length
    ? `${state.questions.filter(question => question.hasAnswerKey === undefined ? question.correctIndex === null : !question.hasAnswerKey).length} сұрақта жауап кілті белгіленбеген`
    : "Алғашқы сұрақтарыңды өзің қос";
  document.getElementById("algorithm-card-count").textContent = `${algorithmCount} сұрақ`;
  document.getElementById("database-card-count").textContent = `${databaseCount} сұрақ`;
  document.getElementById("algorithm-card-stat").textContent = sectionAverage("algorithms");
  document.getElementById("database-card-stat").textContent = sectionAverage("databases");
  renderCustomSections();
  const gradedHistory = state.history.filter(entry => entry.graded > 0);
  const average = gradedHistory.length
    ? Math.round(gradedHistory.reduce((total, entry) => total + entry.percent, 0) / gradedHistory.length)
    : null;
  document.getElementById("stat-average").innerHTML = average === null ? "—" : `${average}<span>%</span>`;
  document.querySelectorAll(".subject-button").forEach(button => button.classList.toggle("active", button.dataset.section === state.activeSection));
}

function renderCustomSections() {
  const customIds = Object.keys(SECTIONS).filter(id => !BUILTIN_SECTION_IDS.has(id));
  document.getElementById("custom-section-nav").innerHTML = customIds.map(id => {
    const section = SECTIONS[id];
    const count = state.questions.filter(question => question.section === id).length;
    return `<button class="subject-button" data-section="${escapeHTML(id)}" type="button"><span class="nav-icon">▣</span><span>${escapeHTML(section.name)}</span><span class="nav-count">${count}</span></button>`;
  }).join("");
  document.getElementById("custom-section-cards").innerHTML = customIds.map(id => {
    const section = SECTIONS[id];
    const count = state.questions.filter(question => question.section === id).length;
    const average = state.history.filter(entry => entry.sectionKey === id && entry.graded > 0);
    const averageText = average.length
      ? `${Math.round(average.reduce((sum, entry) => sum + entry.percent, 0) / average.length)}% орташа`
      : "Нәтиже: —";
    return `<article class="subject-card custom-subject-card"><div class="subject-card-top"><div class="subject-card-icon">▣</div><span class="subject-tag">ҚОСЫМША БӨЛІМ</span></div><h3>${escapeHTML(section.name)}</h3><p>Бұл бөлімдегі сұрақтармен біліміңді тексер.</p><div class="topic-preview">${section.topics.slice(0, 4).map(escapeHTML).join(" · ")}</div><div class="subject-card-bottom"><span><span>${count} сұрақ</span><small>${escapeHTML(averageText)}</small></span><button class="round-arrow" type="button" data-start-section="${escapeHTML(id)}" aria-label="${escapeHTML(section.name)} тестін бастау">→</button></div></article>`;
  }).join("");
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remainder = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

function optionLetter(index) {
  return String.fromCharCode(65 + index);
}

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

async function beginQuiz(section, mode = "exam", sourceQuestions = null) {
  const available = sourceQuestions || getFilteredQuestions(section);
  if (!available.length) {
    showToast(mode === "retry" ? "Қайталауға қате сұрақ жоқ." : "Бұл бөлімде сұрақ жоқ. Алдымен сұрақ қос.");
    if (!sourceQuestions && state.user.role === "teacher") openQuestionModal(section === "all" ? "algorithms" : section);
    return;
  }
  const quizQuestions = shuffle(available).map(question => {
    const indices = question.options.map((_, index) => index);
    const shuffledIndices = shuffle(indices);
    const options = shuffledIndices.map(index => question.options[index]);
    const correctIndex = Array.isArray(question.correctIndex)
      ? question.correctIndex.map(index => shuffledIndices.indexOf(index))
      : question.correctIndex === null ? null : shuffledIndices.indexOf(question.correctIndex);
    return {
      ...question,
      options,
      optionOrder: shuffledIndices,
      correctIndex
    };
  });
  let attempt;
  try {
    attempt = await apiRequest("/api/attempts", {
      method: "POST",
      body: { mode, sectionKey: section, questionIds: quizQuestions.map(question => question.id) }
    });
  } catch (error) {
    showToast(error.message);
    return;
  }
  state.mode = mode;
  state.quizSection = section;
  state.quizAttemptId = attempt.attemptId;
  state.quizQuestions = quizQuestions;
  state.answers = Array(state.quizQuestions.length).fill(null);
  state.pendingSelections = state.quizQuestions.map(() => []);
  state.currentIndex = 0;
  state.startedAt = Date.now();
  document.getElementById("quiz-title").textContent = section === "all" ? "Барлық пәндер" : SECTIONS[section].name;
  document.getElementById("quiz-section-label").textContent = section === "all"
    ? "БАРЛЫҚ ПӘНДЕР"
    : section === "algorithms"
      ? "I БӨЛІМ · АЛГОРИТМДЕР"
      : section === "databases"
        ? "II БӨЛІМ · ДЕРЕКТЕР ҚОРЫ"
        : `ҚОСЫМША БӨЛІМ · ${SECTIONS[section].name.toLocaleUpperCase("kk-KZ")}`;
  document.getElementById("mode-summary-title").textContent = MODE_INFO[mode].title;
  document.getElementById("mode-summary-copy").textContent = MODE_INFO[mode].copy;
  showView("quiz-view", "Тест");
  clearInterval(state.timerId);
  state.timerId = setInterval(() => {
    document.getElementById("quiz-timer").textContent = formatTime(Math.floor((Date.now() - state.startedAt) / 1000));
  }, 1000);
  renderQuestion();
}

function answerStatus(question, answer) {
  if (answer === null) return "ungraded";
  if (question.gradedStatus) return question.gradedStatus;
  if (question.correctIndex === null) return "ungraded";
  if (Array.isArray(question.correctIndex)) {
    if (!Array.isArray(answer)) return "wrong";
    const selected = [...answer].sort((a, b) => a - b);
    const correct = [...question.correctIndex].sort((a, b) => a - b);
    return selected.length === correct.length && selected.every((index, position) => index === correct[position]) ? "correct" : "wrong";
  }
  if (Array.isArray(answer)) return answer.length === 1 && answer[0] === question.correctIndex ? "correct" : "wrong";
  return answer === question.correctIndex ? "correct" : "wrong";
}

function renderQuestion() {
  const question = state.quizQuestions[state.currentIndex];
  const selected = state.answers[state.currentIndex];
  const status = answerStatus(question, selected);
  const revealed = state.mode === "study" && selected !== null;
  const multiple = question.selectionType === "multiple";
  const pending = state.pendingSelections[state.currentIndex];
  document.getElementById("question-number").textContent = String(state.currentIndex + 1).padStart(2, "0");
  document.getElementById("question-topic").textContent = question.topic;
  document.getElementById("question-type").textContent = multiple ? "БІРНЕШЕ ЖАУАП" : "БІР ЖАУАПТЫ";
  document.getElementById("question-text").textContent = question.text;
  document.getElementById("selection-hint").textContent = multiple
    ? "Бірнеше нұсқаны таңдаңыз. Дұрыс жауаптар таңдауды растағаннан кейін көрсетіледі."
    : "";
  document.getElementById("question-progress-label").textContent = `Сұрақ ${state.currentIndex + 1} / ${state.quizQuestions.length}`;
  document.getElementById("answered-progress-label").textContent = `${state.answers.filter(answer => answer !== null).length} жауап берілді`;
  document.getElementById("progress-fill").style.width = `${((state.currentIndex + 1) / state.quizQuestions.length) * 100}%`;
  document.getElementById("palette-count").textContent = state.quizQuestions.length;
  document.getElementById("answer-list").innerHTML = question.options.map((option, index) => {
    let classes = "answer-option";
    const isSelected = multiple ? pending.includes(index) : selected === index;
    if (isSelected) classes += " selected";
    const isCorrect = Array.isArray(question.correctIndex) ? question.correctIndex.includes(index) : question.correctIndex === index;
    const isAnswered = Array.isArray(selected) ? selected.includes(index) : selected === index;
    if (revealed && isCorrect) classes += " correct-answer";
    if (revealed && isAnswered && status === "wrong") classes += " wrong-answer";
    return `<button type="button" class="${classes}" data-answer="${index}" aria-pressed="${isSelected}"><span class="answer-letter">${optionLetter(index)}</span><span class="answer-copy">${escapeHTML(option)}</span>${multiple ? `<span class="answer-check" aria-hidden="true">${isSelected ? "✓" : ""}</span>` : ""}</button>`;
  }).join("");
  if (multiple) {
    document.getElementById("answer-list").insertAdjacentHTML("beforeend", `
      <button type="button" class="primary-button multiple-submit" data-submit-answer ${pending.length ? "" : "disabled"}>
        ${selected === null ? "Таңдалған жауаптарды тексеру" : "Жауапты жаңарту"} <span>✓</span>
      </button>`);
  }
  const feedback = document.getElementById("feedback-box");
  feedback.className = "feedback-box";
  feedback.textContent = "";
  if (revealed) {
    feedback.classList.add(status === "correct" ? "is-correct" : status === "wrong" ? "is-wrong" : "is-ungraded");
    if (status === "correct") feedback.textContent = "✓ Дұрыс жауап!";
    else if (status === "wrong") {
      const correctAnswers = Array.isArray(question.correctIndex) ? question.correctIndex : [question.correctIndex];
      feedback.textContent = `× Қате. Дұрыс жауап: ${correctAnswers.map(index => `${optionLetter(index)} — ${question.options[index]}`).join("; ")}`;
    }
    else feedback.textContent = "Бұл сұрақта дұрыс жауап белгіленбеген, сондықтан бағаланбайды.";
  }
  document.getElementById("previous-button").disabled = state.currentIndex === 0;
  document.getElementById("previous-button").style.opacity = state.currentIndex === 0 ? ".45" : "1";
  document.getElementById("next-button").innerHTML = state.currentIndex === state.quizQuestions.length - 1 ? "Тестті аяқтау <span>✓</span>" : "Келесі сұрақ <span>→</span>";
  document.getElementById("question-palette").innerHTML = state.quizQuestions.map((item, index) => {
    const classes = ["palette-button"];
    if (state.answers[index] !== null) classes.push("answered");
    if (index === state.currentIndex) classes.push("current");
    return `<button type="button" class="${classes.join(" ")}" data-question-index="${index}" aria-label="${index + 1}-р сұрақ">${index + 1}</button>`;
  }).join("");
}

async function finishQuiz() {
  if (!state.quizQuestions.length) return;
  clearInterval(state.timerId);
  const duration = Math.floor((Date.now() - state.startedAt) / 1000);
  try {
    const { result } = await apiRequest("/api/results", {
      method: "POST",
      body: {
        attemptId: state.quizAttemptId,
        duration,
        entries: state.quizQuestions.map((question, index) => ({
          questionId: question.id,
          answer: state.answers[index],
          optionOrder: question.optionOrder
        }))
      }
    });
    state.lastResult = result;
    state.history.unshift(result);
    updateDashboard();
    showResults(result);
  } catch (error) {
    showToast(error.message);
    state.timerId = setInterval(() => {
      document.getElementById("quiz-timer").textContent = formatTime(Math.floor((Date.now() - state.startedAt) / 1000));
    }, 1000);
  }
}

function showResults(result) {
  const wrongEntries = result.entries.filter(entry => entry.status === "wrong");
  document.getElementById("result-percent").textContent = result.graded ? `${result.percent}%` : "—";
  document.getElementById("score-ring").style.setProperty("--score", `${result.percent}%`);
  document.getElementById("result-title").textContent = result.graded && result.percent >= 80 ? "Тамаша нәтиже!" : result.graded && result.percent >= 50 ? "Жақсы жұмыс!" : "Дайындықты жалғастыр!";
  document.getElementById("result-subtitle").textContent = result.graded
    ? `${result.correct} дұрыс жауаптың ${result.graded} бағаланған сұрақ ішіндегі нәтижесі.`
    : "Бағаланатын сұрақ болмады. Жауап кілтін енгізіп көр.";
  document.getElementById("result-subject-tag").textContent = result.section.toLocaleUpperCase("kk-KZ");
  document.getElementById("result-mode-title").textContent = result.mode;
  document.getElementById("result-detail").textContent = `${result.entries.length} сұрақтың нәтижесі`;
  document.getElementById("result-time").textContent = formatTime(result.duration);
  document.getElementById("result-correct").textContent = result.correct;
  document.getElementById("result-wrong").textContent = result.wrong;
  document.getElementById("result-ungraded").textContent = result.ungraded;
  document.getElementById("wrong-count-button").textContent = wrongEntries.length ? `(${wrongEntries.length})` : "";
  document.getElementById("review-wrong-button").disabled = wrongEntries.length === 0;
  document.getElementById("review-wrong-button").style.opacity = wrongEntries.length ? "1" : ".55";
  document.getElementById("wrong-review").hidden = true;
  document.getElementById("wrong-review-list").innerHTML = wrongEntries.length ? wrongEntries.map(entry => `
    <article class="wrong-review-item">
      <strong>${escapeHTML(entry.question.text)}</strong>
      <p>Сенің жауабың: ${(Array.isArray(entry.answer) ? entry.answer : [entry.answer]).map(index => `${optionLetter(index)} — ${escapeHTML(entry.question.options[index])}`).join("; ")}</p>
      <p class="correct-copy">Дұрыс жауап: ${(Array.isArray(entry.question.correctIndex) ? entry.question.correctIndex : [entry.question.correctIndex]).map(index => `${optionLetter(index)} — ${escapeHTML(entry.question.options[index])}`).join("; ")}</p>
    </article>`).join("") : '<div class="empty-state"><p>Қате жауап жоқ — керемет!</p></div>';
  showView("results-view", "Нәтиже");
}

function runRetry() {
  const wrongQuestionIds = state.lastResult
    ? state.lastResult.entries.filter(entry => entry.status === "wrong").map(entry => entry.question.id)
    : state.history[0] && Array.isArray(state.history[0].wrongQuestionIds) ? state.history[0].wrongQuestionIds : [];
  const wrongQuestions = wrongQuestionIds.map(id => state.questions.find(question => question.id === id)).filter(Boolean);
  if (!wrongQuestions.length) {
    showToast("Қайталауға қате сұрақ жоқ.");
    return;
  }
  beginQuiz("all", "retry", wrongQuestions);
}

function updateTopicOptions(preferredTopic) {
  const section = document.getElementById("section-input").value;
  const topicSelect = document.getElementById("topic-input");
  const definition = SECTIONS[section];
  topicSelect.innerHTML = definition ? definition.topics.map(topic => `<option value="${escapeHTML(topic)}">${escapeHTML(topic)}</option>`).join("") : "";
  if (preferredTopic && definition && definition.topics.includes(preferredTopic)) topicSelect.value = preferredTopic;
}

function renderSectionOptions(selectedSection) {
  const select = document.getElementById("section-input");
  const selected = selectedSection || select.value || "algorithms";
  select.innerHTML = Object.entries(SECTIONS).map(([id, section]) => {
    const label = id === "algorithms" ? `I бөлім. ${section.name}` : id === "databases" ? `II бөлім. ${section.name}` : section.name;
    return `<option value="${escapeHTML(id)}">${escapeHTML(label)}</option>`;
  }).join("");
  select.value = SECTIONS[selected] ? selected : Object.keys(SECTIONS)[0];
  updateTopicOptions();
}

function openQuestionModal(section = "algorithms") {
  renderSectionOptions(section);
  document.getElementById("question-modal").classList.add("open");
  document.getElementById("question-modal").setAttribute("aria-hidden", "false");
  document.getElementById("question-input").focus();
}

function closeQuestionModal() {
  document.getElementById("question-modal").classList.remove("open");
  document.getElementById("question-modal").setAttribute("aria-hidden", "true");
}

function openSectionModal() {
  document.getElementById("section-form").reset();
  document.getElementById("section-error").hidden = true;
  document.getElementById("section-modal").classList.add("open");
  document.getElementById("section-modal").setAttribute("aria-hidden", "false");
  document.getElementById("section-name-input").focus();
}

function closeSectionModal() {
  document.getElementById("section-modal").classList.remove("open");
  document.getElementById("section-modal").setAttribute("aria-hidden", "true");
}

function validateQuestion(question) {
  const section = question && SECTIONS[question.section];
  return question &&
    section &&
    section.topics.includes(question.topic) &&
    typeof question.text === "string" && question.text.trim() &&
    Array.isArray(question.options) && question.options.length >= 4 &&
    question.options.every(option => typeof option === "string" && option.trim()) &&
    (question.correctIndex === null ||
      Number.isInteger(question.correctIndex) && question.correctIndex >= 0 && question.correctIndex < question.options.length ||
      Array.isArray(question.correctIndex) && question.correctIndex.length > 0 &&
      question.correctIndex.every(index => Number.isInteger(index) && index >= 0 && index < question.options.length));
}

function renderBank() {
  const questions = getFilteredQuestions();
  document.getElementById("bank-total").textContent = `${questions.length} сұрақ`;
  document.getElementById("bank-filter-label").textContent = state.activeSection === "all" ? "Барлық бөлім" : SECTIONS[state.activeSection].name;
  const bankList = document.getElementById("bank-list");
  if (!questions.length) {
    bankList.innerHTML = `<div class="empty-state"><div class="empty-icon">✦</div><strong>${state.questions.length ? "Бұл бөлімде әзірге сұрақ жоқ" : "Сұрақтар қоры бос"}</strong><p>Дайын сұрақтарыңды осы жерге енгіз. Төрт жауап нұсқасын және тақырыбын сақтауға болады; дұрыс жауапты көрсетпесең, ол болжанбайды.</p><button class="primary-button" type="button" id="empty-add-button">＋ Бірінші сұрақты қосу</button></div>`;
    document.getElementById("empty-add-button").addEventListener("click", () => openQuestionModal(state.activeSection === "databases" ? "databases" : "algorithms"));
    return;
  }
  bankList.innerHTML = questions.map(question => `
    <article class="bank-question">
      <div class="bank-question-top"><div><h3>${escapeHTML(question.text)}</h3><div class="bank-question-meta"><span>${escapeHTML(SECTIONS[question.section].name)}</span><span>${escapeHTML(question.topic)}</span>${(question.hasAnswerKey === undefined ? question.correctIndex === null : !question.hasAnswerKey) ? '<span class="unverified-tag">Жауабы белгіленбеген</span>' : ""}</div></div>${state.user.role === "teacher" ? `<button type="button" class="delete-question" data-delete-question="${escapeHTML(question.id)}" aria-label="Сұрақты жою">×</button>` : ""}</div>
      <div class="bank-question-options">${question.options.map((option, index) => {
        const isCorrect = Array.isArray(question.correctIndex) ? question.correctIndex.includes(index) : question.correctIndex === index;
        return `<span class="${isCorrect ? "is-answer" : ""}">${optionLetter(index)}. ${escapeHTML(option)}${isCorrect ? " ✓" : ""}</span>`;
      }).join("")}</div>
    </article>`).join("");
  bankList.querySelectorAll("[data-delete-question]").forEach(button => {
    button.addEventListener("click", async () => {
      const question = state.questions.find(item => item.id === button.dataset.deleteQuestion);
      if (!question || !window.confirm("Осы сұрақты жоясың ба?")) return;
      try {
        await apiRequest(`/api/questions/${encodeURIComponent(question.id)}`, { method: "DELETE" });
        state.questions = state.questions.filter(item => item.id !== question.id);
        updateDashboard();
        renderBank();
        showToast("Сұрақ жойылды.");
      } catch (error) {
        showToast(error.message);
      }
    });
  });
}

function exportQuestions() {
  const blob = new Blob([JSON.stringify(state.questions, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "qadam-questions.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function importQuestions(file) {
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      const imported = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.questions) ? parsed.questions : null;
      if (!Array.isArray(imported)) throw new Error("JSON массив не объект ішіндегі questions массиві болуы керек.");
      const { added, duplicates, invalid } = await apiRequest("/api/questions/import", {
        method: "POST",
        body: { questions: imported }
      });
      const { questions } = await apiRequest("/api/questions");
      state.questions = questions;
      updateDashboard();
      renderBank();
      showToast(`${added} сұрақ қосылды${duplicates ? `, ${duplicates} қайталанғаны өткізілді` : ""}${invalid ? `, ${invalid} жарамсызы өткізілді` : ""}.`);
    } catch (error) {
      console.error("Could not import question file.", error);
      showToast(`JSON оқу қатесі: ${error.message}`);
    } finally {
      document.getElementById("import-file-input").value = "";
    }
  };
  reader.onerror = () => showToast("Файлды оқу мүмкін болмады.");
  reader.readAsText(file);
}

function renderHistory() {
  const gradedResults = state.history.filter(entry => entry.graded > 0);
  const average = gradedResults.length ? Math.round(gradedResults.reduce((total, entry) => total + entry.percent, 0) / gradedResults.length) : 0;
  const totalCorrect = state.history.reduce((total, entry) => total + entry.correct, 0);
  document.getElementById("history-stats").innerHTML = `
    <div class="history-stat"><span>Өткен тест саны</span><strong>${state.history.length}</strong></div>
    <div class="history-stat"><span>Орташа нәтиже</span><strong>${gradedResults.length ? `${average}%` : "—"}</strong></div>
    <div class="history-stat"><span>Дұрыс жауаптар</span><strong>${totalCorrect}</strong></div>`;
  const historyList = document.getElementById("history-list");
  if (!state.history.length) {
    historyList.innerHTML = '<div class="empty-state"><div class="empty-icon">◷</div><strong>Тарих әзірге бос</strong><p>Тесті аяқтаған соң нәтижелерің осында сақталады.</p></div>';
    return;
  }
  historyList.innerHTML = state.history.map(entry => {
    const date = new Date(entry.date);
    const dateText = Number.isNaN(date.getTime()) ? "Күні белгісіз" : date.toLocaleString("kk-KZ", { dateStyle: "medium", timeStyle: "short" });
    const owner = state.user.role === "teacher" ? ` · ${escapeHTML(entry.userName || entry.userEmail || "Студент")}` : "";
    return `<article class="history-entry"><div class="history-score">${entry.graded ? `${entry.percent}%` : "—"}</div><div class="history-entry-main"><strong>${escapeHTML(entry.section)}</strong><span>${escapeHTML(entry.mode)} · ${dateText}${owner}</span></div><div class="history-detail">✓ ${entry.correct} &nbsp; × ${entry.wrong} &nbsp; — ${entry.ungraded}</div><button type="button" class="history-delete" data-delete-history="${escapeHTML(entry.id)}" aria-label="Нәтижені жою">×</button></article>`;
  }).join("");
  historyList.querySelectorAll("[data-delete-history]").forEach(button => {
    button.addEventListener("click", async () => {
      try {
        await apiRequest(`/api/results/${encodeURIComponent(button.dataset.deleteHistory)}`, { method: "DELETE" });
        state.history = state.history.filter(entry => entry.id !== button.dataset.deleteHistory);
        updateDashboard();
        renderHistory();
      } catch (error) {
        showToast(error.message);
      }
    });
  });
}

function selectSection(section) {
  state.activeSection = section;
  updateDashboard();
  if (document.getElementById("bank-view").classList.contains("active")) renderBank();
  showView("home-view", "Басты бет");
}

document.getElementById("auth-switch-button").addEventListener("click", () => {
  setAuthMode(document.getElementById("auth-form").dataset.mode === "register" ? "login" : "register");
});
document.getElementById("auth-role").addEventListener("change", updateInviteField);
document.getElementById("auth-form").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const registering = form.dataset.mode === "register";
  const authError = document.getElementById("auth-error");
  authError.hidden = true;
  const payload = {
    email: document.getElementById("auth-email").value.trim(),
    password: document.getElementById("auth-password").value
  };
  if (registering) {
    payload.name = document.getElementById("auth-name").value.trim();
    payload.role = document.getElementById("auth-role").value;
    payload.inviteCode = document.getElementById("auth-invite").value;
  }
  try {
    const { user } = await apiRequest(registering ? "/api/auth/register" : "/api/auth/login", {
      method: "POST",
      body: payload
    });
    await openUserSession(user);
    form.reset();
  } catch (error) {
    authError.textContent = error.message;
    authError.hidden = false;
  }
});
document.getElementById("logout-button").addEventListener("click", async () => {
  try {
    await apiRequest("/api/auth/logout", { method: "POST", body: {} });
    clearInterval(state.timerId);
    state.user = null;
    state.questions = [];
    state.history = [];
    document.getElementById("app-shell").hidden = true;
    document.getElementById("auth-screen").hidden = false;
    setAuthMode("login");
  } catch (error) {
    showToast(error.message);
  }
});

document.getElementById("subject-nav").addEventListener("click", event => {
  const button = event.target.closest("[data-section]");
  if (button) selectSection(button.dataset.section);
});
document.getElementById("subject-cards").addEventListener("click", event => {
  const button = event.target.closest("[data-start-section]");
  if (button) startSelectedQuiz(button.dataset.startSection);
});
function startSelectedQuiz(section) {
  if (state.mode === "retry") runRetry();
  else beginQuiz(section, state.mode);
}
document.querySelectorAll(".mode-option[data-mode]").forEach(button => {
  button.addEventListener("click", () => {
    state.mode = button.dataset.mode;
    document.querySelectorAll(".mode-option[data-mode]").forEach(option => option.classList.toggle("active", option === button));
  });
});
document.getElementById("quick-start-button").addEventListener("click", () => {
  startSelectedQuiz(state.activeSection);
});
document.getElementById("all-subjects-button").addEventListener("click", () => selectSection("all"));
document.getElementById("back-home-button").addEventListener("click", () => {
  clearInterval(state.timerId);
  showView("home-view", "Басты бет");
});
document.getElementById("answer-list").addEventListener("click", event => {
  const submitButton = event.target.closest("[data-submit-answer]");
  if (submitButton) {
    const pending = state.pendingSelections[state.currentIndex];
    if (!pending.length) return;
    state.answers[state.currentIndex] = [...pending];
    gradeCurrentAnswer([...pending]);
    return;
  }
  const button = event.target.closest("[data-answer]");
  if (!button) return;
  const answerIndex = Number(button.dataset.answer);
  if (state.quizQuestions[state.currentIndex].selectionType === "multiple") {
    const pending = state.pendingSelections[state.currentIndex];
    const selectedIndex = pending.indexOf(answerIndex);
    if (selectedIndex === -1) pending.push(answerIndex);
    else pending.splice(selectedIndex, 1);
    state.answers[state.currentIndex] = null;
  } else {
    state.answers[state.currentIndex] = answerIndex;
    if (state.mode === "study" && state.user.role === "student") {
      gradeCurrentAnswer(answerIndex);
      return;
    }
  }
  renderQuestion();
});
async function gradeCurrentAnswer(answer) {
  const question = state.quizQuestions[state.currentIndex];
  try {
    const result = await apiRequest(`/api/questions/${encodeURIComponent(question.id)}/check`, {
      method: "POST",
      body: { attemptId: state.quizAttemptId, answer, optionOrder: question.optionOrder }
    });
    question.gradedStatus = result.status;
    if (result.correctIndex !== null) question.correctIndex = result.correctIndex;
    renderQuestion();
  } catch (error) {
    showToast(error.message);
  }
}
document.getElementById("previous-button").addEventListener("click", () => {
  if (state.currentIndex > 0) {
    state.currentIndex -= 1;
    renderQuestion();
  }
});
function advanceQuestion() {
  const currentQuestion = state.quizQuestions[state.currentIndex];
  if (currentQuestion.selectionType === "multiple" &&
      state.answers[state.currentIndex] === null &&
      state.pendingSelections[state.currentIndex].length > 0) {
    showToast("Таңдалған жауаптарды растау үшін «Таңдалған жауаптарды тексеру» батырмасын бас.");
    return;
  }
  if (state.currentIndex < state.quizQuestions.length - 1) {
    state.currentIndex += 1;
    renderQuestion();
    return;
  }
  const unanswered = state.answers.filter(answer => answer === null).length;
  if (unanswered && !window.confirm(`${unanswered} сұрақ жауапсыз қалды. Тестті аяқтайсың ба?`)) return;
  finishQuiz();
}
document.getElementById("next-button").addEventListener("click", advanceQuestion);
document.getElementById("finish-button").addEventListener("click", () => {
  const currentQuestion = state.quizQuestions[state.currentIndex];
  if (currentQuestion.selectionType === "multiple" &&
      state.answers[state.currentIndex] === null &&
      state.pendingSelections[state.currentIndex].length > 0) {
    showToast("Алдымен таңдалған жауаптарды тексер.");
    return;
  }
  const unanswered = state.answers.filter(answer => answer === null).length;
  if (unanswered && !window.confirm(`${unanswered} сұрақ жауапсыз қалды. Тестті аяқтайсың ба?`)) return;
  finishQuiz();
});
document.getElementById("question-palette").addEventListener("click", event => {
  const button = event.target.closest("[data-question-index]");
  if (!button) return;
  state.currentIndex = Number(button.dataset.questionIndex);
  renderQuestion();
});
document.getElementById("review-wrong-button").addEventListener("click", () => {
  document.getElementById("wrong-review").hidden = false;
  document.getElementById("wrong-review").scrollIntoView({ behavior: "smooth", block: "start" });
});
document.getElementById("restart-button").addEventListener("click", () => {
  if (!state.lastResult) return;
  if (state.lastResult.mode === MODE_INFO.retry.title) {
    const retryQuestions = state.lastResult.entries.map(entry => state.questions.find(question => question.id === entry.question.id)).filter(Boolean);
    beginQuiz("all", "retry", retryQuestions);
  } else {
    beginQuiz(state.lastResult.sectionKey, state.mode);
  }
});
document.getElementById("history-link").addEventListener("click", () => {
  renderHistory();
  showView("history-view", "Нәтижелер тарихы");
});
document.getElementById("bank-link").addEventListener("click", () => {
  renderBank();
  showView("bank-view", "Сұрақтар жинағы");
});
document.getElementById("add-question-button").addEventListener("click", () => openQuestionModal(state.activeSection === "all" ? "algorithms" : state.activeSection));
document.getElementById("add-section-bank-button").addEventListener("click", openSectionModal);
document.getElementById("close-modal-button").addEventListener("click", closeQuestionModal);
document.getElementById("cancel-modal-button").addEventListener("click", closeQuestionModal);
document.getElementById("question-modal").addEventListener("click", event => {
  if (event.target.id === "question-modal") closeQuestionModal();
});
document.getElementById("section-input").addEventListener("change", () => updateTopicOptions());
document.getElementById("add-section-button").addEventListener("click", openSectionModal);
document.getElementById("close-section-modal-button").addEventListener("click", closeSectionModal);
document.getElementById("cancel-section-modal-button").addEventListener("click", closeSectionModal);
document.getElementById("section-modal").addEventListener("click", event => {
  if (event.target.id === "section-modal") closeSectionModal();
});
document.getElementById("section-form").addEventListener("submit", async event => {
  event.preventDefault();
  const errorBox = document.getElementById("section-error");
  errorBox.hidden = true;
  const topics = document.getElementById("section-topics-input").value
    .split(/\r?\n/)
    .map(topic => topic.trim())
    .filter(Boolean);
  try {
    const { section } = await apiRequest("/api/sections", {
      method: "POST",
      body: { name: document.getElementById("section-name-input").value.trim(), topics }
    });
    SECTIONS[section.id] = { name: section.name, topics: section.topics };
    state.activeSection = section.id;
    renderSectionOptions(section.id);
    updateDashboard();
    if (document.getElementById("bank-view").classList.contains("active")) renderBank();
    closeSectionModal();
    showToast("Жаңа бөлім қосылды. Енді оған сұрақ енгізе аласыз.");
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.hidden = false;
  }
});
document.getElementById("question-form").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const correctAnswer = form.querySelector('input[name="correct-answer"]:checked');
  const question = {
    text: document.getElementById("question-input").value.trim(),
    section: document.getElementById("section-input").value,
    topic: document.getElementById("topic-input").value,
    options: ["a", "b", "c", "d"].map(letter => form.elements[`option-${letter}`].value.trim()),
    correctIndex: correctAnswer ? Number(correctAnswer.value) : null
  };
  if (!validateQuestion(question)) {
    showToast("Сұрақ пен төрт жауап нұсқасын толық енгіз.");
    return;
  }
  try {
    await apiRequest("/api/questions", { method: "POST", body: question });
    const { questions } = await apiRequest("/api/questions");
    state.questions = questions;
    form.reset();
    updateTopicOptions();
    closeQuestionModal();
    updateDashboard();
    renderBank();
    showToast("Сұрақ сақталды.");
  } catch (error) {
    showToast(error.message);
  }
});
document.getElementById("export-button").addEventListener("click", exportQuestions);
document.getElementById("import-button").addEventListener("click", () => document.getElementById("import-file-input").click());
document.getElementById("import-file-input").addEventListener("change", event => {
  const file = event.target.files[0];
  if (file) importQuestions(file);
});
document.getElementById("theme-button").addEventListener("click", () => {
  document.body.classList.toggle("light-theme");
  const theme = document.body.classList.contains("light-theme") ? "light" : "dark";
  localStorage.setItem(STORAGE_KEYS.theme, theme);
});
document.getElementById("today-label").textContent = new Date().toLocaleDateString("kk-KZ", { day: "numeric", month: "long", year: "numeric" });

const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
if (savedTheme === "light") document.body.classList.add("light-theme");
setAuthMode("login");
updateTopicOptions();
checkSession();
