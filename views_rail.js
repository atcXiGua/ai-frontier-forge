(() => {
  function getActiveFilterCount() {
    const { state } = window.ForgeCore;
    let n = 0;
    if (state.subTag !== "all") n++;
    if (state.level !== "all") n++;
    if (state.track !== "all") n++;
    if (state.sub !== "all") n++;
    if (state.week !== "all") n++;
    if (state.onlyBookmarked) n++;
    if (state.onlyUnmastered) n++;
    if (!state.onlyActiveLifecycle) n++;
    return n;
  }

  function renderDockMeta() {
    const { kb, fi } = window.ForgeCore;
    const updatedEl = document.getElementById("updatedAt");
    if (updatedEl) {
      updatedEl.textContent = kb.generated_at ? kb.generated_at.slice(0, 10) : "离线模式";
      updatedEl.title = kb.generated_at ? `构建于 ${kb.generated_at}` : "离线模式";
    }
    const archiveBtn = document.getElementById("openArchiveBtn");
    if (archiveBtn && window.ForgeInterview?.getStats) {
      const s = window.ForgeInterview.getStats();
      archiveBtn.innerHTML = `${fi("archive")}<span>复盘档案 (${s.totalAttempts})</span>`;
    }
  }

  function updateRailCounts() {
    const { kb } = window.ForgeCore;
    const f = window.ForgeSearch.filterListForTab;
    const map = {
      overview: ["tabCountDigests", kb.digests.length],
      primer: ["tabCountPrimer", kb.lessons.length || kb.lessons_count || 0],
      scenarios: ["tabCountScenarios", (kb.scenario_paths || []).length || kb.scenario_paths_count || 0],
      courses: ["tabCountCourses", (kb.open_courses || []).reduce((n, c) => n + (c.lectures || []).length, 0) || kb.open_lectures_count || 0],
      all: ["tabCountAll", f("all").length],
      questions: ["tabCountQuestions", f("questions").length],
      prompts: ["tabCountPrompts", f("prompts").length],
      pitfalls: ["tabCountPitfalls", f("pitfalls").length],
      diagrams: ["tabCountDiagrams", f("diagrams").length],
      articles: ["tabCountArticles", f("articles").length],
    };
    for (const [elId, count] of Object.values(map)) {
      const el = document.getElementById(elId);
      if (el) el.textContent = String(count);
    }
  }

  function getScopeItemsForCounts() {
    const { kb, state, getAllAssets, isLifecycleAllowed } = window.ForgeCore;
    if (state.tab === "scenarios") return kb.scenario_paths || [];
    if (state.tab === "courses") return (kb.open_courses || []).flatMap((c) => c.lectures || []);
    if (state.tab === "articles") return kb.articles;
    if (state.tab === "questions") return kb.questions.filter(isLifecycleAllowed);
    if (state.tab === "prompts") return kb.prompts.filter(isLifecycleAllowed);
    if (state.tab === "pitfalls") return kb.pitfalls.filter(isLifecycleAllowed);
    if (state.tab === "diagrams") return kb.diagrams.filter(isLifecycleAllowed);
    return getAllAssets().filter(isLifecycleAllowed);
  }

  function itemMatchesTopic(item, topic) {
    const { state } = window.ForgeCore;
    if (state.tab === "articles") return (item.topics || []).includes(topic);
    return item.topic === topic;
  }

  function renderRailTrees() {
    const { kb, state, escapeHtml, fi, fiLevel } = window.ForgeCore;
    const scopeLabelMap = {
      overview: "全部资产",
      primer: "成长学院",
      scenarios: "场景图谱",
      courses: "名校公开课",
      all: "全部资产",
      questions: "题库",
      prompts: "提示词",
      pitfalls: "避坑",
      diagrams: "图解",
      articles: "原文",
    };
    const scopeTag = scopeLabelMap[state.tab] || "当前";
    const baseScope = getScopeItemsForCounts().filter(
      (item) => state.week === "all" || !item.week_key || item.week_key === state.week
    );

    const setHead = (id, open, label) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = `<span>${open ? "▾" : "▸"} ${label}（${scopeTag}）</span>`;
    };
    setHead("toggleTopicTree", state.topicTreeOpen, "按专题分类");
    setHead("toggleLevelTree", state.levelTreeOpen, "按难度分级");
    setHead("toggleVendorTree", state.vendorTreeOpen, "按厂商信源");

    const topicPool = baseScope.filter(
      (i) => (state.vendor === "all" || i.vendor_id === state.vendor) && (state.level === "all" || i.level === state.level)
    );
    const topicCounts = {};
    for (const item of topicPool) {
      if (state.tab === "articles") {
        for (const t of item.topics || []) topicCounts[t] = (topicCounts[t] || 0) + 1;
      } else {
        topicCounts[item.topic] = (topicCounts[item.topic] || 0) + 1;
      }
    }
    const topicEl = document.getElementById("topicTreeList");
    if (topicEl) {
      topicEl.classList.toggle("collapsed", !state.topicTreeOpen);
      topicEl.innerHTML = [
        `<button class="rail-tree-btn ${state.topic === "all" ? "active" : ""}" data-topic="all"><span class="rail-tree-name">全部专题</span><span class="count-pill">${topicPool.length}</span></button>`,
        ...kb.topics.map(
          (t) =>
            `<button class="rail-tree-btn ${state.topic === t ? "active" : ""}" data-topic="${escapeHtml(t)}"><span class="rail-tree-name">${escapeHtml(t)}</span><span class="count-pill">${topicCounts[t] || 0}</span></button>`
        ),
      ].join("");
    }

    const levelPool = baseScope.filter(
      (i) => (state.vendor === "all" || i.vendor_id === state.vendor) && (state.topic === "all" || itemMatchesTopic(i, state.topic))
    );
    const levelCounts = {};
    for (const item of levelPool) {
      const lv = item.level || "L2";
      levelCounts[lv] = (levelCounts[lv] || 0) + 1;
    }
    const isScenarioTab = state.tab === "scenarios";
    const isCourseTab = state.tab === "courses";
    const levelEl = document.getElementById("levelTreeList");
    if (levelEl) {
      levelEl.classList.toggle("collapsed", !state.levelTreeOpen);
      levelEl.innerHTML = isScenarioTab
        ? `<div class="stat-sub" style="padding:6px 10px;">场景图谱按 S1→S3 阶梯全量免费开放，不受 L0~L3 过滤限制</div>`
        : isCourseTab
          ? `<div class="stat-sub" style="padding:6px 10px;">名校公开课按模块循序编排并全量免锁开放，可使用顶部模块胶囊或上方专题筛选</div>`
        : [
            `<button class="rail-tree-btn ${state.level === "all" ? "active" : ""}" data-level="all"><span class="rail-tree-name">全部难度</span><span class="count-pill">${levelPool.length}</span></button>`,
            ...kb.levels.map(
              (lv) =>
                `<button class="rail-tree-btn ${state.level === lv.id ? "active" : ""}" data-level="${escapeHtml(lv.id)}"><span class="rail-tree-name" style="display:inline-flex;align-items:center;gap:6px;">${fiLevel(lv.id)}<span>${escapeHtml(lv.label)}</span>${window.ForgeVault?.isLevelLocked?.(lv.id) ? `<span class="rail-lock-hint" title="需密钥解锁">${fi("lock")}</span>` : ""}</span><span class="count-pill">${levelCounts[lv.id] || 0}</span></button>`
            ),
          ].join("");
    }

    const vendorPool = baseScope.filter(
      (i) => (state.topic === "all" || itemMatchesTopic(i, state.topic)) && (state.level === "all" || i.level === state.level)
    );
    const vendorCounts = {};
    for (const item of vendorPool) {
      const vid = item.vendor_id || "community";
      vendorCounts[vid] = (vendorCounts[vid] || 0) + 1;
    }
    const vendorEl = document.getElementById("vendorTreeList");
    if (vendorEl) {
      vendorEl.classList.toggle("collapsed", !state.vendorTreeOpen);
      vendorEl.innerHTML = isScenarioTab || isCourseTab
        ? `<div class="stat-sub" style="padding:6px 10px;">${isCourseTab ? "高校官方公开课精读馆，请使用页面顶部模块筛选或上方「按专题分类」" : "跨厂商通用生产架构实践，请使用上方「按专题分类」筛选"}</div>`
        : [
            `<button class="rail-tree-btn ${state.vendor === "all" ? "active" : ""}" data-vendor="all"><span class="rail-tree-name"><span class="vendor-dot dot-all"></span><span>全部厂商</span></span><span class="count-pill">${vendorPool.length}</span></button>`,
            ...kb.vendors
              .filter((v) => (vendorCounts[v.id] || 0) > 0 || state.vendor === v.id)
              .map(
                (v) =>
                  `<button class="rail-tree-btn ${state.vendor === v.id ? "active" : ""}" data-vendor="${escapeHtml(v.id)}"><span class="rail-tree-name"><span class="vendor-dot dot-${escapeHtml(v.id)}"></span><span>${escapeHtml(v.label)}</span></span><span class="count-pill">${vendorCounts[v.id] || 0}</span></button>`
              ),
          ].join("");
    }
  }

  function renderFilterPopoverControls() {
    const { kb, state, escapeHtml, formatIssueDateShort } = window.ForgeCore;
    const subPool = getScopeItemsForCounts().filter(
      (i) =>
        (state.vendor === "all" || i.vendor_id === state.vendor) &&
        (state.topic === "all" || itemMatchesTopic(i, state.topic)) &&
        (state.week === "all" || !i.week_key || i.week_key === state.week)
    );
    const subCounts = {};
    for (const item of subPool) {
      for (const tag of item.sub_tags || []) subCounts[tag] = (subCounts[tag] || 0) + 1;
    }
    const subEl = document.getElementById("subTagPills");
    if (subEl) {
      const tagQ = (state.subTagSearch || "").trim().toLowerCase();
      const avail = kb.sub_tags.filter(
        (t) => ((subCounts[t] || 0) > 0 || state.subTag === t) && (!tagQ || t.toLowerCase().includes(tagQ))
      );
      subEl.innerHTML = [
        `<button type="button" class="subtag-pill ${state.subTag === "all" ? "active" : ""}" data-subtag="all">全部</button>`,
        ...avail.map(
          (t) =>
            `<button type="button" class="subtag-pill ${state.subTag === t ? "active" : ""}" data-subtag="${escapeHtml(t)}"># ${escapeHtml(t)} (${subCounts[t] || 0})</button>`
        ),
      ].join("");
    }

    const trackWrap = document.getElementById("trackFilterWrap");
    const subWrap = document.getElementById("subFilterWrap");
    const subSelect = document.getElementById("subFilter");
    const subLabel = document.getElementById("subFilterLabel");
    const unmasteredWrap = document.getElementById("unmasteredWrap");

    if (state.tab === "questions") {
      trackWrap?.classList.remove("hidden");
      subWrap?.classList.remove("hidden");
      unmasteredWrap?.classList.remove("hidden");
      if (subLabel) subLabel.textContent = "题目难度";
      if (subSelect) {
        subSelect.innerHTML = `<option value="all">全部难度</option><option value="L0">L0 零基础通识</option><option value="L1">L1 入门基础</option><option value="L2">L2 工程进阶</option><option value="L3">L3 架构深水</option>`;
        subSelect.value = state.sub;
      }
    } else if (state.tab === "pitfalls") {
      trackWrap?.classList.remove("hidden");
      subWrap?.classList.remove("hidden");
      unmasteredWrap?.classList.add("hidden");
      if (subLabel) subLabel.textContent = "严重程度";
      if (subSelect) {
        subSelect.innerHTML = `<option value="all">全部严重度</option><option value="high">高危</option><option value="medium">中危</option><option value="low">低危</option>`;
        subSelect.value = state.sub;
      }
    } else {
      trackWrap?.classList.add("hidden");
      subWrap?.classList.add("hidden");
      unmasteredWrap?.classList.add("hidden");
    }

    const weekSelect = document.getElementById("weekFilter");
    if (weekSelect) {
      const weeks = Array.from(new Set(kb.digests.map((d) => d.week_key).filter(Boolean)));
      weekSelect.innerHTML = [
        `<option value="all">全部期次</option>`,
        ...weeks.map((wk) => {
          const d = kb.digests.find((x) => x.week_key === wk);
          const lbl = d ? `${d.issue_label} · ${formatIssueDateShort(d)}` : wk;
          return `<option value="${escapeHtml(wk)}">${escapeHtml(lbl)}</option>`;
        }),
      ].join("");
      weekSelect.value = state.week;
    }

    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    const setChk = (id, v) => { const el = document.getElementById(id); if (el) el.checked = v; };
    setVal("trackFilter", state.track);
    setChk("onlyBookmarked", state.onlyBookmarked);
    setChk("onlyUnmastered", state.onlyUnmastered);
    setChk("onlyActiveLifecycle", state.onlyActiveLifecycle);

    const badge = document.getElementById("activeFilterCount");
    const count = getActiveFilterCount();
    if (badge) {
      badge.textContent = String(count);
      badge.classList.toggle("hidden", count === 0);
    }
    document.getElementById("filterPopoverBtn")?.classList.toggle("hidden", state.tab === "overview" || state.tab === "scenarios" || state.tab === "courses");
  }

  function renderActiveChips() {
    const { kb, state, TRACK_LABELS, SEVERITY_LABELS, escapeHtml, formatWeekHuman, fi } = window.ForgeCore;
    const bar = document.getElementById("activeFilterChips");
    if (!bar) return;
    const chips = [];
    if (state.topic !== "all") chips.push({ key: "topic", label: `专题：${state.topic}` });
    if (state.level !== "all") {
      const lvObj = kb.levels.find((x) => x.id === state.level);
      chips.push({ key: "level", label: `难度：${lvObj ? lvObj.label : state.level}` });
    }
    if (state.vendor !== "all") {
      const v = kb.vendors.find((x) => x.id === state.vendor);
      chips.push({ key: "vendor", label: `厂商：${v ? v.label : state.vendor}` });
    }
    if (state.article !== "all") {
      const short = state.article.length > 28 ? state.article.slice(0, 28) + "…" : state.article;
      chips.push({ key: "article", label: `原文：${short}` });
    }
    if (state.subTag !== "all") chips.push({ key: "subTag", label: `#${state.subTag}` });
    if (state.week !== "all") chips.push({ key: "week", label: `期次：${formatWeekHuman(state.week)}` });
    if (state.track !== "all") chips.push({ key: "track", label: `赛道：${TRACK_LABELS[state.track] || state.track}` });
    if (state.sub !== "all") chips.push({ key: "sub", label: state.tab === "pitfalls" ? `严重度：${SEVERITY_LABELS[state.sub] || state.sub}` : `难度：${state.sub}` });
    if (state.onlyBookmarked) chips.push({ key: "onlyBookmarked", label: "仅看已收藏", icon: "starFilled" });
    if (state.onlyUnmastered) chips.push({ key: "onlyUnmastered", label: "仅未掌握" });
    if (!state.onlyActiveLifecycle) chips.push({ key: "onlyActiveLifecycle", label: "含历史归档/已取代" });
    if (state.query) chips.push({ key: "query", label: `搜索：“${state.query}”` });

    if (!chips.length) {
      bar.classList.add("hidden");
      bar.innerHTML = "";
      return;
    }
    bar.classList.remove("hidden");
    bar.innerHTML = `
      <span class="stat-sub">当前筛选：</span>
      ${chips.map((c) => `<span class="filter-chip">${c.icon ? `${fi(c.icon, "fi-star-active")} ` : ""}${escapeHtml(c.label)} <button type="button" data-clear-chip="${c.key}" aria-label="清除此筛选">×</button></span>`).join("")}
      <button type="button" class="btn btn-ghost btn-xs" data-clear-chip="all">清除全部</button>`;
  }

  window.ForgeRailView = {
    renderDockMeta,
    updateRailCounts,
    renderRailTrees,
    renderFilterPopoverControls,
    renderActiveChips,
  };
})();
