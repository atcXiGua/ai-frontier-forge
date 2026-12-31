(() => {
  // Open Courses UI & Lab helpers (multi-course catalog, module grids, official materials & mini-labs)
  const fi = (name, cls) => (window.ForgeIcons ? window.ForgeIcons.svg(name, cls) : "");
  const labApi = () => window.ForgeAcademyLab || {};

  function joinLines(val) {
    if (Array.isArray(val)) return val.join("\n");
    return String(val || "");
  }

  function renderMarkdown(val, esc, md, visualsMap) {
    if (window.ForgeMarkdown?.renderBlocks) {
      return window.ForgeMarkdown.renderBlocks(val, { visualsMap, bare: true });
    }
    const raw = joinLines(val);
    if (!raw.trim()) return "";
    return raw
      .split(/\n{2,}/)
      .map((p) => `<p class="md-p">${md(p)}</p>`)
      .join("\n");
  }

  function renderDeepDiveFold(lec, esc, md) {
    const deepHtml = renderMarkdown(lec?.deep_dive_md, esc, md);
    const list = Array.isArray(lec?.readings) ? lec.readings : [];
    if (!deepHtml && !list.length) return "";
    const readingsRows = list
      .map(
        (rd) => `
        <a class="oc-reading-row" href="${esc(rd.url)}" target="_blank" rel="noopener noreferrer">
          <div class="oc-reading-main">
            <div class="oc-reading-title">${fi("articles")} <span>${esc(rd.title)}</span></div>
            ${rd.takeaway ? `<div class="oc-reading-note">${esc(rd.takeaway)}</div>` : ""}
          </div>
          <span class="oc-reading-ext">原文 ↗</span>
        </a>`
      )
      .join("");
    return `
      <details class="oc-fold-box">
        <summary class="oc-fold-summary">
          <span class="oc-fold-title">${fi("layers")} 斯坦福原版深度对照 & 官方必读论文（选读 · 面试/进阶深挖）</span>
          <span class="oc-fold-hint">默认收起，不影响小白主线阅读 · 点击展开</span>
        </summary>
        <div class="oc-fold-body">
          ${deepHtml ? `<div class="oc-prose oc-prose-deep md-body">${deepHtml}</div>` : ""}
          ${
            readingsRows
              ? `<div class="oc-fold-readings">
                  <div class="primer-box-label" style="margin-bottom:8px;">${fi("link")} 官方必读论文与工程原材（点击直达一手出处）</div>
                  <div class="oc-readings-list">${readingsRows}</div>
                </div>`
              : ""
          }
        </div>
      </details>`;
  }

  function renderOfficialMaterialLinks(lec, esc, compact = false) {
    const mats = lec?.official_materials || {};
    const cls = compact ? "oc-mat-chip" : "btn btn-ghost btn-xs oc-mat-btn";
    const items = [];
    if (mats.slides_url) {
      items.push(
        `<a class="${cls}" href="${esc(mats.slides_url)}" target="_blank" rel="noopener noreferrer" data-stop-card="1">${fi("slides")} 官方 Slides PDF ↗</a>`
      );
    }
    if (mats.video_url) {
      items.push(
        `<a class="${cls}" href="${esc(mats.video_url)}" target="_blank" rel="noopener noreferrer" data-stop-card="1">${fi("video")} 官方原片视频 ↗</a>`
      );
    }
    if (mats.code_url) {
      items.push(
        `<a class="${cls}" href="${esc(mats.code_url)}" target="_blank" rel="noopener noreferrer" data-stop-card="1">${fi("code")} 官方代码仓库 ↗</a>`
      );
    }
    return items.join("");
  }

  function renderCourseSwitcher(courses, activeCourseId, esc) {
    if (!Array.isArray(courses) || courses.length <= 1) return "";
    const pills = courses
      .map((c) => {
        const active = c.id === activeCourseId;
        const total = (c.lectures || []).length;
        const ready = (c.lectures || []).filter((l) => l.status === "ready").length;
        return `<button type="button" class="oc-course-tab ${active ? "active" : ""}" data-oc-select-course="${esc(c.id)}">
          <span class="oc-course-tab-code">${esc(c.institution)} · ${esc(c.code)}</span>
          <span class="oc-course-tab-title">${esc(c.title)}</span>
          <span class="count-pill">已精读 ${ready}/${total} 讲</span>
        </button>`;
      })
      .join("");
    return `<div class="oc-course-switcher" role="tablist" aria-label="选择名校公开课">${pills}</div>`;
  }

  function renderLectureKindPill(lec, esc) {
    if (lec.kind === "guest") {
      return `<span class="oc-kind-pill is-guest">${fi("interview")} 特邀嘉宾课</span>`;
    }
    if (lec.code_lab) {
      return `<span class="academy-type-pill is-lab">${fi("code")} 精读 + Mini-Lab</span>`;
    }
    return `<span class="academy-type-pill is-concept">${fi("courses")} 系统精读课</span>`;
  }

  function renderModuleGroups(course, visibleLectures, cState, esc) {
    const modules = Array.isArray(course?.modules) ? course.modules : [];
    const activeFilter = cState.moduleFilter || "ALL";
    const visibleMods = modules.filter((m) => activeFilter === "ALL" || m.id === activeFilter);

    return visibleMods
      .map((mod) => {
        const list = visibleLectures.filter((l) => l.module_id === mod.id);
        if (!list.length) return "";
        const readyList = list.filter((l) => l.status === "ready");
        const doneCount = readyList.filter((l) => Boolean(cState.completed[l.id])).length;

        const cardsHtml = list
          .map((lec) => {
            const isReady = lec.status === "ready";
            const done = isReady && Boolean(cState.completed[lec.id]);
            const lvl = lec.level || "L2";
            const statusPill = !isReady
              ? `<span class="oc-status-pill is-upcoming">${fi("calendar")} 精读排期中</span>`
              : done
                ? `<span class="primer-status-pill done">${fi("check", "fi-ok")} 已学完</span>`
                : `<span class="primer-status-pill">${fi("play")} 进入小课堂</span>`;
            const inlineMd = (s) => (window.ForgeMarkdown?.renderInline ? window.ForgeMarkdown.renderInline(s) : esc(s));
            const summaryLine = isReady
              ? `${fi("bulb")} ${inlineMd(lec.one_liner || lec.summary)}`
              : `${fi("articles")} ${inlineMd(lec.summary)}`;
            const matLinks = renderOfficialMaterialLinks(lec, esc, true);
            const readingsCount = (lec.readings || []).length;
            const footRight = isReady
              ? lec.code_lab
                ? `${fi("terminal")} 长文精讲 + 可选实验`
                : `${fi("flask")} 长文精讲 + 随堂自测`
              : `${fi("link")} ${readingsCount ? `附 ${readingsCount} 篇必读论文` : "附官方原材直达"}`;

            return `
              <article class="primer-lesson-card oc-lecture-card ${done ? "is-done" : ""} ${!isReady ? "is-upcoming" : ""}" ${isReady ? `data-oc-open-lecture="${esc(lec.id)}" tabindex="0" role="button"` : ""}>
                <div class="primer-card-top">
                  <span class="primer-order-pill">${esc(lec.code)} · ${esc(lec.week)} · ${lec.reading_minutes || 12} 分钟</span>
                  ${statusPill}
                </div>
                <div class="academy-card-tags">
                  ${renderLectureKindPill(lec, esc)}
                  <span class="badge badge-${esc(lvl)}">${esc(lvl)}</span>
                  <span class="badge">${esc(lec.topic)}</span>
                </div>
                <h3 class="primer-card-title"><span>${esc(lec.title)}</span></h3>
                <p class="primer-card-sub">${esc(lec.subtitle || "")}</p>
                <div class="primer-card-oneliner">${summaryLine}</div>
                ${matLinks ? `<div class="oc-card-materials">${matLinks}</div>` : ""}
                <div class="primer-card-foot">
                  <span class="stat-sub">${esc(lec.speaker || "")}</span>
                  <span class="primer-linked-counts">${footRight}</span>
                </div>
              </article>`;
          })
          .join("");

        return `
          <section class="academy-stage-group">
            <div class="academy-stage-head">
              <div>
                <div class="academy-stage-meta-row">
                  <span class="academy-stage-badge">${fi("courses")} ${esc(mod.short)}</span>
                  <span class="count-pill">${readyList.length}/${list.length} 讲已上线精读</span>
                </div>
                <h3 class="academy-stage-title">${esc(mod.title)}</h3>
                <p class="academy-stage-desc">${esc(mod.desc)}</p>
              </div>
              <div class="academy-stage-prog"><strong>${doneCount}/${list.length}</strong><span>已打卡</span></div>
            </div>
            <div class="primer-grid">${cardsHtml}</div>
          </section>`;
      })
      .join("");
  }

  function renderReadingsBox(lec, esc) {
    const list = Array.isArray(lec?.readings) ? lec.readings : [];
    if (!list.length) return "";
    const rows = list
      .map(
        (rd) => `
        <a class="oc-reading-row" href="${esc(rd.url)}" target="_blank" rel="noopener noreferrer">
          <div class="oc-reading-main">
            <div class="oc-reading-title">${fi("articles")} <span>${esc(rd.title)}</span></div>
            ${rd.takeaway ? `<div class="oc-reading-note">${esc(rd.takeaway)}</div>` : ""}
          </div>
          <span class="oc-reading-ext">原文 ↗</span>
        </a>`
      )
      .join("");
    return `
      <section class="primer-section oc-readings-box">
        <h3 class="primer-sec-title">${fi("link")} 官方必读论文与工程原材导读（点击直达一手出处）</h3>
        <div class="oc-readings-list">${rows}</div>
      </section>`;
  }

  function renderCodeLab(lec, checkedMap, esc, md, folded = false) {
    const lab = lec?.code_lab;
    const codeText = joinLines(lab?.code);
    if (!lab || !codeText) return "";
    const outText = joinLines(lab.expected_output);
    const tasks = Array.isArray(lab.lab_tasks) ? lab.lab_tasks : [];
    const doneTasks = tasks.filter((_, i) => Boolean(checkedMap[`${lec.id}:${i}`])).length;

    const tasksHtml = tasks
      .map((t, i) => {
        const checked = Boolean(checkedMap[`${lec.id}:${i}`]);
        return `
          <button type="button" class="academy-task-item ${checked ? "is-checked" : ""}" data-oc-check-lecture="${esc(lec.id)}" data-oc-check-idx="${i}" aria-pressed="${checked ? "true" : "false"}">
            <span class="academy-task-box" aria-hidden="true">${checked ? fi("checkCircle", "fi-ok") : "○"}</span>
            <span class="academy-task-text">${md(t)}</span>
          </button>`;
      })
      .join("");

    const troubleList = Array.isArray(lab.troubleshoot) ? lab.troubleshoot : [];
    const troubleHtml = troubleList.length
      ? `<div class="academy-trouble-box">
          <div class="academy-sub-head">${fi("wrench")} 实验延伸与排错提示</div>
          <div class="academy-trouble-list">
            ${troubleList
              .map(
                (tr) => `<div class="academy-trouble-item">
                  <div class="academy-trouble-q">${fi("alert", "fi-err")} ${md(tr.issue || "")}</div>
                  <div class="academy-trouble-a">${fi("check", "fi-ok")} ${md(tr.fix || "")}</div>
                </div>`
              )
              .join("")}
          </div>
        </div>`
      : "";

    const outHtml = outText
      ? `<div class="academy-output-wrap">
          <div class="academy-sub-head">${fi("terminal")} 实测确定性输出（本地运行结果应完全一致）</div>
          <pre class="academy-output-pre"><code>${esc(outText)}</code></pre>
        </div>`
      : "";

    const inner = `
      <div class="academy-lab-head">
        <div>
          <div class="primer-box-label">${fi("code")} 零依赖 Python Mini-Lab · ${esc(lab.deps || "Python 3.10+ 标准库直跑")}</div>
          <h3 class="primer-sec-title" style="margin:4px 0 0;">${esc(lab.title)}</h3>
        </div>
        <div class="academy-lab-actions">
          ${lab.filename ? `<span class="academy-file-pill">${fi("note")} ${esc(lab.filename)}</span>` : ""}
          <button type="button" class="btn btn-primary btn-xs oc-copy-code-btn" data-oc-lec-id="${esc(lec.id)}">${fi("copy")} 一键复制代码</button>
          <button type="button" class="btn btn-ghost btn-xs oc-dl-code-btn" data-oc-lec-id="${esc(lec.id)}">${fi("exportIcon")} 下载 .py</button>
          <button type="button" class="btn btn-ghost btn-xs oc-colab-btn" data-oc-lec-id="${esc(lec.id)}">${fi("external")} Colab 试跑</button>
        </div>
      </div>
      <pre class="academy-code-pre"><code class="lang-${esc(lab.language || "python")}">${window.ForgeMarkdown?.highlightCode ? window.ForgeMarkdown.highlightCode(codeText, lab.language || "python") : esc(codeText)}</code></pre>
      ${outHtml}
      ${
        tasks.length
          ? `<div class="academy-tasks-wrap">
              <div class="academy-tasks-head">
                <span class="academy-sub-head" style="margin:0;">${fi("checkCircle", "fi-ok")} 本讲动手微任务 & 验收清单</span>
                <span class="count-pill">${doneTasks}/${tasks.length} 已完成</span>
              </div>
              <div class="academy-task-list">${tasksHtml}</div>
            </div>`
          : ""
      }
      ${troubleHtml}`;

    if (folded) {
      return `
        <details class="oc-fold-box oc-fold-lab">
          <summary class="oc-fold-summary">
            <span class="oc-fold-title">${fi("code")} 可选动手实验：${esc(lab.title)}（零依赖 Python，免 API Key）</span>
            <span class="oc-fold-hint">不懂代码可直接跳过，想亲手跑代码验证请点击展开</span>
          </summary>
          <div class="oc-fold-body">${inner}</div>
        </details>`;
    }
    return `<section class="primer-section academy-lab-box">${inner}</section>`;
  }

  function renderTutorPanel(lec, esc) {
    const prompts = Array.isArray(lec?.tutor_prompts) ? lec.tutor_prompts : [];
    const chips = prompts
      .map(
        (q) => `<button type="button" class="btn btn-ghost btn-xs oc-tutor-quick-btn" data-oc-lec-id="${esc(lec.id)}" data-oc-question="${esc(q)}">${fi("ai")} ${esc(q)}</button>`
      )
      .join("");
    return `
      <section class="primer-section oc-tutor-bar">
        <div class="academy-tutor-head">
          <div>
            <div class="primer-box-label">${fi("ai")} 站内实时 AI 导师（哪里不会点哪里 · 自动注入本讲完整讲义上下文）</div>
            <p class="stat-sub" style="margin:4px 0 0;">支持已配置 API 直接对话，或免 Key 一键复制封装好的苏格拉底式精讲指令。</p>
          </div>
          <button type="button" class="btn btn-primary btn-xs oc-open-tutor-btn" data-oc-lec-id="${esc(lec.id)}">${fi("ai")} 向 AI 导师提问本讲 →</button>
        </div>
        ${chips ? `<div class="oc-tutor-chips">${chips}</div>` : ""}
      </section>`;
  }

  function matchRelatedAssets(lec, kb) {
    if (labApi().matchRelatedAssets) {
      return labApi().matchRelatedAssets(
        {
          source_url: lec?.official_materials?.slides_url || "",
          topic: lec?.topic || "",
          level: lec?.level || "L2",
          practice_keywords: lec?.practice_keywords || [],
          practice_levels: lec?.practice_levels || ["L1", "L2", "L3"],
        },
        kb
      );
    }
    return { questions: [], prompts: [], pitfalls: [], mode: "smart" };
  }

  function buildTutorContext(course, lec) {
    const mdRaw = joinLines(lec.lecture_md).trim();
    const concepts = (lec.core_concepts || []).map((c, i) => `${i + 1}. ${c.term}：${c.plain}`).join("\n");
    const takeaways = (lec.takeaways || []).map((t) => `- ${t}`).join("\n");
    const readings = (lec.readings || []).map((r) => `- ${r.title}：${r.takeaway || ""}`).join("\n");
    return {
      kind: "open_course",
      contextKey: `oc:${course?.id || ""}:${lec.id}`,
      title: `${course?.code || "公开课"} · ${lec.code} 小白精讲答疑`,
      subtitle: lec.title,
      contextText: [
        `课程：${course?.institution || ""} ${course?.code || ""} (${course?.term || ""})`,
        `讲次：${lec.title}`,
        `请始终使用零基础小白听得懂的大白话和生活场景来答疑，先讲直觉再挂专业词。`,
        `一句话目标：${lec.one_liner || lec.summary}`,
        mdRaw ? `\n本讲精讲讲义节选：\n${mdRaw.slice(0, 2600)}` : concepts ? `\n核心机制拆解：\n${concepts}` : "",
        takeaways ? `\n本讲核心结论：\n${takeaways}` : "",
        readings ? `\n官方必读论文：\n${readings}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
      quickPrompts: Array.isArray(lec.tutor_prompts) && lec.tutor_prompts.length
        ? lec.tutor_prompts
        : ["用生活里的例子再给我讲一遍本讲最难懂的地方", "用大白话考考我有没有真的听懂这一讲"],
    };
  }

  window.ForgeCoursesLab = {
    joinLines,
    renderMarkdown,
    renderDeepDiveFold,
    renderOfficialMaterialLinks,
    renderCourseSwitcher,
    renderLectureKindPill,
    renderModuleGroups,
    renderReadingsBox,
    renderCodeLab,
    renderTutorPanel,
    matchRelatedAssets,
    buildTutorContext,
  };
})();
