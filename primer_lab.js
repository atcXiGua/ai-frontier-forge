(() => {
  const STAGES = [
    {
      id: "S0",
      badge: "Stage 0 · 零基础通识",
      short: "S0 通识",
      title: "零基础通识启蒙（0 代码门槛）",
      desc: "用大白话与生活类比吃透 Token、Prompt、RAG、Agent、MCP 万能插头、Eval、推理模型与 AI Coding 心法，先听懂 95% 行业对话。",
      level: "L0",
    },
    {
      id: "S1",
      badge: "Stage 1 · 编程与 API 起步",
      short: "S1 编程起步",
      title: "AI Coding 编程前置与 API 起步",
      desc: "配好独立虚拟环境与 .env，掌握必用 20% Python、流式 API、零框架本地工具调用与 50 行本地笔记问答，迭代出 v0.1 多轮 CLI 助手。",
      level: "L1",
      capstoneId: "lesson-10-capstone-v01-cli",
      capstoneLabel: "v0.1 CLI 助手",
    },
    {
      id: "S2",
      badge: "Stage 2 · 原生单 Agent 核心",
      short: "S2 原生 Agent",
      title: "原生单 Agent 核心工程（拒绝黑盒）",
      desc: "掌握 Pydantic 结构化输出、Tool Calling 协议与 60 行手搓原生 ReAct 循环，做出带路径沙箱与人工审批的 v0.2 Agent。",
      level: "L2",
      capstoneId: "lesson-14-capstone-v02-agent",
      capstoneLabel: "v0.2 工具 Agent",
    },
    {
      id: "S3",
      badge: "Stage 3 · 进阶工程支柱",
      short: "S3 RAG & MCP",
      title: "RAG 混合召回、双层记忆、MCP 与多 Agent",
      desc: "攻克生产级 RRF 混合检索、滚动摘要记忆、标准 Python MCP Server 与 Router+独立质检编排，迭代至 v0.3。",
      level: "L2",
      capstoneId: "lesson-18-capstone-v03-multi-agent",
      capstoneLabel: "v0.3 RAG+MCP",
    },
    {
      id: "S4",
      badge: "Stage 4 · 交付与拿 Offer",
      short: "S4 评测与求职",
      title: "Golden Eval 评测、护栏降本与求职通关",
      desc: "搭建自动化评测集拿量化数据，补齐 Tracing 与安全护栏，打包 v1.0 开源作品集与 STAR 简历，14 天冲刺拿 Offer。",
      level: "L3",
      capstoneId: "lesson-21-capstone-v10-portfolio",
      capstoneLabel: "v1.0 简历作品集",
    },
    {
      id: "S5",
      badge: "Stage 5 · 旗舰图文专题",
      short: "S5 图文深讲",
      title: "2026 Agent 工程与高频面试 12 节旗舰图文深度课",
      desc: "精选 2026 一手生产面经中最稀缺的 12 大工程深水主题（主流 Harness 解剖、SDD 规格驱动、断点续跑、Java/Go 选型、前缀缓存算账、上下文压缩、多层记忆、海量工具与 MCP、死循环防护、安全沙箱、评测回流与 Prompt 逐行改造），每课标配 3–4 张可视化架构图、实测对比柱图与正反对照卡，告别纯文字墙，全量免锁开放。",
      level: "L2",
    },
  ];

  const fi = (name, cls) => (window.ForgeIcons ? window.ForgeIcons.svg(name, cls) : "");

  const TRACKS = [
    {
      id: "beginner",
      icon: "stage_S0",
      label: "我是纯小白（从 S0 起步）",
      hint: "推荐零代码/非科班转行同学：先花 20 分钟通关 S0 通识，再按 S1→S4 一步步写出 v1.0 作品集，最后用 S5 图文专题攻克深水面试。",
      startStage: "S0",
      stages: ["S0", "S1", "S2", "S3", "S4", "S5"],
    },
    {
      id: "coder",
      icon: "code",
      label: "我会写基础代码（直达 S2 原生 Agent）",
      hint: "推荐有 Python/开发基础同学：快速扫过 S1 的 API 约定，直接从 S2 手搓 ReAct、RAG、MCP，并配合 S5 图文深讲吃透线上架构。",
      startStage: "S2",
      stages: ["S2", "S3", "S4", "S5"],
    },
    {
      id: "sprint",
      icon: "target",
      label: "我要冲刺求职（直达 S4 评测与作品集）",
      hint: "推荐已有项目准备投递同学：强化 Golden Eval 量化报表、护栏降本、STAR 简历，并精读 S5 12 节图文面试专题。",
      startStage: "S4",
      stages: ["S4", "S5"],
    },
    {
      id: "interview",
      icon: "stage_S5",
      label: "我要看图文面试专题（直达 S5 12 节精讲）",
      hint: "推荐近期面试 Agent 工程/架构岗同学：图文并茂吃透 12 大高难专题（含架构图、实测对比图、正反代码对照与连环追问），免锁全量开放。",
      startStage: "S5",
      stages: ["S5"],
    },
  ];

  function joinLines(val) {
    if (Array.isArray(val)) return val.join("\n");
    return String(val || "");
  }

  function copyPlainText(text, showToast, okMsg) {
    const str = joinLines(text);
    if (!str) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(str)
        .then(() => showToast?.(okMsg || "已复制到剪贴板"))
        .catch(() => fallbackCopy(str, showToast, okMsg));
      return;
    }
    fallbackCopy(str, showToast, okMsg);
  }

  function fallbackCopy(text, showToast, okMsg) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast?.(okMsg || "已复制到剪贴板");
    } catch {
      showToast?.("复制失败，请手动选中复制");
    }
  }

  function downloadCodeFile(lesson, showToast) {
    const codeText = joinLines(lesson?.code_lab?.code);
    if (!codeText) return;
    const rawName = String(lesson?.code_lab?.filename || `${lesson?.id || "lesson"}.py`).trim();
    const safeName = rawName.replace(/[^a-zA-Z0-9._-]/g, "_") || "agent_lab.py";
    const blob = new Blob([codeText + "\n"], { type: "text/x-python;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast?.(`已下载源码文件 ${safeName}`);
  }

  function openColabScratchpad(lesson, showToast) {
    const codeText = joinLines(lesson?.code_lab?.code);
    if (codeText) copyPlainText(codeText, showToast, "已复制实验代码，正在打开 Colab 云端笔记本（粘贴即可试跑）");
    window.open("https://colab.research.google.com/#create=true", "_blank", "noopener,noreferrer");
  }

  function renderLessonTypeTag(lesson, esc) {
    if (lesson.lesson_type === "capstone") {
      return `<span class="academy-type-pill is-capstone">${fi("trophy")} ${esc(lesson.capstone_tag || "阶段里程碑")}</span>`;
    }
    if (lesson.lesson_type === "lab") {
      return `<span class="academy-type-pill is-lab">${fi("code")} 代码实验</span>`;
    }
    return `<span class="academy-type-pill is-concept">${fi("articles")} 通识科普</span>`;
  }

  function renderLessonCard(lesson, pState, esc) {
    const done = Boolean(pState.completed[lesson.id]);
    const isLocked = Boolean(lesson.locked);
    const lvl = lesson.level || "L0";
    const visCnt = Array.isArray(lesson.visuals) ? lesson.visuals.length : 0;
    const footMeta = isLocked
      ? `${fi("key")} 解锁含代码实验 + AI 导师`
      : lesson.code_lab
        ? `${fi("terminal")} 含可运行代码 + AI 导师`
        : visCnt > 0
          ? `${fi("diagrams")} 含 ${visCnt} 张图解 + 长文精讲`
          : lesson.deep_notes_md
            ? `${fi("articles")} 含深度精讲 + 面试自测`
            : `${fi("flask")} 含 10 秒测验 + 配套题`;
    return `
      <article class="primer-lesson-card ${done ? "is-done" : ""} ${isLocked ? "is-locked" : ""} ${lesson.lesson_type === "capstone" ? "is-capstone-card" : ""}" data-open-lesson="${esc(lesson.id)}" tabindex="0" role="button">
        <div class="primer-card-top">
          <span class="primer-order-pill">第 ${lesson.order} 课 · ${lesson.reading_minutes || 5} 分钟</span>
          <span class="primer-status-pill ${isLocked ? "is-locked" : done ? "done" : ""}">${isLocked ? `${fi("lock")} 密钥解锁` : done ? `${fi("check", "fi-ok")} 已学完` : `${fi("play")} 开始学`}</span>
        </div>
        <div class="academy-card-tags">
          ${renderLessonTypeTag(lesson, esc)}
          <span class="badge badge-${esc(lvl)}">${esc(lvl)}</span>
          ${isLocked ? `<span class="badge badge-locked">${fi("lock")} 加密</span>` : ""}
        </div>
        <h3 class="primer-card-title"><span class="primer-emoji">${fi(lesson.emoji || "academy")}</span><span>${esc(lesson.title)}</span></h3>
        <p class="primer-card-sub">${esc(lesson.subtitle || "")}</p>
        <div class="primer-card-oneliner">${isLocked ? `${fi("lock")} 高阶实战课件已加密 · 点击输入密钥本地解码` : `${fi("bulb")} ${window.ForgeMarkdown?.renderInline ? window.ForgeMarkdown.renderInline(lesson.one_liner) : esc(lesson.one_liner)}`}</div>
        <div class="primer-card-foot">
          <span class="badge">${esc(lesson.topic)}</span>
          <span class="primer-linked-counts">${footMeta}</span>
        </div>
      </article>`;
  }

  function renderStageGroups(lessons, pState, curTrack, esc) {
    const visibleStages = STAGES.filter((s) => pState.stageFilter === "ALL" || s.id === pState.stageFilter);
    return visibleStages
      .map((stage) => {
        const list = lessons.filter((l) => (l.stage || "S0") === stage.id);
        if (!list.length) return "";
        const stDone = list.filter((l) => Boolean(pState.completed[l.id])).length;
        const inTrack = (curTrack.stages || []).includes(stage.id);
        const hasSubgroups = list.some((l) => Boolean(l.interview_group));
        let bodyHtml = "";
        if (hasSubgroups) {
          const groupOrder = [];
          const groupMap = new Map();
          list.forEach((l) => {
            const g = l.interview_group || "专题精讲";
            if (!groupMap.has(g)) {
              groupOrder.push(g);
              groupMap.set(g, []);
            }
            groupMap.get(g).push(l);
          });
          bodyHtml = groupOrder
            .map((gName) => {
              const gList = groupMap.get(gName) || [];
              const gDone = gList.filter((l) => Boolean(pState.completed[l.id])).length;
              return `
                <div class="academy-subgroup">
                  <div class="academy-subgroup-head">
                    <span class="academy-subgroup-title">${fi("layers")} ${esc(gName)}</span>
                    <span class="count-pill">${gDone}/${gList.length} 课</span>
                  </div>
                  <div class="primer-grid">${gList.map((l) => renderLessonCard(l, pState, esc)).join("")}</div>
                </div>`;
            })
            .join("");
        } else {
          bodyHtml = `<div class="primer-grid">${list.map((l) => renderLessonCard(l, pState, esc)).join("")}</div>`;
        }

        return `
          <section class="academy-stage-group ${inTrack ? "" : "is-optional-stage"}">
            <div class="academy-stage-head">
              <div>
                <div class="academy-stage-meta-row">
                  <span class="academy-stage-badge">${window.ForgeIcons ? window.ForgeIcons.stage(stage.id) : ""} ${esc(stage.badge)}</span>
                  <span class="badge badge-${esc(stage.level)}">${esc(stage.level)}</span>
                  ${!inTrack ? `<span class="academy-skip-note">当前起点可选跳过</span>` : ""}
                </div>
                <h3 class="academy-stage-title">${esc(stage.title)}</h3>
                <p class="academy-stage-desc">${esc(stage.desc)}</p>
              </div>
              <div class="academy-stage-prog"><strong>${stDone}/${list.length}</strong><span>已完成</span></div>
            </div>
            ${bodyHtml}
          </section>`;
      })
      .join("");
  }

  function renderDeepNotes(lesson, esc, md) {
    const raw = joinLines(lesson?.deep_notes_md);
    if (!raw.trim()) return "";
    const visuals = Array.isArray(lesson.visuals) ? lesson.visuals : [];
    const visualsMap = {};
    visuals.forEach((v) => {
      if (v && v.id) visualsMap[v.id] = v;
    });
    // Render any visual blocks not explicitly placed via [visual:id] right at the top
    const embeddedIds = new Set();
    raw.replace(/\[visual:([a-zA-Z0-9_-]+)\]/g, (_, vid) => {
      embeddedIds.add(vid);
      return "";
    });
    const heroVisuals = visuals.filter((v) => v && v.id && !embeddedIds.has(v.id));
    const heroHtml = heroVisuals.length && window.ForgeVisuals?.renderList
      ? `<div class="academy-hero-visuals">${window.ForgeVisuals.renderList(heroVisuals, esc, md)}</div>`
      : "";
    const rendered = window.ForgeMarkdown?.renderBlocks
      ? window.ForgeMarkdown.renderBlocks(lesson.deep_notes_md, { visualsMap, bare: true })
      : window.ForgeCoursesLab?.renderMarkdown
        ? window.ForgeCoursesLab.renderMarkdown(lesson.deep_notes_md, esc, md, visualsMap)
        : raw
            .split(/\n{2,}/)
            .map((p) => `<p>${md(p)}</p>`)
            .join("");
    const refHtml = lesson.ref_url
      ? `<div class="academy-ref-footer">${fi("link")} <span>原始一手专题参考：</span><a href="${esc(lesson.ref_url)}" target="_blank" rel="noopener noreferrer">${esc(lesson.ref_title || lesson.ref_url)} ↗</a></div>`
      : "";
    return `
      <section class="primer-section academy-deep-notes-box">
        ${heroHtml}
        <div class="academy-deep-notes-body oc-prose-inline md-body">${rendered}</div>
        ${refHtml}
      </section>`;
  }

  function renderCodeLab(lesson, checkedMap, esc, md) {
    const lab = lesson.code_lab;
    const codeText = joinLines(lab?.code);
    if (!lab || !codeText) return "";
    const outText = joinLines(lab.expected_output);
    const tasks = Array.isArray(lab.lab_tasks) ? lab.lab_tasks : [];
    const doneTasks = tasks.filter((_, i) => Boolean(checkedMap[`${lesson.id}:${i}`])).length;

    const tasksHtml = tasks
      .map((t, i) => {
        const checked = Boolean(checkedMap[`${lesson.id}:${i}`]);
        return `
          <button type="button" class="academy-task-item ${checked ? "is-checked" : ""}" data-check-lesson="${esc(lesson.id)}" data-check-idx="${i}" aria-pressed="${checked ? "true" : "false"}">
            <span class="academy-task-box" aria-hidden="true">${checked ? fi("checkCircle", "fi-ok") : "○"}</span>
            <span class="academy-task-text">${md(t)}</span>
          </button>`;
      })
      .join("");

    const troubleList = Array.isArray(lab.troubleshoot) ? lab.troubleshoot : [];
    const troubleHtml = troubleList.length
      ? `
        <div class="academy-trouble-box">
          <div class="academy-sub-head">${fi("wrench")} 新手常见翻车排错卡</div>
          <div class="academy-trouble-list">
            ${troubleList
              .map(
                (tr) => `
                <div class="academy-trouble-item">
                  <div class="academy-trouble-q">${fi("alert", "fi-err")} ${md(tr.issue || "")}</div>
                  <div class="academy-trouble-a">${fi("check", "fi-ok")} ${md(tr.fix || "")}</div>
                </div>`
              )
              .join("")}
          </div>
        </div>`
      : "";

    const outHtml = outText
      ? `
        <div class="academy-output-wrap">
          <div class="academy-sub-head">${fi("terminal")} 预期终端运行输出（跑出类似结果即成功）</div>
          <pre class="academy-output-pre"><code>${esc(outText)}</code></pre>
        </div>`
      : "";

    return `
      <section class="primer-section academy-lab-box">
        <div class="academy-lab-head">
          <div>
            <div class="primer-box-label">${fi("code")} 动手代码实验（复制即跑 · OpenAI 兼容协议）</div>
            <h3 class="primer-sec-title" style="margin:4px 0 0;">${esc(lab.title)}</h3>
          </div>
          <div class="academy-lab-actions">
            ${lab.filename ? `<span class="academy-file-pill">${fi("note")} ${esc(lab.filename)}</span>` : ""}
            <button type="button" class="btn btn-primary btn-xs academy-copy-code-btn" data-lesson-id="${esc(lesson.id)}">${fi("copy")} 一键复制代码</button>
            <button type="button" class="btn btn-ghost btn-xs academy-download-code-btn" data-lesson-id="${esc(lesson.id)}" title="下载单文件可运行 Python 脚本">${fi("exportIcon")} 下载 .py</button>
            <button type="button" class="btn btn-ghost btn-xs academy-colab-btn" data-lesson-id="${esc(lesson.id)}" title="自动复制代码并打开 Google Colab 云端免配置试跑">${fi("external")} Colab 试跑</button>
          </div>
        </div>
        <pre class="academy-code-pre"><code class="lang-${esc(lab.language || "python")}">${window.ForgeMarkdown?.highlightCode ? window.ForgeMarkdown.highlightCode(codeText, lab.language || "python") : esc(codeText)}</code></pre>
        ${outHtml}
        ${
          tasks.length
            ? `
          <div class="academy-tasks-wrap">
            <div class="academy-tasks-head">
              <span class="academy-sub-head" style="margin:0;">${fi("checkCircle", "fi-ok")} 本课动手微任务 & 验收清单</span>
              <span class="count-pill">${doneTasks}/${tasks.length} 已完成</span>
            </div>
            <div class="academy-task-list">${tasksHtml}</div>
          </div>`
            : ""
        }
        ${troubleHtml}
      </section>`;
  }

  function renderTutorCard(lesson, esc) {
    const promptText = String(lesson.ai_tutor_prompt || "").trim();
    if (!promptText) return "";
    return `
      <section class="primer-section academy-tutor-box">
        <div class="academy-tutor-head">
          <div>
            <div class="primer-box-label">${fi("ai")} AI 结对导师实战卡（零后端一对一带练）</div>
            <p class="stat-sub" style="margin:4px 0 0;">一键复制后直接粘贴到 Cursor / DeepSeek / Claude / ChatGPT，立刻获得苏格拉底式排错与大厂 Code Review。</p>
          </div>
          <button type="button" class="btn btn-primary btn-xs academy-copy-tutor-btn" data-lesson-id="${esc(lesson.id)}">${fi("copy")} 复制 AI 导师 Prompt</button>
        </div>
        <blockquote class="academy-tutor-quote">${esc(promptText)}</blockquote>
      </section>`;
  }

  function matchRelatedAssets(lesson, kb) {
    const src = lesson.source_url;
    const directQ = (kb.questions || []).filter((x) => x.source_url === src);
    const directP = (kb.prompts || []).filter((x) => x.source_url === src);
    const directK = (kb.pitfalls || []).filter((x) => x.source_url === src);
    if (directQ.length || directP.length || directK.length) {
      return { questions: directQ, prompts: directP, pitfalls: directK, mode: "direct" };
    }
    const levels = new Set(lesson.practice_levels || [lesson.level || "L1"]);
    const kws = (lesson.practice_keywords || []).map((k) => String(k).toLowerCase()).filter(Boolean);
    const topic = lesson.topic || "";
    const scoreItem = (item) => {
      let s = item.topic === topic ? 5 : 0;
      if (levels.has(item.level || item.difficulty || "")) s += 3;
      const hay = `${item.title || ""} ${(item.sub_tags || []).join(" ")} ${item.scenario || item.use_case || item.symptom || ""}`.toLowerCase();
      kws.forEach((kw) => {
        if (hay.includes(kw)) s += 2;
      });
      return s;
    };
    const pickTop = (arr, limit) =>
      (arr || [])
        .map((it) => ({ it, s: scoreItem(it) }))
        .filter((x) => x.s >= 4)
        .sort((a, b) => b.s - a.s)
        .slice(0, limit)
        .map((x) => x.it);

    return {
      questions: pickTop(kb.questions, 5),
      prompts: pickTop(kb.prompts, 4),
      pitfalls: pickTop(kb.pitfalls, 4),
      mode: "smart",
    };
  }

  function renderLinkedAssetCards(linked, activeAssetKind, esc) {
    const list = linked[activeAssetKind] || [];
    if (!list.length) return `<div class="empty-state" style="padding:20px;">本课该分类暂无匹配条目</div>`;
    return list
      .map((item) => {
        const preview =
          activeAssetKind === "questions" ? item.scenario : activeAssetKind === "prompts" ? item.use_case : item.symptom;
        const lvl = item.level || item.difficulty || "";
        const mockBtn =
          activeAssetKind === "questions"
            ? `<button type="button" class="btn btn-ghost btn-xs primer-mock-q-btn" data-qid="${esc(item.id)}">${fi("interview")} 模拟练这题</button>`
            : "";
        return `
          <div class="primer-asset-row" data-open-drawer-tab="${esc(activeAssetKind)}" data-open-drawer-id="${esc(item.id)}">
            <div class="primer-asset-main">
              <div class="primer-asset-title">${lvl ? `<span class="badge badge-${esc(lvl)}" style="margin-right:6px;">${esc(lvl)}</span>` : ""}${esc(item.title)}</div>
              <div class="primer-asset-preview">${esc((preview || "").slice(0, 95))}${(preview || "").length > 95 ? "..." : ""}</div>
            </div>
            <div class="primer-asset-actions">${mockBtn}<button type="button" class="btn btn-primary btn-xs">查看详解 →</button></div>
          </div>`;
      })
      .join("");
  }

  window.ForgeAcademyLab = {
    STAGES,
    TRACKS,
    joinLines,
    copyPlainText,
    downloadCodeFile,
    openColabScratchpad,
    renderLessonTypeTag,
    renderStageGroups,
    renderDeepNotes,
    renderCodeLab,
    renderTutorCard,
    matchRelatedAssets,
    renderLinkedAssetCards,
  };
})();
