(() => {
  // AI Frontier Forge Mock Interviewer — Thin State & Lifecycle Coordinator.
  // Delegates AI client -> interview_ai.js, Report/PDF -> interview_export.js,
  // Archive/Settings -> interview_archive.js, Studio UI -> interview_studio.js.

  const CONFIG_KEY = "ai_frontier_forge_interview_config_v1";
  const RECORDS_KEY = "ai_frontier_forge_interview_records_v1";
  const DEFAULT_TIMER_SEC = 180;
  const fi = (n, c) => (window.ForgeIcons ? window.ForgeIcons.svg(n, c) : "");

  const Exp = () => window.ForgeInterviewExport;
  const Studio = () => window.ForgeInterviewStudio;
  const Archive = () => window.ForgeInterviewArchive;

  let hooks = {
    getQuestionById: () => null,
    showToast: () => {},
    onStatsChange: () => {},
    escapeHtml: (s) => Exp().defaultEscapeHtml(s),
    renderInlineMarkdown: (s) => Exp().defaultRenderInlineMarkdown(s),
  };

  let config = loadConfig();
  let records = loadRecords();
  let modalActivePreset = config.preset || "deepseek";
  let modalsMounted = false;
  let globalEscBound = false;
  let studioTimerInterval = null;

  const timerState = Object.create(null);
  const activeIntervals = new Map();
  const panelState = Object.create(null);
  const draftTimers = new Map();

  const studioState = { open: false, questionId: null, leftTab: "answer", rightTab: "live", selectedArchiveIdx: null };
  const archiveState = { open: false, filter: "all", selectedKey: null };

  const esc = (str) => hooks.escapeHtml(str);
  const md = (str) => hooks.renderInlineMarkdown(str);
  const mdBlocks = (str, opts) =>
    window.ForgeMarkdown?.renderBlocks
      ? window.ForgeMarkdown.renderBlocks(str, { compact: true, ...(opts || {}) })
      : `<p class="section-text">${md(str)}</p>`;

  function loadConfig() {
    try {
      const raw = localStorage.getItem(CONFIG_KEY);
      if (!raw) return { preset: "deepseek", baseUrl: "", apiKey: "", model: "" };
      const parsed = JSON.parse(raw);
      return {
        preset: typeof parsed.preset === "string" ? parsed.preset : "custom",
        baseUrl: typeof parsed.baseUrl === "string" ? parsed.baseUrl : "",
        apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey : "",
        model: typeof parsed.model === "string" ? parsed.model : "",
      };
    } catch {
      return { preset: "deepseek", baseUrl: "", apiKey: "", model: "" };
    }
  }

  function saveConfig(nextConfig) {
    config = {
      preset: nextConfig.preset || "custom",
      baseUrl: String(nextConfig.baseUrl || "").trim(),
      apiKey: String(nextConfig.apiKey || "").trim(),
      model: String(nextConfig.model || "").trim(),
    };
    try { localStorage.setItem(CONFIG_KEY, JSON.stringify(config)); } catch { /* ignore */ }
    window.ForgeTutor?.refresh?.();
  }

  function clearConfig() {
    config = { preset: "deepseek", baseUrl: "", apiKey: "", model: "" };
    try { localStorage.removeItem(CONFIG_KEY); } catch { /* ignore */ }
    window.ForgeTutor?.refresh?.();
  }

  function isByokConfigured() {
    return Boolean(config.baseUrl.trim() && config.apiKey.trim() && config.model.trim());
  }

  function loadRecords() {
    try {
      const raw = localStorage.getItem(RECORDS_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveRecords() {
    try { localStorage.setItem(RECORDS_KEY, JSON.stringify(records)); } catch { /* ignore */ }
  }

  function ensureRecord(qid) {
    if (!records[qid] || typeof records[qid] !== "object") records[qid] = { draft: "", attempts: [] };
    if (typeof records[qid].draft !== "string") records[qid].draft = "";
    if (!Array.isArray(records[qid].attempts)) records[qid].attempts = [];
    return records[qid];
  }

  function ensurePanelState(qid) {
    if (!panelState[qid]) {
      panelState[qid] = {
        selfEvalOpen: false, selfEvalAnswer: "", checkedIndices: new Set(),
        selfEvalSaved: false, lastSavedSelfAttemptIdx: null,
        aiLoading: false, aiError: null, aiSession: null,
      };
    }
    return panelState[qid];
  }

  function ensureTimer(qid) {
    if (!timerState[qid]) timerState[qid] = { remainingSec: DEFAULT_TIMER_SEC, running: false, deadlineTs: null };
    return timerState[qid];
  }

  function getRemainingSec(qid) {
    const t = ensureTimer(qid);
    if (t.running && t.deadlineTs) {
      const rem = Math.max(0, Math.ceil((t.deadlineTs - Date.now()) / 1000));
      t.remainingSec = rem;
      if (rem <= 0) { t.running = false; t.deadlineTs = null; }
      return rem;
    }
    return t.remainingSec;
  }

  function formatTime(sec) {
    const safe = Math.max(0, Math.floor(sec));
    return `${Exp().pad2(Math.floor(safe / 60))}:${Exp().pad2(safe % 60)}`;
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return fallbackCopy(text);
  }

  function fallbackCopy(text) {
    return new Promise((resolve, reject) => {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        Object.assign(ta.style, { position: "fixed", top: "-9999px", left: "-9999px" });
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        const ok = document.execCommand("copy");
        ta.remove();
        if (ok) resolve();
        else reject(new Error("execCommand copy failed"));
      } catch (err) {
        reject(err);
      }
    });
  }

  function syncBodyScrollLock() {
    const settingsModal = document.getElementById("aiSettingsModal");
    const settingsOpen = Boolean(settingsModal && !settingsModal.classList.contains("hidden"));
    document.body.style.overflow = studioState.open || archiveState.open || settingsOpen ? "hidden" : "";
  }

  function updateTopbarButton() {
    const btn = document.getElementById("aiSettingsBtn");
    if (!btn) return;
    if (isByokConfigured()) {
      btn.innerHTML = `${fi("ai")}<span>AI 面试官：${esc(config.model)}</span><span class="ai-status-dot connected" aria-hidden="true"></span>`;
      btn.title = `当前已配置：${config.model}（点击修改或测试连接）`;
    } else {
      btn.innerHTML = `${fi("ai")}<span>AI 面试官（免 Key / 配置）</span>`;
      btn.title = "配置 AI 模拟面试官（可选 BYOK，不配置也可免 Key 自评）";
    }
  }

  function resolveQuestion(qid) {
    return hooks.getQuestionById(qid) || {
      id: qid, title: `题目 ${qid}`, scenario: "", reference_answer: "",
      key_points: [], follow_up_questions: [], common_mistakes: "",
      topic: "未分类", difficulty: "-", track: "", source_title: "", source_url: "",
    };
  }

  function getQuestionSummary(questionId) {
    const rec = records[questionId];
    const attempts = rec && Array.isArray(rec.attempts) ? rec.attempts : [];
    if (!attempts.length) return { attemptsCount: 0, bestScore: null, lastScore: null, lastMode: null };
    let bestScore = null;
    for (const a of attempts) {
      const s = Number(a.score);
      if (Number.isFinite(s)) bestScore = bestScore === null ? s : Math.max(bestScore, s);
    }
    const last = attempts[attempts.length - 1];
    const lastScoreNum = Number(last.score);
    return {
      attemptsCount: attempts.length,
      bestScore,
      lastScore: Number.isFinite(lastScoreNum) ? lastScoreNum : null,
      lastMode: last.mode === "ai" ? "ai" : "self",
    };
  }

  function getStats() {
    let totalAttempts = 0, attemptedQuestions = 0, scoreSum = 0, scoreCount = 0;
    for (const qid of Object.keys(records)) {
      const attempts = records[qid] && Array.isArray(records[qid].attempts) ? records[qid].attempts : [];
      if (attempts.length > 0) {
        attemptedQuestions += 1;
        totalAttempts += attempts.length;
        for (const a of attempts) {
          const s = Number(a.score);
          if (Number.isFinite(s)) { scoreSum += s; scoreCount += 1; }
        }
      }
    }
    const hasByok = isByokConfigured();
    return { totalAttempts, attemptedQuestions, avgScore: scoreCount > 0 ? Math.round(scoreSum / scoreCount) : null, hasByok, modelName: hasByok ? config.model : "" };
  }

  function stopStudioTimerInterval() {
    if (studioTimerInterval !== null) { clearInterval(studioTimerInterval); studioTimerInterval = null; }
  }

  function cleanupTimers() {
    for (const id of activeIntervals.values()) clearInterval(id);
    activeIntervals.clear();
    if (!studioState.open) stopStudioTimerInterval();
  }

  function syncStudioTimerDom(qid) {
    const root = document.getElementById("interviewStudioModal");
    if (!root || !studioState.open || studioState.questionId !== qid) return;
    const t = ensureTimer(qid);
    const rem = getRemainingSec(qid);
    const displayEl = root.querySelector(".mock-timer-display");
    const toggleBtn = root.querySelector(".mock-timer-toggle-btn");
    if (displayEl) {
      displayEl.textContent = formatTime(rem);
      displayEl.classList.toggle("is-expired", rem <= 0);
      displayEl.classList.toggle("is-warning", rem > 0 && rem <= 30);
    }
    if (toggleBtn) {
      if (t.running) toggleBtn.innerHTML = `${fi("pause")} 暂停计时`;
      else if (rem <= 0) toggleBtn.textContent = "▶ 重新计时";
      else if (rem < DEFAULT_TIMER_SEC) toggleBtn.innerHTML = `${fi("play")} 继续计时`;
      else toggleBtn.innerHTML = `${fi("play")} 开始 3 分钟计时`;
    }
  }

  function attachStudioTimerInterval(qid) {
    stopStudioTimerInterval();
    const t = ensureTimer(qid);
    if (!t.running) { syncStudioTimerDom(qid); return; }
    const tick = () => {
      if (!studioState.open || studioState.questionId !== qid) { stopStudioTimerInterval(); return; }
      const rem = getRemainingSec(qid);
      syncStudioTimerDom(qid);
      if (rem <= 0) { stopStudioTimerInterval(); hooks.showToast("3 分钟模拟作答时间到，可以提交自评或请 AI 打分"); }
    };
    tick();
    if (ensureTimer(qid).running) studioTimerInterval = setInterval(tick, 500);
  }

  function pauseTimer(qid) {
    const t = ensureTimer(qid);
    if (t.running) {
      t.remainingSec = getRemainingSec(qid);
      t.running = false;
      t.deadlineTs = null;
      stopStudioTimerInterval();
      syncStudioTimerDom(qid);
    }
  }

  function renderStudioFull() {
    const modal = document.getElementById("interviewStudioModal");
    if (!modal || !studioState.open || !studioState.questionId) return;
    const question = resolveQuestion(studioState.questionId);
    const headerEl = modal.querySelector(".studio-header");
    const leftEl = modal.querySelector(".studio-left");
    const rightEl = modal.querySelector(".studio-right");
    if (headerEl) { headerEl.innerHTML = Studio().renderStudioHeaderHtml(ctx, question); Studio().bindStudioHeaderEvents(ctx, headerEl); }
    if (leftEl) { leftEl.innerHTML = Studio().renderStudioLeftHtml(ctx, question); Studio().bindStudioLeftEvents(ctx, leftEl, question); }
    if (rightEl) { rightEl.innerHTML = Studio().renderStudioRightHtml(ctx, question); Studio().bindStudioRightEvents(ctx, rightEl, question); }
    attachStudioTimerInterval(question.id);
  }

  function refreshStudioHeader() {
    const modal = document.getElementById("interviewStudioModal");
    if (!modal || !studioState.open || !studioState.questionId) return;
    const question = resolveQuestion(studioState.questionId);
    const headerEl = modal.querySelector(".studio-header");
    if (headerEl) { headerEl.innerHTML = Studio().renderStudioHeaderHtml(ctx, question); Studio().bindStudioHeaderEvents(ctx, headerEl); }
  }

  function refreshStudioLeft() {
    const modal = document.getElementById("interviewStudioModal");
    if (!modal || !studioState.open || !studioState.questionId) return;
    const question = resolveQuestion(studioState.questionId);
    const leftEl = modal.querySelector(".studio-left");
    if (leftEl) { leftEl.innerHTML = Studio().renderStudioLeftHtml(ctx, question); Studio().bindStudioLeftEvents(ctx, leftEl, question); }
    attachStudioTimerInterval(question.id);
  }

  function refreshStudioRight(options = {}) {
    const modal = document.getElementById("interviewStudioModal");
    if (!modal || !studioState.open || !studioState.questionId) return;
    const question = resolveQuestion(studioState.questionId);
    const rightEl = modal.querySelector(".studio-right");
    if (!rightEl) return;
    rightEl.innerHTML = Studio().renderStudioRightHtml(ctx, question);
    Studio().bindStudioRightEvents(ctx, rightEl, question);
    if (options.scrollToBottom) {
      const chatScroll = rightEl.querySelector(".studio-chat-scroll");
      if (chatScroll) chatScroll.scrollTop = chatScroll.scrollHeight;
    }
  }

  function syncStudioAiButtonState(qid) {
    const modal = document.getElementById("interviewStudioModal");
    if (!modal || !studioState.open || studioState.questionId !== qid) return;
    const ps = ensurePanelState(qid);
    const btn = modal.querySelector(".mock-ai-grade-btn");
    if (btn) {
      btn.disabled = Boolean(ps.aiLoading);
      btn.innerHTML = ps.aiLoading ? `${fi("timer")} AI 批改中...` : `${fi("ai")} AI 面试官打分并追问`;
    }
  }

  function openStudio(questionId, options = {}) {
    if (!modalsMounted) mountAllModals();
    const question = hooks.getQuestionById(questionId);
    if (!question) { hooks.showToast("未找到对应题目"); return; }
    if (question.locked) { window.ForgeVault?.openModal?.({ item: question, onUnlock: () => openStudio(questionId, options) }); return; }

    const rec = ensureRecord(questionId);
    window.ForgeAnalytics?.track?.("mock_interview_start", { qid: questionId, track: question.track || "both", mode: isByokConfigured() ? "byok" : "no_key" });
    studioState.open = true;
    studioState.questionId = questionId;
    studioState.leftTab = "answer";
    studioState.rightTab = options.initialTab === "archive" ? "archive" : "live";
    if (studioState.rightTab === "archive") {
      studioState.selectedArchiveIdx = typeof options.attemptIndex === "number" && options.attemptIndex >= 0 && options.attemptIndex < rec.attempts.length ? options.attemptIndex : rec.attempts.length ? rec.attempts.length - 1 : null;
    }
    const modal = document.getElementById("interviewStudioModal");
    if (!modal) return;
    modal.classList.remove("hidden");
    renderStudioFull();
    syncBodyScrollLock();
    window.ForgePlatform?.pushNavLayer?.("studio");
  }

  function closeStudio(fromPop) {
    if (!studioState.open) return;
    studioState.open = false;
    stopStudioTimerInterval();
    document.getElementById("interviewStudioModal")?.classList.add("hidden");
    syncBodyScrollLock();
    window.ForgePlatform?.popNavLayer?.("studio", fromPop);
  }

  function openArchiveModal() {
    if (!modalsMounted) mountAllModals();
    archiveState.open = true;
    const modal = document.getElementById("archiveModal");
    if (!modal) return;
    modal.classList.remove("hidden");
    Archive().renderArchiveModalContent(ctx);
    syncBodyScrollLock();
  }

  function closeArchiveModal() {
    archiveState.open = false;
    document.getElementById("archiveModal")?.classList.add("hidden");
    syncBodyScrollLock();
  }

  function openSettingsModal() {
    if (!modalsMounted) mountAllModals();
    const modal = document.getElementById("aiSettingsModal");
    if (!modal) return;
    Archive().syncModalInputsFromConfig(ctx);
    modal.classList.remove("hidden");
    syncBodyScrollLock();
    const firstEmpty = !config.baseUrl ? document.getElementById("aiBaseUrlInput") : !config.apiKey ? document.getElementById("aiApiKeyInput") : document.getElementById("aiModelInput");
    firstEmpty?.focus();
  }

  function closeSettingsModal() {
    document.getElementById("aiSettingsModal")?.classList.add("hidden");
    syncBodyScrollLock();
    window.ForgeTutor?.refresh?.();
  }

  function closeTopModal(fromPop) {
    const sm = document.getElementById("aiSettingsModal");
    if (sm && !sm.classList.contains("hidden")) { closeSettingsModal(); return true; }
    const am = document.getElementById("archiveModal");
    if (am && !am.classList.contains("hidden")) { closeArchiveModal(); return true; }
    if (studioState.open) { closeStudio(fromPop); return true; }
    return false;
  }

  const ctx = {
    DEFAULT_TIMER_SEC,
    studioState,
    archiveState,
    panelState,
    draftTimers,
    get hooks() { return hooks; },
    esc,
    md,
    mdBlocks,
    getConfig: () => config,
    getRecords: () => records,
    getActivePreset: () => modalActivePreset,
    setActivePreset: (v) => { modalActivePreset = v; },
    saveConfig,
    clearConfig,
    isByokConfigured,
    saveRecords,
    ensureRecord,
    ensurePanelState,
    ensureTimer,
    getRemainingSec,
    formatTime,
    copyTextToClipboard,
    updateTopbarButton,
    resolveQuestion,
    getQuestionSummary,
    stopStudioTimerInterval,
    syncStudioTimerDom,
    attachStudioTimerInterval,
    pauseTimer,
    refreshStudioHeader,
    refreshStudioLeft,
    refreshStudioRight,
    syncStudioAiButtonState,
    openStudio,
    closeStudio,
    openArchiveModal,
    closeArchiveModal,
    openSettingsModal,
    closeSettingsModal,
  };

  function mountAllModals() {
    const root = document.getElementById("interviewModalRoot");
    if (!root) return;
    root.innerHTML = Studio().renderStudioShellHtml() + Archive().renderArchiveShellHtml() + Archive().renderSettingsModalHtml(ctx);
    modalsMounted = true;

    const studioModal = document.getElementById("interviewStudioModal");
    studioModal?.addEventListener("click", (e) => { if (e.target === studioModal) closeStudio(); });
    const archiveModal = document.getElementById("archiveModal");
    archiveModal?.addEventListener("click", (e) => { if (e.target === archiveModal) closeArchiveModal(); });
    document.getElementById("archiveModalCloseBtn")?.addEventListener("click", closeArchiveModal);
    Archive().bindSettingsModalEvents(ctx);

    if (!globalEscBound) {
      globalEscBound = true;
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeTopModal(); });
    }
  }

  function renderCardStripHtml(question) {
    if (!question || !question.id) return "";
    const summary = getQuestionSummary(question.id);
    if (!summary.attemptsCount) return "";
    const modeLabel = summary.lastMode === "ai" ? "AI 评分" : "自评";
    return `<div class="mock-history-strip" data-strip-qid="${esc(question.id)}"><span>${fi("overview")} 历史模拟 <strong>${summary.attemptsCount}</strong> 次 · 最高 <strong>${summary.bestScore ?? "--"}</strong> 分 · 最近 <strong>${summary.lastScore ?? "--"}</strong> 分（${modeLabel}）</span><button type="button" class="btn btn-ghost btn-xs open-question-archive-btn" data-qid="${esc(question.id)}">${fi("archive")} 查看本题归档</button></div>`;
  }

  function bindCard(cardEl, question) {
    if (!cardEl || !question) return;
    const btn = cardEl.querySelector(".open-question-archive-btn");
    if (btn && !btn._forgeBound) {
      btn._forgeBound = true;
      btn.addEventListener("click", () => openStudio(question.id, { initialTab: "archive" }));
    }
  }

  function init(options = {}) {
    hooks = {
      getQuestionById: typeof options.getQuestionById === "function" ? options.getQuestionById : () => null,
      showToast: typeof options.showToast === "function" ? options.showToast : () => {},
      onStatsChange: typeof options.onStatsChange === "function" ? options.onStatsChange : () => {},
      escapeHtml: typeof options.escapeHtml === "function" ? options.escapeHtml : (s) => Exp().defaultEscapeHtml(s),
      renderInlineMarkdown: typeof options.renderInlineMarkdown === "function" ? options.renderInlineMarkdown : (s) => Exp().defaultRenderInlineMarkdown(s),
    };
    config = loadConfig();
    records = loadRecords();
    mountAllModals();
    updateTopbarButton();
  }

  window.ForgeInterview = {
    init,
    openStudio,
    closeTopModal,
    openArchiveModal,
    renderCardStripHtml,
    renderPanelHtml: renderCardStripHtml,
    isOpen: (qid) => studioState.open && studioState.questionId === qid,
    setOpen: (qid, bool) => { if (bool) { openStudio(qid); return true; } if (studioState.open && studioState.questionId === qid) closeStudio(); return false; },
    toggleOpen: (qid) => { if (studioState.open && studioState.questionId === qid) { closeStudio(); return false; } openStudio(qid); return true; },
    getQuestionSummary,
    getStats,
    bindCard,
    openSettingsModal,
    cleanupTimers,
  };
})();
