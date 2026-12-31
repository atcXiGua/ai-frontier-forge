(() => {
  // Open Courses hub & focused classroom reader (multi-course ready, Stanford CS329Z launch)
  const COURSES_KEY = "ai_frontier_forge_courses_v1";

  let deps = {};
  let activeCourseId = null;
  let activeLectureId = null;
  let activeAssetKind = "questions";
  let practiceFoldOpen = false;
  let cState = loadState();

  function loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(COURSES_KEY) || "{}");
      return {
        completed: raw && typeof raw.completed === "object" && raw.completed ? raw.completed : {},
        quiz: raw && typeof raw.quiz === "object" && raw.quiz ? raw.quiz : {},
        checks: raw && typeof raw.checks === "object" && raw.checks ? raw.checks : {},
        moduleFilter: typeof raw?.moduleFilter === "string" ? raw.moduleFilter : "ALL",
        courseId: typeof raw?.courseId === "string" ? raw.courseId : "",
      };
    } catch {
      return { completed: {}, quiz: {}, checks: {}, moduleFilter: "ALL", courseId: "" };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(COURSES_KEY, JSON.stringify(cState));
    } catch {
      // Ignore storage quota errors
    }
  }

  const esc = (s) => (deps.escapeHtml ? deps.escapeHtml(s) : String(s || ""));
  const md = (s) => (deps.renderInlineMarkdown ? deps.renderInlineMarkdown(s) : esc(s));
  const fi = (name, cls) => (window.ForgeIcons ? window.ForgeIcons.svg(name, cls) : "");
  const clab = () => window.ForgeCoursesLab || {};
  const alab = () => window.ForgeAcademyLab || {};

  function getCourses() {
    const kb = deps.getKb ? deps.getKb() : {};
    return Array.isArray(kb.open_courses) ? kb.open_courses : [];
  }

  function getActiveCourse(list) {
    const courses = Array.isArray(list) && list.length ? list : getCourses();
    if (!courses.length) return null;
    const cid = activeCourseId || cState.courseId;
    return courses.find((c) => c.id === cid) || courses[0];
  }

  function getProgressStats(course) {
    const c = course || getActiveCourse();
    const lectures = Array.isArray(c?.lectures) ? c.lectures : [];
    const total = lectures.length;
    const readyLectures = lectures.filter((l) => l.status === "ready");
    const done = readyLectures.filter((l) => Boolean(cState.completed[l.id])).length;
    const nextReady = readyLectures.find((l) => !cState.completed[l.id]) || readyLectures[0] || null;
    return {
      total,
      ready: readyLectures.length,
      done,
      pct: readyLectures.length ? Math.round((done / readyLectures.length) * 100) : 0,
      nextReady,
    };
  }

  function openLectureById(lectureId, opts) {
    const courses = getCourses();
    let owner = null;
    let found = null;
    for (const c of courses) {
      const hit = (c.lectures || []).find((l) => l.id === lectureId);
      if (hit) { owner = c; found = hit; break; }
    }
    if (!found) return false;
    if (found.status !== "ready") {
      deps.showToast?.(`${found.code} 精读正在制作中，可先点击卡片上的官方 Slides / 视频直达原材`);
      return false;
    }
    activeCourseId = owner.id;
    cState.courseId = owner.id;
    activeLectureId = found.id;
    activeAssetKind = "questions";
    practiceFoldOpen = false;
    saveState();
    if (!opts || opts.push !== false) window.ForgePlatform?.pushNavLayer?.("course-lecture");
    deps.renderContent?.();
    deps.syncUrlState?.(false);
    window.scrollTo({ top: 0, behavior: "instant" });
    return true;
  }

  function closeActiveLecture(fromPop) {
    if (!activeLectureId) return false;
    activeLectureId = null;
    if (!fromPop) window.ForgePlatform?.popNavLayer?.("course-lecture");
    deps.renderContent?.();
    deps.syncUrlState?.(false);
    window.scrollTo({ top: 0, behavior: "instant" });
    return true;
  }

  function renderOverviewBanner() {
    const kb = deps.getKb ? deps.getKb() : {};
    const courses = getCourses();
    const totalLectures = courses.reduce((acc, c) => acc + (c.lectures || []).length, 0) || Number(kb.open_lectures_count) || 0;
    if (!totalLectures) return "";
    const firstCourse = getActiveCourse(courses);
    const stats = firstCourse ? getProgressStats(firstCourse) : { total: totalLectures, ready: totalLectures, done: 0, pct: 0, nextReady: null };
    const nextCode = stats.nextReady ? stats.nextReady.code : "L01";
    const ctaText = stats.done === 0 ? `开始精读 ${nextCode}` : `继续精读 ${nextCode} (${stats.done}/${stats.ready})`;

    return `
      <section class="oc-overview-banner" aria-label="名校公开课小课堂入口">
        <div class="primer-banner-main">
          <div class="primer-banner-badge">${fi("courses")} 名校公开课小课堂 · Stanford CS329Z (Fall 2026) 全 19 讲已完结免锁</div>
          <h2 class="primer-banner-title">斯坦福《Engineering AI Agents》公开课小白精讲：${stats.total} 讲全量完结</h2>
          <p class="primer-banner-desc">紧扣斯坦福原版课件完整知识链路，用零门槛大白话和真实日常场景一步步讲透 AI Agent（16 节系统主课 + 3 场嘉宾课全部完结，原版学术论文对照与 11 套零依赖 Python 实验收在文末可选折叠区）。</p>
          <div class="primer-banner-actions">
            <button type="button" class="btn btn-primary btn-sm oc-banner-start-btn" data-oc-lec-id="${esc(stats.nextReady?.id || "")}">${fi("play")} ${esc(ctaText)}</button>
            <button type="button" class="btn btn-ghost btn-sm oc-banner-hub-btn">${fi("courses")} 查看完整 ${stats.total} 讲课表</button>
          </div>
        </div>
        <div class="primer-banner-progress">
          <div class="primer-ring-num">${stats.ready}<span>/${stats.total}</span></div>
          <div class="stat-sub">已上线精读讲次</div>
          <div class="progress-bar" style="width:100%;margin-top:8px;"><div class="progress-fill" style="width:${Math.round((stats.ready / Math.max(1, stats.total)) * 100)}%"></div></div>
        </div>
      </section>`;
  }

  function renderHub(courses) {
    const course = getActiveCourse(courses);
    if (!course) return `<div class="empty-state">暂无匹配的公开课或讲次，请清除搜索词重试。</div>`;
    const lectures = Array.isArray(course.lectures) ? course.lectures : [];
    const stats = getProgressStats(course);
    const modules = Array.isArray(course.modules) ? course.modules : [];
    const switcherHtml = clab().renderCourseSwitcher ? clab().renderCourseSwitcher(courses, course.id, esc) : "";
    const filterPills = [
      `<button type="button" class="academy-stage-pill ${cState.moduleFilter === "ALL" ? "active" : ""}" data-oc-mod-filter="ALL">全部 ${modules.length} 模块 (${lectures.length} 讲)</button>`,
      ...modules.map((m) => {
        const cnt = lectures.filter((l) => l.module_id === m.id).length;
        return `<button type="button" class="academy-stage-pill ${cState.moduleFilter === m.id ? "active" : ""}" data-oc-mod-filter="${esc(m.id)}">${esc(m.short)} (${cnt})</button>`;
      }),
    ].join("");
    const modulesHtml = clab().renderModuleGroups ? clab().renderModuleGroups(course, lectures, cState, esc) : "";

    return `
      <section class="primer-hub oc-hub">
        ${switcherHtml}
        <div class="primer-hero oc-hero">
          <div class="primer-hero-top">
            <div>
              <div class="primer-banner-badge">${fi("courses")} ${esc(course.institution)} · ${esc(course.code)} · ${esc(course.term)} · 全量免费开放</div>
              <h2 class="primer-hero-title">${esc(course.title)}</h2>
              <p class="primer-hero-sub">${esc(course.subtitle || "")}</p>
              <p class="oc-hero-summary">${esc(course.summary || "")}</p>
              <div class="oc-hero-meta">
                <span>${fi("user")} 授课团队：${esc((course.instructors || []).join(" / "))}</span>
                <a class="oc-official-link" href="${esc(course.official_url)}" target="_blank" rel="noopener noreferrer">${fi("external")} 访问 Stanford 官方课程主页 ↗</a>
              </div>
            </div>
            <div class="primer-hero-meter">
              <div class="primer-ring-num">${stats.done}<span>/${stats.ready}</span></div>
              <div class="stat-sub">已精读讲次进度 (${stats.pct}%)</div>
              <div class="stat-sub" style="margin-top:2px;">全课共 ${stats.total} 讲 · 已上线 ${stats.ready} 讲</div>
              <div class="progress-bar" style="width:150px;margin-top:6px;"><div class="progress-fill" style="width:${stats.pct}%"></div></div>
            </div>
          </div>
          <div class="primer-quick-strip">
            <button type="button" class="btn btn-primary btn-xs oc-start-next-btn" data-oc-lec-id="${esc(stats.nextReady?.id || "")}">${fi("play")} ${stats.done === 0 ? `开始精读 ${stats.nextReady?.code || "L01"}` : `继续精读 ${stats.nextReady?.code || "L01"}`}</button>
            <button type="button" class="btn btn-ghost btn-xs oc-jump-tab-btn" data-target-tab="primer">${fi("academy")} 实战成长学院 (S0-S4)</button>
            <button type="button" class="btn btn-ghost btn-xs oc-jump-tab-btn" data-target-tab="scenarios">${fi("compass")} 场景知识图谱</button>
          </div>
        </div>
        <div class="academy-filter-bar" role="tablist" aria-label="按课程模块筛选">${filterPills}</div>
        ${modulesHtml || `<div class="empty-state">当前搜索条件下暂无匹配讲次，试试清空搜索框。</div>`}
      </section>`;
  }

  function renderLectureDetail(course, lec) {
    const readyList = (course.lectures || []).filter((l) => l.status === "ready");
    const rIdx = readyList.findIndex((l) => l.id === lec.id);
    const prev = rIdx > 0 ? readyList[rIdx - 1] : null;
    const next = rIdx >= 0 && rIdx < readyList.length - 1 ? readyList[rIdx + 1] : null;
    const mod = (course.modules || []).find((m) => m.id === lec.module_id);
    const done = Boolean(cState.completed[lec.id]);
    const picked = cState.quiz[lec.id];
    const hasAnswered = typeof picked === "number";
    const qc = lec.quick_check || {};
    const isCorrect = hasAnswered && picked === qc.answer_index;
    const kb = deps.getKb ? deps.getKb() : {};
    const linked = clab().matchRelatedAssets ? clab().matchRelatedAssets(lec, kb) : { questions: [], prompts: [], pitfalls: [] };
    const lvl = lec.level || "L2";

    const hasProse = Boolean(clab().joinLines && clab().joinLines(lec.lecture_md).trim());
    const proseHtml = hasProse
      ? `<section class="oc-prose md-body">${clab().renderMarkdown ? clab().renderMarkdown(lec.lecture_md, esc, md) : ""}</section>`
      : "";

    const conceptsHtml = hasProse
      ? ""
      : (lec.core_concepts || [])
          .map(
            (c) => `<div class="primer-concept-card">
              <div class="primer-concept-term">${esc(c.term)}</div>
              <p class="primer-concept-plain">${md(c.plain)}</p>
              <div class="primer-concept-ex"><strong>课程案例 / 落地要点：</strong>${md(c.example)}</div>
            </div>`
          )
          .join("");

    const cmp = lec.comparison;
    const tableHtml =
      !hasProse && cmp && Array.isArray(cmp.headers) && Array.isArray(cmp.rows)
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
        return `<button type="button" class="${cls}" data-oc-quiz-lec="${esc(lec.id)}" data-oc-quiz-idx="${i}">
          <span class="primer-opt-letter">${String.fromCharCode(65 + i)}</span><span>${esc(opt)}</span>
        </button>`;
      })
      .join("");

    const quizFeedbackHtml = hasAnswered
      ? `<div class="primer-quiz-feedback ${isCorrect ? "ok" : "warn"}">
          <strong>${isCorrect ? `${fi("checkCircle", "fi-ok")} 答对了！` : `${fi("bulb", "fi-warn")} 再看一眼原理解析：`}</strong>
          <span>${md(qc.explanation || "")}</span>
        </div>`
      : "";

    const matLinks = clab().renderOfficialMaterialLinks ? clab().renderOfficialMaterialLinks(lec, esc, false) : "";
    const deepFoldHtml = hasProse && clab().renderDeepDiveFold ? clab().renderDeepDiveFold(lec, esc, md) : "";
    const codeLabHtml = clab().renderCodeLab ? clab().renderCodeLab(lec, cState.checks, esc, md, hasProse) : "";
    const tutorHtml = clab().renderTutorPanel ? clab().renderTutorPanel(lec, esc) : "";
    const readingsHtml = !hasProse && clab().renderReadingsBox ? clab().renderReadingsBox(lec, esc) : "";
    const linkedHtml = alab().renderLinkedAssetCards ? alab().renderLinkedAssetCards(linked, activeAssetKind, esc) : "";

    const bodyFlowHtml = hasProse
      ? `${proseHtml}
        ${deepFoldHtml}
        ${codeLabHtml}`
      : `<section class="primer-analogy-box">
          <div class="primer-box-label">${fi("layers")} ${esc(lec.analogy?.title || "工程直觉类比")}</div>
          <p>${md(lec.analogy?.body || "")}</p>
        </section>
        <section class="primer-section">
          <h3 class="primer-sec-title">${fi("all")} 课件核心机制精讲（源自 Stanford 原版 Slides 一手拆解）</h3>
          <div class="primer-concept-grid">${conceptsHtml}</div>
        </section>
        ${tableHtml}
        ${codeLabHtml}
        ${readingsHtml}`;

    const practiceContent = `
      <div class="primer-practice-head">
        <div>
          <h3 class="primer-sec-title" style="margin:0;">${fi("target")} 联动全站实战库「学练一体」</h3>
          <div class="stat-sub">按本讲专题与关键词自动关联全站面试真题、提示词与避坑资产</div>
        </div>
        <div class="primer-asset-tabs">
          <button type="button" class="btn btn-xs ${activeAssetKind === "questions" ? "btn-primary" : "btn-ghost"} oc-asset-tab-btn" data-asset-kind="questions">${fi("questions")} 面试题 (${linked.questions.length})</button>
          <button type="button" class="btn btn-xs ${activeAssetKind === "prompts" ? "btn-primary" : "btn-ghost"} oc-asset-tab-btn" data-asset-kind="prompts">${fi("prompts")} 提示词 (${linked.prompts.length})</button>
          <button type="button" class="btn btn-xs ${activeAssetKind === "pitfalls" ? "btn-primary" : "btn-ghost"} oc-asset-tab-btn" data-asset-kind="pitfalls">${fi("pitfalls")} 避坑 (${linked.pitfalls.length})</button>
        </div>
      </div>
      <div class="primer-asset-list">${linkedHtml}</div>`;

    const practiceBlockHtml = hasProse
      ? `<details class="oc-fold-box"${practiceFoldOpen ? " open" : ""}>
          <summary class="oc-fold-summary">
            <span class="oc-fold-title">${fi("target")} 延伸练习：关联全站实战题库 / 提示词 / 避坑指南</span>
            <span class="oc-fold-hint">已自动匹配 ${linked.questions.length + linked.prompts.length + linked.pitfalls.length} 条相关资料 · 点击展开</span>
          </summary>
          <div class="oc-fold-body">${practiceContent}</div>
        </details>`
      : `<section class="primer-section primer-practice-box">${practiceContent}</section>`;

    return `
      <article class="primer-reader oc-reader ${hasProse ? "oc-reader-prose" : ""}">
        <div class="primer-reader-bar">
          <button type="button" class="btn btn-ghost btn-sm oc-back-hub-btn">← 返回 ${esc(course.code)} 课表</button>
          <div class="primer-reader-meta">${esc(course.code)} · ${esc(lec.code)} · ${esc(lec.week)} · 约 ${lec.reading_minutes || 15} 分钟</div>
          <button type="button" class="btn ${done ? "btn-ghost" : "btn-primary"} btn-sm oc-toggle-done-btn" data-oc-lec-id="${esc(lec.id)}">
            ${done ? `${fi("checkCircle", "fi-ok")} 已标记学完` : "标记本讲已学"}
          </button>
        </div>

        <header class="primer-reader-head">
          <div class="badges" style="margin-bottom:10px;">
            <span class="academy-stage-badge">${fi("courses")} ${esc(mod?.short || course.code)}</span>
            ${clab().renderLectureKindPill ? clab().renderLectureKindPill(lec, esc) : ""}
            <span class="badge">${esc(lec.topic)}</span>
          </div>
          <h2 class="primer-reader-title"><span>${esc(lec.title)}</span></h2>
          <p class="primer-reader-sub">${esc(lec.subtitle || "")}</p>
          <div class="oc-reader-materials">
            <span class="oc-mat-label">${fi("link")} 斯坦福原版资料：</span>
            <div class="oc-mat-actions">${matLinks}</div>
          </div>
          <div class="primer-oneliner-box"><div class="primer-box-label">${fi("bulb")} ${hasProse ? "读完这一讲，你会真正搞懂什么" : "一句话核心心智"}</div><p>${md(lec.one_liner || lec.summary)}</p></div>
        </header>

        ${bodyFlowHtml}

        <section class="primer-section primer-quiz-box">
          <h3 class="primer-sec-title">${fi("flask")} 随堂小检验（看看自己是不是真的听懂了）</h3>
          <p class="primer-quiz-q">${md(qc.question || "")}</p>
          <div class="primer-quiz-options">${optionsHtml}</div>
          ${quizFeedbackHtml}
        </section>

        <section class="primer-section primer-takeaway-box">
          <h3 class="primer-sec-title">${fi("message")} 关掉网页前，只要记住这 3 句话就够了</h3>
          <ul class="bullet-list">${(lec.takeaways || []).map((t) => `<li>${md(t)}</li>`).join("")}</ul>
        </section>

        ${tutorHtml}
        ${practiceBlockHtml}

        <nav class="primer-footer-nav" aria-label="公开课讲次翻页">
          ${prev ? `<button type="button" class="btn btn-ghost btn-sm oc-nav-lec-btn" data-oc-lec-id="${esc(prev.id)}">← 上一讲：${esc(prev.code)}</button>` : `<span></span>`}
          ${
            next
              ? `<button type="button" class="btn btn-primary btn-sm oc-complete-next-btn" data-cur-id="${esc(lec.id)}" data-next-id="${esc(next.id)}">${fi("check")} 完成本讲并学 ${esc(next.code)} →</button>`
              : `<button type="button" class="btn btn-primary btn-sm oc-complete-finish-btn" data-cur-id="${esc(lec.id)}">${fi("trophy")} 标记本讲已学并返回课表</button>`
          }
        </nav>
      </article>`;
  }

  function renderView(filteredCourses) {
    const courses = Array.isArray(filteredCourses) && filteredCourses.length ? filteredCourses : getCourses();
    if (!getCourses().length) return `<div class="empty-state">名校公开课数据加载中...</div>`;
    if (activeLectureId) {
      const allCourses = getCourses();
      for (const c of allCourses) {
        const hit = (c.lectures || []).find((l) => l.id === activeLectureId && l.status === "ready");
        if (hit) return renderLectureDetail(c, hit);
      }
      activeLectureId = null;
    }
    return renderHub(courses);
  }

  function findLectureContext(lecId) {
    for (const c of getCourses()) {
      const hit = (c.lectures || []).find((l) => l.id === lecId);
      if (hit) return { course: c, lecture: hit };
    }
    return null;
  }

  function handleClick(target) {
    if (target.closest("[data-stop-card]")) return false;

    const bannerStart = target.closest(".oc-banner-start-btn, .oc-start-next-btn");
    if (bannerStart) {
      const run = () => {
        const lid = bannerStart.dataset.ocLecId || getProgressStats().nextReady?.id || "";
        if (deps.getActiveTab?.() !== "courses") deps.switchTab?.("courses", { push: true });
        if (lid) openLectureById(lid, { push: true });
      };
      if (!getCourses().length && window.ForgeCore?.ensureCoursesLoaded) window.ForgeCore.ensureCoursesLoaded().then(run);
      else run();
      return true;
    }
    if (target.closest(".oc-banner-hub-btn")) {
      activeLectureId = null;
      deps.switchTab?.("courses", { push: true });
      return true;
    }
    const jumpTab = target.closest(".oc-jump-tab-btn");
    if (jumpTab) { deps.switchTab?.(jumpTab.dataset.targetTab || "primer", { push: true }); return true; }

    const selCourse = target.closest("[data-oc-select-course]");
    if (selCourse) {
      activeCourseId = selCourse.dataset.ocSelectCourse;
      cState.courseId = activeCourseId;
      cState.moduleFilter = "ALL";
      activeLectureId = null;
      saveState();
      deps.renderContent?.();
      deps.syncUrlState?.(false);
      return true;
    }
    const modBtn = target.closest("[data-oc-mod-filter]");
    if (modBtn) { cState.moduleFilter = modBtn.dataset.ocModFilter || "ALL"; saveState(); deps.renderContent?.(); return true; }

    const openCard = target.closest("[data-oc-open-lecture]");
    if (openCard) { openLectureById(openCard.dataset.ocOpenLecture, { push: true }); return true; }
    if (target.closest(".oc-back-hub-btn")) { closeActiveLecture(false); return true; }

    const copyBtn = target.closest(".oc-copy-code-btn");
    if (copyBtn) {
      const found = findLectureContext(copyBtn.dataset.ocLecId);
      alab().copyPlainText?.(found?.lecture?.code_lab?.code, deps.showToast, "已复制零依赖 Python Mini-Lab 代码");
      return true;
    }
    const dlBtn = target.closest(".oc-dl-code-btn");
    if (dlBtn) {
      const found = findLectureContext(dlBtn.dataset.ocLecId);
      alab().downloadCodeFile?.(found?.lecture, deps.showToast);
      return true;
    }
    const colabBtn = target.closest(".oc-colab-btn");
    if (colabBtn) {
      const found = findLectureContext(colabBtn.dataset.ocLecId);
      alab().openColabScratchpad?.(found?.lecture, deps.showToast);
      return true;
    }
    const chkBtn = target.closest("[data-oc-check-lecture]");
    if (chkBtn) {
      const key = `${chkBtn.dataset.ocCheckLecture}:${chkBtn.dataset.ocCheckIdx}`;
      if (cState.checks[key]) delete cState.checks[key]; else cState.checks[key] = true;
      saveState(); deps.renderContent?.(); return true;
    }
    const tutorQuick = target.closest(".oc-tutor-quick-btn");
    if (tutorQuick) {
      const found = findLectureContext(tutorQuick.dataset.ocLecId);
      if (found && window.ForgeTutor?.open) {
        const ctx = clab().buildTutorContext(found.course, found.lecture);
        window.ForgeTutor.open(ctx);
        const q = tutorQuick.dataset.ocQuestion || "";
        setTimeout(() => {
          const el = Array.from(document.querySelectorAll("[data-tutor-quick]")).find((b) => b.dataset.tutorQuick === q);
          if (el) el.click();
        }, 40);
      }
      return true;
    }
    const openTutor = target.closest(".oc-open-tutor-btn");
    if (openTutor) {
      const found = findLectureContext(openTutor.dataset.ocLecId);
      if (found && window.ForgeTutor?.open) window.ForgeTutor.open(clab().buildTutorContext(found.course, found.lecture));
      return true;
    }
    const toggleDone = target.closest(".oc-toggle-done-btn");
    if (toggleDone) {
      const id = toggleDone.dataset.ocLecId;
      if (cState.completed[id]) delete cState.completed[id]; else cState.completed[id] = true;
      saveState(); deps.renderContent?.();
      deps.showToast?.(cState.completed[id] ? "已标记本讲学完" : "已取消完成标记");
      return true;
    }
    const quizOpt = target.closest("[data-oc-quiz-lec]");
    if (quizOpt) {
      const id = quizOpt.dataset.ocQuizLec;
      const idx = Number(quizOpt.dataset.ocQuizIdx);
      cState.quiz[id] = idx;
      const found = findLectureContext(id);
      if (found?.lecture?.quick_check && idx === found.lecture.quick_check.answer_index && !cState.completed[id]) {
        cState.completed[id] = true;
        deps.showToast?.("答对了，已自动为你点亮本讲学习进度");
      }
      saveState(); deps.renderContent?.(); return true;
    }
    const assetTab = target.closest(".oc-asset-tab-btn");
    if (assetTab) { activeAssetKind = assetTab.dataset.assetKind || "questions"; practiceFoldOpen = true; deps.renderContent?.(); return true; }
    const navBtn = target.closest(".oc-nav-lec-btn");
    if (navBtn) { openLectureById(navBtn.dataset.ocLecId, { push: false }); return true; }
    const nextBtn = target.closest(".oc-complete-next-btn");
    if (nextBtn) {
      cState.completed[nextBtn.dataset.curId] = true;
      saveState(); openLectureById(nextBtn.dataset.nextId, { push: false });
      deps.showToast?.("本讲已打卡，继续下一讲精读");
      return true;
    }
    const finishBtn = target.closest(".oc-complete-finish-btn");
    if (finishBtn) {
      cState.completed[finishBtn.dataset.curId] = true;
      saveState(); closeActiveLecture(false);
      deps.showToast?.("本讲已打卡，已返回公开课课表");
      return true;
    }
    return false;
  }

  function getRouteParams() {
    const out = {};
    const c = getActiveCourse();
    if (c) out.course = c.id;
    if (activeLectureId) out.lecture = activeLectureId;
    return out;
  }

  function applyRouteParams(params) {
    if (!params) return;
    if (params.course) { activeCourseId = params.course; cState.courseId = params.course; }
    if (params.lecture) activeLectureId = params.lecture;
  }

  function getHeaderBadgeText() {
    const c = getActiveCourse();
    const total = c ? (c.lectures || []).length : Number(deps.getKb?.()?.open_lectures_count) || 0;
    const ready = c ? (c.lectures || []).filter((l) => l.status === "ready").length : 0;
    return ready ? `${ready}/${total} 讲已上线` : `${total} 讲`;
  }

  function getShareMeta() {
    const c = getActiveCourse();
    const found = activeLectureId ? findLectureContext(activeLectureId) : null;
    return {
      course: c?.id || "",
      lecture: found?.lecture?.id || "",
      title: found ? `${found.course.code} · ${found.lecture.title}` : c?.title || "名校公开课小课堂",
    };
  }

  window.ForgeCoursesView = {
    init(options) { deps = options || {}; },
    resetActiveLecture() { activeLectureId = null; },
    closeActiveLecture,
    openLectureById,
    renderOverviewBanner,
    renderView,
    handleClick,
    getRouteParams,
    applyRouteParams,
    getHeaderBadgeText,
    getShareMeta,
  };
})();
