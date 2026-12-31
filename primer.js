(() => {
  const PRIMER_KEY = "ai_frontier_forge_primer_v1";

  let deps = {};
  let activeLessonId = null;
  let activeAssetKind = "questions";
  let pState = loadState();

  function loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(PRIMER_KEY) || "{}");
      return {
        completed: raw && typeof raw.completed === "object" && raw.completed ? raw.completed : {},
        quiz: raw && typeof raw.quiz === "object" && raw.quiz ? raw.quiz : {},
        checks: raw && typeof raw.checks === "object" && raw.checks ? raw.checks : {},
        track: typeof raw?.track === "string" ? raw.track : "beginner",
        stageFilter: typeof raw?.stageFilter === "string" ? raw.stageFilter : "ALL",
      };
    } catch {
      return { completed: {}, quiz: {}, checks: {}, track: "beginner", stageFilter: "ALL" };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(PRIMER_KEY, JSON.stringify(pState));
    } catch {
      // Ignore storage quota errors
    }
  }

  const esc = (s) => (deps.escapeHtml ? deps.escapeHtml(s) : String(s || ""));
  const md = (s) => (deps.renderInlineMarkdown ? deps.renderInlineMarkdown(s) : esc(s));
  const labApi = () => window.ForgeAcademyLab || {};
  const fi = (name, cls) => (window.ForgeIcons ? window.ForgeIcons.svg(name, cls) : "");

  function getLessons() {
    const kb = deps.getKb ? deps.getKb() : {};
    return Array.isArray(kb.lessons) ? kb.lessons : [];
  }

  function getTrackObj() {
    const tracks = labApi().TRACKS || [];
    return tracks.find((t) => t.id === pState.track) || tracks[0] || { id: "beginner", startStage: "S0", stages: ["S0", "S1", "S2", "S3", "S4", "S5"] };
  }

  function getProgressStats() {
    const kb = deps.getKb ? deps.getKb() : {};
    const lessons = getLessons();
    const total = lessons.length || Number(kb.lessons_count) || 0;
    const done = lessons.length ? lessons.filter((l) => Boolean(pState.completed[l.id])).length : Object.keys(pState.completed || {}).length;
    const track = getTrackObj();
    const trackLessons = lessons.filter((l) => (track.stages || []).includes(l.stage || "S0"));
    const nextLesson =
      trackLessons.find((l) => !l.locked && !pState.completed[l.id]) ||
      lessons.find((l) => !l.locked && !pState.completed[l.id]) ||
      trackLessons.find((l) => !l.locked) ||
      lessons.find((l) => !l.locked) ||
      lessons[0] ||
      null;
    return { total, done: Math.min(done, total), pct: total ? Math.round((Math.min(done, total) / total) * 100) : 0, nextLesson };
  }

  function openLessonById(lessonId, opts) {
    const found = getLessons().find((l) => l.id === lessonId);
    if (!found) return false;
    if (found.locked) {
      window.ForgeVault?.openModal?.({ item: found, onUnlock: () => openLessonById(lessonId, opts) });
      return false;
    }
    activeLessonId = lessonId;
    activeAssetKind = "questions";
    if (!opts || opts.push !== false) window.ForgePlatform?.pushNavLayer?.("primer-lesson");
    deps.renderContent?.();
    window.scrollTo({ top: 0, behavior: "instant" });
    return true;
  }

  function openLessonByUrl(primerUrl) {
    const lesson = getLessons().find((l) => l.source_url === primerUrl);
    if (!lesson) return false;
    deps.closeDrawer?.(true);
    if (deps.getActiveTab?.() !== "primer") deps.switchTab?.("primer", { push: true });
    return openLessonById(lesson.id, { push: true });
  }

  function closeActiveLesson(fromPop) {
    if (!activeLessonId) return false;
    activeLessonId = null;
    if (!fromPop) window.ForgePlatform?.popNavLayer?.("primer-lesson");
    deps.renderContent?.();
    window.scrollTo({ top: 0, behavior: "instant" });
    return true;
  }

  function renderSourceLink(item) {
    const url = String(item?.source_url || "").trim();
    const title = String(item?.source_title || "").trim();
    if (url.startsWith("primer://")) {
      return `<button type="button" class="btn btn-ghost btn-xs jump-primer-lesson-btn" data-primer-url="${esc(url)}">${fi("academy")} 回到成长学院对应课节：${esc(title)} →</button>`;
    }
    if (!url || url.startsWith("curated://") || url.startsWith("inbox://")) {
      return `<span class="source-disclosure-note">${esc(title || "站内整理")}（站内整理 · 暂无公开外部原文溯源）</span>`;
    }
    return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title || url)} ↗</a>`;
  }

  function renderOverviewBanner() {
    const stats = getProgressStats();
    if (!stats.total) return "";
    const kb = deps.getKb ? deps.getKb() : {};
    const l0Q = (kb.questions || []).filter((x) => (x.level || x.difficulty) === "L0").length;
    const nextOrder = stats.nextLesson ? stats.nextLesson.order : 1;
    const ctaText =
      stats.done === 0
        ? "从第 1 课开始（0 基础直达 Offer）"
        : stats.done < stats.total
          ? `继续学习第 ${nextOrder} 课 (${stats.done}/${stats.total})`
          : `已通关全部 ${stats.total} 课 · 随时复习`;

    const stageCount = (labApi().STAGES || []).length || 6;
    return `
      <section class="primer-overview-banner" aria-label="Agent 成长学院入口">
        <div class="primer-banner-main">
          <div class="primer-banner-badge">${fi("academy")} Agent 成长学院 · S0 通识 → S1~S4 代码实战 → S5 旗舰图文专题</div>
          <h2 class="primer-banner-title">从纯小白到入职 AI Agent 开发：${stageCount} 阶段 ${stats.total} 节系统课 + 12 节图文深水专题</h2>
          <p class="primer-banner-desc">支持按起点一键分流（纯小白从 S0 起步 / 有代码基础直跳 S2 手搓 ReAct / 求职冲刺直达 S4 评测与简历 / 面试突击直达 S5 旗舰图文精讲）。标配可视化架构图、正反代码对照、可运行实验与 AI 结对导师。</p>
          <div class="primer-banner-actions">
            <button type="button" class="btn btn-primary btn-sm primer-start-next-btn" data-lesson-id="${esc(stats.nextLesson?.id || "")}">${fi("play")} ${esc(ctaText)}</button>
            <button type="button" class="btn btn-ghost btn-sm primer-open-hub-btn">${fi("compass")} 查看 ${stageCount} 阶段课程体系 (${stats.total} 课)</button>
            <button type="button" class="btn btn-ghost btn-sm primer-jump-l0-btn" data-target-tab="questions">${fi("questions")} 直达 L0 白话题库 (${l0Q} 题)</button>
          </div>
        </div>
        <div class="primer-banner-progress">
          <div class="primer-ring-num">${stats.done}<span>/${stats.total}</span></div>
          <div class="stat-sub">学院总进度</div>
          <div class="progress-bar" style="width:100%;margin-top:8px;"><div class="progress-fill" style="width:${stats.pct}%"></div></div>
        </div>
      </section>`;
  }

  function renderHub(lessons) {
    const stats = getProgressStats();
    const stages = labApi().STAGES || [];
    const tracks = labApi().TRACKS || [];
    const curTrack = getTrackObj();
    const kb = deps.getKb ? deps.getKb() : {};
    const l0Q = (kb.questions || []).filter((x) => (x.level || x.difficulty) === "L0").length;

    const trackBtns = tracks
      .map(
        (t) => `<button type="button" class="academy-track-btn ${t.id === curTrack.id ? "active" : ""}" data-select-track="${esc(t.id)}">${fi(t.icon || "compass")} <span>${esc(t.label)}</span></button>`
      )
      .join("");

    const capstoneSpineHtml = stages
      .filter((s) => s.capstoneId)
      .map((s) => {
        const isDone = Boolean(pState.completed[s.capstoneId]);
        return `<button type="button" class="academy-cap-pill ${isDone ? "is-done" : ""}" data-open-lesson="${esc(s.capstoneId)}">
          <span class="academy-cap-stage">${esc(s.id)}</span>
          <span class="academy-cap-name">${isDone ? fi("checkCircle", "fi-ok") : fi("flag")} ${esc(s.capstoneLabel)}</span>
        </button>`;
      })
      .join('<span class="academy-cap-arrow" aria-hidden="true">→</span>');

    const filterPills = [
      `<button type="button" class="academy-stage-pill ${pState.stageFilter === "ALL" ? "active" : ""}" data-stage-filter="ALL">全部 ${stages.length} 阶段 (${lessons.length})</button>`,
      ...stages.map((s) => {
        const cnt = lessons.filter((l) => (l.stage || "S0") === s.id).length;
        return `<button type="button" class="academy-stage-pill ${pState.stageFilter === s.id ? "active" : ""}" data-stage-filter="${esc(s.id)}">${esc(s.short)} (${cnt})</button>`;
      }),
    ].join("");

    const stageSectionsHtml = labApi().renderStageGroups ? labApi().renderStageGroups(lessons, pState, curTrack, esc) : "";

    return `
      <section class="primer-hub">
        <div class="primer-hero">
          <div class="primer-hero-top">
            <div>
              <div class="primer-banner-badge">${fi("academy")} AI Agent 应用开发系统课 · 手搓原理优先 + 旗舰图文专题</div>
              <h2 class="primer-hero-title">Agent 成长学院：从零基础小白到拿下 AI Agent 开发 Offer</h2>
              <p class="primer-hero-sub">统一 OpenAI 兼容协议 + .env 国内直连零门槛：前 5 阶段把同一个项目从 <strong>v0.1 迭代到 v1.0 开源作品集</strong>，<strong>S5 阶段 12 节图文深讲</strong>配齐架构图、实测对比图与正反代码对照，告别纯文字墙。</p>
            </div>
            <div class="primer-hero-meter">
              <div class="primer-ring-num">${stats.done}<span>/${stats.total}</span></div>
              <div class="stat-sub">总进度 ${stats.pct}%</div>
              <div class="progress-bar" style="width:140px;margin-top:6px;"><div class="progress-fill" style="width:${stats.pct}%"></div></div>
            </div>
          </div>

          <div class="academy-track-panel">
            <div class="academy-track-label">${fi("compass")} 选择你的当前起点（自动推荐下一课与主修阶段）：</div>
            <div class="academy-track-row">${trackBtns}</div>
            <div class="academy-track-hint">${esc(curTrack.hint || "")}</div>
          </div>

          <div class="academy-capstone-bar">
            <span class="academy-cap-title">${fi("trophy")} 简历作品集主线：</span>
            <div class="academy-cap-flow">${capstoneSpineHtml}</div>
          </div>

          <div class="primer-quick-strip">
            <button type="button" class="btn btn-primary btn-xs primer-start-next-btn" data-lesson-id="${esc(stats.nextLesson?.id || "")}">${fi("play")} ${stats.done === 0 ? `开始推荐第 ${stats.nextLesson?.order || 1} 课` : `继续第 ${stats.nextLesson?.order || 1} 课`}</button>
            <button type="button" class="btn btn-ghost btn-xs primer-jump-l0-btn" data-target-tab="questions">${fi("questions")} L0 白话题库 (${l0Q})</button>
            <button type="button" class="btn btn-ghost btn-xs academy-jump-tab-btn" data-target-tab="diagrams">${fi("diagrams")} 架构图解</button>
            <button type="button" class="btn btn-ghost btn-xs academy-jump-tab-btn" data-target-tab="questions">${fi("target")} 全量面试题库</button>
          </div>
        </div>

        <div class="academy-filter-bar" role="tablist" aria-label="按阶段筛选课程">${filterPills}</div>
        ${stageSectionsHtml}
      </section>`;
  }

  function renderLessonDetail(lesson, lessons) {
    const idx = lessons.findIndex((l) => l.id === lesson.id);
    const prev = idx > 0 ? lessons[idx - 1] : null;
    const next = idx >= 0 && idx < lessons.length - 1 ? lessons[idx + 1] : null;
    const done = Boolean(pState.completed[lesson.id]);
    const picked = pState.quiz[lesson.id];
    const hasAnswered = typeof picked === "number";
    const qc = lesson.quick_check || {};
    const isCorrect = hasAnswered && picked === qc.answer_index;
    const kb = deps.getKb ? deps.getKb() : {};
    const linked = labApi().matchRelatedAssets ? labApi().matchRelatedAssets(lesson, kb) : { questions: [], prompts: [], pitfalls: [], mode: "direct" };
    const stageId = lesson.stage || "S0";
    const lvl = lesson.level || "L0";

    const conceptsHtml = (lesson.core_concepts || [])
      .map(
        (c) => `<div class="primer-concept-card">
          <div class="primer-concept-term">${esc(c.term)}</div>
          <p class="primer-concept-plain">${md(c.plain)}</p>
          <div class="primer-concept-ex"><strong>示例：</strong>${md(c.example)}</div>
        </div>`
      )
      .join("");

    const cmp = lesson.comparison;
    const tableHtml =
      cmp && Array.isArray(cmp.headers) && Array.isArray(cmp.rows)
        ? `<section class="primer-section">
            <h3 class="primer-sec-title">${fi("overview")} ${esc(cmp.title)}</h3>
            <div class="primer-table-wrap"><table class="primer-table">
              <thead><tr>${cmp.headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead>
              <tbody>${cmp.rows.map((r) => `<tr>${r.map((cell) => `<td>${md(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
            </table></div>
          </section>`
        : "";

    const optionsHtml = (qc.options || [])
      .map((opt, i) => {
        let cls = "primer-quiz-opt";
        if (hasAnswered) cls += i === qc.answer_index ? " is-correct" : i === picked ? " is-wrong" : "";
        return `<button type="button" class="${cls}" data-quiz-lesson="${esc(lesson.id)}" data-quiz-idx="${i}">
          <span class="primer-opt-letter">${String.fromCharCode(65 + i)}</span><span>${esc(opt)}</span>
        </button>`;
      })
      .join("");

    const quizFeedbackHtml = hasAnswered
      ? `<div class="primer-quiz-feedback ${isCorrect ? "ok" : "warn"}">
          <strong>${isCorrect ? `${fi("checkCircle", "fi-ok")} 答对了！` : `${fi("bulb", "fi-warn")} 差一点点，看看工程解析：`}</strong>
          <span>${md(qc.explanation || "")}</span>
        </div>`
      : "";

    const prereqs = Array.isArray(lesson.prerequisites) && lesson.prerequisites.length
      ? `<div class="academy-prereq-bar">${fi("info")} <strong>前置建议：</strong>${lesson.prerequisites.map((p) => esc(p)).join(" · ")}</div>`
      : "";

    const typeTag = labApi().renderLessonTypeTag ? labApi().renderLessonTypeTag(lesson, esc) : "";
    const deepNotesHtml = labApi().renderDeepNotes ? labApi().renderDeepNotes(lesson, esc, md) : "";
    const codeLabHtml = labApi().renderCodeLab ? labApi().renderCodeLab(lesson, pState.checks, esc, md) : "";
    const tutorHtml = labApi().renderTutorCard ? labApi().renderTutorCard(lesson, esc) : "";
    const linkedHtml = labApi().renderLinkedAssetCards ? labApi().renderLinkedAssetCards(linked, activeAssetKind, esc) : "";

    const isLongformVisual = Boolean(deepNotesHtml);
    const classicIntroHtml = isLongformVisual
      ? ""
      : `
        <section class="primer-analogy-box">
          <div class="primer-box-label">${fi("layers")} ${esc(lesson.analogy?.title || "生活类比")}</div>
          ${window.ForgeMarkdown?.renderBlocks ? window.ForgeMarkdown.renderBlocks(lesson.analogy?.body || "", { compact: true }) : `<p>${md(lesson.analogy?.body || "")}</p>`}
        </section>

        <section class="primer-section">
          <h3 class="primer-sec-title">${fi("all")} 拆解核心概念（先懂底层直觉，再动手写代码）</h3>
          <div class="primer-concept-grid">${conceptsHtml}</div>
        </section>

        ${tableHtml}`;

    return `
      <article class="primer-reader">
        <div class="primer-reader-bar">
          <button type="button" class="btn btn-ghost btn-sm primer-back-hub-btn">← 返回学院课程表</button>
          <div class="primer-reader-meta">${esc(stageId)} · 第 ${lesson.order} / ${lessons.length} 课 · 约 ${lesson.reading_minutes || 5} 分钟</div>
          <button type="button" class="btn ${done ? "btn-ghost" : "btn-primary"} btn-sm primer-toggle-done-btn" data-lesson-id="${esc(lesson.id)}">
            ${done ? `${fi("checkCircle", "fi-ok")} 已标记学完` : "标记本课已学"}
          </button>
        </div>

        <header class="primer-reader-head">
          <div class="badges" style="margin-bottom:10px;">
            <span class="academy-stage-badge">${window.ForgeIcons ? window.ForgeIcons.stage(stageId) : ""} ${esc(stageId)} · ${esc(lesson.stage_title || "零基础通识")}</span>
            ${typeTag}
            <span class="badge badge-${esc(lvl)}">${esc(lvl)}</span>
            <span class="badge">${esc(lesson.topic)}</span>
          </div>
          <h2 class="primer-reader-title"><span class="primer-emoji">${fi(lesson.emoji || "academy")}</span><span>${esc(lesson.title)}</span></h2>
          <p class="primer-reader-sub">${esc(lesson.subtitle || "")}</p>
          ${prereqs}
          <div class="primer-oneliner-box"><div class="primer-box-label">${fi("bulb")} 一句话核心心智</div><p>${md(lesson.one_liner)}</p></div>
        </header>

        ${classicIntroHtml}
        ${deepNotesHtml}
        ${codeLabHtml}
        ${tutorHtml}

        <section class="primer-section primer-quiz-box">
          <h3 class="primer-sec-title">${fi("flask")} 随堂工程小测验（点选即刻验证）</h3>
          <p class="primer-quiz-q">${md(qc.question || "")}</p>
          <div class="primer-quiz-options">${optionsHtml}</div>
          ${quizFeedbackHtml}
        </section>

        <section class="primer-section primer-takeaway-box">
          <h3 class="primer-sec-title">${fi("message")} 记住这 3 句话，代码评审/面试直接能用</h3>
          <ul class="bullet-list">${(lesson.takeaways || []).map((t) => `<li>${md(t)}</li>`).join("")}</ul>
        </section>

        <section class="primer-section primer-practice-box">
          <div class="primer-practice-head">
            <div>
              <h3 class="primer-sec-title" style="margin:0;">${fi("target")} 本课配套「学练一体」</h3>
              <div class="stat-sub">${linked.mode === "direct" ? "本课专属白话面试题、即用提示词与新手避坑" : "已按本课专题与难度自动匹配全站精选真题、提示词与踩坑，点击即可模拟演练"}</div>
            </div>
            <div class="primer-asset-tabs">
              <button type="button" class="btn btn-xs ${activeAssetKind === "questions" ? "btn-primary" : "btn-ghost"} primer-asset-tab-btn" data-asset-kind="questions">${fi("questions")} 面试题 (${linked.questions.length})</button>
              <button type="button" class="btn btn-xs ${activeAssetKind === "prompts" ? "btn-primary" : "btn-ghost"} primer-asset-tab-btn" data-asset-kind="prompts">${fi("prompts")} 提示词 (${linked.prompts.length})</button>
              <button type="button" class="btn btn-xs ${activeAssetKind === "pitfalls" ? "btn-primary" : "btn-ghost"} primer-asset-tab-btn" data-asset-kind="pitfalls">${fi("pitfalls")} 避坑 (${linked.pitfalls.length})</button>
            </div>
          </div>
          <div class="primer-asset-list">${linkedHtml}</div>
        </section>

        <nav class="primer-footer-nav" aria-label="课程翻页">
          ${prev ? `<button type="button" class="btn btn-ghost btn-sm primer-nav-lesson-btn" data-lesson-id="${esc(prev.id)}">← 上一课：第 ${prev.order} 课</button>` : `<span></span>`}
          ${
            next
              ? `<button type="button" class="btn btn-primary btn-sm primer-complete-next-btn" data-cur-id="${esc(lesson.id)}" data-next-id="${esc(next.id)}">${fi("check")} 完成本课并学第 ${next.order} 课 →</button>`
              : `<button type="button" class="btn btn-primary btn-sm primer-complete-finish-btn" data-cur-id="${esc(lesson.id)}">${fi("trophy")} 标记通关并返回成长学院</button>`
          }
        </nav>
      </article>`;
  }

  function renderPrimerView(lessons) {
    const list = Array.isArray(lessons) ? lessons : getLessons();
    if (!list.length) return `<div class="empty-state">学院课程正在加载中...</div>`;
    if (activeLessonId) {
      const found = list.find((l) => l.id === activeLessonId);
      if (found && !found.locked) return renderLessonDetail(found, list);
      activeLessonId = null;
    }
    return renderHub(list);
  }

  function handleClick(target) {
    const jumpPrimer = target.closest(".jump-primer-lesson-btn");
    if (jumpPrimer) {
      const purl = jumpPrimer.dataset.primerUrl;
      if (!getLessons().length && window.ForgeCore?.ensureLessonsLoaded) {
        window.ForgeCore.ensureLessonsLoaded().then(() => openLessonByUrl(purl));
      } else {
        openLessonByUrl(purl);
      }
      return true;
    }
    const startNext = target.closest(".primer-start-next-btn");
    if (startNext) {
      const runStart = () => {
        const lid = startNext.dataset.lessonId || getProgressStats().nextLesson?.id || "";
        if (deps.getActiveTab?.() !== "primer") deps.switchTab?.("primer", { push: true });
        if (lid) openLessonById(lid, { push: true });
      };
      if (!getLessons().length && window.ForgeCore?.ensureLessonsLoaded) window.ForgeCore.ensureLessonsLoaded().then(runStart);
      else runStart();
      return true;
    }
    if (target.closest(".primer-open-hub-btn")) {
      activeLessonId = null;
      deps.switchTab?.("primer", { push: true });
      return true;
    }
    const jumpL0 = target.closest(".primer-jump-l0-btn");
    if (jumpL0) {
      deps.jumpToLevel?.("L0", jumpL0.dataset.targetTab || "questions");
      return true;
    }
    const jumpTab = target.closest(".academy-jump-tab-btn");
    if (jumpTab) {
      deps.switchTab?.(jumpTab.dataset.targetTab || "questions", { push: true });
      return true;
    }
    const trackBtn = target.closest("[data-select-track]");
    if (trackBtn) {
      pState.track = trackBtn.dataset.selectTrack;
      const tObj = getTrackObj();
      pState.stageFilter = pState.track === "beginner" ? "ALL" : tObj.startStage || "ALL";
      saveState();
      deps.renderContent?.();
      deps.showToast?.(`已切换学习起点：${tObj.label}`);
      return true;
    }
    const stageBtn = target.closest("[data-stage-filter]");
    if (stageBtn) {
      pState.stageFilter = stageBtn.dataset.stageFilter || "ALL";
      saveState();
      deps.renderContent?.();
      return true;
    }
    const openCard = target.closest("[data-open-lesson]");
    if (openCard) {
      openLessonById(openCard.dataset.openLesson, { push: true });
      return true;
    }
    if (target.closest(".primer-back-hub-btn")) {
      closeActiveLesson(false);
      return true;
    }
    const copyCode = target.closest(".academy-copy-code-btn");
    if (copyCode) {
      const lesson = getLessons().find((l) => l.id === copyCode.dataset.lessonId);
      labApi().copyPlainText?.(lesson?.code_lab?.code, deps.showToast, "已复制可运行 Python 代码");
      return true;
    }
    const dlCode = target.closest(".academy-download-code-btn");
    if (dlCode) {
      const lesson = getLessons().find((l) => l.id === dlCode.dataset.lessonId);
      labApi().downloadCodeFile?.(lesson, deps.showToast);
      return true;
    }
    const colabBtn = target.closest(".academy-colab-btn");
    if (colabBtn) {
      const lesson = getLessons().find((l) => l.id === colabBtn.dataset.lessonId);
      labApi().openColabScratchpad?.(lesson, deps.showToast);
      return true;
    }
    const copyTutor = target.closest(".academy-copy-tutor-btn");
    if (copyTutor) {
      const lesson = getLessons().find((l) => l.id === copyTutor.dataset.lessonId);
      labApi().copyPlainText?.(lesson?.ai_tutor_prompt, deps.showToast, "已复制 AI 结对导师 Prompt，直接粘贴到 AI 对话框即可开练");
      return true;
    }
    const checkBtn = target.closest("[data-check-lesson]");
    if (checkBtn) {
      const key = `${checkBtn.dataset.checkLesson}:${checkBtn.dataset.checkIdx}`;
      if (pState.checks[key]) delete pState.checks[key];
      else pState.checks[key] = true;
      saveState();
      deps.renderContent?.();
      return true;
    }
    const toggleDone = target.closest(".primer-toggle-done-btn");
    if (toggleDone) {
      const id = toggleDone.dataset.lessonId;
      if (pState.completed[id]) delete pState.completed[id];
      else pState.completed[id] = true;
      saveState();
      deps.renderContent?.();
      deps.showToast?.(pState.completed[id] ? "已标记本课学完" : "已取消完成标记");
      return true;
    }
    const quizOpt = target.closest("[data-quiz-lesson]");
    if (quizOpt) {
      const id = quizOpt.dataset.quizLesson;
      const idx = Number(quizOpt.dataset.quizIdx);
      pState.quiz[id] = idx;
      const lesson = getLessons().find((l) => l.id === id);
      if (lesson?.quick_check && idx === lesson.quick_check.answer_index && !pState.completed[id]) {
        pState.completed[id] = true;
        deps.showToast?.("答对了，已自动为你点亮本课学习进度");
      }
      saveState();
      deps.renderContent?.();
      return true;
    }
    const assetTab = target.closest(".primer-asset-tab-btn");
    if (assetTab) {
      activeAssetKind = assetTab.dataset.assetKind || "questions";
      deps.renderContent?.();
      return true;
    }
    const mockBtn = target.closest(".primer-mock-q-btn");
    if (mockBtn) {
      deps.openStudio?.(mockBtn.dataset.qid);
      return true;
    }
    const navBtn = target.closest(".primer-nav-lesson-btn");
    if (navBtn) {
      openLessonById(navBtn.dataset.lessonId, { push: false });
      return true;
    }
    const nextBtn = target.closest(".primer-complete-next-btn");
    if (nextBtn) {
      pState.completed[nextBtn.dataset.curId] = true;
      saveState();
      openLessonById(nextBtn.dataset.nextId, { push: false });
      deps.showToast?.("本课已打卡，继续下一课");
      return true;
    }
    const finishBtn = target.closest(".primer-complete-finish-btn");
    if (finishBtn) {
      pState.completed[finishBtn.dataset.curId] = true;
      saveState();
      closeActiveLesson(false);
      deps.showToast?.(`恭喜通关全部 ${getLessons().length} 节 Agent 成长学院课程`);
      return true;
    }
    return false;
  }

  window.ForgePrimer = {
    init(options) {
      deps = options || {};
    },
    getActiveLessonId: () => activeLessonId,
    resetActiveLesson: () => {
      activeLessonId = null;
    },
    closeActiveLesson,
    openLessonById,
    openLessonByUrl,
    getProgressStats,
    renderSourceLink,
    renderOverviewBanner,
    renderPrimerView,
    handleClick,
  };
})();
