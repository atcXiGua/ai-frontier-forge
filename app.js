(() => {
  const {
    THEME_KEY,
    VIEW_META,
    kb,
    state,
    questionById,
    promptById,
    pitfallById,
    diagramById,
    fi,
    hydrateKnowledgeBase,
    loadKnowledgeBaseData, ensureLessonsLoaded, ensureScenariosLoaded, ensureCoursesLoaded, saveProgress, escapeHtml,
    renderInlineMarkdown, showToast, copyTextToClipboard, getDrawerItem, isLifecycleAllowed,
  } = window.ForgeCore;

  let searchDebounceTimer = null;

  function updateThemeLabel(theme) {
    const html = theme === "dark" ? `${fi("sun")}<span class="masthead-theme-text">亮色</span>` : `${fi("moon")}<span class="masthead-theme-text">暗色</span>`;
    document.querySelectorAll(".theme-toggle-btn").forEach((el) => { el.innerHTML = html; });
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY) || "light";
    document.documentElement.setAttribute("data-theme", saved);
    updateThemeLabel(saved);
    document.querySelectorAll(".theme-toggle-btn").forEach((btn) => btn.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme") || "light";
      const next = cur === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem(THEME_KEY, next);
      updateThemeLabel(next);
    }));
  }

  const renderDockMeta = () => window.ForgeRailView.renderDockMeta();
  const updateRailCounts = () => window.ForgeRailView.updateRailCounts();
  const renderRailTrees = () => window.ForgeRailView.renderRailTrees();
  const renderFilterPopoverControls = () => window.ForgeRailView.renderFilterPopoverControls();
  const renderActiveChips = () => window.ForgeRailView.renderActiveChips();

  function syncUrlState(push) {
    if (!window.ForgePlatform?.syncDeepLink) return;
    if (state.drawer.open && state.drawer.id) {
      window.ForgePlatform.syncDeepLink({ tab: state.drawer.tab || state.tab, id: state.drawer.id }, { push });
      return;
    }
    const artObj = state.article !== "all" ? kb.articles.find((a) => a.source_title === state.article) : null;
    const scParams = state.tab === "scenarios" ? window.ForgeScenariosView?.getRouteParams?.() || {} : state.tab === "courses" ? window.ForgeCoursesView?.getRouteParams?.() || {} : {};
    window.ForgePlatform.syncDeepLink(
      { tab: state.tab, ...scParams, week: state.tab === "overview" ? kb.digests[state.selectedDigestIdx]?.week_key || "" : state.week, level: state.level, topic: state.topic, vendor: state.vendor, article: artObj ? artObj.id : state.article },
      { push }
    );
  }

  function syncNavChrome(tabKey) {
    const isKbTab = ["all", "questions", "prompts", "pitfalls", "articles"].includes(tabKey);
    document.querySelector(".app-layout")?.classList.toggle("is-overview", tabKey === "overview");
    document.querySelectorAll(".rail-nav-btn").forEach((btn) => btn.classList.toggle("active", btn.dataset.tab === tabKey));
    document.querySelectorAll(".masthead-nav-btn").forEach((btn) => btn.classList.toggle("active", btn.dataset.tab === (isKbTab ? "all" : tabKey)));
    document.getElementById("kbSubTabs")?.classList.toggle("hidden", !isKbTab);
    document.querySelectorAll(".kb-subtab-btn").forEach((btn) => btn.classList.toggle("active", btn.dataset.kbTab === tabKey));
    document.getElementById("goHomeBtn")?.classList.toggle("hidden", tabKey === "overview");
    document.querySelectorAll("#mobileQuickTabs [data-mobile-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mobileTab === (isKbTab ? "all" : tabKey));
    });
    document.getElementById("mobileMoreBtn")?.classList.toggle("active", tabKey === "scenarios" || tabKey === "diagrams");
  }

  function switchTab(tabKey, opts) {
    const pushHist = opts ? opts.push !== false : true;
    state.tab = tabKey;
    if (tabKey !== "primer") window.ForgePrimer?.resetActiveLesson?.();
    if (tabKey !== "courses") window.ForgeCoursesView?.resetActiveLecture?.();
    if (tabKey !== "scenarios" && window.ForgeScenariosView?.isModalOpen?.()) window.ForgeScenariosView.closeModal();
    if (tabKey === "primer" && !kb.lessons.length) ensureLessonsLoaded?.().then(() => { updateRailCounts(); renderContent(); });
    if (tabKey === "scenarios" && !kb.scenario_paths.length) ensureScenariosLoaded?.().then(() => { updateRailCounts(); renderRailTrees(); renderContent(); });
    if (tabKey === "courses" && !kb.open_courses.length) ensureCoursesLoaded?.().then(() => { updateRailCounts(); renderRailTrees(); renderContent(); });
    state.sub = "all"; state.page = 1; state.showAllOnPage = false;
    closeMobileRail(true);
    syncNavChrome(tabKey);
    renderRailTrees();
    renderFilterPopoverControls();
    renderContent();
    syncUrlState(pushHist);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function triggerRandomQuiz() {
    const unlockedPool = kb.questions.filter((q) => isLifecycleAllowed(q) && !q.locked);
    const engPool = state.level === "L0" ? unlockedPool.filter((q) => (q.level || q.difficulty) === "L0") : unlockedPool.filter((q) => (q.level || q.difficulty) !== "L0");
    const activePool = engPool.length ? engPool : unlockedPool;
    const unmastered = activePool.filter((q) => state.progress.questions[q.id] !== "mastered");
    const candidates = unmastered.length ? unmastered : activePool.length ? activePool : kb.questions.filter((q) => !q.locked);
    if (!candidates.length) { showToast("题库暂无可练题目"); return; }
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    closeMobileRail();
    window.ForgeInterview?.openStudio?.(picked.id);
    showToast("已随机抽取 1 道实战真题，进入沉浸模拟面试间！");
  }

  function resetAllFilters() {
    Object.assign(state, {
      allKind: "all", vendor: "all", article: "all", topic: "all", level: "all",
      subTag: "all", subTagSearch: "", track: "all", sub: "all", week: "all",
      query: "", onlyBookmarked: false, onlyUnmastered: false, onlyActiveLifecycle: true, page: 1,
    });
    const searchEl = document.getElementById("searchInput");
    if (searchEl) searchEl.value = "";
    const tagSearchEl = document.getElementById("subTagSearchInput");
    if (tagSearchEl) tagSearchEl.value = "";
    renderRailTrees();
    renderFilterPopoverControls();
    renderContent();
    syncUrlState();
  }

  function renderContent() {
    renderDockMeta();
    updateRailCounts();
    renderActiveChips();

    const items = window.ForgeSearch.filterListForTab(state.tab);
    const meta = VIEW_META[state.tab] || { title: state.tab, icon: "all", unit: "条" };
    const titleEl = document.getElementById("viewTitle");
    const badgeEl = document.getElementById("viewCountBadge");
    if (titleEl) titleEl.innerHTML = `${fi(meta.icon || "all")}<span>${escapeHtml(meta.title)}</span>`;
    if (badgeEl) badgeEl.textContent = state.tab === "scenarios" && window.ForgeScenariosView?.getHeaderBadgeText ? window.ForgeScenariosView.getHeaderBadgeText(items) : state.tab === "courses" && window.ForgeCoursesView?.getHeaderBadgeText ? window.ForgeCoursesView.getHeaderBadgeText() : `${items.length} ${meta.unit}`;

    const area = document.getElementById("contentArea");
    if (!area) return;

    window.ForgeInterview?.cleanupTimers?.();

    if (state.tab === "overview") area.innerHTML = window.ForgeOverviewView.renderOverview();
    else if (state.tab === "primer") area.innerHTML = window.ForgePrimer?.renderPrimerView?.(items) || "";
    else if (state.tab === "scenarios") area.innerHTML = window.ForgeScenariosView?.renderView?.(items) || "";
    else if (state.tab === "courses") area.innerHTML = window.ForgeCoursesView?.renderView?.(items) || "";
    else if (!items.length) area.innerHTML = `<div class="empty-state">当前筛选条件下暂无条目，试试点击「清除全部」或按 <code>Ctrl+K</code> 全局检索。</div>`;
    else if (state.tab === "all" || state.tab === "questions" || state.tab === "prompts" || state.tab === "pitfalls") area.innerHTML = window.ForgeListView.renderIndexList(items, state.tab);
    else if (state.tab === "articles") area.innerHTML = window.ForgeListView.renderArticlesHub(items);
    else if (state.tab === "diagrams") area.innerHTML = window.ForgeDiagramView.renderDiagrams(items);

    window.ForgeDiagramView.syncDiagramAutoPlay();
  }

  function syncBodyScrollLock() {
    const railOpen = document.getElementById("appRail")?.classList.contains("mobile-open");
    const mobileFilterOpen = state.filterPopoverOpen && window.innerWidth <= 640;
    window.ForgePlatform?.setBodyScrollLock?.(Boolean(railOpen || state.drawer.open || state.cmd.open || mobileFilterOpen || window.ForgeScenariosView?.isModalOpen?.() || window.ForgeTutor?.isOpen?.()));
  }

  function openMobileRail() {
    setFilterPopoverOpen(false, true);
    const rail = document.getElementById("appRail");
    if (rail?.classList.contains("mobile-open")) return;
    rail?.classList.add("mobile-open");
    document.getElementById("railBackdrop")?.classList.remove("hidden");
    syncBodyScrollLock();
    window.ForgePlatform?.pushNavLayer?.("rail");
  }

  function closeMobileRail(fromPop) {
    const rail = document.getElementById("appRail");
    if (!rail?.classList.contains("mobile-open")) return;
    rail.classList.remove("mobile-open");
    document.getElementById("railBackdrop")?.classList.add("hidden");
    syncBodyScrollLock();
    window.ForgePlatform?.popNavLayer?.("rail", fromPop);
  }

  function setFilterPopoverOpen(open, fromPop) {
    if (state.filterPopoverOpen === open) return;
    state.filterPopoverOpen = open;
    document.getElementById("filterPopover")?.classList.toggle("hidden", !open);
    document.getElementById("filterBackdrop")?.classList.toggle("hidden", !open);
    document.querySelector(".main-toolbar")?.classList.toggle("has-open-filter", open);
    document.getElementById("filterPopoverBtn")?.setAttribute("aria-expanded", String(open));
    syncBodyScrollLock();
    if (open && window.innerWidth <= 640) window.ForgePlatform?.pushNavLayer?.("filter");
    else if (!open) window.ForgePlatform?.popNavLayer?.("filter", fromPop);
  }

  function handleContentClick(e) {
    const target = e.target;
    if (window.ForgePrimer?.handleClick?.(target)) return;
    if (window.ForgeCoursesView?.handleClick?.(target)) return;
    if (state.tab === "scenarios" && window.ForgeScenariosView?.handleClick?.(target, renderContent)) return;

    const radarBtn = target.closest("[data-radar-topic]");
    if (radarBtn) {
      resetAllFilters();
      state.topic = radarBtn.dataset.radarTopic;
      state.onlyUnmastered = true;
      switchTab("questions");
      showToast(`已锁定专题「${state.topic}」未掌握题库`);
      return;
    }
    const shareDigestBtn = target.closest(".share-digest-btn");
    if (shareDigestBtn) {
      const dObj = kb.digests.find((x) => x.id === shareDigestBtn.dataset.digestId) || kb.digests[state.selectedDigestIdx];
      if (dObj) window.ForgePlatform?.shareResource?.("digest", dObj);
      return;
    }
    const shareArticleBtn = target.closest(".share-article-btn");
    if (shareArticleBtn) {
      e.stopPropagation();
      const aObj = kb.articles.find((x) => x.id === shareArticleBtn.dataset.articleId);
      if (aObj) window.ForgePlatform?.shareResource?.("article", aObj);
      return;
    }
    const shareDiagramBtn = target.closest(".share-diagram-btn");
    if (shareDiagramBtn) {
      e.stopPropagation();
      const dObj = diagramById.get(shareDiagramBtn.dataset.diagramId);
      if (dObj) window.ForgePlatform?.shareResource?.("diagram", dObj);
      return;
    }
    const allKindPill = target.closest(".all-kind-pill");
    if (allKindPill) {
      state.allKind = allKindPill.dataset.allKind || "all";
      state.page = 1;
      renderContent();
      return;
    }
    const overviewNav = target.closest("[data-overview-nav]");
    if (overviewNav) { switchTab(overviewNav.dataset.overviewNav); return; }
    if (target.closest(".digest-toggle-full-btn")) { state.digestExpanded = !state.digestExpanded; renderContent(); return; }
    const triageBtn = target.closest("[data-triage-action]");
    if (triageBtn) {
      const act = triageBtn.dataset.triageAction;
      if (act === "beginner") { ensureLessonsLoaded?.().then(() => { switchTab("primer"); const l1 = kb.lessons[0]; if (l1 && !l1.locked) window.ForgePrimer?.openLessonByUrl?.(l1.source_url); }); }
      else if (act === "engineer-kb") { resetAllFilters(); state.level = "L2"; switchTab("all"); showToast("已筛选 L2 工程进阶公开资产"); }
      else if (act === "engineer-diagrams") { switchTab("diagrams"); }
      return;
    }
    if (target.closest(".overview-random-quiz-btn")) { triggerRandomQuiz(); return; }
    if (target.closest(".digest-prev-issue-btn")) {
      const list = window.ForgeSearch.filterListForTab("overview");
      if (state.selectedDigestIdx < list.length - 1) { state.selectedDigestIdx += 1; renderContent(); }
      return;
    }
    if (target.closest(".digest-next-issue-btn")) {
      if (state.selectedDigestIdx > 0) { state.selectedDigestIdx -= 1; renderContent(); }
      return;
    }
    const modeBtn = target.closest(".digest-mode-btn");
    if (modeBtn) { state.digestViewMode = modeBtn.dataset.mode || "single"; renderContent(); return; }
    const archivePick = target.closest(".digest-archive-pick");
    if (archivePick) {
      state.selectedDigestIdx = Number(archivePick.dataset.issueIdx) || 0;
      state.digestViewMode = "single";
      renderContent();
      return;
    }
    const digestMock = target.closest(".digest-mock-btn");
    if (digestMock) { window.ForgeInterview?.openStudio?.(digestMock.dataset.qid); return; }
    const digestDrawer = target.closest(".digest-open-drawer-btn");
    if (digestDrawer) {
      const { targetTab, targetId } = digestDrawer.dataset;
      if (targetTab && targetId) { switchTab(targetTab); window.ForgeDrawerView.openDrawer(targetTab, targetId); }
      return;
    }
    const digestSubtag = target.closest(".digest-filter-subtag-btn");
    if (digestSubtag) {
      state.subTag = digestSubtag.dataset.subtag;
      state.page = 1;
      switchTab("questions");
      showToast(`已按趋势标签「#${state.subTag}」筛选`);
      return;
    }
    if (target.closest(".digest-jump-diagram-btn")) { switchTab("diagrams"); return; }
    const gotoArticles = target.closest(".goto-articles-hub-btn");
    if (gotoArticles) { state.week = gotoArticles.dataset.week || "all"; switchTab("articles"); return; }
    const filterArticleBtn = target.closest(".digest-filter-article-btn");
    if (filterArticleBtn) {
      Object.assign(state, { vendor: "all", topic: "all", level: "all", subTag: "all", allKind: "all", article: filterArticleBtn.dataset.article, page: 1 });
      switchTab("all");
      showToast("已切换到该原文提炼的全部资产");
      return;
    }
    const digestCopyPrompt = target.closest(".digest-copy-prompt-btn");
    if (digestCopyPrompt) {
      const p = promptById.get(digestCopyPrompt.dataset.promptId);
      if (p?.locked) { window.ForgeVault?.openModal?.({ item: p }); return; }
      if (p?.template) {
        const payload = window.ForgePlatform?.buildAttributedCopy ? window.ForgePlatform.buildAttributedCopy(p.template, { title: p.title, id: p.id, tab: "prompts" }) : p.template;
        copyTextToClipboard(payload, "已复制本周精选提示词模板（附来源链接）");
        window.ForgeAnalytics?.track?.("prompt_copied", { pid: p.id, role: p.role || "" });
      }
      return;
    }
    const groupByBtn = target.closest(".article-groupby-btn");
    if (groupByBtn) { state.articleGroupBy = groupByBtn.dataset.group || "week"; renderContent(); return; }
    if (target.closest(".page-prev-btn") && state.page > 1) { state.page -= 1; renderContent(); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    if (target.closest(".page-next-btn")) { state.page += 1; renderContent(); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    if (target.closest(".page-toggle-all-btn")) { state.showAllOnPage = !state.showAllOnPage; state.page = 1; renderContent(); return; }

    const rowMock = target.closest(".row-mock-btn");
    if (rowMock) { e.stopPropagation(); window.ForgeInterview?.openStudio?.(rowMock.dataset.id); return; }
    const rowCopyPrompt = target.closest(".row-copy-prompt-btn");
    if (rowCopyPrompt) {
      e.stopPropagation();
      const p = promptById.get(rowCopyPrompt.dataset.id);
      if (p?.locked) { window.ForgeVault?.openModal?.({ item: p }); return; }
      if (p?.template) {
        const payload = window.ForgePlatform?.buildAttributedCopy ? window.ForgePlatform.buildAttributedCopy(p.template, { title: p.title, id: p.id, tab: "prompts" }) : p.template;
        copyTextToClipboard(payload, "已复制结构化提示词到剪贴板（附来源链接）");
        window.ForgeAnalytics?.track?.("prompt_copied", { pid: p.id, role: p.role || "" });
      }
      return;
    }
    const jumpDiagramBtn = target.closest(".row-jump-diagram-btn, [data-jump-diagram-id]");
    if (jumpDiagramBtn) {
      const did = jumpDiagramBtn.dataset.diagramId || jumpDiagramBtn.dataset.jumpDiagramId;
      switchTab("diagrams");
      if (did) setTimeout(() => document.getElementById(`card-${did}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
      return;
    }
    if (target.closest("[data-stop-row]")) return;

    const rowEl = target.closest("[data-open-drawer-id]");
    if (rowEl && !target.closest("a")) {
      window.ForgeDrawerView.openDrawer(rowEl.dataset.openDrawerTab, rowEl.dataset.openDrawerId);
      return;
    }
    window.ForgeDiagramView.handleDiagramClick(target);
  }

  function bindGlobalEvents() {
    document.addEventListener("click", (e) => {
      const probe = e.target.closest?.(".demand-probe-link");
      if (probe) window.ForgeAnalytics?.track?.("demand_hook_click", { hook: probe.dataset.probe || "unknown" });
      if (state.filterPopoverOpen && !e.target.closest?.(".filter-popover-anchor")) setFilterPopoverOpen(false);
    });

    document.querySelectorAll(".rail-nav-btn, .masthead-nav-btn").forEach((btn) => btn.addEventListener("click", () => switchTab(btn.dataset.tab)));
    document.getElementById("kbSubTabs")?.addEventListener("click", (e) => { const b = e.target.closest(".kb-subtab-btn"); if (b?.dataset.kbTab) switchTab(b.dataset.kbTab); });
    document.getElementById("mastheadHomeBtn")?.addEventListener("click", () => { if (state.drawer?.open) window.ForgeDrawerView.closeDrawer(); switchTab("overview"); });
    document.getElementById("mastheadQuizBtn")?.addEventListener("click", triggerRandomQuiz);
    document.getElementById("mobileMoreBtn")?.addEventListener("click", openMobileRail);

    const bindTreeToggle = (id, key) => {
      document.getElementById(id)?.addEventListener("click", (e) => {
        state[key] = !state[key];
        e.currentTarget.setAttribute("aria-expanded", String(state[key]));
        renderRailTrees();
      });
    };
    bindTreeToggle("toggleTopicTree", "topicTreeOpen");
    bindTreeToggle("toggleLevelTree", "levelTreeOpen");
    bindTreeToggle("toggleVendorTree", "vendorTreeOpen");

    const bindTreeSelect = (listId, dataKey, stateKey, clearArticle) => {
      document.getElementById(listId)?.addEventListener("click", (e) => {
        const btn = e.target.closest(".rail-tree-btn");
        if (!btn) return;
        state[stateKey] = btn.dataset[dataKey];
        if (clearArticle) state.article = "all";
        state.page = 1;
        if (state.tab === "overview") switchTab("all");
        else { renderRailTrees(); renderFilterPopoverControls(); renderContent(); syncUrlState(); }
      });
    };
    bindTreeSelect("topicTreeList", "topic", "topic", false);
    bindTreeSelect("levelTreeList", "level", "level", false);
    bindTreeSelect("vendorTreeList", "vendor", "vendor", true);

    document.getElementById("shareSiteBtn")?.addEventListener("click", () => {
      if (state.tab === "overview" && kb.digests[state.selectedDigestIdx]) window.ForgePlatform?.shareResource?.("digest", kb.digests[state.selectedDigestIdx]);
      else if (state.tab === "scenarios") window.ForgePlatform?.shareResource?.("scenario", window.ForgeScenariosView?.getRouteParams?.() || {});
      else if (state.tab === "courses") window.ForgePlatform?.shareResource?.("course", window.ForgeCoursesView?.getShareMeta?.() || {});
      else if (state.article !== "all") window.ForgePlatform?.shareResource?.("article", kb.articles.find((x) => x.source_title === state.article) || { source_title: state.article });
      else window.ForgePlatform?.shareResource?.("site", {});
    });
    document.getElementById("siteFeedbackBtn")?.addEventListener("click", () => {
      window.ForgePlatform?.submitFeedback?.({ kind: "contribute", title: "站点体验建议 / 前沿好文推荐" });
    });
    document.getElementById("randomQuizBtn")?.addEventListener("click", triggerRandomQuiz);
    document.getElementById("openArchiveBtn")?.addEventListener("click", () => { closeMobileRail(); window.ForgeInterview?.openArchiveModal?.(); });
    document.getElementById("aiSettingsBtn")?.addEventListener("click", () => { closeMobileRail(); window.ForgeInterview?.openSettingsModal?.(); });
    document.getElementById("openRailBtn")?.addEventListener("click", openMobileRail);
    document.getElementById("brandHomeBtn")?.addEventListener("click", () => { if (state.drawer?.open) window.ForgeDrawerView.closeDrawer(); switchTab("overview"); });
    document.getElementById("goHomeBtn")?.addEventListener("click", () => switchTab("overview"));
    document.getElementById("closeRailBtn")?.addEventListener("click", () => closeMobileRail(false));
    document.getElementById("railBackdrop")?.addEventListener("click", () => closeMobileRail(false));
    document.getElementById("filterBackdrop")?.addEventListener("click", () => setFilterPopoverOpen(false));
    document.getElementById("mobileQuickTabs")?.addEventListener("click", (e) => {
      const btn = e.target.closest?.(".mobile-qtab");
      if (btn?.dataset.mobileTab) switchTab(btn.dataset.mobileTab);
    });
    window.ForgePlatform?.bindSwipeLeftClose?.(document.getElementById("appRail"), () => closeMobileRail(false));

    document.getElementById("searchInput")?.addEventListener("input", (e) => {
      const val = e.target.value.trim();
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(() => { state.query = val; state.page = 1; renderContent(); }, 180);
    });

    document.getElementById("filterPopoverBtn")?.addEventListener("click", (e) => { e.stopPropagation(); setFilterPopoverOpen(!state.filterPopoverOpen); });
    document.getElementById("closeFilterPopoverBtn")?.addEventListener("click", () => setFilterPopoverOpen(false));
    document.getElementById("resetFiltersBtn")?.addEventListener("click", () => { resetAllFilters(); setFilterPopoverOpen(false); });
    document.getElementById("subTagSearchInput")?.addEventListener("input", (e) => { state.subTagSearch = e.target.value || ""; renderFilterPopoverControls(); });
    document.getElementById("subTagPills")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".subtag-pill");
      if (!btn) return;
      state.subTag = state.subTag === btn.dataset.subtag ? "all" : btn.dataset.subtag;
      state.page = 1;
      renderFilterPopoverControls();
      renderContent();
    });

    const bindFilterChange = (id, key, isBool, refreshTrees) => {
      document.getElementById(id)?.addEventListener("change", (e) => {
        state[key] = isBool ? e.target.checked : e.target.value;
        state.page = 1;
        if (refreshTrees) renderRailTrees();
        renderFilterPopoverControls();
        renderContent();
      });
    };
    bindFilterChange("onlyBookmarked", "onlyBookmarked", true, false);
    bindFilterChange("trackFilter", "track", false, false);
    bindFilterChange("subFilter", "sub", false, false);
    bindFilterChange("weekFilter", "week", false, true);
    bindFilterChange("onlyUnmastered", "onlyUnmastered", true, false);
    bindFilterChange("onlyActiveLifecycle", "onlyActiveLifecycle", true, true);

    document.getElementById("activeFilterChips")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-clear-chip]");
      if (!btn) return;
      const key = btn.dataset.clearChip;
      if (key === "all") { resetAllFilters(); return; }
      if (key === "onlyBookmarked") state.onlyBookmarked = false;
      else if (key === "onlyUnmastered") state.onlyUnmastered = false;
      else if (key === "onlyActiveLifecycle") state.onlyActiveLifecycle = true;
      else if (key === "query") { state.query = ""; const s = document.getElementById("searchInput"); if (s) s.value = ""; }
      else state[key] = "all";
      state.page = 1;
      renderRailTrees();
      renderFilterPopoverControls();
      renderContent();
    });

    const area = document.getElementById("contentArea");
    area?.addEventListener("click", handleContentClick);
    area?.addEventListener("change", (e) => {
      if (state.tab === "scenarios" && window.ForgeScenariosView?.handleChange?.(e.target, renderContent)) return;
      if (e.target.id === "digestIssueSelect") { state.selectedDigestIdx = Number(e.target.value) || 0; renderContent(); }
      else if (e.target.classList.contains("row-pitfall-check")) {
        state.progress.pitfalls[e.target.dataset.id] = e.target.checked;
        saveProgress();
        renderContent();
      }
    });

    window.ForgeDrawerView.bindEvents({
      switchTab,
      triggerRandomQuiz,
      renderContent,
      renderFilterPopoverControls,
      syncBodyScrollLock,
      syncUrlState,
    });

    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (state.cmd.open) window.ForgeDrawerView.closeCmdPalette();
        else window.ForgeDrawerView.openCmdPalette();
        return;
      }
      if (state.cmd.open) {
        if (e.key === "Escape") { e.preventDefault(); window.ForgeDrawerView.closeCmdPalette(); }
        else if (e.key === "ArrowDown" && state.cmd.items.length) { e.preventDefault(); state.cmd.activeIndex = (state.cmd.activeIndex + 1) % state.cmd.items.length; window.ForgeDrawerView.renderCmdPalette(); }
        else if (e.key === "ArrowUp" && state.cmd.items.length) { e.preventDefault(); state.cmd.activeIndex = (state.cmd.activeIndex - 1 + state.cmd.items.length) % state.cmd.items.length; window.ForgeDrawerView.renderCmdPalette(); }
        else if (e.key === "Enter") { e.preventDefault(); const item = state.cmd.items[state.cmd.activeIndex]; window.ForgeDrawerView.closeCmdPalette(); if (item?.run) item.run(); }
        return;
      }
      if (e.key === "Escape") {
        if (!document.getElementById("aiSettingsModal")?.classList.contains("hidden") && window.ForgeInterview?.closeTopModal?.()) return;
        if (window.ForgeTutor?.close?.()) return;
        if (window.ForgeScenariosView?.closeModal?.(renderContent)) return;
        if (state.filterPopoverOpen) { setFilterPopoverOpen(false); return; }
        if (state.drawer.open) { window.ForgeDrawerView.closeDrawer(); return; }
      }
      if (!["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName || "")) {
        if (state.tab === "scenarios" && (e.key === "ArrowLeft" || e.key === "ArrowRight") && window.ForgeScenariosView?.stepModal?.(e.key === "ArrowLeft" ? -1 : 1, renderContent)) return;
        if (state.drawer.open && (e.key === "ArrowLeft" || e.key === "ArrowRight")) window.ForgeDrawerView.stepDrawer(e.key === "ArrowLeft" ? -1 : 1);
      }
    });

    const backToTopBtn = document.getElementById("backToTopBtn");
    window.addEventListener("scroll", () => backToTopBtn?.classList.toggle("show", window.scrollY > 320), { passive: true });
    backToTopBtn?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  }

  function applyDeepLinkFromHash() {
    const params = window.ForgePlatform?.parseDeepLink?.() || {};
    if (!Object.keys(params).length) return false;
    if (params.level && ["L0", "L1", "L2", "L3"].includes(params.level)) state.level = params.level;
    if (params.topic && kb.topics.includes(params.topic)) state.topic = params.topic;
    if (params.vendor && kb.vendors.some((v) => v.id === params.vendor)) state.vendor = params.vendor;
    if (params.article) {
      const art = kb.articles.find((a) => a.id === params.article || a.source_title === params.article);
      if (art) state.article = art.source_title;
    }
    if (params.week) {
      const dIdx = kb.digests.findIndex((d) => d.week_key === params.week);
      if (dIdx >= 0) { state.selectedDigestIdx = dIdx; state.digestViewMode = "single"; }
      else state.week = params.week;
    }
    if (params.diagram && diagramById.has(params.diagram)) {
      switchTab("diagrams", { push: false });
      setTimeout(() => document.getElementById(`card-${params.diagram}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
      return true;
    }
    if (params.id) {
      let targetTab = params.tab;
      if (!targetTab || !getDrawerItem(targetTab, params.id)) {
        if (questionById.has(params.id)) targetTab = "questions";
        else if (promptById.has(params.id)) targetTab = "prompts";
        else if (pitfallById.has(params.id)) targetTab = "pitfalls";
      }
      if (targetTab && getDrawerItem(targetTab, params.id)) {
        switchTab(params.tab === "all" ? "all" : targetTab, { push: false });
        window.ForgeDrawerView.openDrawer(targetTab, params.id, true);
        return true;
      }
    }
    if (params.tab && VIEW_META[params.tab]) {
      if (params.tab === "scenarios") window.ForgeScenariosView?.applyRouteParams?.(params);
      if (params.tab === "courses") window.ForgeCoursesView?.applyRouteParams?.(params);
      switchTab(params.tab, { push: false });
      return true;
    }
    return false;
  }

  async function bootApp() {
    initTheme();
    bindGlobalEvents();

    const loaded = await loadKnowledgeBaseData();
    if (!loaded) {
      const area = document.getElementById("contentArea");
      if (area) area.innerHTML = `<div class="empty-state">无法加载知识库数据：请通过本地 HTTP 服务打开本页面（例如 <code>python -m http.server</code>），浏览器安全策略不支持通过 <code>file://</code> 直接读取 JSON 文件。</div>`;
      return;
    }

    await window.ForgeVault?.init?.({
      getKb: () => kb, showToast,
      onUnlocked: () => { hydrateKnowledgeBase(kb); renderRailTrees(); renderDockMeta(); renderContent(); if (state.drawer.open) window.ForgeDrawerView.renderDrawer(); },
    });
    window.ForgeAnalytics?.init?.();
    window.ForgePlatform?.init?.({ siteUrl: kb.analytics?.site_url, repoUrl: kb.analytics?.repo_url, showToast });
    window.ForgeInterview?.init?.({
      getQuestionById: (id) => questionById.get(id), showToast, escapeHtml, renderInlineMarkdown,
      onStatsChange: () => { renderDockMeta(); renderContent(); if (state.drawer.open) window.ForgeDrawerView.renderDrawer(); },
    });
    window.ForgePrimer?.init?.({
      getKb: () => kb, getActiveTab: () => state.tab, escapeHtml, renderInlineMarkdown, showToast,
      openDrawer: window.ForgeDrawerView.openDrawer, closeDrawer: window.ForgeDrawerView.closeDrawer,
      switchTab, renderContent, openStudio: (qid) => window.ForgeInterview?.openStudio?.(qid),
      jumpToLevel: (lv, tab) => { resetAllFilters(); state.level = lv; switchTab(tab || "questions", { push: true }); },
    });
    window.ForgeCoursesView?.init?.({
      getKb: () => kb, getActiveTab: () => state.tab, escapeHtml, renderInlineMarkdown, showToast, switchTab, renderContent, syncUrlState,
    });
    window.ForgeTutor?.bindLockSync?.(syncBodyScrollLock);
    window.ForgeScenariosView?.bindStateChange?.(() => { syncBodyScrollLock(); syncUrlState(false); });
    window.ForgePlatform?.onBackNavigation?.(() => {
      if (window.ForgePlatform?.closeBackupModal?.(true)) return;
      if (window.ForgeVault?.closeModal?.(true)) return;
      if (window.ForgeInterview?.closeTopModal?.(true)) return;
      if (window.ForgeTutor?.close?.(true)) return;
      if (window.ForgeScenariosView?.closeModal?.(renderContent, true)) return;
      if (state.cmd.open) { window.ForgeDrawerView.closeCmdPalette(true); return; }
      if (state.filterPopoverOpen) { setFilterPopoverOpen(false, true); return; }
      if (state.drawer.open) { window.ForgeDrawerView.closeDrawer(true); return; }
      if (document.getElementById("appRail")?.classList.contains("mobile-open")) { closeMobileRail(true); return; }
      if (state.tab === "primer" && window.ForgePrimer?.closeActiveLesson?.(true)) return;
      if (state.tab === "courses" && window.ForgeCoursesView?.closeActiveLecture?.(true)) return;
      if (!applyDeepLinkFromHash() && state.tab !== "overview") switchTab("overview", { push: false });
    });
    window.addEventListener("hashchange", () => applyDeepLinkFromHash());
    if (!applyDeepLinkFromHash()) {
      syncNavChrome(state.tab); renderRailTrees(); renderFilterPopoverControls(); renderContent();
    }
    if (!kb.lessons.length || !kb.scenario_paths.length || !kb.open_courses.length) {
      setTimeout(() => Promise.all([ensureLessonsLoaded?.(), ensureScenariosLoaded?.(), ensureCoursesLoaded?.()]).then(() => { updateRailCounts(); if (["overview", "primer", "scenarios", "courses"].includes(state.tab)) renderContent(); }), 60);
    }
  }

  bootApp();
})();
