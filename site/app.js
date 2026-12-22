(function () {
  "use strict";

  let KB = window.EXAM_KB || null;
  let VIZ = window.EXAM_VIZ || {};
  const LEGACY_STORAGE_KEY = "vmo31_exams_state_v1";

  // Wipe any shared localStorage state so shared browsers never leak progress between classmates
  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch (_) {}

  const STATUS_ORDER = ["none", "review", "know", "learned"];
  const STATUS_META = {
    none: { label: "Не начато", short: "○", cls: "st-none" },
    review: { label: "Надо подучить", short: "!", cls: "st-review" },
    know: { label: "Знаю базу", short: "◐", cls: "st-know" },
    learned: { label: "Выучил", short: "✓", cls: "st-learned" }
  };
  const PRIO_META = {
    critical: { label: "База на 3", cls: "prio-critical" },
    important: { label: "Важно", cls: "prio-important" },
    bonus: { label: "Обзорно", cls: "prio-bonus" }
  };

  function emptyUserState() {
    return { statuses: {}, notes: {}, theme: "dark", expressMode: false };
  }

  let currentUser = null; // { username }
  let authConfig = { inviteRequired: false };
  let authMode = "login"; // login | register
  let userState = emptyUserState();
  let noteSaveTimers = {};

  async function apiFetch(url, options = {}) {
    const opts = {
      credentials: "same-origin",
      headers: { ...(options.headers || {}) },
      ...options
    };
    if (opts.body && typeof opts.body === "object" && !(opts.body instanceof FormData)) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(opts.body);
    }
    const resp = await fetch(url, opts);
    let data = null;
    const ct = resp.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      data = await resp.json();
    }
    if (resp.status === 401 && currentUser && !url.startsWith("/api/auth/")) {
      handleSignedOut();
    }
    return { ok: resp.ok, status: resp.status, data };
  }

  function loadScriptOnce(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("Не удалось загрузить модуль: " + src));
      document.body.appendChild(s);
    });
  }

  async function ensureProtectedBundlesLoaded() {
    if (!window.EXAM_KB) {
      await loadScriptOnce("data/kb_data.js");
    }
    if (!window.EXAM_VIZ) {
      await loadScriptOnce("visualizations.js");
    }
    KB = window.EXAM_KB;
    VIZ = window.EXAM_VIZ || {};
    Object.keys(topicMap).forEach((k) => delete topicMap[k]);
    KB.topics.forEach((t) => {
      topicMap[t.id] = t;
    });
  }

  function syncTopicToServer(topicId, patch) {
    if (!currentUser) return;
    apiFetch("/api/progress/topic", {
      method: "PATCH",
      body: { topicId, ...patch }
    }).catch((e) => console.warn("Sync topic warning:", e));
  }

  function syncPrefsToServer() {
    if (!currentUser) return;
    apiFetch("/api/progress/prefs", {
      method: "PATCH",
      body: { theme: userState.theme, expressMode: userState.expressMode }
    }).catch((e) => console.warn("Sync prefs warning:", e));
  }

  let ui = {
    view: "dashboard", // dashboard | bd | cpp | qmap | videos | schedule | trainer
    selectedTopic: {
      bd: "bd-c1-1",
      cpp: "cpp-oop-1"
    },
    search: "",
    statusFilter: "all",
    prioFilter: "all",
    qmapCategory: "all",
    qmapSearch: "",
    videosFilter: "all", // all | cpp-missing | cpp | bd
    videosSearch: "",
    highlightSection: null, // { topicId, sectionIndex }
    trainerSubject: "all",
    trainerOnlyUnlearned: false,
    trainerIdx: 0,
    trainerShowAnswer: false
  };

  const topicMap = {};
  if (KB && KB.topics) {
    KB.topics.forEach((t) => {
      topicMap[t.id] = t;
    });
  }

  function getStatus(topicId) {
    return userState.statuses[topicId] || "none";
  }

  function setStatus(topicId, st) {
    userState.statuses[topicId] = st;
    updateSidebarProgress();
    syncTopicToServer(topicId, { status: st });
    render();
  }

  function cycleStatus(topicId, ev) {
    if (ev) ev.stopPropagation();
    const cur = getStatus(topicId);
    const next = STATUS_ORDER[(STATUS_ORDER.indexOf(cur) + 1) % STATUS_ORDER.length];
    setStatus(topicId, next);
  }

  function encodeRelPath(relPath) {
    return "/" + relPath.replace(/^\/+/, "").split("/").map(encodeURIComponent).join("/");
  }

  function viewerUrl(relPath) {
    const base = encodeRelPath(relPath);
    if (userState.theme === "light" && /\.html$/i.test(relPath)) {
      return base + "?theme=light";
    }
    return base;
  }

  function openDocModal(title, relPath) {
    const modal = document.getElementById("doc-modal");
    const frame = document.getElementById("doc-modal-frame");
    const titleEl = document.getElementById("doc-modal-title");
    const tabLink = document.getElementById("doc-modal-newtab");
    if (!modal || !frame) return;
    const url = viewerUrl(relPath);
    titleEl.textContent = title;
    tabLink.href = url;
    frame.src = url;
    modal.style.display = "flex";
    document.body.style.overflow = "hidden";
  }

  function closeDocModal() {
    const modal = document.getElementById("doc-modal");
    const frame = document.getElementById("doc-modal-frame");
    if (!modal) return;
    modal.style.display = "none";
    if (frame) frame.src = "about:blank";
    document.body.style.overflow = "";
  }

  function resIcon(kind) {
    if (kind === "lecture") return "📖";
    if (kind === "pdf") return "📄";
    if (kind === "slides") return "📊";
    if (kind === "code") return "💻";
    return "📘";
  }

  function openDrawer(which) {
    const navDrawer = document.getElementById("nav-drawer");
    const topicsDrawer = document.getElementById("topics-drawer");
    const backdrop = document.getElementById("drawer-backdrop");
    if (navDrawer) {
      const open = which === "nav";
      navDrawer.classList.toggle("open", open);
      navDrawer.setAttribute("aria-hidden", open ? "false" : "true");
    }
    if (topicsDrawer) {
      const open = which === "topics";
      topicsDrawer.classList.toggle("open", open);
      topicsDrawer.setAttribute("aria-hidden", open ? "false" : "true");
    }
    if (backdrop) {
      backdrop.style.display = which ? "block" : "none";
    }
    document.body.classList.toggle("drawer-open", Boolean(which));
  }

  function closeAllDrawers() {
    openDrawer(null);
  }

  function updateTopbar(extra) {
    const topicsBtn = document.getElementById("topics-toggle-btn");
    const crumb = document.getElementById("topbar-crumb");
    const right = document.getElementById("topbar-right");
    const isSubject = ui.view === "bd" || ui.view === "cpp";

    if (topicsBtn) {
      topicsBtn.style.display = isSubject ? "inline-flex" : "none";
      if (isSubject && extra && extra.total) {
        topicsBtn.textContent = `📚 Темы (${extra.idx + 1}/${extra.total})`;
      }
    }

    if (crumb) {
      if (ui.view === "dashboard") crumb.textContent = "Дашборд • Что учить";
      else if (ui.view === "qmap") crumb.textContent = "Карта вопросов (Коллоквиумы / Лабы → Теория)";
      else if (ui.view === "videos") crumb.textContent = "Видео-плейлист (все уроки по БД и C++ в одном месте)";
      else if (ui.view === "schedule") crumb.textContent = "План подготовки (21 дек — 12 янв)";
      else if (ui.view === "trainer") crumb.textContent = "Тренажёр (119 вопросов)";
      else if (isSubject) {
        const subjName = ui.view === "bd" ? "Большие данные" : "Язык C++";
        crumb.textContent = extra && extra.title ? `${subjName} • ${extra.title}` : subjName;
      }
    }

    if (right) {
      const themeIcon = userState.theme === "light" ? "🌙" : "☀️";
      const navBtns =
        isSubject && extra
          ? `
            <div class="topbar-step-group">
              <button type="button" class="topbar-btn" id="tb-prev-topic" ${extra.prevId ? "" : "disabled"} title="Предыдущая тема">←</button>
              <button type="button" class="topbar-btn" id="tb-next-topic" ${extra.nextId ? "" : "disabled"} title="Следующая тема">→</button>
            </div>
            <label class="topbar-express" title="Скрыть подробную теорию и оставить только выжимку на 3">
              <input id="tb-express-chk" type="checkbox" ${userState.expressMode ? "checked" : ""}/>
              <span>Экспресс</span>
            </label>`
          : "";
      right.innerHTML = `
        ${navBtns}
        <button type="button" class="topbar-btn" id="topbar-theme-btn" title="Переключить светлую/тёмную тему">${themeIcon}</button>
      `;

      const tbTheme = document.getElementById("topbar-theme-btn");
      if (tbTheme) {
        tbTheme.addEventListener("click", () => {
          userState.theme = userState.theme === "dark" ? "light" : "dark";
          syncPrefsToServer();
          applyTheme();
          tbTheme.textContent = userState.theme === "light" ? "🌙" : "☀️";
        });
      }
      const tbPrev = document.getElementById("tb-prev-topic");
      if (tbPrev && extra && extra.prevId) {
        tbPrev.addEventListener("click", () => {
          ui.selectedTopic[ui.view] = extra.prevId;
          render();
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
      }
      const tbNext = document.getElementById("tb-next-topic");
      if (tbNext && extra && extra.nextId) {
        tbNext.addEventListener("click", () => {
          ui.selectedTopic[ui.view] = extra.nextId;
          render();
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
      }
      const tbExp = document.getElementById("tb-express-chk");
      if (tbExp) {
        tbExp.addEventListener("change", (e) => {
          userState.expressMode = e.target.checked;
          syncPrefsToServer();
          render();
        });
      }
    }
  }

  function renderQuickDeepBar(topic) {
    const res = topic.fullResources || [];
    const ytCount = (topic.youtube && topic.youtube.videos) ? topic.youtube.videos.length : 0;
    if (!res.length && !ytCount) return "";
    return `
      <details class="collapsible-strip">
        <summary class="collapsible-summary">
          <span>📚 Мало теории? Методички, PDF и видео (${res.length} мат.${ytCount ? ` • ${ytCount} видео` : ""})</span>
          <span class="collapsible-hint">Раскрыть ▾</span>
        </summary>
        <div class="quick-deep-bar">
          ${res
            .map(
              (r, idx) =>
                `<button class="quick-deep-btn" data-open-res-idx="${idx}" title="${escapeHtml(r.subtitle)}">${resIcon(r.kind)} ${escapeHtml(r.title.replace(/^[^\wА-Яа-яЁё]+/, ""))}</button>`
            )
            .join("")}
          ${
            ytCount
              ? `<button class="quick-deep-btn yt-jump" data-scroll-yt>▶️ Видео по теме (${ytCount} шт. до 30 мин)</button>`
              : ""
          }
        </div>
      </details>`;
  }

  function balancedGridClass(count) {
    if (count <= 1) return "grid-1";
    if (count === 2 || count === 4) return "grid-2";
    if (count === 3 || count === 6) return "grid-3";
    if (count === 5) return "grid-5";
    return "grid-3";
  }

  function renderDeepResourcesSection(topic) {
    const res = topic.fullResources || [];
    if (!res.length) return "";
    return `
      <section class="deep-resources-box">
        <h3>📚 Полная теория, методички и слайды по этой теме</h3>
        <div class="deep-resources-sub">
          Если краткого конспекта выше недостаточно — открой полный 90-минутный учебник, оригинальную методичку кафедры или слайды презентации прямо здесь во всплывающем окне (или в новой вкладке):
        </div>
        <div class="res-cards-grid ${balancedGridClass(res.length)}">
          ${res
            .map(
              (r, idx) => `
            <div class="res-card">
              <div>
                <div class="res-card-title">${resIcon(r.kind)} ${escapeHtml(r.title.replace(/^[^\wА-Яа-яЁё]+/, ""))}</div>
                <div class="res-card-sub">${escapeHtml(r.subtitle)}</div>
              </div>
              <div class="res-card-btns">
                <button class="res-open-modal" data-open-res-idx="${idx}">Читать прямо на сайте</button>
                <a class="res-open-tab" href="${viewerUrl(r.path)}" target="_blank" rel="noopener" title="Открыть в отдельной вкладке">↗ Вкладка</a>
              </div>
            </div>`
            )
            .join("")}
        </div>
      </section>`;
  }

  function renderYoutubeSection(topic) {
    const yt = topic.youtube || {};
    const vids = yt.videos || [];
    if (!vids.length && !yt.searchUrl) return "";
    return `
      <section class="yt-section-box" id="topic-yt-section">
        <div class="yt-section-head">
          <div>
            <h3>🎬 Понятные видео на русском (до ~30 мин) — чтобы разобраться с нуля</h3>
            <div style="font-size:12.5px;color:var(--fg-muted);margin-top:2px;">Нажми на карточку, чтобы открыть видеоурок на YouTube в новой вкладке:</div>
          </div>
          ${
            yt.searchUrl
              ? `<a class="ghost-btn" href="${escapeHtml(yt.searchUrl)}" target="_blank" rel="noopener" style="text-decoration:none;">🔍 Ещё видео на YouTube ↗</a>`
              : ""
          }
        </div>
        <div class="yt-grid ${balancedGridClass(vids.length)}">
          ${vids
            .map(
              (v) => `
            <a class="yt-card" href="${escapeHtml(v.url)}" target="_blank" rel="noopener">
              <div class="yt-thumb-wrap">
                <img src="https://i.ytimg.com/vi/${escapeHtml(v.videoId)}/mqdefault.jpg" loading="lazy" alt="${escapeHtml(v.title)}" onerror="this.style.display='none'"/>
                <span class="yt-play-badge">▶ Смотреть</span>
                <span class="yt-dur-badge">${escapeHtml(v.duration)}</span>
              </div>
              <div class="yt-card-body">
                <div class="yt-card-title">${escapeHtml(v.title)}</div>
                <div class="yt-card-channel">Канал: <b>${escapeHtml(v.channel)}</b> • На русском</div>
              </div>
            </a>`
            )
            .join("")}
        </div>
      </section>`;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getSubjectStats(subj) {
    const list = KB.topics.filter((t) => t.subject === subj);
    const counts = { none: 0, review: 0, know: 0, learned: 0 };
    let scorePoints = 0;
    let criticalTotal = 0;
    let criticalReady = 0;
    let minutesLeft = 0;

    list.forEach((t) => {
      const st = getStatus(t.id);
      counts[st] = (counts[st] || 0) + 1;
      if (st === "learned") scorePoints += 1;
      else if (st === "know") scorePoints += 0.75;
      else if (st === "review") {
        scorePoints += 0.25;
        minutesLeft += Math.round(t.studyMinutes * 0.5);
      } else {
        minutesLeft += t.studyMinutes;
      }
      if (t.priority === "critical") {
        criticalTotal += 1;
        if (st === "learned" || st === "know") criticalReady += 1;
      }
    });

    return {
      total: list.length,
      counts,
      pct: Math.round((scorePoints / Math.max(1, list.length)) * 100),
      criticalTotal,
      criticalReady,
      criticalPct: Math.round((criticalReady / Math.max(1, criticalTotal)) * 100),
      minutesLeft
    };
  }

  function getDaysUntil(isoDate) {
    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const parts = isoDate.split("-").map(Number);
    let target = new Date(parts[0], parts[1] - 1, parts[2]);
    let diff = Math.round((target - todayMidnight) / 86400000);
    if (diff > 300) {
      target = new Date(parts[0] - 1, parts[1] - 1, parts[2]);
      diff = Math.round((target - todayMidnight) / 86400000);
    }
    return diff;
  }

  function formatCountdown(days) {
    if (days < 0) return "Экзамен прошёл";
    if (days === 0) return "СЕГОДНЯ ЭКЗАМЕН!";
    if (days === 1) return "Завтра экзамен!";
    return `Осталось ${days} дн.`;
  }

  function updateSidebarProgress() {
    if (!KB) return;
    const bd = getSubjectStats("bd");
    const cpp = getSubjectStats("cpp");
    const bdFill = document.getElementById("sb-bd-fill");
    const bdText = document.getElementById("sb-bd-pct");
    const cppFill = document.getElementById("sb-cpp-fill");
    const cppText = document.getElementById("sb-cpp-pct");
    if (bdFill) bdFill.style.width = bd.pct + "%";
    if (bdText) bdText.textContent = `${bd.counts.learned + bd.counts.know}/${bd.total} (${bd.pct}%)`;
    if (cppFill) cppFill.style.width = cpp.pct + "%";
    if (cppText) cppText.textContent = `${cpp.counts.learned + cpp.counts.know}/${cpp.total} (${cpp.pct}%)`;

    const navBd = document.getElementById("nav-pill-bd");
    const navCpp = document.getElementById("nav-pill-cpp");
    const navQmap = document.getElementById("nav-pill-qmap");
    const navVideos = document.getElementById("nav-pill-videos");
    if (navBd) navBd.textContent = `${bd.counts.learned + bd.counts.know}/${bd.total}`;
    if (navCpp) navCpp.textContent = `${cpp.counts.learned + cpp.counts.know}/${cpp.total}`;
    if (navQmap && KB.questionMap) navQmap.textContent = String(KB.questionMap.length);
    if (navVideos) navVideos.textContent = String(collectAllVideos().length);
  }

  const CPP_MISSING_FROM_DUDAR = new Set([
    "cpp-oop-1",
    "cpp-oop-2",
    "cpp-oop-3",
    "cpp-oop-4",
    "cpp-oop-5",
    "cpp-oop-6",
    "cpp-oop-8",
    "cpp-oop-9",
    "cpp-exam-1",
    "cpp-exam-2"
  ]);

  function collectAllVideos() {
    if (!KB || !KB.topics) return [];
    const seen = new Map();
    const list = [];
    KB.topics.forEach((t) => {
      const vids = (t.youtube && t.youtube.videos) || [];
      vids.forEach((v) => {
        const key = v.videoId || v.url;
        if (seen.has(key)) {
          const existing = seen.get(key);
          if (!existing.extraTopics.includes(t.title)) {
            existing.extraTopics.push(t.title);
          }
          return;
        }
        const qLabels = (t.coveredQuestions || [])
          .slice(0, 2)
          .map((q) => `${q.sourceLabel} (${q.num}): ${q.question}`);
        const item = {
          ...v,
          topic: t,
          subject: t.subject,
          group: t.group,
          missingFromDudar: CPP_MISSING_FROM_DUDAR.has(t.id),
          whyText: qLabels.length ? qLabels.join(" • ") : t.subtitle,
          extraTopics: []
        };
        seen.set(key, item);
        list.push(item);
      });
    });
    return list;
  }

  function openTopic(topicId) {
    const t = topicMap[topicId];
    if (!t) return;
    ui.view = t.subject;
    ui.selectedTopic[t.subject] = t.id;
    ui.highlightSection = null;
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function scrollToAndHighlightSection(secIdx) {
    const el = document.getElementById(`theory-sec-${secIdx}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.remove("sec-highlighted");
    void el.offsetWidth;
    el.classList.add("sec-highlighted");
    setTimeout(() => {
      el.classList.remove("sec-highlighted");
    }, 2800);
  }

  function openTopicSection(topicId, sectionIndex) {
    const t = topicMap[topicId];
    if (!t) return;
    ui.view = t.subject;
    ui.selectedTopic[t.subject] = t.id;
    // Если включён экспресс-режим (где разделы теории скрыты), автоматически выключаем его, чтобы показать ответ
    if (userState.expressMode) {
      userState.expressMode = false;
      syncPrefsToServer();
    }
    ui.highlightSection = { topicId, sectionIndex };
    render();
    requestAnimationFrame(() => {
      scrollToAndHighlightSection(sectionIndex);
      ui.highlightSection = null;
    });
  }

  function openQuestionMap(category, searchText) {
    ui.view = "qmap";
    if (category) ui.qmapCategory = category;
    if (searchText !== undefined) ui.qmapSearch = searchText;
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function guessBestSectionForFlashcard(topic, fc) {
    const secs = topic.sections || [];
    if (secs.length <= 1) return 0;
    const words = (fc.q + " " + fc.a)
      .toLowerCase()
      .replace(/[^а-яёa-z0-9]+/gi, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4);
    let bestIdx = 0;
    let bestScore = -1;
    secs.forEach((sec, idx) => {
      const hay = (sec.heading + " " + sec.html).toLowerCase();
      let score = 0;
      words.forEach((w) => {
        if (hay.includes(w)) score += 1;
      });
      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }

  function renderCoveredQuestionsBox(topic) {
    const list = topic.coveredQuestions || [];
    if (!list.length) return "";
    return `
      <details class="covered-q-box">
        <summary class="covered-q-summary">
          <span>🎯 Вопросы экзамена, которые закрывает этот блок (${list.length}) — клик для перехода к разделу §</span>
          <span class="collapsible-hint">Показать ▾</span>
        </summary>
        <div class="covered-q-body">
          <div style="margin-bottom:8px;">
            <button class="ghost-btn" data-open-qmap="${escapeHtml(list[0].category)}" style="padding:5px 10px;font-size:12px;">🗺 Открыть всю карту вопросов →</button>
          </div>
          <div class="covered-q-list">
            ${list
              .map(
                (q) => `
              <button class="covered-q-item" data-jump-sec="${q.sectionIndex}" title="Нажми, чтобы сразу перейти к нужному разделу теории">
                <div class="covered-q-main">
                  <span class="q-src-badge cat-${escapeHtml(q.category)}">${escapeHtml(q.sourceLabel)} • ${escapeHtml(q.num)}</span>
                  <span>${escapeHtml(q.question)}</span>
                </div>
                <span class="covered-q-loc">📍 Раздел ${q.sectionIndex + 1} →</span>
              </button>`
              )
              .join("")}
          </div>
        </div>
      </details>`;
  }

  function renderSectionQuestionBadges(sec) {
    const qs = sec.answersQuestions || [];
    if (!qs.length) return "";
    return `
      <div class="sec-q-badges">
        <span class="sec-q-label">📌 Отвечает на:</span>
        ${qs
          .map(
            (q) => `
          <button class="sec-q-pill" data-open-qmap="${escapeHtml(q.category)}" title="Открыть этот вопрос в Карте вопросов">
            <span class="q-src-badge cat-${escapeHtml(q.category)}">${escapeHtml(q.sourceLabel)} • ${escapeHtml(q.num)}</span>
            <span class="sec-q-text">${escapeHtml(q.question)}</span>
          </button>`
          )
          .join("")}
      </div>`;
  }

  function renderDashboard(root) {
    const bdInfo = KB.subjects.bd;
    const cppInfo = KB.subjects.cpp;
    const bdSt = getSubjectStats("bd");
    const cppSt = getSubjectStats("cpp");

    const bdDays = getDaysUntil(bdInfo.examDate);
    const cppDays = getDaysUntil(cppInfo.examDate);

    const recommended = KB.topics
      .filter((t) => {
        const st = getStatus(t.id);
        return st === "none" || st === "review";
      })
      .sort((a, b) => {
        const pScore = (p) => (p === "critical" ? 0 : p === "important" ? 1 : 2);
        if (a.studyDay !== b.studyDay) return a.studyDay.localeCompare(b.studyDay);
        return pScore(a.priority) - pScore(b.priority);
      })
      .slice(0, 6);

    root.innerHTML = `
      <div class="hero-grid">
        ${renderExamHeroCard(bdInfo, bdSt, bdDays, "bd")}
        ${renderExamHeroCard(cppInfo, cppSt, cppDays, "cpp")}
      </div>

      <div class="next-up-panel">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <h3>Что учить прямо сейчас (умная очередь на оценку «3»)</h3>
            <div style="font-size:13px;color:var(--fg-muted);">
              Не думай, с чего начать — просто открывай первую карточку ниже, читай зелёный блок «Главное на тройку», смотри схему и ставь статус «Знаю базу» или «Выучил».
            </div>
          </div>
          ${
            recommended.length
              ? `<button class="primary-btn" data-open-topic="${recommended[0].id}">Учить следующую тему →</button>`
              : `<span class="countdown-pill" style="background:var(--emerald-soft);color:var(--emerald);">Все 42 темы закрыты — ты готов!</span>`
          }
        </div>
        <div class="next-up-list ${balancedGridClass(recommended.length)}">
          ${recommended
            .map((t) => {
              const st = getStatus(t.id);
              const pr = PRIO_META[t.priority];
              return `
                <div class="next-item" data-open-topic="${t.id}">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                    <span class="prio-tag ${pr.cls}">${t.subject === "bd" ? "БД • 9 янв" : "C++ • 12 янв"} • ${pr.label}</span>
                    <span style="font-size:11.5px;color:var(--fg-muted);">~${t.studyMinutes} мин • ${STATUS_META[st].label}</span>
                  </div>
                  <div style="font-weight:700;font-size:14px;line-height:1.35;">${escapeHtml(t.title)}</div>
                  <div style="font-size:12px;color:var(--fg-muted);margin-top:4px;">${escapeHtml(t.subtitle)}</div>
                </div>`;
            })
            .join("")}
        </div>
      </div>

      <div class="next-up-panel">
        <h3>Быстрый доступ к главным шпаргалкам и билетам</h3>
        <div class="att-chips" style="margin-top:12px;margin-bottom:0;">
          <button class="primary-btn" data-switch-view="qmap" style="padding:7px 13px;font-size:12.5px;">🗺 Карта вопросов (Коллоквиумы / Лабы → Теория)</button>
          <button class="primary-btn" data-switch-view="videos" style="padding:7px 13px;font-size:12.5px;">🎬 Видео-плейлист (смотреть подряд)</button>
          <button class="ghost-btn" data-open-topic="cpp-exam-1">Решённый Билет №5 по C++</button>
          <button class="ghost-btn" data-open-topic="cpp-exam-2">Решённый Билет №9 по C++</button>
          <button class="ghost-btn" data-open-topic="cpp-exam-5">Вариант №3 (Car/Lorry) + Контейнер/Алкоголь</button>
          <button class="ghost-btn" data-open-topic="cpp-exam-3">Конструктор Задач 3–5 C++</button>
          <button class="ghost-btn" data-open-topic="cpp-exam-4">Анти-методичка (20 исправленных ошибок!)</button>
          <a class="att-link" href="${encodeRelPath(bdInfo.masterDoc)}" target="_blank">Сводная книга конспектов БД (.md)</a>
          <a class="att-link" href="${encodeRelPath(cppInfo.masterDoc)}" target="_blank">Сводная книга конспектов C++ (.md)</a>
          <a class="att-link" href="${encodeRelPath("база_знаний/План_подготовки_к_экзаменам_на_3.md")}" target="_blank">План подготовки (.md)</a>
        </div>
      </div>
    `;

    root.querySelectorAll("[data-open-topic]").forEach((el) => {
      el.addEventListener("click", () => openTopic(el.getAttribute("data-open-topic")));
    });
    root.querySelectorAll("[data-switch-view]").forEach((el) => {
      el.addEventListener("click", () => {
        ui.view = el.getAttribute("data-switch-view");
        render();
      });
    });
  }

  function renderExamHeroCard(info, st, days, key) {
    const hrs = (st.minutesLeft / 60).toFixed(1);
    return `
      <div class="exam-card">
        <div class="exam-card-top">
          <div>
            <h2>${escapeHtml(info.title)}</h2>
            <div class="exam-teacher">${escapeHtml(info.teacher)} • Экзамен <b>${info.examDateLabel}</b> • Цель: <b>оценка 3</b></div>
          </div>
          <span class="countdown-pill">${formatCountdown(days)}</span>
        </div>
        <div class="exam-format-box">${escapeHtml(info.examFormat)}</div>
        <div>
          <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;margin-bottom:5px;">
            <span>Готовность обязательной «Базы на 3»: ${st.criticalReady} из ${st.criticalTotal} тем</span>
            <span>${st.criticalPct}%</span>
          </div>
          <div class="prog-track" style="height:10px;">
            <div class="prog-fill ${key}" style="width:${st.criticalPct}%"></div>
          </div>
        </div>
        <div class="stat-chips">
          <span class="stat-chip s-learned">✓ Выучил: ${st.counts.learned}</span>
          <span class="stat-chip s-know">◐ Знаю базу: ${st.counts.know}</span>
          <span class="stat-chip s-review">! Подучить: ${st.counts.review}</span>
          <span class="stat-chip">○ Не начато: ${st.counts.none}</span>
          <span class="stat-chip">Осталось ~${hrs} ч чтения</span>
        </div>
        <div style="display:flex;gap:10px;margin-top:auto;">
          <button class="primary-btn" data-switch-view="${key}">Открыть все ${st.total} тем →</button>
          <a class="att-link" href="${encodeRelPath(info.masterDoc)}" target="_blank">Полный конспект</a>
        </div>
      </div>`;
  }

  function matchesSearch(topic, q) {
    if (!q) return true;
    const needle = q.toLowerCase();
    const hay = [
      topic.title,
      topic.subtitle,
      topic.group,
      ...(topic.troykaSummary || []),
      ...(topic.sections || []).map((s) => s.heading + " " + s.html),
      ...(topic.codeBlocks || []).map((c) => c.title + " " + c.code),
      ...(topic.flashcards || []).map((f) => f.q + " " + f.a)
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(needle);
  }

  function renderSubjectView(root, subj) {
    const allSubjTopics = KB.topics.filter((t) => t.subject === subj);
    const filtered = allSubjTopics.filter((t) => {
      if (ui.statusFilter !== "all" && getStatus(t.id) !== ui.statusFilter) return false;
      if (ui.prioFilter === "critical" && t.priority !== "critical") return false;
      if (!matchesSearch(t, ui.search)) return false;
      return true;
    });

    let activeId = ui.selectedTopic[subj];
    if (!filtered.some((t) => t.id === activeId) && filtered.length > 0) {
      activeId = filtered[0].id;
      ui.selectedTopic[subj] = activeId;
    }
    const current = topicMap[activeId] || allSubjTopics[0];

    const groups = [];
    filtered.forEach((t) => {
      let g = groups.find((x) => x.name === t.group);
      if (!g) {
        g = { name: t.group, items: [] };
        groups.push(g);
      }
      g.items.push(t);
    });

    const curStatus = getStatus(current.id);
    const curNote = userState.notes[current.id] || "";
    const curIdxInAll = allSubjTopics.findIndex((t) => t.id === current.id);
    const prevTopic = curIdxInAll > 0 ? allSubjTopics[curIdxInAll - 1] : null;
    const nextTopic = curIdxInAll < allSubjTopics.length - 1 ? allSubjTopics[curIdxInAll + 1] : null;

    updateTopbar({
      idx: curIdxInAll,
      total: allSubjTopics.length,
      title: current.title,
      prevId: prevTopic ? prevTopic.id : null,
      nextId: nextTopic ? nextTopic.id : null
    });

    // Наполняем выдвижную панель со списком тем (скрыта, пока пользователь её не откроет)
    const topicsDrawer = document.getElementById("topics-drawer");
    if (topicsDrawer) {
      topicsDrawer.innerHTML = `
        <div class="topics-drawer-head">
          <div>
            <div class="topics-drawer-title">${subj === "bd" ? "🗄 Большие данные" : "⚙️ Язык C++ и билеты"}</div>
            <div class="topics-drawer-sub">${filtered.length} из ${allSubjTopics.length} тем</div>
          </div>
          <button type="button" class="drawer-close-btn" id="topics-drawer-close" title="Закрыть список (Esc)">✕</button>
        </div>
        <div class="topics-drawer-filters">
          <input id="topic-search" class="search-input" type="search" placeholder="Поиск по темам, SQL, C++..." value="${escapeHtml(ui.search)}"/>
          <div class="topics-drawer-selects">
            <select id="status-filter" class="filter-select">
              <option value="all" ${ui.statusFilter === "all" ? "selected" : ""}>Все статусы (${allSubjTopics.length})</option>
              <option value="none" ${ui.statusFilter === "none" ? "selected" : ""}>○ Не начато</option>
              <option value="review" ${ui.statusFilter === "review" ? "selected" : ""}>! Надо подучить</option>
              <option value="know" ${ui.statusFilter === "know" ? "selected" : ""}>◐ Знаю базу</option>
              <option value="learned" ${ui.statusFilter === "learned" ? "selected" : ""}>✓ Выучил</option>
            </select>
            <select id="prio-filter" class="filter-select">
              <option value="all" ${ui.prioFilter === "all" ? "selected" : ""}>Все темы</option>
              <option value="critical" ${ui.prioFilter === "critical" ? "selected" : ""}>Только «База на 3»</option>
            </select>
          </div>
        </div>
        <div class="topics-drawer-list">
          ${
            groups.length === 0
              ? `<div style="padding:18px;color:var(--fg-muted);font-size:13px;">Ничего не найдено под выбранные фильтры. Сбрось фильтр выше.</div>`
              : groups
                  .map(
                    (g) => `
                  <div class="group-header">${escapeHtml(g.name)}</div>
                  ${g.items
                    .map((t) => {
                      const st = getStatus(t.id);
                      const sm = STATUS_META[st];
                      const pm = PRIO_META[t.priority];
                      return `
                        <div class="topic-row ${t.id === current.id ? "selected" : ""}" data-select-topic="${t.id}">
                          <button class="status-dot-btn ${sm.cls}" data-cycle-topic="${t.id}" title="Нажми, чтобы сменить статус (${sm.label})">${sm.short}</button>
                          <div>
                            <div class="topic-row-title">${escapeHtml(t.title)}</div>
                            <div class="topic-row-meta">
                              <span class="prio-tag ${pm.cls}">${pm.label}</span>
                              <span>~${t.studyMinutes} мин</span>
                              <span>• ${sm.label}</span>
                            </div>
                          </div>
                        </div>`;
                    })
                    .join("")}`
                  )
                  .join("")
          }
        </div>
      `;

      const closeBtn = document.getElementById("topics-drawer-close");
      if (closeBtn) closeBtn.addEventListener("click", closeAllDrawers);

      const searchEl = document.getElementById("topic-search");
      if (searchEl) {
        searchEl.addEventListener("input", (e) => {
          ui.search = e.target.value;
          const pos = e.target.selectionStart;
          renderSubjectView(root, subj);
          const again = document.getElementById("topic-search");
          if (again) {
            again.focus();
            again.setSelectionRange(pos, pos);
          }
        });
      }
      const stFilter = document.getElementById("status-filter");
      if (stFilter) {
        stFilter.addEventListener("change", (e) => {
          ui.statusFilter = e.target.value;
          renderSubjectView(root, subj);
        });
      }
      const prFilter = document.getElementById("prio-filter");
      if (prFilter) {
        prFilter.addEventListener("change", (e) => {
          ui.prioFilter = e.target.value;
          renderSubjectView(root, subj);
        });
      }
      topicsDrawer.querySelectorAll("[data-select-topic]").forEach((el) => {
        el.addEventListener("click", () => {
          ui.selectedTopic[subj] = el.getAttribute("data-select-topic");
          closeAllDrawers();
          renderSubjectView(root, subj);
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
      });
      topicsDrawer.querySelectorAll("[data-cycle-topic]").forEach((el) => {
        el.addEventListener("click", (ev) => cycleStatus(el.getAttribute("data-cycle-topic"), ev));
      });
    }

    root.innerHTML = `
      <div class="study-layout study-layout-focus">
        <article class="reader-pane">
          <div class="reader-top-bar">
            <div class="status-segmented">
              ${STATUS_ORDER.map((st) => {
                const activeCls = curStatus === st ? `active-${st}` : "";
                return `<button class="st-btn ${activeCls}" data-set-status="${st}">${STATUS_META[st].short} ${STATUS_META[st].label}</button>`;
              }).join("")}
            </div>
            <div style="font-size:12.5px;color:var(--fg-muted);">
              План: <b>${current.studyDay}</b> • Время: <b>~${current.studyMinutes} мин</b>
            </div>
          </div>

          <h2 class="reader-title">${escapeHtml(current.title)}</h2>
          <div class="reader-subtitle">${escapeHtml(current.subtitle)}</div>

          ${renderQuickDeepBar(current)}
          ${renderCoveredQuestionsBox(current)}

          <section class="troyka-box">
            <h3>Главное на оценку «3» (выжимка за 60 секунд — отвечай это!)</h3>
            <ul>
              ${current.troykaSummary.map((item) => `<li>${item}</li>`).join("")}
            </ul>
          </section>

          ${
            current.manualFixes && current.manualFixes.length
              ? `<section class="fix-box">
                  <h3>Осторожно: исправленные ошибки и опечатки в методичках/билетах!</h3>
                  ${current.manualFixes
                    .map(
                      (f) => `
                    <div class="fix-item">
                      <div class="fix-wrong">✗ В методичке: ${escapeHtml(f.wrong)}</div>
                      <div class="fix-right">✓ Как правильно: ${escapeHtml(f.right)}</div>
                      <div class="fix-why">${escapeHtml(f.why)}</div>
                    </div>`
                    )
                    .join("")}
                </section>`
              : ""
          }

          ${
            current.vizId && VIZ[current.vizId]
              ? `<section class="viz-box">
                  <h4>${escapeHtml(VIZ[current.vizId].title)}</h4>
                  ${VIZ[current.vizId].render()}
                </section>`
              : ""
          }

          ${
            !userState.expressMode
              ? current.sections
                  .map(
                    (sec, secIdx) => `
                <section class="theory-section" id="theory-sec-${secIdx}">
                  ${renderSectionQuestionBadges(sec)}
                  <h3><span style="color:var(--fg-muted);font-weight:600;margin-right:6px;">§${secIdx + 1}.</span>${escapeHtml(sec.heading)}</h3>
                  <div>${sec.html}</div>
                </section>`
                  )
                  .join("")
              : `<div style="padding:12px 14px;margin-bottom:18px;border-radius:10px;background:var(--bg-elev);font-size:13px;color:var(--fg-muted);">
                  Включён <b>Экспресс-режим</b> (подробная теория скрыта для быстрого повтора перед экзаменом). Сними галочку сверху, чтобы развернуть полный разбор.
                </div>`
          }

          ${
            current.codeBlocks && current.codeBlocks.length
              ? `<section class="theory-section">
                  <h3>Код / SQL без ошибок (готово к запуску и ответу)</h3>
                  ${current.codeBlocks
                    .map(
                      (cb, idx) => `
                    <div class="code-card">
                      <div class="code-card-head">
                        <span>${escapeHtml(cb.title)} (${cb.lang.toUpperCase()})</span>
                        <button class="copy-btn" data-copy-idx="${idx}">Скопировать код</button>
                      </div>
                      <pre><code>${escapeHtml(cb.code)}</code></pre>
                    </div>`
                    )
                    .join("")}
                </section>`
              : ""
          }

          ${renderDeepResourcesSection(current)}
          ${renderYoutubeSection(current)}

          ${
            current.flashcards && current.flashcards.length
              ? `<section class="theory-section">
                  <h3>Проверь себя: что спросит преподаватель по этой теме (${current.flashcards.length})</h3>
                  <div class="fc-list">
                    ${current.flashcards
                      .map((fc) => {
                        const secIdx = guessBestSectionForFlashcard(current, fc);
                        const secObj = (current.sections || [])[secIdx];
                        return `
                      <div class="fc-item" data-toggle-fc>
                        <div class="fc-q"><span>❓ ${escapeHtml(fc.q)}</span><span style="color:var(--primary);font-size:12px;">Показать ответ</span></div>
                        <div class="fc-a">
                          <div><b>Ответ:</b> ${escapeHtml(fc.a)}</div>
                          ${
                            secObj
                              ? `<button type="button" class="fc-jump-btn" data-jump-sec="${secIdx}">📍 Показать в теории: §${secIdx + 1}. ${escapeHtml(secObj.heading)}</button>`
                              : ""
                          }
                        </div>
                      </div>`;
                      })
                      .join("")}
                  </div>
                </section>`
              : ""
          }

          <section class="theory-section">
            <h3>Все исходные файлы темы в папке базы знаний</h3>
            <div class="att-chips">
              ${current.attachments
                .map(
                  (att) =>
                    `<a class="att-link" href="${encodeRelPath(att.path)}" target="_blank">📄 ${escapeHtml(att.label)}</a>`
                )
                .join("")}
            </div>
          </section>

          <section class="theory-section" style="margin-bottom:0;">
            <h3>Твои личные заметки по теме (сохраняются автоматически)</h3>
            <textarea id="topic-note-input" class="notes-area" placeholder="Запиши сюда своими словами шпаргалку или вопрос, который нужно уточнить...">${escapeHtml(curNote)}</textarea>
          </section>

          <div class="reader-nav-footer">
            <div>
              ${
                prevTopic
                  ? `<button class="ghost-btn" data-select-topic="${prevTopic.id}">← Предыдущая тема</button>`
                  : ""
              }
            </div>
            <div style="display:flex;gap:8px;">
              ${
                curStatus !== "learned"
                  ? `<button class="primary-btn" data-mark-and-next="${current.id}">✓ Отметить «Выучил» ${nextTopic ? "и дальше →" : ""}</button>`
                  : nextTopic
                  ? `<button class="primary-btn" data-select-topic="${nextTopic.id}">Следующая тема →</button>`
                  : ""
              }
            </div>
          </div>
        </article>
      </div>
    `;

    root.querySelectorAll("[data-select-topic]").forEach((el) => {
      el.addEventListener("click", () => {
        ui.selectedTopic[subj] = el.getAttribute("data-select-topic");
        renderSubjectView(root, subj);
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    root.querySelectorAll("[data-set-status]").forEach((el) => {
      el.addEventListener("click", () => setStatus(current.id, el.getAttribute("data-set-status")));
    });

    const markNextBtn = root.querySelector("[data-mark-and-next]");
    if (markNextBtn) {
      markNextBtn.addEventListener("click", () => {
        userState.statuses[current.id] = "learned";
        syncTopicToServer(current.id, { status: "learned" });
        if (nextTopic) ui.selectedTopic[subj] = nextTopic.id;
        updateSidebarProgress();
        renderSubjectView(root, subj);
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    root.querySelectorAll("[data-toggle-fc]").forEach((el) => {
      el.addEventListener("click", (ev) => {
        if (ev.target.closest("[data-jump-sec]")) return;
        el.classList.toggle("open");
      });
    });

    root.querySelectorAll("[data-jump-sec]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const secIdx = Number(btn.getAttribute("data-jump-sec"));
        if (userState.expressMode) {
          userState.expressMode = false;
          syncPrefsToServer();
          renderSubjectView(root, subj);
          requestAnimationFrame(() => scrollToAndHighlightSection(secIdx));
        } else {
          scrollToAndHighlightSection(secIdx);
        }
      });
    });

    root.querySelectorAll("[data-open-qmap]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openQuestionMap(btn.getAttribute("data-open-qmap"), "");
      });
    });

    root.querySelectorAll("[data-copy-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-copy-idx"));
        const code = current.codeBlocks[idx].code;
        navigator.clipboard.writeText(code).then(() => {
          btn.textContent = "Скопировано ✓";
          setTimeout(() => (btn.textContent = "Скопировать код"), 1500);
        });
      });
    });

    root.querySelectorAll("[data-open-res-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-open-res-idx"));
        const r = (current.fullResources || [])[idx];
        if (r) openDocModal(r.title, r.path);
      });
    });

    root.querySelectorAll("[data-scroll-yt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const el = document.getElementById("topic-yt-section");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });

    const noteInput = document.getElementById("topic-note-input");
    if (noteInput) {
      noteInput.addEventListener("input", (e) => {
        const val = e.target.value;
        const tid = current.id;
        userState.notes[tid] = val;
        if (noteSaveTimers[tid]) clearTimeout(noteSaveTimers[tid]);
        noteSaveTimers[tid] = setTimeout(() => {
          syncTopicToServer(tid, { note: val });
          delete noteSaveTimers[tid];
        }, 350);
      });
      noteInput.addEventListener("blur", (e) => {
        const tid = current.id;
        if (noteSaveTimers[tid]) {
          clearTimeout(noteSaveTimers[tid]);
          delete noteSaveTimers[tid];
          syncTopicToServer(tid, { note: e.target.value });
        }
      });
    }
  }

  function renderScheduleView(root) {
    const todayIso = new Date().toISOString().slice(0, 10);
    root.innerHTML = `
      <div class="next-up-panel">
        <h3>Календарный план подготовки без выгорания (21 декабря — 12 января)</h3>
        <div style="font-size:13.5px;color:var(--fg-muted);">
          Нагрузка рассчитана на <b>45–80 минут в день</b> с выходным 1 января. До <b>9 января</b> плавно закрываем все вопросы Коллоквиумов 1–2 и Лаб 1–8 по Большим данным параллельно с базой C++, а с <b>9 по 11 января</b> добиваем билеты и конструктор задач по C++!
        </div>
      </div>
      <div class="schedule-grid">
        ${KB.schedule
          .map((day) => {
            const isExam = day.date === "2027-01-09" || day.date === "2027-01-12";
            const isToday = day.date === todayIso;
            const mins = day.topicIds.reduce((acc, id) => acc + (topicMap[id] ? topicMap[id].studyMinutes : 0), 0);
            const doneAll =
              day.topicIds.length > 0 &&
              day.topicIds.every((id) => {
                const st = getStatus(id);
                return st === "learned" || st === "know";
              });
            return `
              <div class="day-card ${isExam ? "exam-day" : ""} ${isToday ? "today-card" : ""}">
                <div class="day-head">
                  <span class="day-date">${doneAll ? "✅ " : ""}${escapeHtml(day.label)}</span>
                  <span class="day-phase">${mins ? `~${mins} мин` : escapeHtml(day.phase)}</span>
                </div>
                <div style="font-size:12px;font-weight:700;color:var(--primary);">${escapeHtml(day.phase)}</div>
                <p class="day-focus">${escapeHtml(day.focus)}</p>
                <div class="day-topics">
                  ${day.topicIds
                    .map((tid) => {
                      const t = topicMap[tid];
                      const st = getStatus(tid);
                      return `
                        <button class="day-topic-btn" data-open-topic="${tid}">
                          <span class="status-dot-btn ${STATUS_META[st].cls}" style="width:20px;height:20px;font-size:11px;">${STATUS_META[st].short}</span>
                          <span style="font-weight:700;color:${t.subject === "bd" ? "var(--emerald)" : "var(--amber)"};">[${t.subject === "bd" ? "БД" : "C++"}]</span>
                          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(t.title)}</span>
                        </button>`;
                    })
                    .join("")}
                </div>
              </div>`;
          })
          .join("")}
      </div>
    `;

    root.querySelectorAll("[data-open-topic]").forEach((el) => {
      el.addEventListener("click", () => openTopic(el.getAttribute("data-open-topic")));
    });
  }

  function renderQuestionMapView(root) {
    const allQ = KB.questionMap || [];
    const cats = [
      { id: "all", label: "Все вопросы" },
      { id: "bd-c1", label: "БД • Коллоквиум №1" },
      { id: "bd-c2", label: "БД • Коллоквиум №2" },
      { id: "bd-lab", label: "БД • Лабы №1–8" },
      { id: "cpp-exam", label: "C++ • Билеты 5 и 9" },
      { id: "cpp-oop", label: "C++ • ООП (Темы 1–9)" },
      { id: "cpp-proc", label: "C++ • База (Темы 1–8)" }
    ];

    const countByCat = { all: allQ.length };
    allQ.forEach((q) => {
      countByCat[q.category] = (countByCat[q.category] || 0) + 1;
    });

    const needle = (ui.qmapSearch || "").trim().toLowerCase();
    const filtered = allQ.filter((q) => {
      if (ui.qmapCategory !== "all" && q.category !== ui.qmapCategory) return false;
      if (!needle) return true;
      const t = topicMap[q.topicId];
      const sec = t && t.sections ? t.sections[q.sectionIndex] : null;
      const hay = [
        q.sourceLabel,
        q.num,
        q.question,
        q.whereHint,
        t ? t.title : "",
        sec ? sec.heading : ""
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(needle);
    });

    const groups = [];
    filtered.forEach((q) => {
      let g = groups.find((x) => x.name === q.sourceLabel);
      if (!g) {
        g = { name: q.sourceLabel, category: q.category, items: [] };
        groups.push(g);
      }
      g.items.push(q);
    });

    root.innerHTML = `
      <div class="next-up-panel">
        <h3>🗺 Карта вопросов: Коллоквиумы, Лабы и Билеты → Точный раздел теории</h3>
        <div style="font-size:13.5px;color:var(--fg-muted);">
          Для каждого официального вопроса указан не просто блок, а <b>конкретный раздел теории (§)</b>, где лежит ответ. Нажми «Открыть ответ в теории» — сайт сразу прокрутит к нужному разделу и подсветит его.
        </div>
      </div>

      <div class="toolbar">
        <input id="qmap-search" class="search-input" type="search" placeholder="Поиск по вопросу (например: Big Data, Чисхолм, Iceberg, индексы, vtable, агрегация)..." value="${escapeHtml(ui.qmapSearch)}"/>
      </div>

      <div class="qmap-filter-bar">
        ${cats
          .map(
            (c) =>
              `<button class="qmap-cat-btn ${ui.qmapCategory === c.id ? "active" : ""}" data-qmap-cat="${c.id}">${escapeHtml(c.label)} (${countByCat[c.id] || 0})</button>`
          )
          .join("")}
      </div>

      ${
        groups.length === 0
          ? `<div class="next-up-panel" style="color:var(--fg-muted);">По запросу ничего не найдено. Попробуй другое слово или выбери категорию «Все вопросы».</div>`
          : groups
              .map(
                (g) => `
              <section class="qmap-group">
                <h4 class="qmap-group-title">
                  <span class="q-src-badge cat-${escapeHtml(g.category)}">${escapeHtml(g.name)}</span>
                  <span style="font-size:12px;color:var(--fg-muted);font-weight:600;">${g.items.length} вопр.</span>
                </h4>
                <div class="qmap-list">
                  ${g.items
                    .map((q) => {
                      const t = topicMap[q.topicId];
                      const sec = t && t.sections ? t.sections[q.sectionIndex] : null;
                      const st = getStatus(q.topicId);
                      const sm = STATUS_META[st];
                      return `
                        <div class="qmap-card">
                          <div class="qmap-card-left">
                            <div class="qmap-card-top">
                              <span class="status-dot-btn ${sm.cls}" style="width:22px;height:22px;font-size:11px;cursor:default;" title="Статус блока: ${sm.label}">${sm.short}</span>
                              <span class="q-src-badge cat-${escapeHtml(q.category)}">${escapeHtml(q.sourceLabel)} • ${escapeHtml(q.num)}</span>
                            </div>
                            <div class="qmap-q-title">${escapeHtml(q.question)}</div>
                            <div class="qmap-where">
                              <span>📍 <b>Где ответ:</b></span>
                              <span>${escapeHtml(t ? t.title : q.topicId)}</span>
                              <span>→</span>
                              <strong>§${q.sectionIndex + 1}. ${escapeHtml(sec ? sec.heading : q.whereHint)}</strong>
                            </div>
                          </div>
                          <button class="primary-btn qmap-go-btn" data-go-topic="${escapeHtml(q.topicId)}" data-go-sec="${q.sectionIndex}">Открыть ответ в теории →</button>
                        </div>`;
                    })
                    .join("")}
                </div>
              </section>`
              )
              .join("")
      }
    `;

    const sInput = document.getElementById("qmap-search");
    if (sInput) {
      sInput.addEventListener("input", (e) => {
        ui.qmapSearch = e.target.value;
        const pos = e.target.selectionStart;
        renderQuestionMapView(root);
        const again = document.getElementById("qmap-search");
        if (again) {
          again.focus();
          again.setSelectionRange(pos, pos);
        }
      });
    }

    root.querySelectorAll("[data-qmap-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.qmapCategory = btn.getAttribute("data-qmap-cat");
        renderQuestionMapView(root);
      });
    });

    root.querySelectorAll("[data-go-topic]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tid = btn.getAttribute("data-go-topic");
        const secIdx = Number(btn.getAttribute("data-go-sec"));
        openTopicSection(tid, secIdx);
      });
    });
  }

  function renderVideosView(root) {
    const allVids = collectAllVideos();
    const counts = {
      all: allVids.length,
      "cpp-missing": allVids.filter((v) => v.missingFromDudar).length,
      cpp: allVids.filter((v) => v.subject === "cpp").length,
      bd: allVids.filter((v) => v.subject === "bd").length
    };

    const needle = (ui.videosSearch || "").trim().toLowerCase();
    const filtered = allVids.filter((v) => {
      if (ui.videosFilter === "cpp-missing" && !v.missingFromDudar) return false;
      if (ui.videosFilter === "cpp" && v.subject !== "cpp") return false;
      if (ui.videosFilter === "bd" && v.subject !== "bd") return false;
      if (!needle) return true;
      const hay = [v.title, v.channel, v.topic.title, v.group, v.whyText].join(" ").toLowerCase();
      return hay.includes(needle);
    });

    const groups = [];
    filtered.forEach((v) => {
      let g = groups.find((x) => x.name === v.group);
      if (!g) {
        g = { name: v.group, subject: v.subject, items: [] };
        groups.push(g);
      }
      g.items.push(v);
    });

    const tabs = [
      { id: "all", label: `Все видео (${counts.all})` },
      { id: "cpp-missing", label: `🔥 C++: чего нет у Дударя (${counts["cpp-missing"]})` },
      { id: "cpp", label: `⚙️ Весь C++ (${counts.cpp})` },
      { id: "bd", label: `🗄 Большие данные (${counts.bd})` }
    ];

    root.innerHTML = `
      <div class="next-up-panel">
        <h3>🎬 Видео-плейлист: все уроки на русском в одном месте</h3>
        <div style="font-size:13.5px;color:var(--fg-muted);">
          Если устал читать теорию — просто включай ролики подряд. Под каждым видео указано, <b>для каких именно вопросов экзамена и билетов оно нужно</b>. Вкладка <b>«🔥 C++: чего нет у Дударя»</b> собирает ровно те темы ООП, которых нет в 26-урочном плейлисте на Rutube.
        </div>
      </div>

      <div class="toolbar">
        <input id="videos-search" class="search-input" type="search" placeholder="Поиск по видео (например: virtual, копирование, операторы, шаблоны, Iceberg, индексы)..." value="${escapeHtml(ui.videosSearch)}"/>
      </div>

      <div class="qmap-filter-bar">
        ${tabs
          .map(
            (t) =>
              `<button class="qmap-cat-btn ${ui.videosFilter === t.id ? "active" : ""}" data-vid-filter="${t.id}">${escapeHtml(t.label)}</button>`
          )
          .join("")}
      </div>

      ${
        groups.length === 0
          ? `<div class="next-up-panel" style="color:var(--fg-muted);">Видео по запросу не найдены. Попробуй другое слово или вкладку «Все видео».</div>`
          : groups
              .map(
                (g) => `
              <section class="qmap-group">
                <h4 class="qmap-group-title">
                  <span class="q-src-badge ${g.subject === "bd" ? "cat-bd-c2" : "cat-cpp-oop"}">${g.subject === "bd" ? "БД" : "C++"}</span>
                  <span>${escapeHtml(g.name)}</span>
                  <span style="font-size:12px;color:var(--fg-muted);font-weight:600;">${g.items.length} видео</span>
                </h4>
                <div class="yt-grid ${balancedGridClass(g.items.length)}">
                  ${g.items
                    .map(
                      (v) => `
                    <div class="vid-hub-card">
                      <a class="vid-hub-thumb" href="${escapeHtml(v.url)}" target="_blank" rel="noopener">
                        <div class="yt-thumb-wrap">
                          <img src="https://i.ytimg.com/vi/${escapeHtml(v.videoId)}/mqdefault.jpg" loading="lazy" alt="${escapeHtml(v.title)}" onerror="this.style.display='none'"/>
                          <span class="yt-play-badge">▶ Смотреть</span>
                          <span class="yt-dur-badge">${escapeHtml(v.duration)}</span>
                        </div>
                      </a>
                      <div class="vid-hub-body">
                        <div class="vid-hub-badges">
                          <span class="q-src-badge ${v.subject === "bd" ? "cat-bd-c1" : "cat-cpp-oop"}">${escapeHtml(v.channel)}</span>
                          ${v.missingFromDudar ? `<span class="q-src-badge cat-cpp-exam">★ Нет у Дударя</span>` : ""}
                        </div>
                        <div class="vid-hub-title">${escapeHtml(v.title)}</div>
                        <div class="vid-hub-why">
                          <b>🎯 Зачем смотреть:</b> ${escapeHtml(v.whyText)}
                        </div>
                        <div class="vid-hub-actions">
                          <a class="primary-btn" href="${escapeHtml(v.url)}" target="_blank" rel="noopener">▶ YouTube ↗</a>
                          <button type="button" class="ghost-btn" data-open-topic="${escapeHtml(v.topic.id)}">📖 К теории</button>
                        </div>
                      </div>
                    </div>`
                    )
                    .join("")}
                </div>
              </section>`
              )
              .join("")
      }
    `;

    const sInput = document.getElementById("videos-search");
    if (sInput) {
      sInput.addEventListener("input", (e) => {
        ui.videosSearch = e.target.value;
        const pos = e.target.selectionStart;
        renderVideosView(root);
        const again = document.getElementById("videos-search");
        if (again) {
          again.focus();
          again.setSelectionRange(pos, pos);
        }
      });
    }

    root.querySelectorAll("[data-vid-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.videosFilter = btn.getAttribute("data-vid-filter");
        renderVideosView(root);
      });
    });

    root.querySelectorAll("[data-open-topic]").forEach((btn) => {
      btn.addEventListener("click", () => openTopic(btn.getAttribute("data-open-topic")));
    });
  }

  function renderTrainerView(root) {
    const deck = [];
    KB.topics.forEach((t) => {
      if (ui.trainerSubject !== "all" && t.subject !== ui.trainerSubject) return;
      const st = getStatus(t.id);
      if (ui.trainerOnlyUnlearned && (st === "learned" || st === "know")) return;
      (t.flashcards || []).forEach((fc) => {
        deck.push({ topic: t, q: fc.q, a: fc.a });
      });
    });

    if (ui.trainerIdx >= deck.length) ui.trainerIdx = 0;
    const card = deck[ui.trainerIdx];

    root.innerHTML = `
      <div class="toolbar">
        <select id="tr-subj" class="filter-select">
          <option value="all" ${ui.trainerSubject === "all" ? "selected" : ""}>Оба экзамена (БД + C++)</option>
          <option value="bd" ${ui.trainerSubject === "bd" ? "selected" : ""}>Только Большие данные (Новиков — 9 янв)</option>
          <option value="cpp" ${ui.trainerSubject === "cpp" ? "selected" : ""}>Только C++ (Скляренко — 12 янв)</option>
        </select>
        <label class="express-toggle">
          <input id="tr-unlearned" type="checkbox" ${ui.trainerOnlyUnlearned ? "checked" : ""}/>
          Только из невыученных тем («Не начато» и «Надо подучить»)
        </label>
        <button id="tr-shuffle" class="ghost-btn">Случайный вопрос 🎲</button>
      </div>

      ${
        !card
          ? `<div class="trainer-card"><h3>В этой выборке все темы уже изучены! 🎉</h3><p style="color:var(--fg-muted);">Сними галочку «Только из невыученных тем», чтобы погонять все 119 вопросов.</p></div>`
          : (() => {
              const bestSecIdx = guessBestSectionForFlashcard(card.topic, card);
              const bestSec = (card.topic.sections || [])[bestSecIdx];
              const qRefs = (bestSec && bestSec.answersQuestions) || [];
              const firstRef = qRefs[0];
              return `<div class="trainer-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:12.5px;color:var(--fg-muted);">
                <span>Карточка <b>${ui.trainerIdx + 1}</b> из <b>${deck.length}</b> ${
                  firstRef
                    ? `<span class="q-src-badge cat-${escapeHtml(firstRef.category)}" style="margin-left:6px;">${escapeHtml(firstRef.sourceLabel)} • ${escapeHtml(firstRef.num)}</span>`
                    : ""
                }</span>
                <button class="ghost-btn" data-open-sec-topic="${card.topic.id}" data-open-sec-idx="${bestSecIdx}">📍 К разделу теории (§${bestSecIdx + 1}) →</button>
              </div>
              <div class="trainer-q">${escapeHtml(card.q)}</div>
              ${
                ui.trainerShowAnswer
                  ? `<div class="trainer-a"><b>Эталонный ответ:</b><br>${escapeHtml(card.a)}${
                      bestSec
                        ? `<div style="margin-top:8px;font-size:12px;color:var(--fg-muted);">📍 Подробная теория: <b>${escapeHtml(card.topic.title)}</b> → <b>§${bestSecIdx + 1}. ${escapeHtml(bestSec.heading)}</b></div>`
                        : ""
                    }</div>`
                  : `<div style="margin:26px 0;"><button id="tr-reveal" class="primary-btn">Показать ответ</button></div>`
              }
              <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
                <button id="tr-prev" class="ghost-btn">← Назад</button>
                <button id="tr-next" class="primary-btn">Следующий вопрос →</button>
              </div>
            </div>`;
            })()
      }
    `;

    document.getElementById("tr-subj").addEventListener("change", (e) => {
      ui.trainerSubject = e.target.value;
      ui.trainerIdx = 0;
      ui.trainerShowAnswer = false;
      renderTrainerView(root);
    });
    document.getElementById("tr-unlearned").addEventListener("change", (e) => {
      ui.trainerOnlyUnlearned = e.target.checked;
      ui.trainerIdx = 0;
      ui.trainerShowAnswer = false;
      renderTrainerView(root);
    });
    document.getElementById("tr-shuffle").addEventListener("click", () => {
      if (deck.length > 1) {
        ui.trainerIdx = Math.floor(Math.random() * deck.length);
        ui.trainerShowAnswer = false;
        renderTrainerView(root);
      }
    });
    const rev = document.getElementById("tr-reveal");
    if (rev) {
      rev.addEventListener("click", () => {
        ui.trainerShowAnswer = true;
        renderTrainerView(root);
      });
    }
    const prev = document.getElementById("tr-prev");
    if (prev) {
      prev.addEventListener("click", () => {
        ui.trainerIdx = (ui.trainerIdx - 1 + deck.length) % deck.length;
        ui.trainerShowAnswer = false;
        renderTrainerView(root);
      });
    }
    const next = document.getElementById("tr-next");
    if (next) {
      next.addEventListener("click", () => {
        ui.trainerIdx = (ui.trainerIdx + 1) % deck.length;
        ui.trainerShowAnswer = false;
        renderTrainerView(root);
      });
    }
    root.querySelectorAll("[data-open-topic]").forEach((el) => {
      el.addEventListener("click", () => openTopic(el.getAttribute("data-open-topic")));
    });
    root.querySelectorAll("[data-open-sec-topic]").forEach((el) => {
      el.addEventListener("click", () =>
        openTopicSection(el.getAttribute("data-open-sec-topic"), Number(el.getAttribute("data-open-sec-idx")))
      );
    });
  }

  function applyTheme() {
    document.body.classList.toggle("light-theme", userState.theme === "light");
    const btn = document.getElementById("theme-btn");
    if (btn) btn.textContent = userState.theme === "light" ? "🌙 Тёмная тема" : "☀️ Светлая тема";
  }

  function render() {
    if (!currentUser || !KB) return;
    applyTheme();
    updateSidebarProgress();

    const logoutBtn = document.getElementById("logout-btn");
    if (logoutBtn) {
      logoutBtn.textContent = `🚪 Выйти (${currentUser.username})`;
    }

    document.querySelectorAll(".nav-btn[data-nav]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-nav") === ui.view);
    });

    const main = document.getElementById("main-view");
    if (ui.view === "dashboard") {
      updateTopbar();
      renderDashboard(main);
    } else if (ui.view === "bd") {
      renderSubjectView(main, "bd");
    } else if (ui.view === "cpp") {
      renderSubjectView(main, "cpp");
    } else if (ui.view === "qmap") {
      updateTopbar();
      renderQuestionMapView(main);
    } else if (ui.view === "videos") {
      updateTopbar();
      renderVideosView(main);
    } else if (ui.view === "schedule") {
      updateTopbar();
      renderScheduleView(main);
    } else if (ui.view === "trainer") {
      updateTopbar();
      renderTrainerView(main);
    }
  }

  function updateAuthFormUI() {
    document.querySelectorAll(".auth-tab[data-auth-mode]").forEach((tab) => {
      tab.classList.toggle("active", tab.getAttribute("data-auth-mode") === authMode);
    });
    const inviteWrap = document.getElementById("auth-invite-wrap");
    const inviteInput = document.getElementById("auth-invite");
    const pwInput = document.getElementById("auth-password");
    const submitBtn = document.getElementById("auth-submit");
    const errBox = document.getElementById("auth-error");
    if (errBox) errBox.style.display = "none";

    const showInvite = authMode === "register" && authConfig.inviteRequired;
    if (inviteWrap) inviteWrap.style.display = showInvite ? "flex" : "none";
    if (inviteInput) inviteInput.required = showInvite;
    if (pwInput) pwInput.setAttribute("autocomplete", authMode === "register" ? "new-password" : "current-password");
    if (submitBtn) submitBtn.textContent = authMode === "register" ? "Создать личный аккаунт" : "Войти в базу знаний";
  }

  function showAuthError(msg) {
    const errBox = document.getElementById("auth-error");
    if (!errBox) return;
    errBox.textContent = msg;
    errBox.style.display = "block";
  }

  function handleSignedOut() {
    closeDocModal();
    currentUser = null;
    userState = emptyUserState();
    const main = document.getElementById("main-view");
    if (main) main.innerHTML = "";
    document.getElementById("app-shell").style.display = "none";
    document.getElementById("auth-gate").style.display = "flex";
    document.body.classList.remove("light-theme");
    updateAuthFormUI();
  }

  async function enterAuthenticatedSession(username) {
    currentUser = { username };
    await ensureProtectedBundlesLoaded();
    const progRes = await apiFetch("/api/progress");
    if (progRes.ok && progRes.data) {
      userState = {
        statuses: progRes.data.statuses || {},
        notes: progRes.data.notes || {},
        theme: progRes.data.theme || "dark",
        expressMode: Boolean(progRes.data.expressMode)
      };
    } else {
      userState = emptyUserState();
    }
    document.getElementById("auth-gate").style.display = "none";
    document.getElementById("app-shell").style.display = "block";
    render();
  }

  document.addEventListener("DOMContentLoaded", async () => {
    document.querySelectorAll(".auth-tab[data-auth-mode]").forEach((tab) => {
      tab.addEventListener("click", () => {
        authMode = tab.getAttribute("data-auth-mode");
        updateAuthFormUI();
      });
    });

    const authForm = document.getElementById("auth-form");
    if (authForm) {
      authForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (window.location.protocol === "file:") {
          showAuthError("Для работы авторизации и БД запусти сервер (node server.js или Открыть_сайт_подготовки.command).");
          return;
        }
        const submitBtn = document.getElementById("auth-submit");
        const username = document.getElementById("auth-username").value.trim();
        const password = document.getElementById("auth-password").value;
        const inviteCode = document.getElementById("auth-invite").value.trim();

        submitBtn.disabled = true;
        try {
          const endpoint = authMode === "register" ? "/api/auth/register" : "/api/auth/login";
          const payload = authMode === "register" ? { username, password, inviteCode } : { username, password };
          const res = await apiFetch(endpoint, { method: "POST", body: payload });
          if (!res.ok) {
            showAuthError((res.data && res.data.error) || "Ошибка авторизации.");
            return;
          }
          document.getElementById("auth-password").value = "";
          await enterAuthenticatedSession(res.data.username);
        } catch (_) {
          showAuthError("Не удалось связаться с сервером.");
        } finally {
          submitBtn.disabled = false;
        }
      });
    }

    document.querySelectorAll(".nav-btn[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.view = btn.getAttribute("data-nav");
        closeAllDrawers();
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    const menuToggleBtn = document.getElementById("menu-toggle-btn");
    if (menuToggleBtn) {
      menuToggleBtn.addEventListener("click", () => {
        const navDrawer = document.getElementById("nav-drawer");
        openDrawer(navDrawer && navDrawer.classList.contains("open") ? null : "nav");
      });
    }
    const topicsToggleBtn = document.getElementById("topics-toggle-btn");
    if (topicsToggleBtn) {
      topicsToggleBtn.addEventListener("click", () => {
        const topicsDrawer = document.getElementById("topics-drawer");
        openDrawer(topicsDrawer && topicsDrawer.classList.contains("open") ? null : "topics");
      });
    }
    const navCloseBtn = document.getElementById("nav-drawer-close");
    if (navCloseBtn) navCloseBtn.addEventListener("click", closeAllDrawers);
    const drawerBackdrop = document.getElementById("drawer-backdrop");
    if (drawerBackdrop) drawerBackdrop.addEventListener("click", closeAllDrawers);

    document.getElementById("theme-btn").addEventListener("click", () => {
      userState.theme = userState.theme === "dark" ? "light" : "dark";
      syncPrefsToServer();
      applyTheme();
      const tbTheme = document.getElementById("topbar-theme-btn");
      if (tbTheme) tbTheme.textContent = userState.theme === "light" ? "🌙" : "☀️";
    });

    const logoutBtn = document.getElementById("logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        try {
          await apiFetch("/api/auth/logout", { method: "POST", body: {} });
        } catch (_) {}
        handleSignedOut();
      });
    }

    const closeModalBtn = document.getElementById("doc-modal-close");
    const modalBackdrop = document.getElementById("doc-modal");
    if (closeModalBtn) closeModalBtn.addEventListener("click", closeDocModal);
    if (modalBackdrop) {
      modalBackdrop.addEventListener("click", (e) => {
        if (e.target === modalBackdrop) closeDocModal();
      });
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeDocModal();
        closeAllDrawers();
      }
    });

    document.getElementById("export-btn").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(userState, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `exams_progress_${currentUser ? currentUser.username : "backup"}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    const importFile = document.getElementById("import-file");
    document.getElementById("import-btn").addEventListener("click", () => importFile.click());
    importFile.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const data = JSON.parse(reader.result);
          if (data && typeof data === "object") {
            const nextState = {
              statuses: data.statuses || {},
              notes: data.notes || {},
              theme: data.theme === "light" ? "light" : userState.theme,
              expressMode: data.expressMode !== undefined ? Boolean(data.expressMode) : userState.expressMode
            };
            const putRes = await apiFetch("/api/progress", { method: "PUT", body: nextState });
            if (putRes.ok) {
              userState = nextState;
              render();
            } else {
              alert("Не удалось сохранить импортированный прогресс на сервере.");
            }
          }
        } catch (_) {
          alert("Не удалось прочитать JSON прогресса.");
        } finally {
          importFile.value = "";
        }
      };
      reader.readAsText(file);
    });

    if (window.location.protocol === "file:") {
      handleSignedOut();
      showAuthError("Открой сайт через локальный сервер (Открыть_сайт_подготовки.command или npm start).");
      return;
    }

    try {
      const [cfgRes, meRes] = await Promise.all([
        apiFetch("/api/auth/config"),
        apiFetch("/api/auth/me")
      ]);
      if (cfgRes.ok && cfgRes.data) {
        authConfig = cfgRes.data;
      }
      if (meRes.ok && meRes.data && meRes.data.authenticated) {
        await enterAuthenticatedSession(meRes.data.username);
      } else {
        handleSignedOut();
      }
    } catch (_) {
      handleSignedOut();
      showAuthError("Сервер недоступен. Проверь, что запущен npm start.");
    }
  });
})();
