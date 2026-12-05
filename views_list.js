(() => {
  function renderIndexList(items, tabKey) {
    const {
      PAGE_SIZE,
      KIND_META,
      TRACK_LABELS,
      SEVERITY_LABELS,
      state,
      escapeHtml,
      fi,
    } = window.ForgeCore;
    const hl = (txt) => (window.ForgeSearch ? window.ForgeSearch.highlightText(txt, state.query) : escapeHtml(txt));

    let kindBarHtml = "";
    if (tabKey === "all") {
      const savedAllKind = state.allKind;
      state.allKind = "all";
      const allScoped = window.ForgeSearch.filterListForTab("all");
      state.allKind = savedAllKind;
      const kc = { questions: 0, prompts: 0, pitfalls: 0, diagrams: 0 };
      allScoped.forEach((x) => {
        if (kc[x._kind] !== undefined) kc[x._kind] += 1;
      });
      const pills = [
        { k: "all", label: `全部 (${allScoped.length})` },
        { k: "questions", label: `${fi("questions")} 题库 (${kc.questions})` },
        { k: "prompts", label: `${fi("prompts")} 提示词 (${kc.prompts})` },
        { k: "pitfalls", label: `${fi("pitfalls")} 避坑 (${kc.pitfalls})` },
        { k: "diagrams", label: `${fi("diagrams")} 图解 (${kc.diagrams})` },
      ];
      kindBarHtml = `<div class="all-kind-bar">${pills
        .map(
          (p) =>
            `<button type="button" class="btn btn-xs ${state.allKind === p.k ? "btn-primary" : "btn-ghost"} all-kind-pill" data-all-kind="${p.k}">${p.label}</button>`
        )
        .join("")}</div>`;
    }

    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (state.page > totalPages) state.page = totalPages;
    const startIdx = state.showAllOnPage ? 0 : (state.page - 1) * PAGE_SIZE;
    const endIdx = state.showAllOnPage ? total : Math.min(total, startIdx + PAGE_SIZE);
    const pageItems = items.slice(startIdx, endIdx);

    const rowsHtml = pageItems
      .map((item) => {
        const rowKind = tabKey === "all" ? item._kind || "questions" : tabKey;
        const isSelected = state.drawer.open && state.drawer.tab === rowKind && state.drawer.id === item.id;
        const isStarred = window.ForgePlatform?.isBookmarked?.(item.id);
        const kindBadge =
          tabKey === "all" && KIND_META[rowKind]
            ? `<span class="badge">${escapeHtml(KIND_META[rowKind].label)}</span>`
            : "";
        const levelBadge = item.level
          ? `<span class="badge badge-level-${escapeHtml(item.level)}">${escapeHtml(item.level)}</span>`
          : "";
        let dotCls = "";
        let desc = "";
        let badgesHtml = "";
        let quickActionHtml = "";

        if (rowKind === "questions") {
          const st = state.progress.questions[item.id];
          if (st === "mastered") dotCls = "done";
          else if (st === "review") dotCls = "warn";
          else if (st === "hard") dotCls = "hot";
          desc = item.scenario || "";
          const summary = window.ForgeInterview?.getQuestionSummary?.(item.id);
          const scoreBadge =
            summary && summary.attemptsCount > 0
              ? `<span class="badge badge-green">最高 ${summary.bestScore ?? "--"} 分</span>`
              : `<span class="badge badge-neutral">${escapeHtml(TRACK_LABELS[item.track] || item.track)}</span>`;
          badgesHtml = `
            ${kindBadge}
            <span class="badge badge-vendor-${escapeHtml(item.vendor_id || "community")}">${escapeHtml((item.vendor || "").split(" / ")[0])}</span>
            ${levelBadge}
            ${scoreBadge}
            ${item.lifecycle === "classic" ? `<span class="badge badge-classic">${fi("starFilled", "fi-star-active")} 常青</span>` : ""}`;
          quickActionHtml = `<button type="button" class="btn btn-primary btn-xs row-mock-btn" data-id="${escapeHtml(item.id)}">${fi("interview")} 模拟面试</button>`;
        } else if (rowKind === "prompts") {
          desc = item.use_case || "";
          badgesHtml = `
            ${kindBadge}
            <span class="badge badge-vendor-${escapeHtml(item.vendor_id || "community")}">${escapeHtml((item.vendor || "").split(" / ")[0])}</span>
            ${levelBadge}
            <span class="badge badge-neutral">${escapeHtml(item.topic)}</span>
            <span class="badge badge-neutral">${escapeHtml(item.role || "")}</span>`;
          quickActionHtml = `<button type="button" class="btn btn-primary btn-xs row-copy-prompt-btn" data-id="${escapeHtml(item.id)}">${fi("copy")} 复制模板</button>`;
        } else if (rowKind === "diagrams") {
          dotCls = "done";
          desc = item.subtitle || "";
          badgesHtml = `
            ${kindBadge}
            <span class="badge badge-vendor-${escapeHtml(item.vendor_id || "community")}">${escapeHtml((item.vendor || "").split(" / ")[0])}</span>
            ${levelBadge}
            <span class="badge badge-green">交互动态图解</span>`;
          quickActionHtml = `<button type="button" class="btn btn-primary btn-xs row-jump-diagram-btn" data-diagram-id="${escapeHtml(item.id)}">${fi("diagrams")} 查看图解</button>`;
        } else {
          const checked = Boolean(state.progress.pitfalls[item.id]);
          if (checked) dotCls = "done";
          else if (item.severity === "high") dotCls = "hot";
          desc = item.symptom || "";
          badgesHtml = `
            ${kindBadge}
            <span class="badge badge-${escapeHtml(item.severity)}">${escapeHtml(SEVERITY_LABELS[item.severity] || item.severity)}</span>
            <span class="badge badge-vendor-${escapeHtml(item.vendor_id || "community")}">${escapeHtml((item.vendor || "").split(" / ")[0])}</span>
            ${levelBadge}
            <span class="badge badge-neutral">${escapeHtml(item.topic)}</span>`;
          quickActionHtml = `<label class="toggle-inline row-pitfall-label" data-stop-row="1"><input type="checkbox" class="row-pitfall-check" data-id="${escapeHtml(item.id)}" ${checked ? "checked" : ""} /><span>${checked ? "已排查" : "排查"}</span></label>`;
        }

        const isLocked = Boolean(item.locked);
        const lockBadge = isLocked ? `<span class="badge badge-locked">${fi("lock")} 加密</span>` : "";
        if (isLocked) {
          desc = "高阶内容已加密 · 点击输入密钥解码查看详情";
          quickActionHtml = "";
        }
        const rowOpenAttrs =
          rowKind === "diagrams"
            ? `data-jump-diagram-id="${escapeHtml(item.id)}"`
            : `data-open-drawer-id="${escapeHtml(item.id)}" data-open-drawer-tab="${rowKind}"`;

        return `
          <div class="index-row ${isSelected ? "is-selected" : ""} ${isLocked ? "is-locked" : ""}" ${rowOpenAttrs}>
            <div class="index-row-main">
              <div class="index-row-title-line">
                <span class="row-status-dot ${dotCls}"></span>
                <h2 class="index-row-title">${isStarred ? `${fi("starFilled", "fi-star-active")} ` : ""}${hl(item.title)}</h2>
              </div>
              <p class="index-row-desc">${isLocked ? escapeHtml(desc) : hl(desc)}</p>
              <div class="index-row-meta">${badgesHtml}${lockBadge}</div>
            </div>
            <div class="index-row-actions">
              ${quickActionHtml}
              <button type="button" class="btn btn-ghost btn-xs">${isLocked ? `${fi("key")} 解锁 →` : rowKind === "diagrams" ? "进入 →" : "阅读 →"}</button>
            </div>
          </div>`;
      })
      .join("");

    const paginationHtml =
      total > PAGE_SIZE
        ? `<div class="pagination-bar">
             <span>当前展示第 <strong>${startIdx + 1}–${endIdx}</strong> 条 / 共 <strong>${total}</strong> 条</span>
             <div class="pagination-btns">
               ${
                 state.showAllOnPage
                   ? `<button type="button" class="btn btn-ghost btn-xs page-toggle-all-btn">恢复分页 (${PAGE_SIZE}条/页)</button>`
                   : `<button type="button" class="btn btn-ghost btn-xs page-prev-btn" ${state.page <= 1 ? "disabled" : ""}>← 上一页</button>
                      <span>第 ${state.page} / ${totalPages} 页</span>
                      <button type="button" class="btn btn-ghost btn-xs page-next-btn" ${state.page >= totalPages ? "disabled" : ""}>下一页 →</button>
                      <button type="button" class="btn btn-ghost btn-xs page-toggle-all-btn">展开全部</button>`
               }
             </div>
           </div>`
        : "";

    return `${kindBarHtml}<div class="index-list">${rowsHtml}</div>${paginationHtml}`;
  }

  function renderArticlesHub(items) {
    const { state, escapeHtml, formatWeekHuman, formatWeekBadge, fi } = window.ForgeCore;
    const hl = (txt) => (window.ForgeSearch ? window.ForgeSearch.highlightText(txt, state.query) : escapeHtml(txt));

    const controlsHtml = `
      <div class="article-hub-bar">
        <div class="stat-sub">共收录 <strong>${items.length}</strong> 篇高密度信源原文，点击「精读资产」可按单篇文章钻取全部题库/提示词/避坑</div>
        <div style="display:flex; gap:6px;">
          <button type="button" class="btn btn-xs ${state.articleGroupBy === "week" ? "btn-primary" : "btn-ghost"} article-groupby-btn" data-group="week">${fi("calendar")} 按周报周期分组</button>
          <button type="button" class="btn btn-xs ${state.articleGroupBy === "vendor" ? "btn-primary" : "btn-ghost"} article-groupby-btn" data-group="vendor">${fi("building")} 按厂商分组</button>
        </div>
      </div>`;

    const groups = new Map();
    for (const a of items) {
      const key =
        state.articleGroupBy === "vendor"
          ? a.vendor || "前沿研究者 & 社区"
          : formatWeekHuman(a.week_key);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(a);
    }

    const sectionsHtml = Array.from(groups.entries())
      .map(([groupName, list]) => {
        const rows = list
          .map(
            (a) => `
            <div class="index-row">
              <div class="index-row-main">
                <div class="index-row-title-line">
                  <span class="vendor-dot dot-${escapeHtml(a.vendor_id || "community")}"></span>
                  <a href="${escapeHtml(a.source_url)}" target="_blank" rel="noopener noreferrer" class="digest-article-link" style="font-size:0.93rem; font-weight:600;">${hl(a.source_title)} ↗</a>
                </div>
                <div class="index-row-meta" style="margin-top:6px;">
                  <span class="badge badge-vendor-${escapeHtml(a.vendor_id || "community")}">${escapeHtml(a.vendor)}</span>
                  <span class="badge badge-level-${escapeHtml(a.level || "L2")}">${escapeHtml(a.level || "L2")}</span>
                  ${a.week_key ? `<span class="badge badge-neutral">${escapeHtml(formatWeekBadge(a.week_key))}</span>` : ""}
                  <span class="badge badge-green">产出 ${a.total_assets} 条（${a.counts.questions}题 · ${a.counts.prompts}词 · ${a.counts.pitfalls}坑）</span>
                </div>
              </div>
              <div class="index-row-actions">
                <button type="button" class="btn btn-ghost btn-xs share-article-btn" data-article-id="${escapeHtml(a.id)}">${fi("share")} 分享</button>
                <button type="button" class="btn btn-primary btn-xs digest-filter-article-btn" data-article="${escapeHtml(a.source_title)}">${fi("search")} 精读资产</button>
              </div>
            </div>`
          )
          .join("");
        return `
          <section class="article-hub-group">
            <div class="article-hub-group-head">
              <span>${escapeHtml(groupName)}</span>
              <span>${list.length} 篇</span>
            </div>
            <div class="index-list">${rows}</div>
          </section>`;
      })
      .join("");

    return `${controlsHtml}${sectionsHtml}`;
  }

  window.ForgeListView = {
    renderIndexList,
    renderArticlesHub,
  };
})();
