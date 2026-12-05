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

  function renderPersonaTriage() {
    const { kb, fi } = window.ForgeCore;
    const totalLessons = kb.lessons.length || kb.lessons_count || 26;
    const openLessons = kb.lessons.length ? kb.lessons.filter((l) => !l.locked).length : 22;
    const l2Unlocked = [...kb.questions, ...kb.prompts, ...kb.pitfalls].filter((x) => !x.locked && (x.level === "L1" || x.level === "L2")).length;
    return `
      <section class="persona-triage-grid" aria-label="3 秒选择学习或实战入口">
        <div class="persona-triage-card">
          <div class="persona-triage-top">
            <span class="persona-triage-icon">${fi("stage_S0")}</span>
            <span class="persona-triage-tag">零基础 / 转行体系学</span>
          </div>
          <h3 class="persona-triage-title">从 0 手搓 AI Agent 全栈闭环</h3>
          <p class="persona-triage-desc">S0~S3 共 ${openLessons}/${totalLessons} 节系统课免密钥直读，配套可下载 <code>.py</code> 实验与 AI 结对导师。</p>
          <div class="persona-triage-actions">
            <button type="button" class="btn btn-primary btn-xs" data-triage-action="beginner">${fi("academy")} 从第 1 课开始 →</button>
          </div>
        </div>
        <div class="persona-triage-card is-engineer">
          <div class="persona-triage-top">
            <span class="persona-triage-icon">${fi("diagrams")}</span>
            <span class="persona-triage-tag">在职工程师 / 查架构与避坑</span>
          </div>
          <h3 class="persona-triage-title">大厂一手方案与动态架构图</h3>
          <p class="persona-triage-desc">直查 ${l2Unlocked}+ 条公开 L1/L2 工程实战资产与 ${kb.diagrams.length} 张全开放交互式 SVG 架构拓扑。</p>
          <div class="persona-triage-actions">
            <button type="button" class="btn btn-primary btn-xs" data-triage-action="engineer-kb">${fi("pitfalls")} 查 L2 工程库</button>
            <button type="button" class="btn btn-ghost btn-xs" data-triage-action="engineer-diagrams">${fi("diagrams")} 交互图解 (${kb.diagrams.length})</button>
          </div>
        </div>
        <div class="persona-triage-card">
          <div class="persona-triage-top">
            <span class="persona-triage-icon">${fi("interview")}</span>
            <span class="persona-triage-tag">求职冲刺 / 模拟面试自测</span>
          </div>
          <h3 class="persona-triage-title">限时场景真题与追问演练</h3>
          <p class="persona-triage-desc">默认从 L1/L2 工程与咨询实战池抽题，支持免 Key 结构化自评或自备 API 追问。</p>
          <div class="persona-triage-actions">
            <button type="button" class="btn btn-ghost btn-xs overview-random-quiz-btn">${fi("dice")} 随机抽题开练 →</button>
          </div>
        </div>
      </section>`;
  }

  function renderMasteryRadar() {
    const { escapeHtml, fi } = window.ForgeCore;
    const radar = window.ForgeSearch?.computeMasteryRadar?.();
    if (!radar || !radar.rows.length) return "";
    const weak = radar.weakest;
    const barsHtml = radar.rows
      .map(
        (r) => `
        <button type="button" class="radar-topic-row" data-radar-topic="${escapeHtml(r.topic)}" title="点击进入「${escapeHtml(r.topic)}」专攻刷题">
          <div class="radar-topic-head">
            <span class="radar-topic-name">${escapeHtml(r.topic)}</span>
            <span class="radar-topic-stat">${r.mastered}/${r.total} (${r.pct}%)${r.hard ? ` · <strong class="radar-hard-tag">${r.hard} 重点</strong>` : ""}</span>
          </div>
          <div class="progress-bar radar-bar"><div class="progress-fill" style="width:${r.pct}%"></div></div>
        </button>`
      )
      .join("");

    const weakBtnHtml = weak
      ? `<button type="button" class="btn btn-primary btn-xs radar-focus-weak-btn" data-radar-topic="${escapeHtml(weak.topic)}">${fi("target")} 专攻薄弱：${escapeHtml(weak.topic)}</button>`
      : "";

    return `
      <section class="card mastery-radar-card" aria-label="六大专题能力掌控诊断">
        <div class="mastery-radar-head">
          <div>
            <div class="section-heading" style="margin:0;">${fi("layers")} 能力掌控雷达（按六大工程专题）</div>
            <div class="stat-sub" style="margin-top:2px;">点击任意专题条直达该域未掌握题库，快速补齐能力短板</div>
          </div>
          ${weakBtnHtml}
        </div>
        <div class="radar-grid">${barsHtml}</div>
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

    const vendorBadges = (d.vendor_breakdown || [])
      .map((v) => `<span class="badge badge-vendor-${escapeHtml(v.id)}">${escapeHtml(v.label)} (${v.count})</span>`)
      .join("");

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
                <span class="badge badge-vendor-${escapeHtml(q.vendor_id || "community")}">${escapeHtml(q.vendor)}</span>
                <span class="badge">${escapeHtml(q.topic)}</span>
                <span class="badge badge-neutral">${escapeHtml(q.difficulty)}</span>
              </div>
            </div>
            <div class="digest-q-actions">
              <button type="button" class="btn btn-primary btn-xs digest-mock-btn" data-qid="${escapeHtml(q.id)}">${fi("interview")} 沉浸模拟面试</button>
              <button type="button" class="btn btn-ghost btn-xs digest-open-drawer-btn" data-target-tab="questions" data-target-id="${escapeHtml(q.id)}">${fi("eye")} 抽屉精读</button>
            </div>
          </div>
          <p class="section-text" style="margin-top: 8px; font-size: 0.85rem; color: var(--text-muted);">${renderInlineMarkdown(q.scenario_preview)}</p>
        </div>`
      )
      .join("");

    const pitfallBoxHtml = pf
      ? pf.locked
        ? `<div class="digest-pick-box digest-pick-pitfall">
             <div class="digest-pick-head">
               <span class="section-heading" style="margin:0;">${fi("pitfalls")} 本期精选生产避坑</span>
               <span class="badge badge-locked">${fi("lock")} ${escapeHtml(pf.level || "L3")} 加密</span>
             </div>
             <h3 class="digest-pick-title">${escapeHtml(pf.title)}</h3>
             <p class="section-text" style="font-size:0.85rem; color:var(--text-muted);">本条高阶生产避坑详情已加密保护，输入访问密钥即可在本地浏览器解码查看故障现象、根因与架构级修复方案。</p>
             <div class="digest-pick-footer">
               <span class="stat-sub">${escapeHtml(pf.source_title || "")}</span>
               <button type="button" class="btn btn-primary btn-xs vault-unlock-trigger" data-vault-title="${escapeHtml(pf.title)}" data-vault-level="${escapeHtml(pf.level || "L3")}">${fi("key")} 输入密钥解锁</button>
             </div>
           </div>`
        : `<div class="digest-pick-box digest-pick-pitfall">
             <div class="digest-pick-head">
               <span class="section-heading" style="margin:0;">${fi("pitfalls")} 本期最值得收藏的 1 条避坑</span>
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
      ? pr.locked
        ? `<div class="digest-pick-box digest-pick-prompt">
             <div class="digest-pick-head">
               <span class="section-heading" style="margin:0;">${fi("prompts")} 本期精选实战提示词</span>
               <span class="badge badge-locked">${fi("lock")} ${escapeHtml(pr.level || "L3")} 加密</span>
             </div>
             <h3 class="digest-pick-title">${escapeHtml(pr.title)}</h3>
             <p class="section-text" style="font-size:0.85rem; color:var(--text-muted);">本套高阶结构化提示词模板已加密保护，输入访问密钥即可在本地浏览器解码查看适用场景、完整模板与调优技巧。</p>
             <div class="digest-pick-footer">
               <span class="stat-sub">${escapeHtml(pr.source_title || "")}</span>
               <button type="button" class="btn btn-primary btn-xs vault-unlock-trigger" data-vault-title="${escapeHtml(pr.title)}" data-vault-level="${escapeHtml(pr.level || "L3")}">${fi("key")} 输入密钥解锁</button>
             </div>
           </div>`
        : `<div class="digest-pick-box digest-pick-prompt">
             <div class="digest-pick-head">
               <span class="section-heading" style="margin:0;">${fi("prompts")} 本期最值得收藏的 1 个提示词</span>
               <span class="badge badge-neutral">${escapeHtml(pr.topic || "提示词")}</span>
             </div>
             <h3 class="digest-pick-title">${escapeHtml(pr.title)}</h3>
             <p class="section-text" style="font-size:0.85rem;"><strong>适用场景：</strong>${renderInlineMarkdown(pr.use_case || "")}</p>
             <pre class="prompt-pre digest-prompt-pre">${highlightVars(pr.template || "")}</pre>
             <div class="digest-pick-footer">
               <button type="button" class="btn btn-primary btn-xs digest-copy-prompt-btn" data-prompt-id="${escapeHtml(pr.id)}">${fi("copy")} 一键复制模板</button>
               <button type="button" class="btn btn-ghost btn-xs digest-open-drawer-btn" data-target-tab="prompts" data-target-id="${escapeHtml(pr.id)}">抽屉查看详情 →</button>
             </div>
           </div>`
      : "";

    const diagramsStripHtml = diagrams.length
      ? `<div class="section-block">
           <div class="section-heading">${fi("diagrams")} 本期配套交互动态图解</div>
           <div class="digest-diagrams-row">
             ${diagrams
               .map(
                 (dg) =>
                   `<button type="button" class="btn btn-ghost btn-xs digest-jump-diagram-btn" data-diagram-id="${escapeHtml(dg.id)}">${fi("diagrams")} ${escapeHtml(dg.title)} →</button>`
               )
               .join("")}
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
              <span class="badge badge-neutral">${escapeHtml(formatIssueDateShort(d))}</span>
              ${vendorBadges}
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
          <div class="section-heading">${fi("questions")} 本期必刷 3 题（免锁开放）</div>
          <div class="digest-q-list">${questionsHtml}</div>
        </div>

        <div class="digest-picks-grid">
          ${pitfallBoxHtml}
          ${promptBoxHtml}
        </div>

        ${diagramsStripHtml}

        <div class="section-block">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <div class="section-heading" style="margin:0;">${fi("articles")} 本期精选原文（展示 ${previewArticles.length} / 共 ${articles.length} 篇）</div>
            <button type="button" class="btn btn-ghost btn-xs goto-articles-hub-btn" data-week="${escapeHtml(d.week_key)}">查看全部 ${articles.length} 篇原文归档 →</button>
          </div>
          <div class="digest-articles-list">${articlesHtml}</div>
        </div>
      </article>`;
  }

  function renderOverview() {
    const { kb, state, isLifecycleAllowed, escapeHtml, formatIssueDateShort, formatIssueMonthDay, fi } = window.ForgeCore;
    const activeQs = kb.questions.filter(isLifecycleAllowed);
    const qTotal = activeQs.length;
    const masteredCount = activeQs.filter((q) => state.progress.questions[q.id] === "mastered").length;
    const pct = qTotal ? Math.round((masteredCount / qTotal) * 100) : 0;
    const checkedCount = kb.pitfalls.filter((k) => Boolean(state.progress.pitfalls[k.id])).length;
    const mockStats = window.ForgeInterview?.getStats?.() || { totalAttempts: 0, attemptedQuestions: 0, avgScore: null };
    const avgText = mockStats.avgScore !== null && mockStats.avgScore !== undefined ? `${mockStats.avgScore} 分` : "--";
    const mockLine =
      mockStats.attemptedQuestions > 0
        ? `已练 ${mockStats.attemptedQuestions} 题 · 作答 ${mockStats.totalAttempts} 次 · 均分 ${avgText}`
        : `模拟作答 ${mockStats.totalAttempts} 次 · 均分 --`;

    const statsHtml = `${renderPersonaTriage()}
      <section class="stats-grid" aria-label="学习进度概览">
        <div class="stat-card">
          <div class="stat-label">行业场景题库</div>
          <div class="stat-row">
            <span id="statQuestions" class="stat-value">${qTotal}</span>
            <span id="masteryBadge" class="stat-sub">已掌握 ${masteredCount}/${qTotal} (${pct}%)</span>
          </div>
          <div class="progress-bar"><div id="masteryFill" class="progress-fill" style="width: ${pct}%"></div></div>
        </div>
        <div class="stat-card">
          <div class="stat-label">实战提示词库</div>
          <div class="stat-row">
            <span id="statPrompts" class="stat-value">${kb.prompts.length}</span>
            <span class="stat-sub">支持一键复制</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-label">生产避坑指南</div>
          <div class="stat-row">
            <span id="statPitfalls" class="stat-value">${kb.pitfalls.length}</span>
            <span id="checkedPitfalls" class="stat-sub">已排查 ${checkedCount}/${kb.pitfalls.length} 条</span>
          </div>
        </div>
        <div class="stat-card stat-card-accent">
          <div class="stat-label">沉浸式 AI 模拟面试</div>
          <div id="mockStatsLine" class="stat-mini-desc">${escapeHtml(mockLine)}</div>
          <button type="button" class="btn btn-primary btn-xs overview-random-quiz-btn">${fi("dice")} 随机抽题自测</button>
        </div>
      </section>${window.ForgePrimer?.renderOverviewBanner?.() || ""}${renderMasteryRadar()}`;

    const digests = window.ForgeSearch.filterListForTab("overview");
    if (!digests.length) {
      return `${statsHtml}<div class="empty-state">暂无匹配的前沿精粹特刊期号。</div>`;
    }

    if (state.selectedDigestIdx >= digests.length) state.selectedDigestIdx = 0;
    const d = digests[state.selectedDigestIdx];

    const byYear = new Map();
    digests.forEach((item, idx) => {
      const yr = item.year || String(item.week_key || "").slice(0, 4) || "其他";
      if (!byYear.has(yr)) byYear.set(yr, []);
      byYear.get(yr).push({ item, idx });
    });

    const selectOptionsHtml =
      byYear.size > 1
        ? Array.from(byYear.entries())
            .map(
              ([yr, list]) =>
                `<optgroup label="${escapeHtml(yr)} 年">${list
                  .map(
                    ({ item, idx }) =>
                      `<option value="${idx}" ${idx === state.selectedDigestIdx ? "selected" : ""}>${escapeHtml(item.issue_label)} · ${escapeHtml(formatIssueMonthDay(item))}（${item.counts?.articles || 0} 篇）</option>`
                  )
                  .join("")}</optgroup>`
            )
            .join("")
        : digests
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
          <button type="button" class="btn btn-xs btn-ghost share-digest-btn" data-digest-id="${escapeHtml(d.id)}">${fi("share")} 分享本期</button>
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
              <span class="stat-sub">${item.counts?.articles || 0}篇 / ${item.counts?.total_assets || 0}资产</span>
              <button type="button" class="btn btn-ghost btn-xs">查看本期 →</button>
            </div>
          </div>`
        )
        .join("");
      return `${statsHtml}${switcherHtml}<div class="index-list">${archiveRows}</div>`;
    }

    return `${statsHtml}${switcherHtml}${renderSingleDigestCard(d)}`;
  }

  window.ForgeOverviewView = {
    renderOverview,
    renderSingleDigestCard,
    resolveDigestPitfall,
    resolveDigestPrompt,
  };
})();
