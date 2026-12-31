(() => {
  function resolveDigestPitfall(d) {
    const { pitfallById, SEVERITY_LABELS } = window.ForgeCore;
    if (d.featured_pitfall_id && pitfallById.has(d.featured_pitfall_id)) {
      const k = pitfallById.get(d.featured_pitfall_id);
      return {
        ...k,
        severity_label: SEVERITY_LABELS[k.severity] || k.severity,
      };
    }
    return d.featured_pitfall || null;
  }

  function resolveDigestPrompt(d) {
    const { promptById } = window.ForgeCore;
    if (d.featured_prompt_id && promptById.has(d.featured_prompt_id)) {
      return promptById.get(d.featured_prompt_id);
    }
    return d.featured_prompt || null;
  }

  function renderEditorialHero(stats) {
    const { kb, fi } = window.ForgeCore;
    const issueNum = String(kb.digests.length || 5).padStart(2, "0");
    const totalAssets = stats.totalAssets;
    const totalLessons = stats.totalLessons;
    const totalLectures = stats.totalLectures;

    return `
      <section class="ed-hero" aria-label="站点导览">
        <div class="ed-hero-main">
          <span class="ed-eyebrow">OPEN KNOWLEDGE JOURNAL · 全量免费开放</span>
          <h1 class="ed-hero-title">为 AI 工程师而写的<br />沉静知识书房与实战图谱</h1>
          <p class="ed-hero-desc">
            像翻阅一本精装技术年刊那样，系统研习 ${totalLessons} 节 Agent 成长课、Stanford CS329Z 全 ${totalLectures} 讲精读与 ${totalAssets} 条生产实战资产。
          </p>
          <div class="ed-hero-actions">
            <button type="button" class="btn btn-primary" data-triage-action="beginner">${fi("academy")} 开始体系阅读 →</button>
            <button type="button" class="btn btn-ghost overview-random-quiz-btn">${fi("interview")} 进入模拟面试</button>
          </div>
        </div>

        <aside class="ed-bookplate" aria-label="书房藏书票与进度">
          <div class="ed-bookplate-head">
            <span>EX LIBRIS · 卷 ${issueNum}</span>
            <span class="ed-bookplate-dot" aria-hidden="true"></span>
          </div>
          <svg viewBox="0 0 240 116" class="ed-bookplate-svg" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <rect x="10" y="10" width="220" height="96" rx="3" stroke="currentColor" stroke-opacity="0.2" stroke-width="1" />
            <circle cx="78" cy="58" r="28" stroke="var(--accent)" stroke-width="1.25" />
            <circle cx="162" cy="58" r="28" stroke="currentColor" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="3 3" />
            <line x1="106" y1="58" x2="134" y2="58" stroke="currentColor" stroke-opacity="0.7" stroke-width="1.2" />
            <circle cx="120" cy="58" r="3.2" fill="var(--accent)" />
          </svg>
          <p class="ed-bookplate-quote">“工程的清晰度，源于对复杂系统的克制与推敲。”</p>
          <div class="ed-bookplate-stats">
            <div class="ed-bp-stat">
              <span class="ed-bp-num">${stats.masteredCount}/${stats.qTotal}</span>
              <span class="ed-bp-label">已掌握题库</span>
            </div>
            <div class="ed-bp-stat">
              <span class="ed-bp-num">${stats.checkedCount}/${kb.pitfalls.length}</span>
              <span class="ed-bp-label">已排查避坑</span>
            </div>
            <div class="ed-bp-stat">
              <span class="ed-bp-num">${stats.mockAttempts}</span>
              <span class="ed-bp-label">模拟作答</span>
            </div>
          </div>
        </aside>
      </section>`;
  }

  function renderEditorialModules(stats) {
    const { kb, fi } = window.ForgeCore;
    const scenarioStages = (kb.scenario_paths || []).reduce((n, p) => n + (p.scenarios || []).length, 0) || 6;
    return `
      <section class="ed-modules-grid" aria-label="四大核心栏目">
        <button type="button" class="ed-module-card" data-overview-nav="primer">
          <div class="ed-module-top">
            <span>${fi("academy")}</span>
            <span class="ed-module-code">S0–S5</span>
          </div>
          <div>
            <h2 class="ed-module-title">成长学院</h2>
            <div class="ed-module-metric">${stats.totalLessons} 节免费课 · 48 图解</div>
          </div>
        </button>

        <button type="button" class="ed-module-card" data-overview-nav="courses">
          <div class="ed-module-top">
            <span>${fi("courses")}</span>
            <span class="ed-module-code">CS329Z</span>
          </div>
          <div>
            <h2 class="ed-module-title">名校公开课</h2>
            <div class="ed-module-metric">Stanford ${stats.totalLectures} 讲 · 11 实验</div>
          </div>
        </button>

        <button type="button" class="ed-module-card" data-overview-nav="all">
          <div class="ed-module-top">
            <span>${fi("all")}</span>
            <span class="ed-module-code">L0–L3</span>
          </div>
          <div>
            <h2 class="ed-module-title">实战知识库</h2>
            <div class="ed-module-metric">${stats.totalAssets} 条题 / 词 / 坑</div>
          </div>
        </button>

        <button type="button" class="ed-module-card" data-overview-nav="scenarios">
          <div class="ed-module-top">
            <span>${fi("compass")}</span>
            <span class="ed-module-code">PROD</span>
          </div>
          <div>
            <h2 class="ed-module-title">场景与架构</h2>
            <div class="ed-module-metric">${scenarioStages} 阶图谱 · ${kb.diagrams.length} 交互图解</div>
          </div>
        </button>
      </section>`;
  }

  function renderEditorialRadar() {
    const { escapeHtml } = window.ForgeCore;
    const radar = window.ForgeSearch?.computeMasteryRadar?.();
    if (!radar || !radar.rows.length) return "";
    const weak = radar.weakest;
    const rowsHtml = radar.rows
      .map(
        (r) => `
        <button type="button" class="ed-radar-item" data-radar-topic="${escapeHtml(r.topic)}" title="点击进入「${escapeHtml(r.topic)}」未掌握题库">
          <div class="ed-radar-top">
            <span class="ed-radar-name">${escapeHtml(r.topic)}</span>
            <span class="ed-radar-stat">${r.mastered}/${r.total} · ${r.pct}%</span>
          </div>
          <div class="progress-bar"><div class="progress-fill" style="width:${r.pct}%"></div></div>
        </button>`
      )
      .join("");

    return `
      <section aria-label="六大专题掌控刻度">
        <div class="ed-section-head">
          <h2 class="ed-section-title">六大专题掌控刻度</h2>
          ${
            weak
              ? `<button type="button" class="btn btn-ghost btn-xs" data-radar-topic="${escapeHtml(weak.topic)}">专攻薄弱 →</button>`
              : `<span class="ed-section-meta">点击专题直达刷题</span>`
          }
        </div>
        <div class="ed-radar-list">${rowsHtml}</div>
      </section>`;
  }

  function renderDigestSpotlight(digests) {
    const { state, escapeHtml, renderInlineMarkdown, formatIssueDateShort, fi } = window.ForgeCore;
    if (!digests.length) return "";
    if (state.selectedDigestIdx >= digests.length) state.selectedDigestIdx = 0;
    const d = digests[state.selectedDigestIdx];
    const trends = (d.top_trends || []).slice(0, 3);
    const qs = (d.must_practice_questions || []).slice(0, 3);

    const trendPills = trends
      .map(
        (t) =>
          `<button type="button" class="badge digest-filter-subtag-btn" data-subtag="${escapeHtml(t.tag)}"># ${escapeHtml(t.tag)}</button>`
      )
      .join("");

    const rowsHtml = qs
      .map(
        (q, idx) => `
        <button type="button" class="ed-index-row digest-open-drawer-btn" data-target-tab="questions" data-target-id="${escapeHtml(q.id)}">
          <span class="ed-index-num">0${idx + 1}</span>
          <span class="ed-index-text">${escapeHtml(q.title)}</span>
          <span class="ed-index-tag">${escapeHtml(q.difficulty || "L2")} →</span>
        </button>`
      )
      .join("");

    return `
      <section aria-label="前沿精粹特刊速览">
        <div class="ed-section-head">
          <h2 class="ed-section-title">前沿精粹 · ${escapeHtml(d.issue_label)}</h2>
          <span class="ed-section-meta">${escapeHtml(formatIssueDateShort(d))} · ${d.counts?.articles || 0} 篇信源</span>
        </div>
        <h3 class="ed-digest-headline">${escapeHtml(d.headline)}</h3>
        <p class="ed-digest-summary">${renderInlineMarkdown(d.summary)}</p>
        ${trendPills ? `<div class="ed-trends-pills">${trendPills}</div>` : ""}
        <div class="ed-index-rows">${rowsHtml}</div>
        <div class="ed-digest-footer">
          <button type="button" class="btn btn-ghost btn-xs digest-toggle-full-btn">
            ${fi("digest")} ${state.digestExpanded ? "收起完整特刊 ↑" : `展开完整特刊与往期 (${digests.length} 期) ↓`}
          </button>
          <button type="button" class="btn btn-ghost btn-xs share-digest-btn" data-digest-id="${escapeHtml(d.id)}">${fi("share")} 分享本期</button>
        </div>
      </section>`;
  }

  function renderSingleDigestCard(d) {
    const {
      SEVERITY_LABELS,
      escapeHtml,
      renderInlineMarkdown,
      highlightVars,
      formatIssueDateShort,
      fi,
    } = window.ForgeCore;

    const counts = d.counts || {};
    const trends = d.top_trends || [];
    const qs = d.must_practice_questions || [];
    const pf = resolveDigestPitfall(d);
    const pr = resolveDigestPrompt(d);
    const articles = d.articles || [];
    const diagrams = d.featured_diagrams || [];

    const trendsHtml = trends
      .map(
        (t) => `
        <div class="digest-trend-item">
          <div class="digest-trend-head">
            <span class="digest-rank-pill">趋势 0${t.rank}</span>
            <button type="button" class="badge badge-subtag digest-filter-subtag-btn" data-subtag="${escapeHtml(t.tag)}"># ${escapeHtml(t.tag)} (${t.asset_count})</button>
          </div>
          <p class="digest-trend-insight">${renderInlineMarkdown(t.insight)}</p>
          <div class="digest-trend-meta">信源：${escapeHtml((t.vendors || []).join(" / "))}</div>
        </div>`
      )
      .join("");

    const questionsHtml = qs
      .map(
        (q, idx) => `
        <div class="digest-q-item">
          <div class="digest-q-top">
            <div>
              <div class="digest-q-title">
                <span class="digest-q-num">Q${idx + 1}</span>
                <span>${escapeHtml(q.title)}</span>
              </div>
              <div class="badges" style="margin-top: 6px;">
                <span class="badge">${escapeHtml(q.vendor)}</span>
                <span class="badge">${escapeHtml(q.topic)}</span>
                <span class="badge">${escapeHtml(q.difficulty)}</span>
              </div>
            </div>
            <div class="digest-q-actions">
              <button type="button" class="btn btn-primary btn-xs digest-mock-btn" data-qid="${escapeHtml(q.id)}">${fi("interview")} 模拟面试</button>
              <button type="button" class="btn btn-ghost btn-xs digest-open-drawer-btn" data-target-tab="questions" data-target-id="${escapeHtml(q.id)}">${fi("eye")} 精读</button>
            </div>
          </div>
          <p class="section-text" style="margin-top: 8px; font-size: 0.85rem; color: var(--text-muted);">${renderInlineMarkdown(q.scenario_preview)}</p>
        </div>`
      )
      .join("");

    const pitfallBoxHtml = pf
      ? `<div class="digest-pick-box digest-pick-pitfall">
           <div class="digest-pick-head">
             <span class="section-heading" style="margin:0;">${fi("pitfalls")} 本期精选生产避坑</span>
             <span class="badge badge-${escapeHtml(pf.severity || "high")}">${escapeHtml(pf.severity_label || SEVERITY_LABELS[pf.severity] || pf.severity)}</span>
           </div>
           <h3 class="digest-pick-title">${escapeHtml(pf.title)}</h3>
           <p class="section-text" style="font-size:0.85rem;"><strong>现象：</strong>${renderInlineMarkdown(pf.symptom || "")}</p>
           <p class="section-text" style="margin-top:6px; font-size:0.85rem;"><strong>解法：</strong>${renderInlineMarkdown(pf.architectural_fix || "")}</p>
           <div class="digest-pick-footer">
             <a href="${escapeHtml(pf.source_url || "#")}" target="_blank" rel="noopener noreferrer" class="digest-source-link">${escapeHtml(pf.source_title || "")} ↗</a>
             <button type="button" class="btn btn-ghost btn-xs digest-open-drawer-btn" data-target-tab="pitfalls" data-target-id="${escapeHtml(pf.id)}">查看完整避坑 →</button>
           </div>
         </div>`
      : "";

    const promptBoxHtml = pr
      ? `<div class="digest-pick-box digest-pick-prompt">
           <div class="digest-pick-head">
             <span class="section-heading" style="margin:0;">${fi("prompts")} 本期精选提示词模板</span>
             <span class="badge">${escapeHtml(pr.topic || "提示词")}</span>
           </div>
           <h3 class="digest-pick-title">${escapeHtml(pr.title)}</h3>
           <p class="section-text" style="font-size:0.85rem;"><strong>适用场景：</strong>${renderInlineMarkdown(pr.use_case || "")}</p>
           <pre class="prompt-pre digest-prompt-pre">${highlightVars(pr.template || "")}</pre>
           <div class="digest-pick-footer">
             <button type="button" class="btn btn-primary btn-xs digest-copy-prompt-btn" data-prompt-id="${escapeHtml(pr.id)}">${fi("copy")} 一键复制模板</button>
             <button type="button" class="btn btn-ghost btn-xs digest-open-drawer-btn" data-target-tab="prompts" data-target-id="${escapeHtml(pr.id)}">查看详情 →</button>
           </div>
         </div>`
      : "";

    const diagramsStripHtml = diagrams.length
      ? `<div class="section-block">
           <div class="section-heading">${fi("diagrams")} 本期配套交互图解</div>
           <div class="digest-diagrams-row">
             ${diagrams.map((dg) => `<button type="button" class="btn btn-ghost btn-xs digest-jump-diagram-btn" data-diagram-id="${escapeHtml(dg.id)}">${fi("diagrams")} ${escapeHtml(dg.title)} →</button>`).join("")}
           </div>
         </div>`
      : "";

    const previewArticles = articles.slice(0, 6);
    const articlesHtml = previewArticles
      .map(
        (a) => `
        <div class="digest-article-row">
          <div class="digest-article-main">
            <span class="vendor-dot dot-${escapeHtml(a.vendor_id || "community")}"></span>
            <a href="${escapeHtml(a.source_url)}" target="_blank" rel="noopener noreferrer" class="digest-article-link">${escapeHtml(a.source_title)} ↗</a>
          </div>
          <div class="digest-article-right">
            <span class="stat-sub">${a.counts.questions}题 / ${a.counts.prompts}词 / ${a.counts.pitfalls}坑</span>
            <button type="button" class="btn btn-ghost btn-xs digest-filter-article-btn" data-article="${escapeHtml(a.source_title)}">${fi("search")} 精读</button>
          </div>
        </div>`
      )
      .join("");

    return `
      <article id="card-${escapeHtml(d.id)}" class="card digest-card" data-digest-id="${escapeHtml(d.id)}">
        <div class="digest-hero">
          <div class="digest-hero-top">
            <div class="badges">
              <span class="badge digest-issue-badge">${fi("digest")} ${escapeHtml(d.issue_label)}</span>
              <span class="badge">${escapeHtml(formatIssueDateShort(d))}</span>
            </div>
          </div>
          <h2 class="digest-headline">${escapeHtml(d.headline)}</h2>
          <p class="section-text" style="font-size:0.88rem;">${renderInlineMarkdown(d.summary)}</p>
          ${d.editor_note ? `<div class="evidence-box" style="margin-top:10px;"><strong>编者按：</strong>${renderInlineMarkdown(d.editor_note)}</div>` : ""}
          <div class="digest-kpi-row">
            <div class="digest-kpi"><span class="digest-kpi-num">${counts.articles || 0}</span><span class="digest-kpi-label">收录原文</span></div>
            <div class="digest-kpi"><span class="digest-kpi-num">${counts.questions || 0}</span><span class="digest-kpi-label">场景题库</span></div>
            <div class="digest-kpi"><span class="digest-kpi-num">${counts.prompts || 0}</span><span class="digest-kpi-label">提示词模板</span></div>
            <div class="digest-kpi"><span class="digest-kpi-num">${counts.pitfalls || 0}</span><span class="digest-kpi-label">生产避坑</span></div>
            <div class="digest-kpi"><span class="digest-kpi-num">${counts.diagrams || 0}</span><span class="digest-kpi-label">交互图解</span></div>
          </div>
        </div>
        <div class="section-block">
          <div class="section-heading">${fi("trend")} 本期 Top 3 核心趋势</div>
          <div class="digest-trends-grid">${trendsHtml}</div>
        </div>
        <div class="section-block">
          <div class="section-heading">${fi("questions")} 本期必刷 3 题</div>
          <div class="digest-q-list">${questionsHtml}</div>
        </div>
        <div class="digest-picks-grid">${pitfallBoxHtml}${promptBoxHtml}</div>
        ${diagramsStripHtml}
        <div class="section-block">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <div class="section-heading" style="margin:0;">${fi("articles")} 本期精选原文（${previewArticles.length} / ${articles.length} 篇）</div>
            <button type="button" class="btn btn-ghost btn-xs goto-articles-hub-btn" data-week="${escapeHtml(d.week_key)}">查看全部原文 →</button>
          </div>
          <div class="digest-articles-list">${articlesHtml}</div>
        </div>
      </article>`;
  }

  function renderExpandedDigestSection(digests) {
    const { state, escapeHtml, formatIssueDateShort, fi } = window.ForgeCore;
    if (!state.digestExpanded || !digests.length) return "";
    if (state.selectedDigestIdx >= digests.length) state.selectedDigestIdx = 0;
    const d = digests[state.selectedDigestIdx];

    const selectOptionsHtml = digests
      .map(
        (item, idx) =>
          `<option value="${idx}" ${idx === state.selectedDigestIdx ? "selected" : ""}>${escapeHtml(item.issue_label)} · ${escapeHtml(formatIssueDateShort(item))}（${item.counts?.articles || 0} 篇）</option>`
      )
      .join("");

    const switcherHtml = `
      <div class="digest-switcher-bar">
        <div class="digest-switcher-left">
          <button type="button" class="btn btn-ghost btn-xs digest-prev-issue-btn" ${state.selectedDigestIdx >= digests.length - 1 ? "disabled" : ""}>← 上一期</button>
          <select id="digestIssueSelect" class="digest-issue-select" aria-label="选择前沿特刊期号">${selectOptionsHtml}</select>
          <button type="button" class="btn btn-ghost btn-xs digest-next-issue-btn" ${state.selectedDigestIdx <= 0 ? "disabled" : ""}>下一期 →</button>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="btn btn-xs ${state.digestViewMode === "single" ? "btn-primary" : "btn-ghost"} digest-mode-btn" data-mode="single">${fi("digest")} 本期详览</button>
          <button type="button" class="btn btn-xs ${state.digestViewMode === "archive" ? "btn-primary" : "btn-ghost"} digest-mode-btn" data-mode="archive">${fi("archive")} 往期归档 (${digests.length})</button>
        </div>
      </div>`;

    if (state.digestViewMode === "archive") {
      const archiveRows = digests
        .map(
          (item, idx) => `
          <div class="index-row digest-archive-pick" data-issue-idx="${idx}">
            <div class="index-row-main">
              <div class="index-row-title-line">
                <span class="badge digest-issue-badge">${escapeHtml(item.issue_label)}</span>
                <span class="index-row-title">${escapeHtml(item.headline)}</span>
              </div>
              <div class="index-row-desc">${escapeHtml(formatIssueDateShort(item))} · ${(item.top_trends || []).map((t) => "#" + t.tag).join(" · ")}</div>
            </div>
            <div class="index-row-actions">
              <span class="stat-sub">${item.counts?.articles || 0} 篇</span>
              <button type="button" class="btn btn-ghost btn-xs">阅读 →</button>
            </div>
          </div>`
        )
        .join("");
      return `<div class="ed-full-digest-wrap">${switcherHtml}<div class="index-list">${archiveRows}</div></div>`;
    }

    return `<div class="ed-full-digest-wrap">${switcherHtml}${renderSingleDigestCard(d)}</div>`;
  }

  function renderOverview() {
    const { kb, state, isLifecycleAllowed } = window.ForgeCore;
    const activeQs = kb.questions.filter(isLifecycleAllowed);
    const qTotal = activeQs.length;
    const masteredCount = activeQs.filter((q) => state.progress.questions[q.id] === "mastered").length;
    const checkedCount = kb.pitfalls.filter((k) => Boolean(state.progress.pitfalls[k.id])).length;
    const mockStats = window.ForgeInterview?.getStats?.() || { totalAttempts: 0 };
    const totalLessons = kb.lessons.length || kb.lessons_count || 38;
    const totalLectures = (kb.open_courses || []).reduce((n, c) => n + (c.lectures || []).length, 0) || kb.open_lectures_count || 19;
    const totalAssets = kb.questions.length + kb.prompts.length + kb.pitfalls.length + kb.diagrams.length;

    const stats = {
      qTotal,
      masteredCount,
      checkedCount,
      mockAttempts: mockStats.totalAttempts || 0,
      totalLessons,
      totalLectures,
      totalAssets,
    };

    const digests = window.ForgeSearch.filterListForTab("overview");
    return `
      ${renderEditorialHero(stats)}
      ${renderEditorialModules(stats)}
      <div class="ed-lower-band">
        ${renderDigestSpotlight(digests)}
        ${renderEditorialRadar()}
      </div>
      ${renderExpandedDigestSection(digests)}`;
  }

  window.ForgeOverviewView = {
    renderOverview,
    renderSingleDigestCard,
    resolveDigestPitfall,
    resolveDigestPrompt,
  };
})();
