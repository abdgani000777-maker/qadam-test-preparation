"use strict";

window.QADAM_SEED_QUESTIONS = [
  {
    id: "doc-alg-01", section: "algorithms", topic: "Функциялар",
    text: "C++ тілінде функциядан нәтиже қайтаратын оператор қайсы?",
    options: ["for", "else", "return", "while"], correctIndex: null
  },
  {
    id: "doc-alg-02", section: "algorithms", topic: "Функциялар",
    text: "C++ тілінде функция орындалуға кіріседі (белсенді болады), егер оны ...",
    options: ["шақырса", "жойса", "көшірсе", "енгізсе"], correctIndex: null
  },
  {
    id: "doc-alg-03", section: "algorithms", topic: "Рекурсия",
    text: "Фибоначчи n-санын есептейтін рекурсивті функцияда әр деңгейде шақырулар саны екі есе артады, сондықтан есептеу 2ⁿ операцияға тең. Бұл күрделілік қалай аталады?",
    options: ["квадраттық", "сызықтық-логарифмдік", "экспоненттік", "сызықтық"], correctIndex: null
  },
  {
    id: "doc-alg-04", section: "algorithms", topic: "Функциялар",
    text: "Есептің енгізу және шығару деректерін анықтаңыз (нұсқаларда алдымен енгізу, содан кейін шығару деректері берілген). Есеп: диаметрі d белгілі болса, шеңбер ұзындығын L = π·d, ал радиусы R белгілі болса, L1 = 2·π·R формуласымен табу керек. R радиусы арқылы дөңгелектің ауданын S = π·R² табу керек.",
    options: ["R, L, L1 және π, S, d", "π, R, d және S, L, L1", "S, L, L1 және π, R, d", "π, S, R және d, L, L1"], correctIndex: null
  },
  {
    id: "doc-alg-05", section: "algorithms", topic: "Деректер құрылымдары",
    text: "Стек пен кезек құрылымдары қай салада қолданылады?",
    options: ["процедура мен функцияларға цикл қолдану", "жергілікті және жаһанды айнымалыларға мән беру", "процедура мен функцияларға аргументтер мәнін жіберу", "функцияны шақыру және оның орындалуын ұйымдастыру"], correctIndex: null
  },
  {
    id: "doc-alg-06", section: "algorithms", topic: "Алгоритмдердің күрделілігі",
    text: "Алгоритмнің факториалдық күрделілігі қай белгілеумен жазылады?",
    options: ["O(n³)", "O(n!)", "O(log n)", "O(1)"], correctIndex: null
  },
  {
    id: "doc-alg-07", section: "algorithms", topic: "Алгоритмдердің күрделілігі",
    text: "Алгоритмнің жұмысын қойылған есептің күрделілігіне байланысты анықтайтын функция ... арқылы анықталады.",
    options: ["кездейсоқ сандар", "сандық алгоритмдер", "асимптотикалық күрделілік", "арифметикалық көбейтулер"], correctIndex: null
  },
  {
    id: "doc-alg-08", section: "algorithms", topic: "Графтар",
    text: "Бағытталған графта кез келген төбеден кез келген басқа төбеге жол бар болатын төбелердің максималды жиыны қалай аталады?",
    options: ["мықты байланысты компонент", "жеңіл байланыстағы компонент", "байланыспаған төбелер жиыны", "байланыспаған қабырғалар жиыны"], correctIndex: null
  },
  {
    id: "doc-alg-09", section: "algorithms", topic: "Деректер құрылымдары",
    text: "Қызыл-қара теңестірілген ағаштың түбірі әрдайым қандай түсте болады?",
    options: ["ақ", "қара", "қызыл", "көк"], correctIndex: null
  },
  {
    id: "doc-alg-10", section: "algorithms", topic: "Массивтер",
    text: "C++ бағдарламасының төмендегі фрагменті орындалғанда экранға не шығады?\n\n{\n....\nfor (int i=0; i < 15; i++)\nfor (int j=0; j < 14; i++)\na[i][j]= 1 + random (9);\n....\nprintf(\" %i\", a[i][j]);\ngetch();\n}",
    options: [
      "9 – 15 диапазонындағы кездейсоқ сандармен толтырылған 15 жолдан және 14 бағаннан тұратын екі өлшемді массив",
      "1 – 14 диапазонындағы кездейсоқ сандармен толтырылған 9 жолдан және 15 бағаннан тұратын екі өлшемді массив",
      "9 – 14 диапазонындағы кездейсоқ сандармен толтырылған 15 жолдан және 9 бағаннан тұратын екі өлшемді массив",
      "1 – 10 диапазонындағы кездейсоқ сандармен толтырылған 15 жолдан және 14 бағаннан тұратын екі өлшемді массив"
    ], correctIndex: null
  },
  {
    id: "doc-alg-11", section: "algorithms", topic: "Функциялар",
    text: "C++ тіліндегі функцияның денесі неден тұрады?",
    options: ["жариялаулар мен операторлардан", "түсініктемелер мен модульдерден", "кітапханалар мен модульдерден", "жарияланған қарапайым типтерден"], correctIndex: null
  },
  {
    id: "doc-alg-12", section: "algorithms", topic: "Деректер құрылымдары",
    text: "Берілген key кілті үшін хеш-функция әрдайым бір ғана хеш-код hash(key) қайтаруы тиіс. Бұл хеш-функцияның қандай қасиеті?",
    options: ["multiplication method", "uniform hashing", "determinism", "double hashing"], correctIndex: null
  },
  {
    id: "doc-alg-13", section: "algorithms", topic: "Деректер құрылымдары",
    text: "Коллизияны шешу кезінде бір ұяшыққа хештелген барлық элементтер байланысқан тізімге біріктіріледі. j ұяшығында хеш-мәні j болатын кілттері бар тізімнің төбесіне көрсеткіш сақталады, ал элемент болмаса ұяшықта NIL мәні тұрады. Бұл әдіс қалай аталады?",
    options: ["Ашық адрестеу", "Бір тізбекті", "Сызықты зерттеу", "Қос хештеу"], correctIndex: null
  },
  {
    id: "doc-alg-14", section: "algorithms", topic: "Деректер құрылымдары",
    text: "Жолдар құрылымы ретінде ұйымдастырылатын тәсіл",
    options: ["біріктеген тізімдер", "графтар", "біріккен сызықты тізім", "бинарлық үйін", "бинарлық ағаш"], correctIndex: null
  },
  {
    id: "doc-alg-15", section: "algorithms", topic: "C++ бағдарламалау тілі",
    text: "Бос орындармен бір-бірінен бөлінген символдар тізбегі қалай аталады?",
    options: ["тұрақты тіркестер", "функция", "көрсеткіштер", "лексема"], correctIndex: null
  },
  {
    id: "doc-alg-16", section: "algorithms", topic: "Деректер құрылымдары",
    text: "Түйіннің ұрпақ түйіндерінің саны оның қай сипаттамасын көрсетеді?",
    options: ["тереңдігін", "биіктігін", "дәрежесін", "енін"], correctIndex: null
  },
  {
    id: "doc-alg-17", section: "algorithms", topic: "C++ бағдарламалау тілі",
    text: "C++ тілінде биттерді оңға немесе солға жылжытқанда босаған биттердің орнына не жазылады?",
    options: ["сызықтар", "нөлдер", "теріс сандар", "сұрақ белгілері"], correctIndex: null
  },
  {
    id: "doc-alg-18", section: "algorithms", topic: "Графтар",
    text: "Бағытталған циклдері жоқ граф қалай аталады?",
    options: ["ациклді", "сыбайласқан", "циклді", "инцидентті"], correctIndex: null
  },
  {
    id: "doc-alg-19", section: "algorithms", topic: "Сұрыптау алгоритмдері",
    text: "A массивін сұрыптағанда i-ші қадамда A[i] элементі алынып, оның алдындағы сұрыпталған A[1], A[2], ..., A[i − 1] элементтерінің арасындағы тиісті орынға қойылады. Бұл қандай сұрыптау?",
    options: ["шелл сұрыптауы", "көпіршікті сұрыптау", "таңдау арқылы сұрыптау", "кірістіру арқылы сұрыптау"], correctIndex: null
  },
  {
    id: "doc-alg-20", section: "algorithms", topic: "C++ бағдарламалау тілі",
    text: "C++ тіліндегі switch құрылымына кіретін міндетті белгі мен міндетті емес белгінің атаулары қандай?",
    options: ["if, else", "else, case", "case, default", "continue, break"], correctIndex: null
  },
  {
    id: "doc-alg-21", section: "algorithms", topic: "Функциялар",
    text: "C++ бағдарламасының берілген фрагментіндегі есептеу қандай түрге жатады?\n\nfactorial =1;\nfor (int counter = number; counter >=1; counter--)\nfactorial *=counter;",
    options: ["рекурсивті", "итеративті", "логикалық", "математикалық"], correctIndex: null
  },
  {
    id: "doc-alg-22", section: "algorithms", topic: "Сұрыптау алгоритмдері",
    text: "Көпіршікті сұрыптау алгоритміне негізделген сұрыптау әдісі қайсы?",
    options: ["шейкерлік", "пирамидалық", "шелл", "таңдау арқылы"], correctIndex: null
  },
  {
    id: "doc-alg-23", section: "algorithms", topic: "Массивтер",
    text: "Төмендегі C++ фрагментіндегі екі өлшемді массивтің жолдары мен бағандарының саны қанша (жол, баған)?\n\n{\nstatic int a[?][?]={{5,3,4,2}, {3,3,4,5}, {2,3,3,4} {5,3,8,4}};\nint i, j, s = 0;\nfloat c = 0;\n....\n}",
    options: ["6, 4", "3, 5", "4, 4", "5, 4"], correctIndex: null
  },
  {
    id: "doc-alg-24", section: "algorithms", topic: "Деректер құрылымдары",
    text: "Бинарлық іздеу ағашын биіктігі бойынша теңестірудің қандай түрлері бар?",
    options: ["тереңдік пен ені бойынша", "ГМВ, қара-қызыл", "BFS, DFS", "AVL, қызыл-қара"], correctIndex: null
  },
  {
    id: "doc-alg-25", section: "algorithms", topic: "C++ бағдарламалау тілі",
    text: "Төмендегі C++ бағдарламасының нәтижесін анықтаңыз.\n\n#include<iostream.h>\n#include<string.h>\nmain()\n{\nChar string [10]=\"БББББББББ\";\ncout << (char *)memset (string1, 'c',3) << endl;\nreturn 0;\n}",
    options: ["БББсссссс", "cccББББББ", "ccccccБББ", "ББББББссс"], correctIndex: null
  },
  {
    id: "doc-alg-26", section: "algorithms", topic: "C++ бағдарламалау тілі",
    text: "Параметрлік циклді ұйымдастыруға қандай оператор қолданылады?",
    options: ["while", "case", "else", "for"], correctIndex: null
  },
  {
    id: "doc-alg-27", section: "algorithms", topic: "Сұрыптау алгоритмдері",
    text: "Сұрыптауда массив екіге бөлініп, әр бөлігі рекурсиямен сұрыпталады. Сосын i және j индекстері арқылы сол және оң жақ ішкі массивтердің ең кіші элементтерін кезекпен жаңа массивке салып, екі бөлікті біріктіреді. Бұл сұрыптау әдісі қалай аталады?",
    options: ["разрядты (radixsort)", "қосу (margesort)", "жылдам (quicksort)", "көпіршікті (bubblesort)"], correctIndex: null
  },
  {
    id: "doc-alg-28", section: "algorithms", topic: "Графтар",
    text: "Қабырғалар арқылы байланысқан төбелердің кез келген тізбегі қалай аталады?",
    options: ["жол", "бағыт", "ілмек", "қабырға"], correctIndex: null
  },
  {
    id: "doc-alg-29", section: "algorithms", topic: "Функциялар",
    text: "Белгілі бір тапсырманы орындауға арналған бағдарламаның жеке бөлігі қалай аталады?",
    options: ["сұрыптау", "массив", "функциялар", "ерекшелеу"], correctIndex: null
  },
  {
    id: "doc-alg-30", section: "algorithms", topic: "Алгоритмдердің күрделілігі",
    text: "Байланысқан тізімде элементті іздеу және жою тізім ұзындығына тәуелді. Хеш-кестеден элементті іздеу және жою операциясының ең нашар жағдайдағы есептеу күрделілігі қандай?",
    options: ["Θ(1)", "Θ(log n)", "Θ(n²)", "Θ(n)"], correctIndex: null
  },
  {
    id: "doc-db-01", section: "databases", topic: "SQL сұраныстары",
    text: "Әр күн бойынша орташа баға сол күнгі ең төменгі бағадан кемінде 1 балға жоғары болатын күндерді анықтаңыз.",
    options: [
      "SELECT Udate, AVG(Ocenka) FROM USP F HAVING AVG(Ocenka) >= (SELECT MIN(Ocenka)/1.1 FROM USP S WHERE F.Udate = S.Udate);",
      "SELECT Udate, AVG(Ocenka) FROM USP F HAVING AVG(Ocenka) >= (SELECT MIN(Ocenka)+1 FROM USP S WHERE F.Udate = S.Udate);",
      "SELECT Udate, SUM(Ocenka) FROM USP F HAVING SUM(Ocenka) >= (SELECT MAX(Ocenka)+1 FROM USP S WHERE F.Udate = S.Udate);",
      "SELECT Udate, AVG(Ocenka) FROM USP F HAVING AVG(Ocenka) >= (SELECT AVG(Ocenka)+1 FROM USP S WHERE F.Udate = S.Udate);"
    ], correctIndex: null
  },
  {
    id: "doc-db-02", section: "databases", topic: "Деректер қорының нормализациясы",
    text: "Қатынас 4НФ-те болады, егер ...",
    options: ["3НФ-те болып, кілттік емес атрибуттары бастапқы кілтке тәуелді болса", "2НФ-те болып, функционалдық тәуелділіктер болмаса", "көп мәнді қатынас болып, қатынастағы қалған атрибуттар А-ға функционалды тәуелді болса", "3НФ-те болып, кілттік емес атрибуттары өзара тәуелді болса"], correctIndex: null
  },
  {
    id: "doc-db-03", section: "databases", topic: "SQL сұраныстары",
    text: "USP кестесінен бағасы 90-нан жоғары жазбаларды шығаратын сұрауды көрсетіңіз.",
    options: [
      "SELECT * FROM USP WHERE USP.Ocenka >= 90 AND NOT EXISTS (SELECT * FROM USP WHERE USP.Ocenka >= 90);",
      "SELECT * FROM USP WHERE USP.Ocenka >= 90 AND ANY (SELECT * FROM USP WHERE USP.Ocenka >= 90);",
      "SELECT * FROM USP WHERE USP.Ocenka > 90 OR EXISTS (SELECT * FROM USP WHERE USP.Ocenka >= 90);",
      "SELECT * FROM USP WHERE USP.Ocenka >= 90 AND EXISTS (SELECT * FROM USP WHERE USP.Ocenka >= 90);"
    ], correctIndex: null
  },
  {
    id: "doc-db-04", section: "databases", topic: "Кілттер",
    text: "Әлеуеттік кілттің сипаты",
    options: [
      "күрделі емес кілт болу керек",
      "басқа қатынастарда байланысқан ақпараты жоқ кортеждер жойылады",
      "керекті кортежді табуға көмектесетін минималды атрибуттар жиынтығы",
      "минималды атрибуттан тұру керек",
      "сыртқы кілт",
      "жазбаны бірегей анықтайтын деректер қорының кілті"
    ], correctIndex: null, selectionType: "multiple"
  },
  {
    id: "doc-db-05", section: "databases", topic: "Деректер модельдері",
    text: "Деректер қорының қалып-күйіне қатысты бүтіндік түрлері, деректер қорының",
    options: ["топтық бүтіндігі", "логикалық бүтіндігі", "тұтастығы", "компоненттік бүтіндігі", "инфологиялық бүтіндігі", "физикалық бүтіндігі", "графикалық бүтіндігі", "қатынастық бүтіндігі"], correctIndex: null,
    selectionType: "multiple"
  },
  {
    id: "doc-db-06", section: "databases", topic: "SQL сұраныстары",
    text: "Есімдері «Моцарт» немесе «Эйнштейн» болмайтын оқытушылардың тізімін шығаратын сұрауды көрсетіңіз.",
    options: [
      "SELECT DISTINCT Name FROM INSTRUCTOR WHERE Name = ('Моцарт', 'Эйнштейн');",
      "SELECT DISTINCT Name FROM INSTRUCTOR WHERE Name NOT IN ('Моцарт', 'Эйнштейн');",
      "SELECT DISTINCT Name FROM INSTRUCTOR WHERE Name IN ('Моцарт' AND 'Эйнштейн');",
      "SELECT DISTINCT Name FROM INSTRUCTOR WHERE Name IN ('Моцарт', 'Эйнштейн');"
    ], correctIndex: null
  },
  {
    id: "doc-db-07", section: "databases", topic: "JOIN, UNION, EXCEPT",
    text: "Химия факультетінің барлық курстарынан өткен студенттерді таңдаңыз.",
    options: [
      "SELECT DISTINCT S.id, S.name FROM STUDENT AS S WHERE NOT EXISTS ((SELECT CourseId FROM COURSE WHERE DeptName = 'Химия') EXCEPT (SELECT T.CourseId FROM TAKES AS T WHERE S.Id = T.Id));",
      "SELECT DISTINCT S.id, S.name FROM STUDENT AS S WHERE EXISTS ((SELECT CourseId FROM COURSE WHERE DeptName = 'Химия') EXCEPT (SELECT T.CourseId FROM TAKES AS T WHERE S.Id = T.Id));",
      "SELECT DISTINCT S.id, S.name FROM STUDENT AS S WHERE AVG ((SELECT CourseId FROM COURSE WHERE DeptName = 'Химия') MINUS (SELECT T.CourseId FROM TAKES AS T WHERE S.Id = T.Id));",
      "SELECT DISTINCT S.id, S.name FROM STUDENT AS S WHERE ALL ((SELECT CourseId FROM COURSE WHERE DeptName = 'Химия') EXCEPT (SELECT T.CourseId FROM TAKES AS T WHERE S.Id = T.Id));"
    ], correctIndex: null
  },
  {
    id: "doc-db-08", section: "databases", topic: "Деректер қорының нормализациясы",
    text: "1НФ-тегі қатынас қандай болады?",
    options: ["логикалық бөлінетін мәндерге ие қатынас", "кілттік емес атрибуттары өзара тәуелсіз қатынас", "кілттік емес атрибуттары бастапқы кілтке толығымен тәуелді қатынас", "логикалық бөлінбейтін мәндерге ие қатынас"], correctIndex: null
  },
  {
    id: "doc-db-09", section: "databases", topic: "Деректер модельдері",
    text: "Нысан қасиеті қандай жағдайда күрделі болып саналады?",
    options: ["қарапайым қасиеттердің жиынтығынан тұрса", "қасиет жиі өзгеріп отырса", "қасиет көп мәнге ие бола алатын баған болса", "қасиеті уникалды мәнге ие болса"], correctIndex: null
  },
  {
    id: "doc-db-10", section: "databases", topic: "SQL сұраныстары",
    text: "Әр студенттің 30/09/2021 күні алған ең төмен бағасын және студент номерін шығаратын сұрауды көрсетіңіз.",
    options: [
      "SELECT Snum, AVG(Ocenka) FROM USP WHERE Udate = 30/09/2021",
      "SELECT Snum, MIN(Ocenka) FROM USP HAVING Udate = 30/09/2021;",
      "SELECT Snum, MIN(Ocenka) FROM USP WHERE Udate = 30/09/2021",
      "SELECT Snum, MIN(Ocenka) FROM USP WHERE Udate > 30/09/2021"
    ], correctIndex: null
  },
  {
    id: "doc-db-11", section: "databases", topic: "Кілттер",
    text: "Кесте құру кезінде қай кілттік сөз негізгі кестедегі жол өзгерсе, қате туралы хабарлама шығарады?",
    options: ["ON DELETE CASCADE", "ON UPDATE NO ACTION", "ON DELETE NO ACTION", "ON UPDATE CASCADE"], correctIndex: null
  },
  {
    id: "doc-db-12", section: "databases", topic: "SQL сұраныстары",
    text: "Стипендия мөлшері бойынша студенттер саны дәл 2-ге тең болатын стипендия мөлшерін және студенттер санын шығарыңыз.",
    options: [
      "SELECT Stip, COUNT(*) FROM STUDENTS HAVING COUNT(*) > 2;",
      "SELECT Stip, COUNT(*) FROM STUDENTS WHERE MAX(*) = 2",
      "SELECT Stip, COUNT(*) FROM STUDENTS",
      "SELECT Stip, COUNT(*) FROM STUDENTS HAVING COUNT(*) = 2;"
    ], correctIndex: null
  },
  {
    id: "doc-db-13", section: "databases", topic: "JOIN, UNION, EXCEPT",
    text: "Қатынастарды біріктіру операциясы үшін қолданылатын команда қайсы?",
    options: ["intersect", "join", "union", "except"], correctIndex: null
  },
  {
    id: "doc-db-14", section: "databases", topic: "SELECT, INSERT, UPDATE, DELETE",
    text: "Кестедегі элементтерді жаңарту үшін қолданылатын команда қайсы?",
    options: ["INSERT", "UPDATE", "ALTER", "DELETE"], correctIndex: null
  },
  {
    id: "doc-db-15", section: "databases", topic: "Реляциялық алгебра",
    text: "Таңдау (selection) амалының нәтижесі қандай?",
    options: [
      "бірінші қатынасқа кіретін, бірақ екіншісіне кірмейтін кортеждер жиыны",
      "берілген шартты қанағаттандыратын кортеждер жиыны",
      "берілген шартты қанағаттандырмайтын кортеждер жиыны",
      "екі қатынаста да бар кортеждер жиыны"
    ], correctIndex: null
  },
  {
    id: "doc-db-16", section: "databases", topic: "Деректер модельдері",
    text: "Деректер модельдерінің түрлері",
    options: ["реляциондық", "желілік", "функционалдық", "иерархиялық", "кестелік", "қатынастық"], correctIndex: null,
    selectionType: "multiple"
  },
  {
    id: "doc-db-17", section: "databases", topic: "SQL сұраныстары",
    text: "Сағат саны 60-тан көп және 1-семестрде өтетін сабақтардың санын анықтайтын сұрауды көрсетіңіз.",
    options: [
      "SELECT COUNT(*) FROM UCHPLAN WHERE (HOURS > 60);",
      "SELECT COUNT(*) FROM UCHPLAN WHERE (SEMESTER = 1);",
      "SELECT COUNT(*) FROM UCHPLAN WHERE (HOURS > 60) AND (SEMESTER = 1);",
      "SELECT COUNT(*) FROM UCHPLAN WHERE (HOURS > 60) OR (SEMESTER = 1);"
    ], correctIndex: null
  },
  {
    id: "doc-db-18", section: "databases", topic: "SELECT, INSERT, UPDATE, DELETE",
    text: "Нөмірі 105 болатын «Mirzakhmetov» атты студентті жою сұрауын көрсетіңіз.",
    options: [
      "DROP FROM STUDENTS WHERE Sid=105 AND Sname='Mirzakhmetov';",
      "UPDATE STUDENTS SET Sid=105 WHERE Sname='Mirzakhmetov';",
      "DELETE FROM STUDENTS WHERE Sname='Mirzakhmetov';",
      "DELETE FROM STUDENTS WHERE Sid=105 AND Sname='Mirzakhmetov';"
    ], correctIndex: null
  },
  {
    id: "doc-db-19", section: "databases", topic: "Реляциялық алгебра",
    text: "Реляциялық алгебрада деректер қорының атрибутын көшіруге арналған амал қайсы?",
    options: ["проекция", "Декарт көбейтіндісі", "бөлу", "JOIN"], correctIndex: null
  },
  {
    id: "doc-db-20", section: "databases", topic: "SQL сұраныстары",
    text: "Жетекшісі жоқ жұмысшыларды шығаратын сұрауды көрсетіңіз.",
    options: [
      "SELECT Fname, Lname FROM EMPLOYEE WHERE Super_ssn IS NULL;",
      "SELECT Fname, Lname FROM EMPLOYEE GROUP BY Super_ssn;",
      "SELECT * FROM EMPLOYEE WHERE Super_ssn IS NOT NULL;",
      "SELECT Fname, Lname FROM EMPLOYEE WHERE Super_ssn IS NOT NULL;"
    ], correctIndex: null
  }
];

