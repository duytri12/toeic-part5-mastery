(function () {
  "use strict";

  const DATA = window.TOEIC_DATA;
  const META_KEY = "toeic_p5_mastery_profiles_v1";
  const PROFILE_KEY_PREFIX = "toeic_p5_mastery_v1:";
  const STAGE_SECONDS = [15 * 60, 35 * 60, 10 * 60];
  const TOPIC_NAMES = Object.fromEntries(DATA.topics);
  const QUESTIONS = DATA.sets.flatMap(function (set) { return set.questions; });
  const QUESTION_NUMBERS = new Map(QUESTIONS.map(function (question, index) { return [question.id, index + 101]; }));
  const QUESTION_BY_ID = new Map(QUESTIONS.map(function (question) { return [question.id, question]; }));
  const WORDS = DATA.lessons.flatMap(function (lesson) {
    return lesson.words.map(function (word, index) {
      return { id: lesson.id + "-" + index, lessonId: lesson.id, word: word[0], pos: word[1], ipa: word[2], phonetic: word[3], meaning: word[4], note: word[5] };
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
    activeTab: "roadmap",
    activeLesson: DATA.lessons[0].id,
    activeSet: DATA.sets[0].id,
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
    return { mastered: [], answers: {}, translations: {}, mistakes: [] };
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
    return result;
  }

  function setProgress(progress) {
    state.mastered = progress.mastered;
    state.answers = progress.answers;
    state.translations = progress.translations;
    state.mistakes = progress.mistakes;
  }

  function getProgress() {
    return {
      mastered: state.mastered.slice(),
      answers: Object.assign({}, state.answers),
      translations: Object.assign({}, state.translations),
      mistakes: state.mistakes.slice()
    };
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
      return;
    }
    try {
      setProgress(normalizeProgress(JSON.parse(raw)));
    } catch (error) {
      setProgress(defaultProgress());
      toast("Dữ liệu tiến độ của hồ sơ này không hợp lệ; đã mở trạng thái trống.", "warn");
    }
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

  function renderLessonList() {
    const list = document.getElementById("lesson-list");
    list.innerHTML = DATA.lessons.map(function (lesson) {
      const learned = lesson.words.filter(function (word, index) {
        return state.mastered.includes(lesson.id + "-" + index);
      }).length;
      return '<button class="lesson-button' + (lesson.id === state.activeLesson ? " is-selected" : "")
        + '" type="button" data-action="lesson" data-lesson="' + escapeHtml(lesson.id) + '" aria-pressed="'
        + (lesson.id === state.activeLesson) + '">' + escapeHtml(lesson.title) + "<small>" + learned + "/" + lesson.words.length + "</small></button>";
    }).join("");
  }

  function renderVocab() {
    const lesson = DATA.lessons.find(function (item) { return item.id === state.activeLesson; }) || DATA.lessons[0];
    const query = state.vocabQuery.trim().toLocaleLowerCase();
    const words = WORDS.filter(function (word) {
      return word.lessonId === lesson.id && (!query || [word.word, word.meaning, word.note, word.ipa].join(" ").toLocaleLowerCase().includes(query));
    });
    document.getElementById("lesson-title").textContent = lesson.title;
    document.getElementById("lesson-progress").textContent = lesson.words.filter(function (word, index) {
      return state.mastered.includes(lesson.id + "-" + index);
    }).length + " / " + lesson.words.length + " từ đã thuộc";
    const list = document.getElementById("vocab-list");
    if (!words.length) {
      list.innerHTML = '<div class="empty-state">Không có từ phù hợp trong chủ đề này.</div>';
      return;
    }
    list.innerHTML = words.map(function (word) {
      const mastered = state.mastered.includes(word.id);
      return '<article class="vocab-card' + (mastered ? " is-mastered" : "") + '"><div><div class="word-topline"><div><span class="word-name">'
        + escapeHtml(word.word) + '</span><span class="word-pos">' + escapeHtml(word.pos) + "</span></div></div><p class=\"word-meaning\">"
        + escapeHtml(word.meaning) + '</p><div class="word-ipa">' + escapeHtml(word.ipa) + '</div><div class="word-phonetic">Đọc bồi: '
        + escapeHtml(word.phonetic) + '</div><div class="word-note">' + escapeHtml(word.note) + '</div></div><div class="word-actions">'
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

  function renderAnalyticsSafely() {
    renderSafely("learning statistics", renderAnalytics, ["topic-stats", "mistake-list"]);
  }

  function renderAll() {
    renderProfileSelect();
    renderStats();
    renderSafely("grammar notes", renderGrammar, ["grammar-content"]);
    renderSafely("vocabulary lessons", renderLessonList, ["lesson-list"]);
    renderSafely("vocabulary", renderVocab, ["vocab-list"]);
    renderPracticeSafely();
    renderAnalyticsSafely();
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
    bindEvents();
    renderAll();
    renderTimer();
    if ("speechSynthesis" in window) window.speechSynthesis.getVoices();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}());
