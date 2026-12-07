(function () {
  "use strict";

  const DATA = window.TOEIC_DATA;
  const ROADMAP = window.STUDY_ROADMAP;
  const META_KEY = "toeic_p5_mastery_profiles_v1";
  const PROFILE_KEY_PREFIX = "toeic_p5_mastery_v1:";
  const CUSTOM_TESTS_KEY = "toeic_custom_tests_v1";
  const CUSTOM_TESTS_URL = "./data/custom-tests.json";
  const ROADMAP_VOCABULARY_LESSON_ID = "roadmap-vocabulary";
  const STAGE_SECONDS = [15 * 60, 35 * 60, 10 * 60];
  const PDFJS_VERSION = "3.11.174";
  let pdfJsPromise = null;
  const EXAM_PARTS = [
    { id: 1, title: "Mô tả tranh", section: "Listening" },
    { id: 2, title: "Hỏi - Đáp", section: "Listening" },
    { id: 3, title: "Hội thoại", section: "Listening" },
    { id: 4, title: "Bài nói ngắn", section: "Listening" },
    { id: 5, title: "Điền vào câu", section: "Reading" },
    { id: 6, title: "Điền đoạn văn", section: "Reading" },
    { id: 7, title: "Đọc hiểu", section: "Reading" }
  ];
  let bundledExamTests = [];
  let localExamTests = [];
  let creatorQuestionCount = 1;
  const creatorObjectUrls = { image: "", audio: "" };
  let examTestsLoaded = false;
  const TOPIC_NAMES = Object.fromEntries(DATA.topics);
  const QUESTIONS = DATA.sets.flatMap(function (set) { return set.questions; });
  const QUESTION_NUMBERS = new Map(QUESTIONS.map(function (question, index) { return [question.id, index + 101]; }));
  const QUESTION_BY_ID = new Map(QUESTIONS.map(function (question) { return [question.id, question]; }));
  function roadmapWordId(word) {
    const slug = word.toLocaleLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return "roadmap-vocab-" + slug;
  }
  const roadmapVocabularyByWord = new Map();
  ROADMAP.forEach(function (day) {
    day.vocabularies.forEach(function (word) {
      const key = word.word.toLocaleLowerCase();
      if (!roadmapVocabularyByWord.has(key)) roadmapVocabularyByWord.set(key, word);
    });
  });
  const ROADMAP_VOCABULARY_IDS = new Set(Array.from(roadmapVocabularyByWord.values()).map(function (word) {
    return roadmapWordId(word.word);
  }));
  DATA.lessons.push({
    id: ROADMAP_VOCABULARY_LESSON_ID,
    title: "Lộ trình 28 ngày",
    words: Array.from(roadmapVocabularyByWord.values()).map(function (word) {
      return [word.word, word.pos, word.ipa, "", word.meaning, word.example, roadmapWordId(word.word)];
    })
  });
  const WORDS = DATA.lessons.flatMap(function (lesson) {
    return lesson.words.map(function (word, index) {
      return { id: word[6] || lesson.id + "-" + index, lessonId: lesson.id, word: word[0], pos: word[1], ipa: word[2], phonetic: word[3], meaning: word[4], note: word[5] };
    });
  });
  const WORD_BY_ID = new Map(WORDS.map(function (word) { return [word.id, word]; }));
  const memoryStorage = new Map();
  const state = {
    profiles: [
      { id: "duy_tri", name: "Duy Trị" },
      { id: "ban_hoc", name: "Bạn học cùng" }
    ],
    currentProfile: "duy_tri",
    mastered: [],
    answers: {},
    translations: {},
    mistakes: [],
    completedDays: [],
    roadmapAnswers: {},
    savedRoadmapVocabularies: [],
    activeTab: "roadmap",
    activeRoadmapDay: 1,
    roadmapQuestionIndex: 0,
    activeLesson: DATA.lessons[0].id,
    activeSet: DATA.sets[0].id,
    activeExamId: "",
    activeExamPart: "all",
    examAnswers: {},
    examSubmitted: {},
    grammarFilter: "all",
    grammarQuery: "",
    vocabQuery: "",
    openHints: new Set(),
    openSamples: new Set(),
    timerStage: 0,
    timerRemaining: STAGE_SECONDS[0],
    timerId: null,
    saveTimer: null
  };

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function profileStorageKey(profileId) {
    return PROFILE_KEY_PREFIX + profileId;
  }

  function storageGet(key) {
    try {
      const value = window.localStorage.getItem(key);
      if (value !== null) memoryStorage.set(key, value);
      return value;
    } catch (error) {
      return memoryStorage.has(key) ? memoryStorage.get(key) : null;
    }
  }

  function storageSet(key, value) {
    memoryStorage.set(key, value);
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch (error) {
      showStorageWarning();
      return false;
    }
  }

  function showStorageWarning() {
    const notice = document.getElementById("storage-notice");
    notice.hidden = false;
    notice.textContent = "Trình duyệt đang chặn localStorage. Tiến độ chỉ còn trong phiên này; hãy dùng Xuất sao lưu JSON trước khi đóng trang.";
  }

  function hideStorageWarning() {
    const notice = document.getElementById("storage-notice");
    notice.hidden = true;
    notice.textContent = "";
  }

  function defaultProgress() {
    return { mastered: [], answers: {}, translations: {}, mistakes: [], completedDays: [], roadmapAnswers: {}, savedRoadmapVocabularies: [] };
  }

  function normalizeProgress(value) {
    const result = defaultProgress();
    if (!value || typeof value !== "object" || Array.isArray(value)) return result;
    result.mastered = Array.isArray(value.mastered)
      ? value.mastered.filter(function (id) { return WORD_BY_ID.has(id); })
      : [];
    result.answers = {};
    if (value.answers && typeof value.answers === "object" && !Array.isArray(value.answers)) {
      Object.keys(value.answers).forEach(function (id) {
        const answer = value.answers[id];
        if (QUESTION_BY_ID.has(id) && Number.isInteger(answer) && answer >= 0 && answer < 4) result.answers[id] = answer;
      });
    }
    result.translations = {};
    if (value.translations && typeof value.translations === "object" && !Array.isArray(value.translations)) {
      Object.keys(value.translations).forEach(function (id) {
        if (QUESTION_BY_ID.has(id) && typeof value.translations[id] === "string") result.translations[id] = value.translations[id].slice(0, 4000);
      });
    }
    result.mistakes = Array.isArray(value.mistakes)
      ? Array.from(new Set(value.mistakes.filter(function (id) { return QUESTION_BY_ID.has(id); })))
      : [];
    result.savedRoadmapVocabularies = Array.isArray(value.savedRoadmapVocabularies)
      ? Array.from(new Set(value.savedRoadmapVocabularies.filter(function (id) { return ROADMAP_VOCABULARY_IDS.has(id); })))
      : [];
    result.completedDays = Array.isArray(value.completedDays)
      ? Array.from(new Set(value.completedDays.filter(function (day) { return Number.isInteger(day) && day >= 1 && day <= ROADMAP.length; }))).sort(function (a, b) { return a - b; })
      : [];
    result.roadmapAnswers = {};
    if (value.roadmapAnswers && typeof value.roadmapAnswers === "object" && !Array.isArray(value.roadmapAnswers)) {
      Object.keys(value.roadmapAnswers).forEach(function (key) {
        const match = key.match(/^(\d{1,2})_(\d)$/);
        const day = match ? Number(match[1]) : 0;
        const questionIndex = match ? Number(match[2]) : -1;
        const answer = value.roadmapAnswers[key];
        const studyDay = ROADMAP.find(function (item) { return item.day === day; });
        if (studyDay && questionIndex >= 0 && questionIndex < studyDay.questions.length
            && Number.isInteger(answer) && answer >= 0 && answer < 4) {
          result.roadmapAnswers[key] = answer;
        }
      });
    }
    return result;
  }

  function setProgress(progress) {
    state.mastered = progress.mastered;
    state.answers = progress.answers;
    state.translations = progress.translations;
    state.mistakes = progress.mistakes;
    state.completedDays = progress.completedDays;
    state.roadmapAnswers = progress.roadmapAnswers;
    state.savedRoadmapVocabularies = progress.savedRoadmapVocabularies;
  }

  function getProgress() {
    return {
      mastered: state.mastered.slice(),
      answers: Object.assign({}, state.answers),
      translations: Object.assign({}, state.translations),
      mistakes: state.mistakes.slice(),
      completedDays: state.completedDays.slice(),
      roadmapAnswers: Object.assign({}, state.roadmapAnswers),
      savedRoadmapVocabularies: state.savedRoadmapVocabularies.slice()
    };
  }

  function roadmapAnswerKey(day, questionIndex) {
    return day + "_" + questionIndex;
  }

  function isRoadmapQuestionAnswered(day, questionIndex) {
    return Object.prototype.hasOwnProperty.call(state.roadmapAnswers, roadmapAnswerKey(day, questionIndex));
  }

  function firstUnansweredRoadmapQuestion(day) {
    const studyDay = ROADMAP.find(function (item) { return item.day === day; });
    if (!studyDay) return 0;
    const index = studyDay.questions.findIndex(function (_, questionIndex) {
      return !isRoadmapQuestionAnswered(day, questionIndex);
    });
    return index < 0 ? studyDay.questions.length - 1 : index;
  }

  function selectNextIncompleteRoadmapDay() {
    const nextDay = ROADMAP.find(function (item) { return !state.completedDays.includes(item.day); });
    state.activeRoadmapDay = nextDay ? nextDay.day : ROADMAP[ROADMAP.length - 1].day;
    state.roadmapQuestionIndex = firstUnansweredRoadmapQuestion(state.activeRoadmapDay);
  }

  function loadProfiles() {
    const raw = storageGet(META_KEY);
    if (raw) {
      try {
        const meta = JSON.parse(raw);
        if (Array.isArray(meta.profiles) && meta.profiles.length) {
          const validProfiles = meta.profiles.filter(function (profile) {
            return profile && typeof profile.id === "string" && /^[a-zA-Z0-9_-]{1,60}$/.test(profile.id)
              && typeof profile.name === "string" && profile.name.trim().length > 0;
          }).map(function (profile) {
            return { id: profile.id, name: profile.name.trim().slice(0, 40) };
          });
          if (validProfiles.length) state.profiles = validProfiles;
        }
        if (state.profiles.some(function (profile) { return profile.id === meta.currentProfile; })) {
          state.currentProfile = meta.currentProfile;
        }
      } catch (error) {
        toast("Không đọc được danh sách hồ sơ đã lưu; đang dùng hồ sơ mặc định.", "warn");
      }
    }
    renderProfileSelect();
  }

  function saveProfiles() {
    storageSet(META_KEY, JSON.stringify({ profiles: state.profiles, currentProfile: state.currentProfile }));
  }

  function loadProgress() {
    const raw = storageGet(profileStorageKey(state.currentProfile));
    if (!raw) {
      setProgress(defaultProgress());
      selectNextIncompleteRoadmapDay();
      return;
    }
    try {
      setProgress(normalizeProgress(JSON.parse(raw)));
    } catch (error) {
      setProgress(defaultProgress());
      toast("Dữ liệu tiến độ của hồ sơ này không hợp lệ; đã mở trạng thái trống.", "warn");
    }
    selectNextIncompleteRoadmapDay();
  }

  function saveProgress() {
    const saved = storageSet(profileStorageKey(state.currentProfile), JSON.stringify(getProgress()));
    if (saved) hideStorageWarning();
    renderStats();
  }

  function persistProgressSoon() {
    window.clearTimeout(state.saveTimer);
    state.saveTimer = window.setTimeout(saveProgress, 180);
  }

  function toast(message, type) {
    const element = document.getElementById("toast");
    element.textContent = message;
    element.classList.toggle("is-warning", type === "warn");
    element.classList.add("is-visible");
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(function () { element.classList.remove("is-visible"); }, 2400);
  }

  function switchTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll(".tab-button").forEach(function (button) {
      const active = button.dataset.tab === tab;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", String(active));
      button.tabIndex = active ? 0 : -1;
    });
    document.querySelectorAll(".tab-panel").forEach(function (panel) {
      panel.hidden = panel.id !== "panel-" + tab;
    });
    if (tab === "analytics") renderAnalyticsSafely();
    if (tab === "exam") renderExam();
  }

  function renderProfileSelect() {
    const select = document.getElementById("profile-select");
    select.innerHTML = state.profiles.map(function (profile) {
      return '<option value="' + escapeHtml(profile.id) + '">' + escapeHtml(profile.name) + "</option>";
    }).join("");
    select.value = state.currentProfile;
  }

  function createProfile(name) {
    const safeName = name.trim().slice(0, 40);
    if (!safeName) return;
    const id = "learner_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    state.profiles.push({ id: id, name: safeName });
    state.currentProfile = id;
    setProgress(defaultProgress());
    storageSet(profileStorageKey(id), JSON.stringify(getProgress()));
    saveProfiles();
    renderProfileSelect();
    renderAll();
    toast("Đã tạo hồ sơ " + safeName + ".", "ok");
  }

  function switchProfile(id) {
    if (!state.profiles.some(function (profile) { return profile.id === id; })) return;
    window.clearTimeout(state.saveTimer);
    saveProgress();
    state.currentProfile = id;
    saveProfiles();
    loadProgress();
    renderAll();
    const profile = state.profiles.find(function (item) { return item.id === id; });
    toast("Đang học với hồ sơ " + profile.name + ".");
  }

  function renderStats() {
    document.getElementById("stat-mastered").textContent = state.mastered.length;
    document.getElementById("stat-answered").textContent = Object.keys(state.answers).length;
    document.getElementById("stat-mistakes").textContent = state.mistakes.length;
    document.getElementById("mistake-count").textContent = state.mistakes.length;
    document.getElementById("mistake-total").textContent = state.mistakes.length;
  }

  function renderRoadmap() {
    const completedCount = state.completedDays.length;
    const percent = Math.round((completedCount / ROADMAP.length) * 100);
    document.getElementById("roadmap-progress-copy").textContent =
      "Đã hoàn thành: " + completedCount + "/" + ROADMAP.length + " ngày · " + percent + "%";
    document.getElementById("roadmap-progress-track").setAttribute("aria-valuenow", String(percent));
    document.getElementById("roadmap-progress-fill").style.transform = "scaleX(" + (percent / 100) + ")";

    const currentDay = ROADMAP.find(function (day) { return !state.completedDays.includes(day.day); });
    const weekInfo = [
      { title: "Tuần 1 · Làm chủ Danh từ (N)", focus: "Đuôi từ, vị trí sau mạo từ và tính từ sở hữu, chủ ngữ đầu câu." },
      { title: "Tuần 2 · Làm chủ Tính từ (Adj)", focus: "Đuôi -ful, -able, -ive, -al, -ed, -ing và cụm tính từ + danh từ." },
      { title: "Tuần 3 · Làm chủ Trạng từ (Adv)", focus: "Đuôi -ly, vị trí bổ nghĩa cho động từ, tính từ, câu bị động và so sánh." },
      { title: "Tuần 4 · Gỡ bẫy và luyện tổng hợp", focus: "Bẫy very/extremely, other, danh từ chỉ người/vật và câu hỏi tổng hợp." }
    ];
    document.getElementById("roadmap-weeks").innerHTML = weekInfo.map(function (week, weekIndex) {
      const start = weekIndex * 7 + 1;
      const end = start + 6;
      const days = ROADMAP.filter(function (day) { return day.day >= start && day.day <= end; });
      return '<section class="roadmap-week"><div class="roadmap-week-heading"><h3>' + escapeHtml(week.title)
        + '</h3><p>' + escapeHtml(week.focus) + '</p></div><div class="roadmap-day-grid">'
        + days.map(function (day) {
          const complete = state.completedDays.includes(day.day);
          const isCurrent = currentDay && currentDay.day === day.day;
          const selected = state.activeRoadmapDay === day.day;
          const status = complete ? "✓ Đã xong" : (isCurrent ? "Đang học" : "Chưa học");
          const className = "roadmap-day" + (complete ? " is-complete" : "")
            + (isCurrent ? " is-current" : "") + (selected ? " is-selected" : "");
          return '<button class="' + className + '" type="button" data-action="roadmap-day" data-day="'
            + day.day + '" aria-pressed="' + selected + '"' + (isCurrent ? ' aria-current="step"' : "") + '><span class="roadmap-day-number">'
            + "Ngày " + day.day + '</span><span class="roadmap-day-status">' + status + "</span></button>";
        }).join("") + "</div></section>";
    }).join("");

    renderRoadmapLesson();
  }

  function renderRoadmapVocabulary(day) {
    return day.vocabularies.map(function (word) {
      const id = roadmapWordId(word.word);
      const saved = state.savedRoadmapVocabularies.includes(id);
      return '<article class="roadmap-vocabulary-card"><div class="roadmap-vocabulary-top"><h4>'
        + escapeHtml(word.word) + '</h4><span class="word-pos">' + escapeHtml(word.pos) + '</span></div><p class="roadmap-vocabulary-ipa">'
        + escapeHtml(word.ipa) + '</p><p class="roadmap-vocabulary-meaning">' + escapeHtml(word.meaning)
        + '</p><p class="roadmap-vocabulary-example"><span>Cụm từ mẫu</span>' + escapeHtml(word.example)
        + '</p><div class="roadmap-vocabulary-actions"><button class="small-button" type="button" data-action="speak" data-text="'
        + escapeHtml(word.word) + '" data-rate="1" aria-label="Nghe phát âm ' + escapeHtml(word.word) + '">🔊 Nghe</button>'
        + '<button class="small-button roadmap-vocabulary-save' + (saved ? " is-saved" : "")
        + '" type="button" data-action="roadmap-vocabulary" data-word="' + escapeHtml(id)
        + '" aria-pressed="' + saved + '">' + (saved ? "✓ Đã lưu · Bỏ lưu" : "＋ Lưu vào Kho từ vựng chung")
        + "</button></div></article>";
    }).join("");
  }

  function renderRoadmapLesson() {
    const day = ROADMAP.find(function (item) { return item.day === state.activeRoadmapDay; }) || ROADMAP[0];
    const completed = state.completedDays.includes(day.day);
    const allAnswered = day.questions.every(function (_, questionIndex) {
      return isRoadmapQuestionAnswered(day.day, questionIndex);
    });
    const questionIndex = Math.max(0, Math.min(state.roadmapQuestionIndex, day.questions.length - 1));
    const question = day.questions[questionIndex];
    const answerKey = roadmapAnswerKey(day.day, questionIndex);
    const chosen = state.roadmapAnswers[answerKey];
    const answered = Number.isInteger(chosen);
    const options = question.options.map(function (option, optionIndex) {
      let className = "option-button";
      if (answered && optionIndex === question.answer) className += " is-correct";
      else if (answered && optionIndex === chosen) className += " is-wrong";
      return '<button class="' + className + '" type="button" data-action="roadmap-answer" data-day="' + day.day
        + '" data-question="' + questionIndex + '" data-option="' + optionIndex + '"' + (answered ? " disabled" : "")
        + '><span class="option-letter">' + "ABCD"[optionIndex] + "</span><span>" + escapeHtml(option) + "</span></button>";
    }).join("");
    const feedback = answered
      ? '<div class="roadmap-feedback' + (chosen === question.answer ? " is-correct" : " is-wrong") + '" role="status"><strong>'
        + (chosen === question.answer ? "✓ Chính xác" : "Đáp án đúng: " + "ABCD"[question.answer] + " · " + escapeHtml(question.options[question.answer]))
        + '</strong><p>' + escapeHtml(question.explanation) + '</p><p><b>Mẹo nhìn đuôi:</b> ' + escapeHtml(question.tip) + "</p></div>"
      : "";
    const canComplete = allAnswered;
    const completionButton = '<button class="primary-button roadmap-complete-button" type="button" data-action="roadmap-complete" data-day="'
      + day.day + '"' + (canComplete && !completed ? "" : " disabled") + '>'
      + (completed ? "Đã hoàn thành bài học hôm nay ✓" : "Hoàn thành bài học hôm nay ✅") + "</button>";
    const restartButton = '<button class="quiet-button roadmap-restart-button" type="button" data-action="roadmap-restart" data-day="'
      + day.day + '">' + (completed || allAnswered ? "Làm lại bài này" : "Học lại từ đầu") + "</button>";
    const completionHint = completed
      ? '<p class="roadmap-completion-note">Bài này đã được lưu hoàn thành. Nếu muốn luyện lại, hãy chọn “Làm lại bài này”.</p>'
      : (canComplete ? '<p class="roadmap-completion-note">Bạn đã trả lời đủ 5 câu. Hoàn thành để lưu tiến độ và chuyển sang ngày tiếp theo.</p>'
        : '<p class="roadmap-completion-note">Trả lời đủ 5 câu để mở khóa nút hoàn thành bài học.</p>');
    const previousDisabled = questionIndex === 0;
    const nextDisabled = !answered || questionIndex === day.questions.length - 1;

    document.getElementById("roadmap-lesson").innerHTML =
      '<div class="roadmap-lesson-heading"><div><p class="eyebrow">Bài học ' + day.day + " / " + ROADMAP.length + '</p><h2>'
      + escapeHtml(day.title) + '</h2></div><span class="roadmap-session-count">'
      + day.questions.filter(function (_, index) {
        return isRoadmapQuestionAnswered(day.day, index);
      }).length + "/5 câu đã làm</span></div><section class=\"roadmap-rule\" aria-labelledby=\"roadmap-rule-title\"><h3 id=\"roadmap-rule-title\">Phần 1 · Lý thuyết trọng tâm</h3><p>"
      + escapeHtml(day.ruleSummary) + '</p></section><section class="roadmap-vocabulary-section" aria-labelledby="roadmap-vocabulary-title"><div class="roadmap-vocabulary-heading"><h3 id="roadmap-vocabulary-title">Phần 2 · Kho từ vựng hôm nay</h3><p>Nghe phát âm, đọc cụm mẫu và lưu từ cần ôn vào kho chung của hồ sơ này.</p></div><div class="roadmap-vocabulary-grid">'
      + renderRoadmapVocabulary(day) + '</div></section><section class="roadmap-practice-section" aria-labelledby="roadmap-practice-title"><h3 id="roadmap-practice-title">Phần 3 · Luyện thi thực hành (5 câu)</h3><article class="roadmap-question-card"><div class="roadmap-question-top"><span>Câu '
      + (questionIndex + 1) + " / " + day.questions.length + '</span><span>Chọn đáp án phù hợp nhất</span></div><p class="question-prompt">'
      + escapeHtml(question.prompt) + '</p><div class="options-list">' + options + "</div>" + feedback
      + '</article><div class="roadmap-question-navigation"><button class="quiet-button" type="button" data-action="roadmap-previous" data-day="'
      + day.day + '"' + (previousDisabled ? " disabled" : "") + '>← Câu trước</button><button class="primary-button" type="button" data-action="roadmap-next" data-day="'
      + day.day + '"' + (nextDisabled ? " disabled" : "") + '>Câu tiếp theo →</button></div></section><div class="roadmap-completion">'
      + completionHint + '<div class="roadmap-completion-actions">' + completionButton + restartButton + "</div></div>";
  }

  function isExamTest(test) {
    return !!(test && typeof test.id === "string" && typeof test.title === "string" && test.parts
      && typeof test.parts === "object" && !Array.isArray(test.parts));
  }

  function normalizeImportedExam(test, index, existingTests, importedTests) {
    if (!test || typeof test !== "object" || Array.isArray(test)) {
      throw new Error("Mỗi đề trong file JSON phải là một đối tượng dữ liệu.");
    }
    const title = typeof test.testName === "string" ? test.testName.trim()
      : (typeof test.title === "string" ? test.title.trim() : "");
    if (!title || title.length > 100) throw new Error("Tên đề trong file JSON phải có từ 1 đến 100 ký tự.");
    if (!test.parts || typeof test.parts !== "object" || Array.isArray(test.parts)) {
      throw new Error('Đề "' + title + '" thiếu đối tượng parts hợp lệ.');
    }

    const parts = {};
    Object.keys(test.parts).forEach(function (partKey) {
      const match = partKey.match(/^(?:part)?([1-7])$/i);
      if (!match) throw new Error('Đề "' + title + '" có phần thi không hợp lệ: ' + partKey + ".");
      const partNumber = match[1];
      if (Object.prototype.hasOwnProperty.call(parts, partNumber)) {
        throw new Error('Đề "' + title + '" khai báo Part ' + partNumber + " nhiều hơn một lần.");
      }
      const items = test.parts[partKey];
      if (!Array.isArray(items)) throw new Error('Danh sách câu hỏi Part ' + partNumber + ' của đề "' + title + '" không hợp lệ.');
      parts[partNumber] = items;
      items.forEach(function (item, itemIndex) {
        if (!item || typeof item !== "object" || Array.isArray(item) || !Array.isArray(item.questions) || !item.questions.length) {
          throw new Error('Nhóm câu ' + (itemIndex + 1) + ' của Part ' + partNumber + ' trong đề "' + title + '" không hợp lệ.');
        }
        item.questions.forEach(function (question, questionIndex) {
          if (!question || typeof question !== "object" || Array.isArray(question)
              || typeof question.prompt !== "string" || !question.prompt.trim()
              || !Array.isArray(question.options) || question.options.length !== 4
              || question.options.some(function (option) { return typeof option !== "string" || !option.trim(); })
              || getCorrectExamOption(question.answer) < 0) {
            throw new Error('Câu ' + (questionIndex + 1) + ' trong nhóm ' + (itemIndex + 1)
              + ', Part ' + partNumber + ' của đề "' + title + '" cần nội dung, đủ 4 lựa chọn và đáp án A–D.');
          }
        });
      });
    });
    if (!Object.keys(parts).length || !Object.keys(parts).some(function (partNumber) { return parts[partNumber].length; })) {
      throw new Error('Đề "' + title + '" chưa có nhóm câu hỏi nào.');
    }

    const normalized = JSON.parse(JSON.stringify(test));
    normalized.title = title;
    normalized.parts = parts;
    const titleKey = title.toLocaleLowerCase();
    const matchingTest = existingTests.concat(importedTests).find(function (item) {
      return item.title.toLocaleLowerCase() === titleKey;
    });
    const suppliedId = typeof test.id === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(test.id)
      ? test.id : getTestIdFromTitle(title) + (index ? "-" + (index + 1) : "");
    let id = matchingTest ? matchingTest.id : suppliedId;
    const baseId = id;
    let suffix = 2;
    while (existingTests.concat(importedTests).some(function (item) {
      return item.id === id && item.title.toLocaleLowerCase() !== titleKey;
    })) {
      id = baseId + "-" + suffix;
      suffix += 1;
    }
    normalized.id = id;
    return normalized;
  }

  function normalizeImportedExamPayload(payload) {
    const source = Array.isArray(payload) ? payload : (payload && Array.isArray(payload.tests) ? payload.tests : [payload]);
    if (!source.length) throw new Error("File JSON không có đề thi nào.");
    const existingTests = getExamTests();
    const importedTests = [];
    source.forEach(function (test, index) {
      importedTests.push(normalizeImportedExam(test, index, existingTests, importedTests));
    });
    const importedTitles = new Set();
    importedTests.forEach(function (test) {
      const key = test.title.toLocaleLowerCase();
      if (importedTitles.has(key)) throw new Error('File JSON có nhiều đề cùng tên "' + test.title + '".');
      importedTitles.add(key);
    });
    return importedTests;
  }

  function readFileAsText(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function () {
        resolve(typeof reader.result === "string" ? reader.result : "");
      };
      reader.onerror = function () {
        reject(new Error("Không đọc được tệp " + file.name + "."));
      };
      reader.readAsText(file);
    });
  }

  async function importCreatorJsonFile(file) {
    if (!file) return;
    try {
      if (!/\.json$/i.test(file.name)) throw new Error("Hãy chọn tệp có phần mở rộng .json.");
      const payload = JSON.parse(await readFileAsText(file));
      const importedTests = normalizeImportedExamPayload(payload);
      const nextTests = localExamTests.slice();
      importedTests.forEach(function (test) {
        const index = nextTests.findIndex(function (existing) {
          return existing.id === test.id || existing.title.toLocaleLowerCase() === test.title.toLocaleLowerCase();
        });
        if (index >= 0) nextTests[index] = test;
        else nextTests.push(test);
      });
      try {
        window.localStorage.setItem(CUSTOM_TESTS_KEY, JSON.stringify(nextTests));
      } catch (error) {
        throw new Error("Không lưu được đề vào localStorage (có thể đã hết dung lượng). Hãy giảm dung lượng file JSON rồi thử lại.");
      }
      localExamTests = nextTests;
      state.activeExamId = importedTests[0].id;
      setCreatorStatus("Đã nạp " + importedTests.length + " đề từ file JSON vào máy.", "success");
      switchTab("exam");
      toast("Đã nạp " + importedTests.length + " đề. Đề mới đã mở trong tab Luyện đề.", "ok");
    } catch (error) {
      setCreatorStatus("Không thể nhập file JSON: " + error.message, "error");
      toast("Không thể nhập file JSON: " + error.message, "warn");
    }
  }

  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (pdfJsPromise) return pdfJsPromise;
    pdfJsPromise = new Promise(function (resolve, reject) {
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/" + PDFJS_VERSION + "/pdf.min.js";
      script.async = true;
      script.onload = function () {
        if (!window.pdfjsLib) {
          reject(new Error("Thư viện pdf.js đã tải nhưng không khởi tạo được."));
          return;
        }
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/"
          + PDFJS_VERSION + "/pdf.worker.min.js";
        resolve(window.pdfjsLib);
      };
      script.onerror = function () {
        reject(new Error("Không tải được pdf.js từ CDN. Kiểm tra kết nối mạng rồi thử lại."));
      };
      document.head.appendChild(script);
    }).catch(function (error) {
      pdfJsPromise = null;
      throw error;
    });
    return pdfJsPromise;
  }

  async function extractPdfText(file) {
    const pdfjs = await loadPdfJs();
    const documentData = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    const pages = [];
    for (let pageNumber = 1; pageNumber <= documentData.numPages; pageNumber += 1) {
      const page = await documentData.getPage(pageNumber);
      const content = await page.getTextContent();
      const pageText = content.items.map(function (item) {
        return typeof item.str === "string" ? item.str + (item.hasEOL ? "\n" : " ") : "";
      }).join("").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
      if (pageText) pages.push(pageText);
    }
    return { pageCount: documentData.numPages, text: pages.join("\n\n") };
  }

  async function importCreatorPdfFile(file) {
    if (!file) return;
    try {
      if (!/\.pdf$/i.test(file.name)) throw new Error("Hãy chọn tệp có phần mở rộng .pdf.");
      setCreatorStatus("Đang đọc văn bản trong PDF…", "");
      const result = await extractPdfText(file);
      if (!result.text) throw new Error("Không tìm thấy văn bản có thể chọn. Tệp có thể là bản quét; cần OCR trước khi nhập.");
      document.getElementById("creator-bulk-text").value = result.text;
      setCreatorStatus("Đã trích xuất văn bản từ " + result.pageCount + " trang. Hãy rà soát nội dung; đề chưa được lưu.", "success");
    } catch (error) {
      setCreatorStatus("Không thể đọc file PDF: " + error.message, "error");
      toast("Không thể đọc file PDF: " + error.message, "warn");
    }
  }

  function loadLocalExamTests() {
    try {
      const saved = window.localStorage.getItem(CUSTOM_TESTS_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed.filter(isExamTest) : [];
    } catch (error) {
      console.error("Could not read locally saved TOEIC tests:", error);
      return [];
    }
  }

  function getExamTests() {
    const testsById = new Map();
    bundledExamTests.concat(localExamTests).forEach(function (test) {
      if (isExamTest(test)) testsById.set(test.id, test);
    });
    return Array.from(testsById.values());
  }

  function getExamPartItems(test, partNumber) {
    if (!test || !test.parts) return [];
    const items = test.parts[String(partNumber)] || test.parts["part" + partNumber];
    return Array.isArray(items) ? items : [];
  }

  function getVisibleExamParts() {
    if (state.activeExamPart === "listening") return EXAM_PARTS.filter(function (part) { return part.id <= 4; });
    if (state.activeExamPart === "reading") return EXAM_PARTS.filter(function (part) { return part.id >= 5; });
    if (state.activeExamPart === "all") return EXAM_PARTS;
    return EXAM_PARTS.filter(function (part) { return String(part.id) === state.activeExamPart; });
  }

  function getCorrectExamOption(answer) {
    if (Number.isInteger(answer)) return answer >= 0 && answer < 4 ? answer : -1;
    if (typeof answer === "string") {
      const index = "ABCD".indexOf(answer.trim().toUpperCase());
      return index >= 0 ? index : -1;
    }
    return -1;
  }

  function getExamQuestionKey(test, partNumber, item, itemIndex, question, questionIndex) {
    return [test.id, partNumber, item.id || itemIndex, question.id || questionIndex].join("::");
  }

  function getExamRecords(test, parts) {
    return parts.reduce(function (records, part) {
      getExamPartItems(test, part.id).forEach(function (item, itemIndex) {
        (Array.isArray(item.questions) ? item.questions : []).forEach(function (question, questionIndex) {
          records.push({
            part: part.id,
            item: item,
            itemIndex: itemIndex,
            question: question,
            questionIndex: questionIndex,
            key: getExamQuestionKey(test, part.id, item, itemIndex, question, questionIndex)
          });
        });
      });
      return records;
    }, []);
  }

  function getSafeMediaUrl(value, type) {
    if (typeof value !== "string") return "";
    const url = value.trim();
    const allowed = type === "image"
      ? /^(?:https?:\/\/|\.?\/?assets\/|data:image\/|blob:)/i
      : /^(?:https?:\/\/|\.?\/?assets\/|data:audio\/|blob:)/i;
    return allowed.test(url) ? url : "";
  }

  function getExamImage(item, alt) {
    const source = getSafeMediaUrl(item.imageDataUrl || item.image, "image");
    if (!source) return '<div class="exam-media-placeholder">Chưa có hình ảnh cho câu này.</div>';
    return '<figure class="exam-figure"><img src="' + escapeHtml(source) + '" alt="'
      + escapeHtml(item.imageAlt || alt || "Hình minh họa đề thi") + '"></figure>';
  }

  function renderExamAudio(item, id) {
    const source = getSafeMediaUrl(item.audioDataUrl || item.audio, "audio");
    if (!source) return '<p class="exam-media-placeholder">Đề này chưa có tệp audio.</p>';
    return '<div class="exam-audio-player"><audio id="' + escapeHtml(id) + '" controls preload="metadata" src="'
      + escapeHtml(source) + '">Trình duyệt không hỗ trợ phát audio.</audio><div class="exam-audio-actions">'
      + '<button class="small-button" type="button" data-exam-action="rewind-audio" data-audio-target="'
      + escapeHtml(id) + '" aria-label="Tua audio về trước 5 giây">↶ 5 giây</button>'
      + '<label class="audio-speed-control">Tốc độ <select data-exam-audio-speed data-audio-target="'
      + escapeHtml(id) + '" aria-label="Tốc độ phát audio"><option value="0.8">0.8×</option>'
      + '<option value="1" selected>1.0×</option><option value="1.2">1.2×</option></select></label></div></div>';
  }

  function getExamScopeKey(test) {
    return test.id + "::" + state.activeExamPart;
  }

  function renderExamQuestion(test, partNumber, item, itemIndex, question, questionIndex, submitted) {
    const key = getExamQuestionKey(test, partNumber, item, itemIndex, question, questionIndex);
    const selected = state.examAnswers[key];
    const hasAnswer = Number.isInteger(selected);
    const correctAnswer = getCorrectExamOption(question.answer);
    const options = (Array.isArray(question.options) ? question.options : []).slice(0, 4).map(function (option, optionIndex) {
      let className = "exam-option";
      if (hasAnswer && selected === optionIndex) className += " is-selected";
      if (submitted && optionIndex === correctAnswer) className += " is-correct";
      else if (submitted && hasAnswer && selected === optionIndex) className += " is-wrong";
      return '<button class="' + className + '" type="button" data-exam-action="answer" data-exam-key="'
        + escapeHtml(key) + '" data-option="' + optionIndex + '"' + (submitted ? " disabled" : "")
        + ' aria-pressed="' + (hasAnswer && selected === optionIndex) + '"><span class="option-letter">'
        + "ABCD"[optionIndex] + "</span><span>" + escapeHtml(option) + "</span></button>";
    }).join("");
    let feedback = "";
    if (submitted) {
      const correct = hasAnswer && selected === correctAnswer;
      const answerLabel = correctAnswer >= 0 ? "ABCD"[correctAnswer] + " · " + question.options[correctAnswer] : "Chưa có đáp án hợp lệ";
      feedback = '<div class="exam-feedback' + (correct ? " is-correct" : " is-wrong") + '" role="status"><strong>'
        + (correct ? "✓ Chính xác" : (hasAnswer ? "✕ Chưa chính xác" : "Chưa trả lời"))
        + '</strong><p><b>Đáp án đúng:</b> ' + escapeHtml(answerLabel) + '</p><p>'
        + escapeHtml(question.explanation || "Chưa có lời giải thích cho câu hỏi này.") + "</p></div>";
    }
    return '<article class="exam-question"><div class="exam-question-label"><span>Part ' + partNumber
      + " · Câu " + (questionIndex + 1) + '</span></div><p class="exam-question-prompt">'
      + escapeHtml(question.prompt || "") + '</p><div class="exam-options">' + options + "</div>" + feedback + "</article>";
  }

  function renderExamStimulus(test, part, item, itemIndex, submitted) {
    const title = item.title || ("Bài " + (itemIndex + 1));
    const audioId = "exam-audio-" + [test.id, part.id, item.id || itemIndex].join("-").replace(/[^a-z0-9_-]/gi, "-");
    const questions = (Array.isArray(item.questions) ? item.questions : []).map(function (question, questionIndex) {
      return renderExamQuestion(test, part.id, item, itemIndex, question, questionIndex, submitted);
    }).join("");
    const audio = part.id <= 4 ? renderExamAudio(item, audioId) : "";

    if (part.id === 6 || part.id === 7) {
      const reading = item.passage
        ? '<div class="exam-passage-text">' + escapeHtml(item.passage) + "</div>" : "";
      const image = item.image || item.imageDataUrl
        ? getExamImage(item, title) : "";
      return '<article class="exam-stimulus exam-stimulus-reading"><h3>' + escapeHtml(title)
        + '</h3><div class="exam-reading-layout"><div class="exam-passage-column">'
        + (reading || image ? reading + image : '<div class="exam-media-placeholder">Chưa có nội dung bài đọc.</div>')
        + '</div><div class="exam-question-column">' + questions + "</div></div></article>";
    }

    const image = part.id === 1 ? getExamImage(item, title) : "";
    return '<article class="exam-stimulus"><h3>' + escapeHtml(title) + '</h3>'
      + (image ? '<div class="exam-stimulus-media">' + image + "</div>" : "")
      + (audio ? '<div class="exam-stimulus-audio">' + audio + "</div>" : "")
      + '<div class="exam-question-list">' + questions + "</div></article>";
  }

  function renderExamResults(test, parts, records, submitted) {
    if (!submitted) return "";
    const scores = parts.map(function (part) {
      const partRecords = records.filter(function (record) { return record.part === part.id; });
      const correct = partRecords.filter(function (record) {
        return state.examAnswers[record.key] === getCorrectExamOption(record.question.answer);
      }).length;
      return { part: part, correct: correct, total: partRecords.length };
    }).filter(function (score) { return score.total > 0; });
    const correct = scores.reduce(function (total, score) { return total + score.correct; }, 0);
    const total = scores.reduce(function (sum, score) { return sum + score.total; }, 0);
    return '<section class="exam-results"><div class="exam-results-heading"><div><h2>Kết quả · '
      + correct + "/" + total + " câu đúng</h2><p>" + escapeHtml(test.title) + "</p></div></div><div class=\"exam-score-list\">"
      + scores.map(function (score) {
        return '<span class="exam-score-chip">Part ' + score.part.id + " · " + score.correct + "/" + score.total + "</span>";
      }).join("") + "</div></section>";
  }

  function renderExamPartFilters() {
    const filters = [
      { id: "all", label: "Toàn đề" },
      { id: "listening", label: "Listening · 1–4" },
      { id: "reading", label: "Reading · 5–7" }
    ].concat(EXAM_PARTS.map(function (part) {
      return { id: String(part.id), label: "Part " + part.id };
    }));
    document.getElementById("exam-part-filters").innerHTML = filters.map(function (filter) {
      const selected = state.activeExamPart === filter.id;
      return '<button class="exam-filter' + (selected ? " is-selected" : "") + '" type="button" data-exam-filter="'
        + filter.id + '" aria-pressed="' + selected + '">' + filter.label + "</button>";
    }).join("");
  }

  function renderExam() {
    const select = document.getElementById("exam-test-select");
    if (!select) return;
    const tests = getExamTests();
    if (!tests.some(function (test) { return test.id === state.activeExamId; })) {
      state.activeExamId = tests.length ? tests[0].id : "";
    }
    select.innerHTML = tests.map(function (test) {
      return '<option value="' + escapeHtml(test.id) + '">' + escapeHtml(test.title) + "</option>";
    }).join("");
    select.disabled = tests.length === 0;
    select.value = state.activeExamId;
    renderExamPartFilters();

    const test = tests.find(function (item) { return item.id === state.activeExamId; });
    const content = document.getElementById("exam-content");
    const status = document.getElementById("exam-load-status");
    if (!test) {
      content.innerHTML = '<div class="exam-empty"><h2>' + (examTestsLoaded ? "Chưa có đề thi" : "Đang tải đề thi…")
        + "</h2><p>" + (examTestsLoaded ? "Thêm đề mẫu hoặc tạo đề riêng trong tab “Thêm đề mới”." : "Đang tải dữ liệu đề mẫu.")
        + "</p></div>";
      document.getElementById("exam-results").innerHTML = "";
      if (examTestsLoaded && !status.textContent) status.textContent = "Không tìm thấy bộ đề hợp lệ.";
      return;
    }

    const parts = getVisibleExamParts();
    const records = getExamRecords(test, parts);
    const submitted = !!state.examSubmitted[getExamScopeKey(test)];
    document.getElementById("exam-results").innerHTML = renderExamResults(test, parts, records, submitted);
    content.innerHTML = parts.map(function (part) {
      const items = getExamPartItems(test, part.id);
      if (!items.length) return "";
      return '<section class="exam-part-section" aria-labelledby="exam-part-title-' + part.id + '"><div class="exam-part-heading">'
        + '<span class="exam-section-tag">' + part.section + "</span><h2 id=\"exam-part-title-" + part.id + "\">Part "
        + part.id + " · " + escapeHtml(part.title) + '</h2><span class="exam-item-count">'
        + items.length + (items.length === 1 ? " nhóm câu" : " nhóm câu") + "</span></div>"
        + items.map(function (item, itemIndex) {
          return renderExamStimulus(test, part, item, itemIndex, submitted);
        }).join("") + "</section>";
    }).join("") + (records.length
      ? '<div class="exam-submit-actions"><button class="primary-button" type="button" data-exam-action="submit"'
        + (submitted ? " disabled" : "") + ">" + (submitted ? "Đã chấm điểm" : "Nộp bài · Chấm điểm") + "</button>"
        + '<button class="quiet-button" type="button" data-exam-action="reset">Làm lại phần đang xem</button></div>'
      : '<div class="exam-empty"><h2>Chưa có câu hỏi trong phần này</h2><p>Thêm câu hỏi vào đề hoặc chọn một Part khác.</p></div>');
    if (status.dataset.error !== "true") {
      status.textContent = tests.length + " bộ đề · " + records.length + " câu trong bộ lọc hiện tại.";
    }
  }

  function loadBundledExamTests() {
    if (typeof window.fetch !== "function") {
      examTestsLoaded = true;
      document.getElementById("exam-load-status").textContent = "Cần mở ứng dụng qua máy chủ web để tải docs/data/custom-tests.json.";
      renderExam();
      return;
    }
    window.fetch(CUSTOM_TESTS_URL).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    }).then(function (payload) {
      const tests = Array.isArray(payload) ? payload : payload && payload.tests;
      if (!Array.isArray(tests) || !tests.every(isExamTest)) throw new Error("Dữ liệu đề thi không đúng định dạng.");
      bundledExamTests = tests;
      examTestsLoaded = true;
      const status = document.getElementById("exam-load-status");
      status.dataset.error = "false";
      renderExam();
    }).catch(function (error) {
      examTestsLoaded = true;
      const status = document.getElementById("exam-load-status");
      status.dataset.error = "true";
      status.textContent = "Không tải được docs/data/custom-tests.json (" + error.message + "). Các đề nháp trên máy vẫn có thể dùng.";
      console.error("Could not load custom TOEIC tests:", error);
      renderExam();
    });
  }

  function creatorPartNumber() {
    return Number(document.getElementById("creator-part").value);
  }

  function renderCreatorQuestions() {
    const container = document.getElementById("creator-question-list");
    if (!container) return;
    container.innerHTML = Array.from({ length: creatorQuestionCount }, function (_, index) {
      return '<fieldset class="creator-question-card"><legend>Câu hỏi ' + (index + 1)
        + (creatorQuestionCount > 1 ? ' <button class="creator-remove-question" type="button" data-exam-action="remove-question" data-question-index="'
        + index + '" aria-label="Xóa câu hỏi ' + (index + 1) + '">×</button>' : "")
        + '</legend><label class="field-label" for="creator-prompt-' + index + '">Nội dung câu hỏi'
        + '<textarea id="creator-prompt-' + index + '" class="text-field" rows="2" data-creator-prompt required></textarea></label>'
        + '<div class="creator-answer-grid">' + ["A", "B", "C", "D"].map(function (letter, optionIndex) {
          return '<label class="field-label" for="creator-option-' + index + "-" + optionIndex + '">Đáp án ' + letter
            + '<input id="creator-option-' + index + "-" + optionIndex + '" class="text-field" data-creator-option maxlength="300" required></label>';
        }).join("") + '</div><div class="creator-form-grid"><label class="field-label" for="creator-correct-'
        + index + '">Đáp án đúng<select id="creator-correct-' + index
        + '" class="text-field" data-creator-correct><option value="0">A</option><option value="1">B</option>'
        + '<option value="2">C</option><option value="3">D</option></select></label><label class="field-label" for="creator-explanation-'
        + index + '">Giải thích<textarea id="creator-explanation-' + index
        + '" class="text-field" rows="2" data-creator-explanation required></textarea></label></div></fieldset>';
    }).join("");
    updateCreatorPartUI();
  }

  function updateCreatorPartUI() {
    const part = creatorPartNumber();
    const imageField = document.getElementById("creator-image-field");
    const audioField = document.getElementById("creator-audio-field");
    const passageField = document.getElementById("creator-passage-field");
    const addQuestion = document.getElementById("creator-add-question");
    const bulkToPassage = document.getElementById("creator-bulk-to-passage");
    const help = document.getElementById("creator-question-help");
    imageField.hidden = part !== 1 && part !== 7;
    audioField.hidden = part < 1 || part > 4;
    passageField.hidden = part !== 6 && part !== 7;
    bulkToPassage.disabled = part !== 6 && part !== 7;
    const singleQuestionPart = part === 1 || part === 2 || part === 5;
    addQuestion.hidden = singleQuestionPart || ((part === 3 || part === 4) && creatorQuestionCount >= 3);
    if (part === 3 || part === 4) {
      help.textContent = "Part 3 và 4 gồm đúng 3 câu hỏi cho mỗi hội thoại hoặc bài nói.";
    } else if (part === 6 || part === 7) {
      help.textContent = "Thêm một hoặc nhiều câu hỏi cùng đọc chung đoạn văn hoặc hình ảnh.";
    } else {
      help.textContent = "Mỗi nhóm câu của Part này gồm một câu hỏi, 4 lựa chọn, đáp án và giải thích.";
    }
  }

  function getCreatorFilePath(file, type) {
    if (!file) return "";
    const safeName = file.name.split(/[\\/]/).pop().replace(/[^\w.-]+/g, "_").replace(/^\.+/, "");
    return "./assets/" + (type === "image" ? "images/" : "audio/") + safeName;
  }

  function updateCreatorPreview(type) {
    const input = document.getElementById(type === "image" ? "creator-image" : "creator-audio");
    const output = document.getElementById(type === "image" ? "creator-image-path" : "creator-audio-path");
    const preview = document.getElementById(type === "image" ? "creator-image-preview" : "creator-audio-preview");
    const file = input.files && input.files[0];
    if (creatorObjectUrls[type]) {
      URL.revokeObjectURL(creatorObjectUrls[type]);
      creatorObjectUrls[type] = "";
    }
    preview.replaceChildren();
    if (!file) {
      output.textContent = type === "image" ? "Chưa chọn hình ảnh" : "Chưa chọn audio";
      preview.textContent = type === "image" ? "Bản xem trước hình sẽ hiển thị tại đây." : "Bản xem trước audio sẽ hiển thị tại đây.";
      return;
    }
    creatorObjectUrls[type] = URL.createObjectURL(file);
    output.textContent = getCreatorFilePath(file, type);
    if (type === "image") {
      const image = document.createElement("img");
      image.src = creatorObjectUrls[type];
      image.alt = "Xem trước " + file.name;
      preview.appendChild(image);
    } else {
      const audio = document.createElement("audio");
      audio.controls = true;
      audio.preload = "metadata";
      audio.src = creatorObjectUrls[type];
      preview.appendChild(audio);
    }
  }

  function readFileAsDataUrl(file) {
    if (!file) return Promise.resolve("");
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function () { resolve(typeof reader.result === "string" ? reader.result : ""); };
      reader.onerror = function () { reject(new Error("Không đọc được tệp " + file.name + ".")); };
      reader.readAsDataURL(file);
    });
  }

  function readCreatorQuestions() {
    return Array.from(document.querySelectorAll("[data-creator-prompt]")).map(function (prompt, index) {
      const options = Array.from(document.querySelectorAll("#creator-question-list fieldset:nth-of-type("
        + (index + 1) + ") [data-creator-option]")).map(function (input) { return input.value.trim(); });
      const explanation = document.querySelectorAll("[data-creator-explanation]")[index].value.trim();
      const answer = Number(document.querySelectorAll("[data-creator-correct]")[index].value);
      return {
        id: "q-" + (index + 1),
        prompt: prompt.value.trim(),
        options: options,
        answer: answer,
        explanation: explanation
      };
    });
  }

  function validateCreatorInput() {
    const title = document.getElementById("creator-test-name").value.trim();
    const part = creatorPartNumber();
    const imageFile = document.getElementById("creator-image").files[0] || null;
    const audioFile = document.getElementById("creator-audio").files[0] || null;
    const passage = document.getElementById("creator-passage").value.trim();
    const questions = readCreatorQuestions();
    if (!title) throw new Error("Nhập tên đề thi trước khi lưu.");
    if ([1, 2, 3, 4].includes(part) && !audioFile) throw new Error("Chọn file audio cho Part " + part + ".");
    if (part === 1 && !imageFile) throw new Error("Chọn hình ảnh cho Part 1.");
    if (part === 6 && !passage) throw new Error("Nhập nội dung đoạn văn cho Part 6.");
    if (part === 7 && !passage && !imageFile) throw new Error("Part 7 cần nội dung đoạn văn hoặc hình ảnh.");
    if (!questions.length || questions.some(function (question) {
      return !question.prompt || question.options.length !== 4 || question.options.some(function (option) { return !option; })
        || !question.explanation || question.answer < 0 || question.answer > 3;
    })) throw new Error("Hoàn thiện câu hỏi, đủ 4 đáp án và giải thích cho từng câu.");
    if ((part === 1 || part === 2 || part === 5) && questions.length !== 1) {
      throw new Error("Part " + part + " cần đúng một câu trong mỗi nhóm.");
    }
    if ((part === 3 || part === 4) && questions.length !== 3) {
      throw new Error("Part " + part + " cần đúng 3 câu cho mỗi đoạn audio.");
    }
    return { title: title, part: part, imageFile: imageFile, audioFile: audioFile, passage: passage, questions: questions };
  }

  async function createStimulusFromCreator() {
    const input = validateCreatorInput();
    const imageDataUrl = await readFileAsDataUrl(input.imageFile);
    const audioDataUrl = await readFileAsDataUrl(input.audioFile);
    const imagePath = getCreatorFilePath(input.imageFile, "image");
    const audioPath = getCreatorFilePath(input.audioFile, "audio");
    return {
      title: "Nhóm câu " + (getExamPartItems(findLocalTest(input.title), input.part).length + 1),
      id: "item-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7),
      passage: input.passage,
      image: imagePath,
      imageDataUrl: imageDataUrl,
      imageAlt: input.imageFile ? input.imageFile.name : "",
      audio: audioPath,
      audioDataUrl: audioDataUrl,
      questions: input.questions
    };
  }

  function findLocalTest(title) {
    const normalized = title.trim().toLocaleLowerCase();
    return localExamTests.find(function (test) { return test.title.toLocaleLowerCase() === normalized; }) || null;
  }

  function getTestIdFromTitle(title) {
    const slug = title.toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
    return "custom-" + (slug || "test");
  }

  function addStimulusToTests(tests, title, part, stimulus) {
    const normalized = title.trim().toLocaleLowerCase();
    let test = tests.find(function (item) { return item.title.toLocaleLowerCase() === normalized; });
    if (!test) {
      test = { id: getTestIdFromTitle(title), title: title.trim(), parts: {} };
      for (let partNumber = 1; partNumber <= 7; partNumber++) test.parts[String(partNumber)] = [];
      tests.push(test);
    }
    if (!Array.isArray(test.parts[String(part)])) test.parts[String(part)] = [];
    test.parts[String(part)].push(stimulus);
    return test;
  }

  function setCreatorStatus(message, type) {
    const status = document.getElementById("creator-status");
    status.textContent = message;
    status.classList.toggle("is-error", type === "error");
    status.classList.toggle("is-success", type === "success");
  }

  function copyBulkTextToPassage() {
    const part = creatorPartNumber();
    const text = document.getElementById("creator-bulk-text").value.trim();
    if (part !== 6 && part !== 7) {
      setCreatorStatus("Chọn Part 6 hoặc Part 7 trước khi chép văn bản vào đoạn đọc.", "error");
      return;
    }
    if (!text) {
      setCreatorStatus("Chưa có văn bản để chép. Hãy nhập nội dung hoặc đọc một file PDF trước.", "error");
      return;
    }
    document.getElementById("creator-passage").value = text;
    setCreatorStatus("Đã chép văn bản vào đoạn đọc Part " + part + ". Hoàn thiện câu hỏi rồi lưu đề.", "success");
  }

  function resetCreatorStimulus() {
    document.getElementById("creator-passage").value = "";
    document.getElementById("creator-image").value = "";
    document.getElementById("creator-audio").value = "";
    updateCreatorPreview("image");
    updateCreatorPreview("audio");
    creatorQuestionCount = creatorPartNumber() === 3 || creatorPartNumber() === 4 ? 3 : 1;
    renderCreatorQuestions();
  }

  async function saveCreatorDraft() {
    try {
      const title = document.getElementById("creator-test-name").value.trim();
      const part = creatorPartNumber();
      const stimulus = await createStimulusFromCreator();
      const nextTests = JSON.parse(JSON.stringify(localExamTests));
      const test = addStimulusToTests(nextTests, title, part, stimulus);
      try {
        window.localStorage.setItem(CUSTOM_TESTS_KEY, JSON.stringify(nextTests));
      } catch (error) {
        throw new Error("Không lưu được nháp vào localStorage (có thể đã hết dung lượng). Hãy giảm dung lượng audio/hình hoặc tải JSON để lưu riêng.");
      }
      localExamTests = nextTests;
      state.activeExamId = test.id;
      renderExam();
      setCreatorStatus("Đã lưu nhóm câu vào máy và có thể làm ngay trong tab Luyện đề.", "success");
      resetCreatorStimulus();
    } catch (error) {
      setCreatorStatus(error.message, "error");
      toast(error.message, "warn");
    }
  }

  function stripLocalMediaData(test) {
    const exported = JSON.parse(JSON.stringify(test));
    Object.keys(exported.parts || {}).forEach(function (partNumber) {
      exported.parts[partNumber].forEach(function (item) {
        delete item.imageDataUrl;
        delete item.audioDataUrl;
      });
    });
    return exported;
  }

  function hasCreatorContent() {
    return !!(document.getElementById("creator-image").files.length
      || document.getElementById("creator-audio").files.length
      || document.getElementById("creator-passage").value.trim()
      || Array.from(document.querySelectorAll("[data-creator-prompt]")).some(function (input) { return input.value.trim(); }));
  }

  async function downloadCustomTests() {
    try {
      const exportTests = JSON.parse(JSON.stringify(localExamTests));
      if (hasCreatorContent()) {
        const title = document.getElementById("creator-test-name").value.trim();
        const part = creatorPartNumber();
        const stimulus = await createStimulusFromCreator();
        addStimulusToTests(exportTests, title, part, stimulus);
      }
      if (!exportTests.length) throw new Error("Chưa có đề nháp để xuất. Hãy lưu hoặc nhập ít nhất một nhóm câu.");
      const payload = {
        version: 1,
        tests: exportTests.map(stripLocalMediaData)
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "custom-tests.json";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      setCreatorStatus("Đã tải custom-tests.json. Hãy đặt file vào docs/data/ và tải audio/hình lên đúng đường dẫn assets.", "success");
    } catch (error) {
      setCreatorStatus(error.message, "error");
      toast(error.message, "warn");
    }
  }

  function renderGrammar() {
    const query = state.grammarQuery.trim().toLocaleLowerCase();
    const sections = DATA.grammar.map(function (section) {
      return Object.assign({}, section, {
        rows: section.rows.filter(function (row) {
          return (!query || row.join(" ").toLocaleLowerCase().includes(query))
            && (state.grammarFilter === "all" || section.id === state.grammarFilter);
        })
      });
    }).filter(function (section) { return section.rows.length; });

    const content = document.getElementById("grammar-content");
    if (!sections.length) {
      content.innerHTML = '<div class="empty-state">Không tìm thấy công thức phù hợp. Hãy thử từ khóa khác.</div>';
      return;
    }
    content.innerHTML = sections.map(function (section) {
      return '<section class="grammar-section"><header class="grammar-title"><span class="grammar-letter">' + escapeHtml(section.id)
        + '</span><h3>' + escapeHtml(section.title) + '</h3></header><div class="grammar-rows">'
        + section.rows.map(function (row) {
          return '<div class="grammar-row"><div class="grammar-term">' + escapeHtml(row[0])
            + '</div><div class="grammar-rule">' + escapeHtml(row[1]) + "</div></div>";
        }).join("") + "</div></section>";
    }).join("");
  }

  function getVisibleLessons() {
    return DATA.lessons.filter(function (lesson) {
      return lesson.id !== ROADMAP_VOCABULARY_LESSON_ID || state.savedRoadmapVocabularies.length > 0;
    });
  }

  function getLessonWords(lesson) {
    const words = WORDS.filter(function (word) { return word.lessonId === lesson.id; });
    if (lesson.id !== ROADMAP_VOCABULARY_LESSON_ID) return words;
    return words.filter(function (word) { return state.savedRoadmapVocabularies.includes(word.id); });
  }

  function renderLessonList() {
    const list = document.getElementById("lesson-list");
    const lessons = getVisibleLessons();
    if (!lessons.some(function (lesson) { return lesson.id === state.activeLesson; })) {
      state.activeLesson = lessons[0].id;
    }
    list.innerHTML = lessons.map(function (lesson) {
      const words = getLessonWords(lesson);
      const learned = words.filter(function (word) { return state.mastered.includes(word.id); }).length;
      return '<button class="lesson-button' + (lesson.id === state.activeLesson ? " is-selected" : "")
        + '" type="button" data-action="lesson" data-lesson="' + escapeHtml(lesson.id) + '" aria-pressed="'
        + (lesson.id === state.activeLesson) + '">' + escapeHtml(lesson.title) + "<small>" + learned + "/" + words.length + "</small></button>";
    }).join("");
  }

  function renderVocab() {
    const lessons = getVisibleLessons();
    const lesson = lessons.find(function (item) { return item.id === state.activeLesson; }) || lessons[0];
    state.activeLesson = lesson.id;
    const query = state.vocabQuery.trim().toLocaleLowerCase();
    const lessonWords = getLessonWords(lesson);
    const words = lessonWords.filter(function (word) {
      return !query || [word.word, word.meaning, word.note, word.ipa].join(" ").toLocaleLowerCase().includes(query);
    });
    document.getElementById("lesson-title").textContent = lesson.title;
    document.getElementById("lesson-progress").textContent = lessonWords.filter(function (word) {
      return state.mastered.includes(word.id);
    }).length + " / " + lessonWords.length + " từ đã thuộc";
    const list = document.getElementById("vocab-list");
    if (!words.length) {
      list.innerHTML = '<div class="empty-state">Không có từ phù hợp trong chủ đề này.</div>';
      return;
    }
    list.innerHTML = words.map(function (word) {
      const mastered = state.mastered.includes(word.id);
      return '<article class="vocab-card' + (mastered ? " is-mastered" : "") + '"><div><div class="word-topline"><div><span class="word-name">'
        + escapeHtml(word.word) + '</span><span class="word-pos">' + escapeHtml(word.pos) + "</span></div></div><p class=\"word-meaning\">"
        + escapeHtml(word.meaning) + '</p><div class="word-ipa">' + escapeHtml(word.ipa) + '</div>'
        + (word.phonetic ? '<div class="word-phonetic">Đọc bồi: ' + escapeHtml(word.phonetic) + '</div>' : "")
        + '<div class="word-note">' + (word.lessonId === ROADMAP_VOCABULARY_LESSON_ID ? "Cụm từ mẫu: " : "")
        + escapeHtml(word.note) + '</div></div><div class="word-actions">'
        + '<button class="small-button" type="button" data-action="speak" data-text="' + escapeHtml(word.word) + '" data-rate="1">🔊 Chuẩn 1.0x</button>'
        + '<button class="small-button" type="button" data-action="speak" data-text="' + escapeHtml(word.word) + '" data-rate="0.65">🐢 Chậm 0.65x</button>'
        + '<button class="small-button master-button' + (mastered ? " is-mastered" : "") + '" type="button" data-action="master" data-word="' + escapeHtml(word.id)
        + '" aria-pressed="' + mastered + '">' + (mastered ? "✓ Đã thuộc" : "↻ Cần ôn") + "</button></div></article>";
    }).join("");
  }

  function renderSets() {
    const list = document.getElementById("set-list");
    list.innerHTML = DATA.sets.map(function (set) {
      const answered = set.questions.filter(function (question) { return state.answers[question.id] !== undefined; }).length;
      return '<button class="set-button' + (state.activeSet === set.id ? " is-selected" : "")
        + '" type="button" data-action="set" data-set="' + escapeHtml(set.id) + '" aria-pressed="' + (state.activeSet === set.id)
        + '">' + escapeHtml(set.title) + "<span>" + escapeHtml(set.description) + " · " + answered + "/" + set.questions.length + " câu</span></button>";
    }).join("");
  }

  function questionCard(question, reviewMode) {
    const chosen = state.answers[question.id];
    const answered = chosen !== undefined && !reviewMode;
    const isMistake = state.mistakes.includes(question.id);
    const topic = TOPIC_NAMES[question.topic] || question.topic;
    const options = question.options.map(function (option, index) {
      let className = "option-button";
      if (answered && index === question.answer) className += " is-correct";
      else if (answered && index === chosen) className += " is-wrong";
      return '<button class="' + className + '" type="button" data-action="answer" data-question="' + escapeHtml(question.id)
        + '" data-option="' + index + '" data-review="' + reviewMode + '"' + (answered ? " disabled" : "") + '><span class="option-letter">'
        + "ABCD"[index] + '</span><span>' + escapeHtml(option) + "</span></button>";
    }).join("");
    const hint = state.openHints.has(question.id)
      ? '<div class="hint-box"><strong>Dấu hiệu:</strong> ' + escapeHtml(question.hint) + "</div>" : "";
    const sample = state.openSamples.has(question.id)
      ? '<div class="sample-translation"><strong>Dịch tham khảo:</strong> ' + escapeHtml(question.translation) + "</div>" : "";
    let feedback = "";
    if (answered) {
      const correct = chosen === question.answer;
      feedback = '<div class="answer-feedback' + (correct ? "" : " is-wrong") + '"><p class="feedback-title">'
        + (correct ? "✓ Chính xác" : "Đáp án đúng: " + "ABCD"[question.answer] + " · " + escapeHtml(question.options[question.answer]))
        + '</p><p class="feedback-copy">' + escapeHtml(question.explanation) + '</p><div class="answer-words">'
        + question.words.map(function (word) {
          return '<button class="speak-word" type="button" data-action="speak" data-text="' + escapeHtml(word) + '" data-rate="1">🔊 '
            + escapeHtml(word) + "</button>";
        }).join("") + "</div></div>";
    }
    const removeButton = reviewMode
      ? '<button class="mistake-remove" type="button" data-action="remove-mistake" data-question="' + escapeHtml(question.id) + '">Xóa khỏi sổ lỗi</button>' : "";

    return '<article class="question-card' + (isMistake ? " is-mistake" : "") + '" data-question-card="' + escapeHtml(question.id)
      + '"><div class="question-meta"><span class="question-number">Câu ' + QUESTION_NUMBERS.get(question.id)
      + '</span><span class="topic-tag">' + escapeHtml(topic) + "</span>" + (isMistake ? '<span class="mistake-tag">Cần ôn</span>' : "")
      + '</div><p class="question-prompt">' + escapeHtml(question.prompt) + '</p><div class="question-actions">'
      + '<button class="question-action" type="button" data-action="hint" data-question="' + escapeHtml(question.id) + '">⌕ Gợi ý dấu hiệu</button>'
      + '<button class="question-action" type="button" data-action="speak" data-text="' + escapeHtml(question.prompt.replace(/_{3,}|-{3,}/g, "blank")) + '" data-rate="0.9">🔊 Nghe câu</button>'
      + '</div>' + hint + '<div class="translation-box"><div class="translation-top"><label for="translation-' + escapeHtml(question.id)
      + '">✎ Tự dịch nghĩa tiếng Việt</label><span class="saved-indicator" data-saved="' + escapeHtml(question.id) + '">'
      + (state.translations[question.id] ? "✓ Đã lưu" : "") + '</span></div><textarea class="translation-input" id="translation-'
      + escapeHtml(question.id) + '" rows="2" maxlength="4000" data-translation="' + escapeHtml(question.id)
      + '" placeholder="Viết bản dịch của bạn…">' + escapeHtml(state.translations[question.id] || "")
      + '</textarea><button class="sample-toggle" type="button" data-action="sample" data-question="' + escapeHtml(question.id) + '">'
      + (state.openSamples.has(question.id) ? "Ẩn dịch tham khảo" : "Xem dịch tham khảo") + "</button>" + sample + "</div><div class=\"options-list\">"
      + options + "</div>" + feedback + removeButton + "</article>";
  }

  function renderPractice() {
    const set = DATA.sets.find(function (item) { return item.id === state.activeSet; }) || DATA.sets[0];
    const answered = set.questions.filter(function (question) { return state.answers[question.id] !== undefined; });
    const correct = answered.filter(function (question) { return state.answers[question.id] === question.answer; }).length;
    renderSets();
    document.getElementById("practice-summary").innerHTML = "<strong>" + escapeHtml(set.title) + " · " + escapeHtml(set.description)
      + "</strong><span>Đã làm " + answered.length + "/" + set.questions.length + " · Đúng " + correct + "/" + set.questions.length + "</span>";
    document.getElementById("question-list").innerHTML = set.questions.map(function (question) {
      return questionCard(question, false);
    }).join("");
  }

  function renderAnalytics() {
    const topicStats = document.getElementById("topic-stats");
    topicStats.innerHTML = DATA.topics.map(function (topic) {
      const questions = QUESTIONS.filter(function (question) { return question.topic === topic[0]; });
      const attempted = questions.filter(function (question) { return state.answers[question.id] !== undefined; });
      const correct = attempted.filter(function (question) { return state.answers[question.id] === question.answer; }).length;
      const percent = attempted.length ? Math.round((correct / attempted.length) * 100) : 0;
      const fillClass = percent >= 80 ? " is-high" : (attempted.length && percent < 50 ? " is-low" : "");
      const width = attempted.length ? percent / 100 : 0;
      return '<div class="topic-stat"><div class="topic-stat-top"><strong>' + escapeHtml(topic[1]) + '</strong><span>'
        + (attempted.length ? correct + "/" + attempted.length + " đúng · " + percent + "%" : "Chưa làm") + '</span></div><div class="topic-track" role="progressbar" aria-label="'
        + escapeHtml(topic[1]) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + percent
        + '"><div class="topic-fill' + fillClass + '" style="transform:scaleX(' + width + ');transform-origin:left"></div></div></div>';
    }).join("");
    const mistakes = state.mistakes.map(function (id) { return QUESTION_BY_ID.get(id); }).filter(Boolean);
    const list = document.getElementById("mistake-list");
    list.innerHTML = mistakes.length
      ? mistakes.map(function (question) { return questionCard(question, true); }).join("")
      : '<div class="mistake-empty">✓ Sổ lỗi sai đang trống. Chọn câu trả lời chưa đúng trong phần luyện tập để thêm câu cần ôn.</div>';
  }

  function renderSafely(label, render, targetIds) {
    try {
      render();
    } catch (error) {
      console.error("Unable to render " + label + ".", error);
      targetIds.forEach(function (id) {
        const target = document.getElementById(id);
        if (target) target.innerHTML = '<div class="empty-state">Không thể hiển thị nội dung này. Hãy tải lại trang để thử lại.</div>';
      });
    }
  }

  function renderPracticeSafely() {
    renderSafely("practice questions", renderPractice, ["question-list", "practice-summary"]);
  }

  function renderRoadmapSafely() {
    renderSafely("28-day study roadmap", renderRoadmap, ["roadmap-weeks", "roadmap-lesson"]);
  }

  function renderAnalyticsSafely() {
    renderSafely("learning statistics", renderAnalytics, ["topic-stats", "mistake-list"]);
  }

  function renderAll() {
    renderProfileSelect();
    renderStats();
    renderRoadmapSafely();
    renderSafely("grammar notes", renderGrammar, ["grammar-content"]);
    renderSafely("vocabulary lessons", renderLessonList, ["lesson-list"]);
    renderSafely("vocabulary", renderVocab, ["vocab-list"]);
    renderPracticeSafely();
    renderAnalyticsSafely();
    renderExam();
  }

  function selectAnswer(questionId, option, reviewMode) {
    const question = QUESTION_BY_ID.get(questionId);
    if (!question || !Number.isInteger(option) || option < 0 || option >= question.options.length) return;
    if (state.answers[questionId] !== undefined && !reviewMode) return;
    state.answers[questionId] = option;
    if (option === question.answer) {
      state.mistakes = state.mistakes.filter(function (id) { return id !== questionId; });
      toast("✓ Đúng rồi. Đã cập nhật tiến độ.", "ok");
    } else {
      if (!state.mistakes.includes(questionId)) state.mistakes.push(questionId);
      toast("Câu này đã được thêm vào sổ lỗi sai.", "warn");
    }
    saveProgress();
    renderStats();
    renderPracticeSafely();
    renderAnalyticsSafely();
  }

  function selectRoadmapAnswer(dayNumber, questionIndex, option) {
    const day = ROADMAP.find(function (item) { return item.day === dayNumber; });
    if (!day || state.activeRoadmapDay !== dayNumber || !Number.isInteger(questionIndex)
        || questionIndex < 0 || questionIndex >= day.questions.length
        || !Number.isInteger(option) || option < 0 || option >= day.questions[questionIndex].options.length
        || isRoadmapQuestionAnswered(dayNumber, questionIndex)) return;
    state.roadmapAnswers[roadmapAnswerKey(dayNumber, questionIndex)] = option;
    saveProgress();
    renderRoadmapSafely();
  }

  function toggleRoadmapVocabulary(id) {
    if (!ROADMAP_VOCABULARY_IDS.has(id)) return;
    const saved = state.savedRoadmapVocabularies.includes(id);
    state.savedRoadmapVocabularies = saved
      ? state.savedRoadmapVocabularies.filter(function (savedId) { return savedId !== id; })
      : state.savedRoadmapVocabularies.concat(id);
    if (!saved) state.activeLesson = ROADMAP_VOCABULARY_LESSON_ID;
    else if (!state.savedRoadmapVocabularies.length && state.activeLesson === ROADMAP_VOCABULARY_LESSON_ID) {
      state.activeLesson = DATA.lessons[0].id;
    }
    saveProgress();
    renderLessonList();
    renderVocab();
    renderRoadmapSafely();
    toast(saved ? "Đã bỏ từ khỏi Kho từ vựng chung." : "Đã lưu từ vào Kho từ vựng chung của hồ sơ này.", "ok");
  }

  function completeRoadmapDay(dayNumber) {
    const day = ROADMAP.find(function (item) { return item.day === dayNumber; });
    if (!day || state.activeRoadmapDay !== dayNumber) return;
    const allAnswered = day.questions.every(function (_, questionIndex) {
      return isRoadmapQuestionAnswered(dayNumber, questionIndex);
    });
    if (!allAnswered) {
      toast("Trả lời đủ 5 câu trước khi hoàn thành bài học.", "warn");
      return;
    }
    if (!state.completedDays.includes(dayNumber)) {
      state.completedDays = state.completedDays.concat(dayNumber).sort(function (a, b) { return a - b; });
      saveProgress();
    }
    selectNextIncompleteRoadmapDay();
    renderRoadmapSafely();
    const nextDay = ROADMAP.find(function (item) { return item.day === state.activeRoadmapDay; });
    toast(nextDay && nextDay.day !== dayNumber
      ? "Đã lưu Ngày " + dayNumber + ". Ngày " + nextDay.day + " đã sẵn sàng."
      : "Chúc mừng! Bạn đã hoàn thành lộ trình 28 ngày.", "ok");
  }

  function restartRoadmapDay(dayNumber) {
    const day = ROADMAP.find(function (item) { return item.day === dayNumber; });
    if (!day || state.activeRoadmapDay !== dayNumber) return;
    day.questions.forEach(function (_, questionIndex) {
      delete state.roadmapAnswers[roadmapAnswerKey(dayNumber, questionIndex)];
    });
    state.completedDays = state.completedDays.filter(function (completedDay) { return completedDay !== dayNumber; });
    state.activeRoadmapDay = dayNumber;
    state.roadmapQuestionIndex = 0;
    saveProgress();
    renderRoadmapSafely();
    toast("Đã bắt đầu lại Ngày " + dayNumber + "; tiến độ ngày sẽ được lưu sau khi hoàn thành.");
  }

  function speak(text, rate) {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      toast("Trình duyệt này chưa hỗ trợ Web Speech API.", "warn");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = rate;
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(function (item) { return item.lang.toLowerCase() === "en-us"; });
    if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
  }

  function formatTime(seconds) {
    return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
  }

  function renderTimer() {
    document.getElementById("timer-display").textContent = formatTime(state.timerRemaining);
    document.getElementById("stage-select").value = String(state.timerStage);
    const button = document.getElementById("timer-toggle");
    button.textContent = state.timerId === null ? "▶" : "Ⅱ";
    button.setAttribute("aria-label", state.timerId === null ? "Bắt đầu đồng hồ" : "Tạm dừng đồng hồ");
    button.title = state.timerId === null ? "Bắt đầu" : "Tạm dừng";
  }

  function playChime() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    try {
      const context = new AudioContext();
      [523, 659, 784].forEach(function (frequency, index) {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const start = context.currentTime + index * 0.15;
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.12, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.4);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(start);
        oscillator.stop(start + 0.42);
      });
      window.setTimeout(function () { context.close(); }, 900);
    } catch (error) {
      toast("Không thể phát âm báo trên thiết bị này.");
    }
  }

  function toggleTimer() {
    if (state.timerId !== null) {
      window.clearInterval(state.timerId);
      state.timerId = null;
      renderTimer();
      return;
    }
    if (state.timerRemaining <= 0) state.timerRemaining = STAGE_SECONDS[state.timerStage];
    state.timerId = window.setInterval(function () {
      state.timerRemaining -= 1;
      if (state.timerRemaining <= 0) {
        state.timerRemaining = 0;
        window.clearInterval(state.timerId);
        state.timerId = null;
        playChime();
        toast("Hoàn thành chặng học. Nghỉ một chút hoặc chọn chặng tiếp theo.", "ok");
      }
      renderTimer();
    }, 1000);
    renderTimer();
  }

  function resetTimer() {
    window.clearInterval(state.timerId);
    state.timerId = null;
    state.timerRemaining = STAGE_SECONDS[state.timerStage];
    renderTimer();
  }

  function exportData() {
    window.clearTimeout(state.saveTimer);
    saveProgress();
    const progress = {};
    state.profiles.forEach(function (profile) {
      const raw = storageGet(profileStorageKey(profile.id));
      if (raw) {
        try { progress[profile.id] = normalizeProgress(JSON.parse(raw)); }
        catch (error) { progress[profile.id] = profile.id === state.currentProfile ? getProgress() : defaultProgress(); }
      } else {
        progress[profile.id] = profile.id === state.currentProfile ? getProgress() : defaultProgress();
      }
    });
    const backup = {
      app: "toeic-p5-mastery",
      version: 1,
      exportedAt: new Date().toISOString(),
      currentProfile: state.currentProfile,
      profiles: state.profiles,
      progress: progress
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "toeic-p5-backup-" + new Date().toISOString().slice(0, 10) + ".json";
    link.click();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    toast("Đã xuất bản sao lưu của tất cả hồ sơ.", "ok");
  }

  function importData(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const backup = JSON.parse(String(reader.result));
        if (!backup || backup.app !== "toeic-p5-mastery" || backup.version !== 1
            || !Array.isArray(backup.profiles) || !backup.progress || typeof backup.progress !== "object") {
          throw new Error("invalid backup");
        }
        const importedProfiles = backup.profiles.filter(function (profile) {
          return profile && typeof profile.id === "string" && /^[a-zA-Z0-9_-]{1,60}$/.test(profile.id)
            && typeof profile.name === "string" && profile.name.trim().length > 0;
        }).map(function (profile) { return { id: profile.id, name: profile.name.trim().slice(0, 40) }; });
        if (!importedProfiles.length) throw new Error("no profiles");
        const accepted = window.confirm("Khôi phục " + importedProfiles.length + " hồ sơ từ tệp này? Hồ sơ trùng ID sẽ được thay bằng dữ liệu trong bản sao lưu.");
        if (!accepted) return;
        importedProfiles.forEach(function (profile) {
          const index = state.profiles.findIndex(function (existing) { return existing.id === profile.id; });
          if (index < 0) state.profiles.push(profile);
          else state.profiles[index] = profile;
          const progress = normalizeProgress(backup.progress[profile.id]);
          storageSet(profileStorageKey(profile.id), JSON.stringify(progress));
        });
        if (importedProfiles.some(function (profile) { return profile.id === backup.currentProfile; })) {
          state.currentProfile = backup.currentProfile;
        }
        saveProfiles();
        loadProgress();
        renderAll();
        toast("Đã khôi phục bản sao lưu.", "ok");
      } catch (error) {
        toast("Tệp sao lưu không hợp lệ hoặc không tương thích.", "warn");
      }
    };
    reader.onerror = function () { toast("Không đọc được tệp sao lưu.", "warn"); };
    reader.readAsText(file);
  }

  function bindEvents() {
    document.querySelector(".tabs-inner").addEventListener("click", function (event) {
      const button = event.target.closest("[data-tab]");
      if (button) switchTab(button.dataset.tab);
    });
    document.querySelector(".tabs-inner").addEventListener("keydown", function (event) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const tabs = Array.from(document.querySelectorAll(".tab-button"));
      const index = tabs.findIndex(function (tab) { return tab.getAttribute("aria-selected") === "true"; });
      const offset = event.key === "ArrowRight" ? 1 : -1;
      const next = tabs[(index + offset + tabs.length) % tabs.length];
      next.focus();
      switchTab(next.dataset.tab);
    });
    document.getElementById("profile-select").addEventListener("change", function (event) { switchProfile(event.target.value); });
    document.getElementById("add-profile").addEventListener("click", function () {
      const dialog = document.getElementById("profile-dialog");
      if (typeof dialog.showModal === "function") dialog.showModal();
      else { toast("Trình duyệt này chưa hỗ trợ hộp thoại hồ sơ.", "warn"); return; }
      window.setTimeout(function () { document.getElementById("profile-name").focus(); }, 30);
    });
    document.getElementById("profile-form").addEventListener("submit", function (event) {
      if (event.submitter && event.submitter.value === "cancel") return;
      event.preventDefault();
      const input = document.getElementById("profile-name");
      if (!input.value.trim()) { input.focus(); return; }
      document.getElementById("profile-dialog").close();
      createProfile(input.value);
      input.value = "";
    });
    document.getElementById("stage-select").addEventListener("change", function (event) {
      state.timerStage = Number(event.target.value);
      resetTimer();
    });
    document.getElementById("timer-toggle").addEventListener("click", toggleTimer);
    document.getElementById("timer-reset").addEventListener("click", resetTimer);

    document.getElementById("grammar-search").addEventListener("input", function (event) {
      state.grammarQuery = event.target.value;
      renderGrammar();
    });
    document.querySelector(".filter-row").addEventListener("click", function (event) {
      const button = event.target.closest("[data-grammar-filter]");
      if (!button) return;
      state.grammarFilter = button.dataset.grammarFilter;
      document.querySelectorAll("[data-grammar-filter]").forEach(function (chip) {
        chip.classList.toggle("is-selected", chip === button);
      });
      renderGrammar();
    });
    document.getElementById("vocab-search").addEventListener("input", function (event) {
      state.vocabQuery = event.target.value;
      renderVocab();
    });
    document.getElementById("lesson-list").addEventListener("click", function (event) {
      const button = event.target.closest("[data-lesson]");
      if (!button) return;
      state.activeLesson = button.dataset.lesson;
      renderLessonList();
      renderVocab();
    });
    document.getElementById("set-list").addEventListener("click", function (event) {
      const button = event.target.closest("[data-set]");
      if (!button) return;
      state.activeSet = button.dataset.set;
      renderPracticeSafely();
    });
    document.getElementById("reset-set").addEventListener("click", function () {
      const set = DATA.sets.find(function (item) { return item.id === state.activeSet; });
      if (!set) return;
      set.questions.forEach(function (question) {
        delete state.answers[question.id];
        state.mistakes = state.mistakes.filter(function (id) { return id !== question.id; });
      });
      saveProgress();
      renderPracticeSafely();
      renderAnalyticsSafely();
      toast("Đã đặt lại bộ câu hỏi; ghi chú dịch vẫn được giữ.");
    });
    document.getElementById("export-data").addEventListener("click", exportData);
    document.getElementById("import-file").addEventListener("change", function (event) {
      importData(event.target.files[0]);
      event.target.value = "";
    });

    document.addEventListener("click", function (event) {
      const button = event.target.closest("[data-action]");
      if (!button) return;
      const action = button.dataset.action;
      if (action === "roadmap-day") {
        const day = Number(button.dataset.day);
        if (!ROADMAP.some(function (item) { return item.day === day; })) return;
        state.activeRoadmapDay = day;
        state.roadmapQuestionIndex = firstUnansweredRoadmapQuestion(day);
        renderRoadmapSafely();
      }
      if (action === "roadmap-answer") {
        selectRoadmapAnswer(Number(button.dataset.day), Number(button.dataset.question), Number(button.dataset.option));
      }
      if (action === "roadmap-previous" || action === "roadmap-next") {
        const day = Number(button.dataset.day);
        const offset = action === "roadmap-next" ? 1 : -1;
        if (day === state.activeRoadmapDay && state.roadmapQuestionIndex + offset >= 0
            && state.roadmapQuestionIndex + offset < ROADMAP[day - 1].questions.length
            && (offset < 0 || isRoadmapQuestionAnswered(day, state.roadmapQuestionIndex))) {
          state.roadmapQuestionIndex += offset;
          renderRoadmapSafely();
        }
      }
      if (action === "roadmap-complete") completeRoadmapDay(Number(button.dataset.day));
      if (action === "roadmap-restart") restartRoadmapDay(Number(button.dataset.day));
      if (action === "roadmap-vocabulary") toggleRoadmapVocabulary(button.dataset.word);
      if (action === "speak") speak(button.dataset.text || "", Number(button.dataset.rate) || 1);
      if (action === "lesson") {
        state.activeLesson = button.dataset.lesson;
        renderLessonList();
        renderVocab();
      }
      if (action === "set") {
        state.activeSet = button.dataset.set;
        renderPracticeSafely();
      }
      if (action === "master") {
        const id = button.dataset.word;
        state.mastered = state.mastered.includes(id)
          ? state.mastered.filter(function (item) { return item !== id; })
          : state.mastered.concat(id);
        saveProgress();
        renderLessonList();
        renderVocab();
        toast(state.mastered.includes(id) ? "Đã đánh dấu từ đã thuộc." : "Đã chuyển từ sang danh sách cần ôn.", "ok");
      }
      if (action === "answer") selectAnswer(button.dataset.question, Number(button.dataset.option), button.dataset.review === "true");
      if (action === "hint") {
        const id = button.dataset.question;
        if (state.openHints.has(id)) state.openHints.delete(id);
        else state.openHints.add(id);
        if (state.activeTab === "analytics") renderAnalyticsSafely();
        else renderPracticeSafely();
      }
      if (action === "sample") {
        const id = button.dataset.question;
        if (state.openSamples.has(id)) state.openSamples.delete(id);
        else state.openSamples.add(id);
        if (state.activeTab === "analytics") renderAnalyticsSafely();
        else renderPracticeSafely();
      }
      if (action === "remove-mistake") {
        state.mistakes = state.mistakes.filter(function (id) { return id !== button.dataset.question; });
        saveProgress();
        renderAnalyticsSafely();
        renderPracticeSafely();
        toast("Đã xóa câu khỏi sổ lỗi.");
      }
    });

    document.addEventListener("input", function (event) {
      const input = event.target.closest("[data-translation]");
      if (!input) return;
      state.translations[input.dataset.translation] = input.value;
      const badges = document.querySelectorAll('[data-saved="' + input.dataset.translation + '"]');
      badges.forEach(function (badge) { badge.textContent = input.value.trim() ? "Đang lưu…" : ""; });
      persistProgressSoon();
    });
    document.addEventListener("focusout", function (event) {
      const input = event.target.closest("[data-translation]");
      if (!input) return;
      saveProgress();
      document.querySelectorAll('[data-saved="' + input.dataset.translation + '"]').forEach(function (badge) {
        badge.textContent = input.value.trim() ? "✓ Đã lưu" : "";
      });
    });

    document.getElementById("exam-test-select").addEventListener("change", function (event) {
      state.activeExamId = event.target.value;
      renderExam();
    });
    document.getElementById("exam-part-filters").addEventListener("click", function (event) {
      const filter = event.target.closest("[data-exam-filter]");
      if (!filter) return;
      state.activeExamPart = filter.dataset.examFilter;
      renderExam();
    });
    document.getElementById("creator-part").addEventListener("change", function () {
      const part = creatorPartNumber();
      creatorQuestionCount = part === 3 || part === 4 ? 3 : 1;
      renderCreatorQuestions();
    });
    document.getElementById("creator-import-json-button").addEventListener("click", function () {
      document.getElementById("creator-import-json-file").click();
    });
    document.getElementById("creator-import-json-file").addEventListener("change", async function (event) {
      const input = event.currentTarget;
      await importCreatorJsonFile(input.files[0]);
      input.value = "";
    });
    document.getElementById("creator-import-pdf-button").addEventListener("click", function () {
      document.getElementById("creator-import-pdf-file").click();
    });
    document.getElementById("creator-import-pdf-file").addEventListener("change", async function (event) {
      const input = event.currentTarget;
      await importCreatorPdfFile(input.files[0]);
      input.value = "";
    });
    document.getElementById("creator-bulk-to-passage").addEventListener("click", copyBulkTextToPassage);
    document.getElementById("creator-image").addEventListener("change", function () { updateCreatorPreview("image"); });
    document.getElementById("creator-audio").addEventListener("change", function () { updateCreatorPreview("audio"); });
    document.addEventListener("change", function (event) {
      const speed = event.target.closest("[data-exam-audio-speed]");
      if (!speed) return;
      const audio = document.getElementById(speed.dataset.audioTarget);
      if (audio) audio.playbackRate = Number(speed.value);
    });
    document.addEventListener("click", function (event) {
      const button = event.target.closest("[data-exam-action]");
      if (!button) return;
      const action = button.dataset.examAction;

      if (action === "answer") {
        const test = getExamTests().find(function (item) { return item.id === state.activeExamId; });
        if (!test || state.examSubmitted[getExamScopeKey(test)]) return;
        state.examAnswers[button.dataset.examKey] = Number(button.dataset.option);
        renderExam();
      }
      if (action === "submit") {
        const test = getExamTests().find(function (item) { return item.id === state.activeExamId; });
        if (!test) return;
        state.examSubmitted[getExamScopeKey(test)] = true;
        renderExam();
      }
      if (action === "reset") {
        const test = getExamTests().find(function (item) { return item.id === state.activeExamId; });
        if (!test) return;
        getExamRecords(test, getVisibleExamParts()).forEach(function (record) { delete state.examAnswers[record.key]; });
        delete state.examSubmitted[getExamScopeKey(test)];
        renderExam();
      }
      if (action === "rewind-audio") {
        const audio = document.getElementById(button.dataset.audioTarget);
        if (audio) audio.currentTime = Math.max(0, audio.currentTime - 5);
      }
      if (action === "add-question") {
        const part = creatorPartNumber();
        if ((part === 1 || part === 2 || part === 5) || ((part === 3 || part === 4) && creatorQuestionCount >= 3)) return;
        creatorQuestionCount += 1;
        renderCreatorQuestions();
      }
      if (action === "remove-question") {
        if (creatorQuestionCount <= 1) return;
        creatorQuestionCount -= 1;
        renderCreatorQuestions();
      }
      if (action === "save-draft") saveCreatorDraft();
      if (action === "download-json") downloadCustomTests();
    });
  }

  function init() {
    try {
      window.localStorage.setItem("__toeic_p5_storage_check__", "1");
      window.localStorage.removeItem("__toeic_p5_storage_check__");
    } catch (error) {
      showStorageWarning();
    }
    loadProfiles();
    loadProgress();
    localExamTests = loadLocalExamTests();
    creatorQuestionCount = 1;
    bindEvents();
    renderCreatorQuestions();
    renderAll();
    renderTimer();
    loadBundledExamTests();
    if ("speechSynthesis" in window) window.speechSynthesis.getVoices();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}());