const QADAM_ANSWER_KEY = {
  "doc-alg-01": 2, "doc-alg-02": 0, "doc-alg-03": 2, "doc-alg-04": 1, "doc-alg-05": 3,
  "doc-alg-06": 1, "doc-alg-07": 2, "doc-alg-08": 0, "doc-alg-09": 1, "doc-alg-10": 3,
  "doc-alg-11": 0, "doc-alg-12": 2, "doc-alg-13": 1, "doc-alg-14": 2, "doc-alg-15": 3,
  "doc-alg-16": 2, "doc-alg-17": 1, "doc-alg-18": 0, "doc-alg-19": 3, "doc-alg-20": 2,
  "doc-alg-21": 1, "doc-alg-22": 0, "doc-alg-23": 2, "doc-alg-24": 3, "doc-alg-25": 1,
  "doc-alg-26": 3, "doc-alg-27": 1, "doc-alg-28": 0, "doc-alg-29": 2, "doc-alg-30": 3,
  "doc-db-01": 1, "doc-db-02": 2, "doc-db-03": 3, "doc-db-04": [2, 3], "doc-db-05": [1, 2, 5, 7],
  "doc-db-06": 1, "doc-db-07": 0, "doc-db-08": 3, "doc-db-09": 0, "doc-db-10": 2,
  "doc-db-11": 1, "doc-db-12": 3, "doc-db-13": 1, "doc-db-14": 1, "doc-db-15": 1,
  "doc-db-16": [0, 1, 3, 5], "doc-db-17": 2, "doc-db-18": 3, "doc-db-19": 0, "doc-db-20": 0
};

window.QADAM_SEED_QUESTIONS.forEach(question => {
  question.correctIndex = QADAM_ANSWER_KEY[question.id];
});
