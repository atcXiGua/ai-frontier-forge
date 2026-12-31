(() => {
  let appApi = null;

  function buildCommandItems(rawQuery) {
    const { kb, state } = window.ForgeCore;
    const tokens = window.ForgeSearch.tokenizeQuery(rawQuery);
    const hasQ = tokens.length > 0;
    const matchText = (txt) => {
      const l = String(txt || "").toLowerCase();
      return tokens.every((t) => l.includes(t));
    };
    const groups = [];

    const actions = [
      { id: "act-overview", icon: "overview", title: "概览与每周周报", sub: "工作区首页", run: () => appApi.switchTab("overview") },
      { id: "act-scenarios", icon: "compass", title: "场景知识图谱与高频收益榜", sub: `${(kb.scenario_paths || []).length || kb.scenario_paths_count || 0} 条路径`, run: () => appApi.switchTab("scenarios") },
      { id: "act-courses", icon: "courses", title: "名校公开课 · Stanford CS329Z 小课堂", sub: `${kb.open_lectures_count || 19} 讲`, run: () => appApi.switchTab("courses") },
      { id: "act-random", icon: "dice", title: "随机抽题沉浸模拟面试", sub: "AI 面试室", run: () => appApi.triggerRandomQuiz() },
      { id: "act-articles", icon: "articles", title: "浏览全部原文文章归档", sub: `${kb.articles.length} 篇`, run: () => appApi.switchTab("articles") },
      { id: "act-archive", icon: "archive", title: "打开模拟面试历史复盘档案", sub: "归档 / 导出", run: () => window.ForgeInterview?.openArchiveModal?.() },
      { id: "act-theme", icon: "sun", title: "切换深色 / 浅色主题", sub: "外观", run: () => document.getElementById("themeToggle")?.click() },
    ].filter((x) => !hasQ || matchText(`${x.title} ${x.sub}`));
    if (actions.length) groups.push({ label: "快捷操作", items: actions });

    const taxonomy = [
      ...kb.topics.map((t) => ({
        id: `top-${t}`,
        icon: "tag",
        title: `专题：${t}`,
        sub: "筛选题库",
        run: () => {
          state.topic = t;
          state.page = 1;
          appApi.switchTab(state.tab === "overview" || state.tab === "articles" ? "questions" : state.tab);
        },
      })),
      ...kb.vendors.map((v) => ({
        id: `ven-${v.id}`,
        icon: "building",
        title: `厂商：${v.label}`,
        sub: "按信源筛选",
        run: () => {
          state.vendor = v.id;
          state.page = 1;
          appApi.switchTab(state.tab === "overview" ? "questions" : state.tab);
        },
      })),
    ].filter((x) => !hasQ || matchText(x.title));
    if (taxonomy.length) groups.push({ label: "按分类跳转", items: taxonomy.slice(0, hasQ ? 8 : 6) });

    const matchedArticles = window.ForgeSearch
      .filterAndRankByQuery(kb.articles, rawQuery)
      .slice(0, hasQ ? 6 : 4)
      .map((a) => ({
        id: a.id,
        icon: "articles",
        title: `${a.source_title}`,
        sub: `${a.vendor.split(" / ")[0]} · ${a.total_assets}条`,
        run: () => {
          state.vendor = "all";
          state.topic = "all";
          state.subTag = "all";
          state.article = a.source_title;
          state.page = 1;
          appApi.switchTab("questions");
        },
      }));
    if (matchedArticles.length) groups.push({ label: "原文文章直达", items: matchedArticles });

    const graphItems = [
      ...(kb.scenario_paths || []).flatMap((p) =>
        (p.scenarios || []).map((sc) => ({
          id: `sc-${sc.id}`,
          icon: "compass",
          title: `${sc.stage} · ${sc.title}`,
          sub: `场景图谱 · ${p.title}`,
          hay: `${sc.title} ${sc.business_pain} ${p.title} ${(sc.flow_steps || []).map((s) => s.label).join(" ")}`,
          run: () => {
            window.ForgeScenariosView?.applyRouteParams?.({ path: p.id, sc: sc.id });
            appApi.switchTab("scenarios");
          },
        }))
      ),
      ...(kb.knowledge_nodes || []).map((n) => ({
        id: `kn-${n.id}`,
        icon: "layers",
        title: `知识点：${n.title}`,
        sub: `覆盖 ${n.scenario_count || 0} 场景 · ${n.topic}`,
        hay: `${n.title} ${n.summary} ${n.topic} ${(n.key_terms || []).map((t) => t.term).join(" ")}`,
        run: () => {
          window.ForgeScenariosView?.applyRouteParams?.({ scview: "ranking", node: n.id });
          appApi.switchTab("scenarios");
        },
      })),
    ].filter((x) => !hasQ || tokens.every((t) => window.ForgeSearch.getTokenVariants(t).some((v) => x.hay.toLowerCase().includes(v))));
    if (graphItems.length) groups.push({ label: "场景知识图谱与核心知识点直达", items: graphItems.slice(0, hasQ ? 8 : 4) });

    const courseItems = (kb.open_courses || []).flatMap((c) =>
      (c.lectures || []).map((l) => ({
        id: `oc-${l.id}`,
        icon: "courses",
        title: `${c.code} ${l.code} · ${l.title}`,
        sub: l.status === "ready" ? "已上线精读" : "官方大纲直达",
        hay: `${c.code} ${c.title} ${l.code} ${l.title} ${l.subtitle || ""} ${l.summary || ""} ${l.speaker || ""}`,
        run: () => {
          window.ForgeCoursesView?.applyRouteParams?.({ course: c.id, lecture: l.status === "ready" ? l.id : "" });
          appApi.switchTab("courses");
        },
      }))
    ).filter((x) => !hasQ || tokens.every((t) => window.ForgeSearch.getTokenVariants(t).some((v) => x.hay.toLowerCase().includes(v))));
    if (courseItems.length) groups.push({ label: "名校公开课讲次直达", items: courseItems.slice(0, hasQ ? 8 : 4) });

    const lessonItems = (kb.lessons || [])
      .map((l) => ({
        id: `ls-${l.id}`,
        icon: "academy",
        title: l.title,
        sub: `${l.stage || "S0"} · ${l.interview_group || l.stage_title || l.topic}`,
        hay: `${l.title} ${l.subtitle || ""} ${l.one_liner || ""} ${l.topic || ""} ${l.stage || ""} ${l.interview_group || ""}`,
        run: () => {
          appApi.switchTab("primer");
          window.ForgePrimer?.openLessonById?.(l.id, { push: true });
        },
      }))
      .filter((x) => !hasQ || tokens.every((t) => window.ForgeSearch.getTokenVariants(t).some((v) => x.hay.toLowerCase().includes(v))));
    if (lessonItems.length) groups.push({ label: "Agent 成长学院课节直达", items: lessonItems.slice(0, hasQ ? 8 : 4) });

    const assetPool = [...kb.questions, ...kb.prompts, ...kb.pitfalls];
    const rankedAssets = window.ForgeSearch.filterAndRankByQuery(assetPool, rawQuery).slice(0, hasQ ? 14 : 6);
    const assetMatches = rankedAssets.map((item) => {
      const kind = item._kind || "questions";
      return {
        id: item.id,
        icon: kind,
        title: `${item.title}`,
        sub: `${item.level || ""} · ${item.topic || ""}`,
        run: () => {
          appApi.switchTab(kind);
          window.ForgeDrawerView.openDrawer(kind, item.id);
        },
      };
    });
    if (assetMatches.length) groups.push({ label: "条目直达（回车抽屉精读）", items: assetMatches });

    return groups;
  }

  function openCmdPalette() {
    const { state } = window.ForgeCore;
    if (state.cmd.open) return;
    state.cmd.open = true;
    state.cmd.query = "";
    state.cmd.activeIndex = 0;
    document.getElementById("cmdPaletteBackdrop")?.classList.remove("hidden");
    appApi?.syncBodyScrollLock?.();
    window.ForgePlatform?.pushNavLayer?.("cmd");
    const input = document.getElementById("cmdPaletteInput");
    if (input) {
      input.value = "";
      setTimeout(() => input.focus(), 30);
    }
    Promise.all([
      window.ForgeCore.ensureLessonsLoaded?.(),
      window.ForgeCore.ensureScenariosLoaded?.(),
      window.ForgeCore.ensureCoursesLoaded?.(),
    ]).then(() => {
      if (window.ForgeCore.state.cmd.open) renderCmdPalette();
    });
    renderCmdPalette();
  }

  function closeCmdPalette(fromPop) {
    const { state } = window.ForgeCore;
    if (!state.cmd.open) return;
    state.cmd.open = false;
    document.getElementById("cmdPaletteBackdrop")?.classList.add("hidden");
    appApi?.syncBodyScrollLock?.();
    window.ForgePlatform?.popNavLayer?.("cmd", fromPop);
  }

  function renderCmdPalette() {
    const { state, escapeHtml, fi } = window.ForgeCore;
    const groups = buildCommandItems(state.cmd.query);
    const flat = [];
    let html = "";
    for (const g of groups) {
      html += `<div class="cmd-group-label">${escapeHtml(g.label)}</div>`;
      for (const item of g.items) {
        const idx = flat.length;
        flat.push(item);
        const titleHtml = window.ForgeSearch.highlightText(item.title, state.cmd.query);
        html += `<button type="button" class="cmd-item ${idx === state.cmd.activeIndex ? "active" : ""}" data-cmd-idx="${idx}">
                   <span class="cmd-item-title" style="display:inline-flex;align-items:center;gap:6px;">${item.icon ? fi(item.icon) : ""}<span>${titleHtml}</span></span>
                   <span class="cmd-item-sub">${escapeHtml(item.sub)}</span>
                 </button>`;
      }
    }
    if (!flat.length) {
      html = `<div class="empty-state" style="padding:28px;">没有匹配的分类或条目</div>`;
    }
    state.cmd.items = flat;
    if (state.cmd.activeIndex >= flat.length) state.cmd.activeIndex = 0;
    const container = document.getElementById("cmdPaletteResults");
    if (container) container.innerHTML = html;
  }

  function bindEvents(api) {
    appApi = api;
    const { state } = window.ForgeCore;
    document.getElementById("cmdPaletteBtn")?.addEventListener("click", openCmdPalette);
    document.getElementById("cmdCloseBtn")?.addEventListener("click", () => closeCmdPalette());
    document.getElementById("cmdPaletteBackdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "cmdPaletteBackdrop") closeCmdPalette();
    });
    document.getElementById("cmdPaletteInput")?.addEventListener("input", (e) => {
      state.cmd.query = e.target.value;
      state.cmd.activeIndex = 0;
      Promise.all([
      window.ForgeCore.ensureLessonsLoaded?.(),
      window.ForgeCore.ensureScenariosLoaded?.(),
      window.ForgeCore.ensureCoursesLoaded?.(),
    ]).then(() => {
      if (window.ForgeCore.state.cmd.open) renderCmdPalette();
    });
    renderCmdPalette();
    });
    document.getElementById("cmdPaletteResults")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".cmd-item");
      if (!btn) return;
      const item = state.cmd.items[Number(btn.dataset.cmdIdx)];
      closeCmdPalette();
      if (item?.run) item.run();
    });
  }

  window.ForgeCmdPalette = {
    openCmdPalette,
    closeCmdPalette,
    renderCmdPalette,
    bindEvents,
  };
})();
