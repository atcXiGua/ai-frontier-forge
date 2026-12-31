(() => {
  // Interview Report Renderer, Markdown Exporter, and Offline Print/PDF Engine.

  const fi = (n, c) => (window.ForgeIcons ? window.ForgeIcons.svg(n, c) : "");

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function formatDateTime(ts) {
    const d = new Date(Number(ts) || Date.now());
    if (Number.isNaN(d.getTime())) return "--";
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function formatFilenameStamp(ts) {
    const d = new Date(Number(ts) || Date.now());
    const safe = Number.isNaN(d.getTime()) ? new Date() : d;
    return `${safe.getFullYear()}${pad2(safe.getMonth() + 1)}${pad2(safe.getDate())}-${pad2(safe.getHours())}${pad2(safe.getMinutes())}`;
  }

  function getScoreClass(score) {
    if (score >= 80) return "mock-score-high";
    if (score >= 60) return "mock-score-mid";
    return "mock-score-low";
  }

  function defaultEscapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function defaultRenderInlineMarkdown(str) {
    if (window.ForgeMarkdown?.renderInline) {
      return window.ForgeMarkdown.renderInline(str);
    }
    return defaultEscapeHtml(str)
      .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  }

  function defaultRenderMarkdownBlocks(str, opts) {
    if (window.ForgeMarkdown?.renderBlocks) {
      return window.ForgeMarkdown.renderBlocks(str, { compact: true, ...(opts || {}) });
    }
    return `<p class="pre-line">${defaultRenderInlineMarkdown(str)}</p>`;
  }

  function triggerDownload(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  function buildReportMarkdown(question, attempt) {
    const TRACK_LABELS = window.ForgeInterviewAI.TRACK_LABELS;
    const modeLabel = attempt.mode === "ai" ? "AI 面试官打分与追问" : "采分点自评";
    const trackLabel = TRACK_LABELS[question.track] || question.track || "综合";
    const lines = [
      `# 模拟面试复盘报告：${question.title || question.id}`,
      "",
      `- **题目 ID**：\`${question.id || ""}\``,
      `- **专题 / 难度 / 赛道**：${question.topic || "-"} / ${question.difficulty || "-"} / ${trackLabel}`,
      `- **演练时间**：${formatDateTime(attempt.ts)}`,
      `- **评估模式**：${modeLabel}${attempt.mode === "ai" && attempt.model ? `（${attempt.model}）` : ""}`,
      `- **综合得分**：**${attempt.score ?? "--"} / 100**`,
    ];

    if (attempt.mode === "ai" && attempt.aiFeedback && attempt.aiFeedback.verdict) {
      lines.push(`- **一句话总评**：${attempt.aiFeedback.verdict}`);
    }

    lines.push(
      "",
      "## 1. 实战 / 面试场景",
      "",
      question.scenario || "（无场景描述）",
      "",
      "## 2. 候选人首轮作答",
      "",
      attempt.answer ? attempt.answer.trim() : "（空）",
      "",
      "## 3. 采分点评估与反馈",
      ""
    );

    if (attempt.mode === "ai" && attempt.aiFeedback) {
      const fb = attempt.aiFeedback;
      lines.push("### 命中采分点");
      if (fb.hit_points && fb.hit_points.length) {
        fb.hit_points.forEach((pt) => lines.push(`- [x] ${pt}`));
      } else {
        lines.push("- （无明确命中项）");
      }
      lines.push("", "### 遗漏 / 薄弱点");
      if (fb.missed_points && fb.missed_points.length) {
        fb.missed_points.forEach((pt) => lines.push(`- [ ] ${pt}`));
      } else {
        lines.push("- （核心要点基本覆盖）");
      }
      lines.push("", "### 面试官点评与改进建议", "", fb.feedback || "（无）");
    } else {
      const checkedSet = new Set(Array.isArray(attempt.checkedIndices) ? attempt.checkedIndices : []);
      const kps = Array.isArray(question.key_points) ? question.key_points : [];
      if (kps.length) {
        kps.forEach((pt, idx) => lines.push(`- [${checkedSet.has(idx) ? "x" : " "}] ${pt}`));
      } else {
        lines.push("- （本题无预设采分点）");
      }
    }

    if (Array.isArray(attempt.followUps) && attempt.followUps.length > 0) {
      lines.push("", "## 4. 面试官连环追问完整对话记录", "");
      attempt.followUps.forEach((msg, idx) => {
        const speaker = msg.role === "interviewer" ? "AI 面试官" : "候选人";
        lines.push(`### ${idx + 1}. ${speaker}`, "", msg.text || "", "");
      });
    }

    lines.push("## 5. 参考高分回答与原文溯源", "");
    if (question.reference_answer) lines.push(question.reference_answer, "");
    if (question.common_mistakes) lines.push("### 常见踩坑答法", "", question.common_mistakes, "");
    if (question.source_url) {
      lines.push(`**原文来源**：[${question.source_title || question.source_url}](${question.source_url})`);
    }
    lines.push(
      "",
      "---",
      "> 由 **AI Frontier Forge** 模拟面试室生成 · 免费在线刷题与前沿周报：https://atcxigua.github.io/ai-frontier-forge/"
    );

    return lines.join("\n");
  }

  function exportReportMarkdown(question, attempt, showToast) {
    if (!question || !attempt) return;
    const safeQid = String(question.id || "question").replace(/[^a-zA-Z0-9_-]/g, "_");
    const stamp = formatFilenameStamp(attempt.ts);
    const filename = `ai-forge-report-${safeQid}-${stamp}.md`;
    const content = "\uFEFF" + buildReportMarkdown(question, attempt);
    triggerDownload(filename, content, "text/markdown;charset=utf-8");
    window.ForgeAnalytics?.track?.("report_exported", { format: "md", qid: question.id });
    showToast?.(`已导出 Markdown 报告：${filename}`);
  }

  function buildPrintReportHtml(question, attempt) {
    const TRACK_LABELS = window.ForgeInterviewAI.TRACK_LABELS;
    const modeLabel = attempt.mode === "ai" ? "AI 面试官打分与追问" : "采分点自评";
    const trackLabel = TRACK_LABELS[question.track] || question.track || "综合";
    const score = Number.isFinite(Number(attempt.score)) ? Number(attempt.score) : 0;
    const scoreColor = score >= 80 ? "#047857" : score >= 60 ? "#b45309" : "#b91c1c";
    const scoreBg = score >= 80 ? "#ecfdf5" : score >= 60 ? "#fffbeb" : "#fef2f2";

    let evalSectionHtml = "";
    if (attempt.mode === "ai" && attempt.aiFeedback) {
      const fb = attempt.aiFeedback;
      const hitHtml =
        fb.hit_points && fb.hit_points.length
          ? `<ul>${fb.hit_points.map((x) => `<li>${defaultRenderInlineMarkdown(x)}</li>`).join("")}</ul>`
          : `<p class="muted">暂无明显命中要点</p>`;
      const missHtml =
        fb.missed_points && fb.missed_points.length
          ? `<ul>${fb.missed_points.map((x) => `<li>${defaultRenderInlineMarkdown(x)}</li>`).join("")}</ul>`
          : `<p class="muted">核心采分点基本覆盖</p>`;
      evalSectionHtml = `
        <div class="section">
          <h2>3. AI 面试官评分与反馈</h2>
          ${fb.verdict ? `<p class="verdict">总评：${defaultEscapeHtml(fb.verdict)}</p>` : ""}
          <div class="grid-2">
            <div class="box box-hit"><h3>命中采分点</h3>${hitHtml}</div>
            <div class="box box-miss"><h3>遗漏 / 薄弱点</h3>${missHtml}</div>
          </div>
          <div class="box" style="margin-top: 10px;">
            <h3>改进建议</h3>
            ${defaultRenderMarkdownBlocks(fb.feedback || "", { copyableCode: false })}
          </div>
        </div>`;
    } else {
      const checkedSet = new Set(Array.isArray(attempt.checkedIndices) ? attempt.checkedIndices : []);
      const kps = Array.isArray(question.key_points) ? question.key_points : [];
      const items = kps
        .map(
          (pt, idx) =>
            `<li class="${checkedSet.has(idx) ? "kp-hit" : "kp-miss"}">${checkedSet.has(idx) ? "[命中]" : "[未命中]"} ${defaultRenderInlineMarkdown(pt)}</li>`
        )
        .join("");
      evalSectionHtml = `
        <div class="section">
          <h2>3. 采分点自评清单</h2>
          <ul class="kp-list">${items || "<li>无预设采分点</li>"}</ul>
        </div>`;
    }

    const followUps = Array.isArray(attempt.followUps) ? attempt.followUps : [];
    const transcriptHtml = followUps.length
      ? `<div class="section">
          <h2>4. 面试官连环追问完整对话记录</h2>
          ${followUps
            .map((m) => {
              const isAi = m.role === "interviewer";
              return `<div class="msg ${isAi ? "msg-ai" : "msg-user"}">
                  <div class="msg-role">${isAi ? "AI 面试官" : "候选人"}</div>
                  ${defaultRenderMarkdownBlocks(m.text || "", { copyableCode: false })}
                </div>`;
            })
            .join("")}
        </div>`
      : "";

    const refHtml = `
      <div class="section">
        <h2>${followUps.length ? "5" : "4"}. 参考高分回答与原文溯源</h2>
        <div class="box">${defaultRenderMarkdownBlocks(question.reference_answer || "（无）", { copyableCode: false })}</div>
        ${question.common_mistakes ? `<div class="box" style="margin-top: 8px;"><h3>常见踩坑答法</h3>${defaultRenderMarkdownBlocks(question.common_mistakes, { copyableCode: false })}</div>` : ""}
        ${question.source_url ? `<p class="muted" style="margin-top: 8px;">原文来源：${defaultEscapeHtml(question.source_title || "")}（${defaultEscapeHtml(question.source_url)}）</p>` : ""}
      </div>`;

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>模拟面试复盘报告 - ${defaultEscapeHtml(question.title || question.id)}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 28px 32px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; color: #0f172a; background: #ffffff; line-height: 1.65; font-size: 13.5px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; border-bottom: 2px solid #e2e8f0; padding-bottom: 14px; margin-bottom: 18px; }
    h1 { margin: 0 0 6px; font-size: 20px; line-height: 1.35; }
    h2 { margin: 0 0 8px; font-size: 15px; color: #1e293b; border-left: 3px solid #4f46e5; padding-left: 8px; }
    h3 { margin: 0 0 6px; font-size: 13px; color: #334155; }
    .meta { font-size: 12px; color: #475569; }
    .score-pill { padding: 8px 16px; border-radius: 10px; background: ${scoreBg}; color: ${scoreColor}; border: 1px solid ${scoreColor}44; text-align: center; flex-shrink: 0; }
    .score-pill strong { display: block; font-size: 24px; line-height: 1.1; }
    .score-pill span { font-size: 11px; }
    .section { margin-bottom: 18px; }
    .box { padding: 12px 14px; border: 1px solid #e2e8f0; border-radius: 8px; background: #f8fafc; page-break-inside: avoid; }
    .box-hit { background: #f0fdf4; border-color: #bbf7d0; }
    .box-miss { background: #fffbeb; border-color: #fde68a; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .verdict { font-weight: 700; margin: 0 0 10px; color: #1e293b; }
    .pre-line { white-space: pre-line; margin: 0; }
    .muted { color: #64748b; font-size: 12px; }
    ul, ol { margin: 6px 0; padding-left: 20px; }
    li { margin-bottom: 4px; }
    .md-body > :first-child { margin-top: 0; }
    .md-body > :last-child { margin-bottom: 0; }
    .md-p { margin: 0 0 8px; }
    .md-quote { margin: 8px 0; padding: 8px 12px; border-left: 3px solid #6366f1; background: #f1f5f9; border-radius: 4px; }
    .md-code-block { margin: 8px 0; border: 1px solid #cbd5e1; border-radius: 6px; overflow: hidden; background: #f8fafc; }
    .md-code-head { padding: 3px 10px; font-size: 10.5px; font-weight: 700; color: #64748b; background: #e2e8f0; text-transform: uppercase; }
    .md-code-pre { margin: 0; padding: 8px 10px; font-size: 11.5px; overflow-x: auto; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; white-space: pre-wrap; }
    .md-table { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: 12px; }
    .md-table th, .md-table td { border: 1px solid #cbd5e1; padding: 5px 8px; text-align: left; }
    .md-table th { background: #f1f5f9; font-weight: 700; }
    .md-math { font-family: Georgia, "Times New Roman", serif; font-style: italic; }
    .kp-list { list-style: none; padding-left: 0; }
    .kp-hit { color: #065f46; }
    .kp-miss { color: #475569; }
    .msg { padding: 10px 12px; border-radius: 8px; margin-bottom: 8px; border: 1px solid #e2e8f0; page-break-inside: avoid; }
    .msg-ai { background: #eef2ff; border-color: #c7d2fe; }
    .msg-user { background: #f8fafc; border-color: #cbd5e1; }
    .msg-role { font-size: 11.5px; font-weight: 700; color: #334155; margin-bottom: 4px; }
    code.inline-code { background: #e2e8f0; padding: 1px 4px; border-radius: 4px; font-size: 12px; }
    .footer { margin-top: 22px; padding-top: 10px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; }
    @media print { body { padding: 0; } @page { margin: 14mm; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>${defaultEscapeHtml(question.title || question.id)}</h1>
      <div class="meta">
        ID: ${defaultEscapeHtml(question.id || "")} · 专题: ${defaultEscapeHtml(question.topic || "-")} · 难度: ${defaultEscapeHtml(question.difficulty || "-")} · 赛道: ${defaultEscapeHtml(trackLabel)}<br/>
        演练时间: ${defaultEscapeHtml(formatDateTime(attempt.ts))} · 模式: ${defaultEscapeHtml(modeLabel)}
      </div>
    </div>
    <div class="score-pill"><strong>${score}</strong><span>综合得分 / 100</span></div>
  </div>
  <div class="section"><h2>1. 实战 / 面试场景</h2><div class="box">${defaultRenderMarkdownBlocks(question.scenario || "（无）", { copyableCode: false })}</div></div>
  <div class="section"><h2>2. 候选人首轮作答</h2><div class="box"><p class="pre-line">${defaultEscapeHtml(attempt.answer || "（空）")}</p></div></div>
  ${evalSectionHtml}${transcriptHtml}${refHtml}
  <div class="footer">
    <span>由 AI Frontier Forge 模拟面试室生成 · 免费在线刷题与前沿周报：https://atcxigua.github.io/ai-frontier-forge/</span>
    <span>导出时间：${defaultEscapeHtml(formatDateTime(Date.now()))}</span>
  </div>
</body>
</html>`;
  }

  function printReportPdf(question, attempt, showToast) {
    if (!question || !attempt) return;
    window.ForgeAnalytics?.track?.("report_exported", { format: "pdf", qid: question.id });
    document.getElementById("forgePrintFrame")?.remove();

    const iframe = document.createElement("iframe");
    iframe.id = "forgePrintFrame";
    Object.assign(iframe.style, { position: "fixed", right: "0", bottom: "0", width: "0", height: "0", border: "0", visibility: "hidden" });
    document.body.appendChild(iframe);

    try {
      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!doc) throw new Error("Print iframe unavailable");
      doc.open();
      doc.write(buildPrintReportHtml(question, attempt));
      doc.close();
      showToast?.("已打开打印 / 另存 PDF 预览");
      setTimeout(() => {
        try {
          iframe.contentWindow.focus();
          iframe.contentWindow.print();
        } catch {
          showToast?.("调用浏览器打印失败，请尝试导出 Markdown");
        }
      }, 150);
    } catch {
      iframe.remove();
      showToast?.("打印预览初始化失败，请改用导出 Markdown");
    }
  }

  function renderAttemptReportBodyHtml(question, attempt, esc, md) {
    const score = Number.isFinite(Number(attempt.score)) ? Number(attempt.score) : 0;
    const scoreCls = getScoreClass(score);
    const modeLabel = attempt.mode === "ai" ? "AI 面试官评分" : "采分点自评";

    let evalHtml = "";
    if (attempt.mode === "ai" && attempt.aiFeedback) {
      const fb = attempt.aiFeedback;
      const hitItems =
        fb.hit_points && fb.hit_points.length
          ? fb.hit_points.map((x) => `<li>${md(x)}</li>`).join("")
          : `<li>暂未明确命中核心采分点，建议补充架构细节与量化指标。</li>`;
      const missItems =
        fb.missed_points && fb.missed_points.length
          ? fb.missed_points.map((x) => `<li>${md(x)}</li>`).join("")
          : fb.hit_points && fb.hit_points.length
            ? `<li>核心采分点基本覆盖，表现扎实！</li>`
            : `<li>请直接查看下方完整面试官点评。</li>`;

      evalHtml = `
        <div class="mock-ai-box">
          <div class="mock-ai-header">
            <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
              <span class="mock-score-num ${scoreCls}">${score} 分</span>
              <span class="mock-ai-verdict">${esc(fb.verdict || "AI 评估完成")}</span>
            </div>
            <span class="badge badge-neutral">${esc(modeLabel)}</span>
          </div>
          <div class="mock-ai-lists">
            <div class="mock-ai-hit">
              <div class="section-heading">${fi("checkCircle", "fi-ok")} 命中采分点</div>
              <ul class="bullet-list">${hitItems}</ul>
            </div>
            <div class="mock-ai-miss">
              <div class="section-heading">${fi("alert", "fi-warn")} 遗漏 / 薄弱点</div>
              <ul class="bullet-list">${missItems}</ul>
            </div>
          </div>
          <div class="section-block">
            <div class="section-heading">${fi("bulb")} 面试官点评与改进建议</div>
            ${defaultRenderMarkdownBlocks(fb.feedback || "")}
          </div>
        </div>`;
    } else {
      const checkedSet = new Set(Array.isArray(attempt.checkedIndices) ? attempt.checkedIndices : []);
      const keyPoints = Array.isArray(question.key_points) ? question.key_points : [];
      const rubricRows = keyPoints.length
        ? keyPoints
            .map((pt, idx) => {
              const hit = checkedSet.has(idx);
              return `<div class="mock-rubric-item ${hit ? "is-checked" : ""}"><span>${hit ? fi("checkCircle", "fi-ok") : "○"}</span><span>${md(pt)}</span></div>`;
            })
            .join("")
        : `<div class="stat-sub">本题暂无预设采分点。</div>`;

      evalHtml = `
        <div class="mock-score-banner" style="margin-top: 10px;">
          <div>
            <span class="stat-sub">自评得分：</span>
            <span class="mock-score-num ${scoreCls}">${score}</span>
            <span class="stat-sub">/ 100（命中 ${checkedSet.size}/${keyPoints.length}）</span>
          </div>
          <span class="badge badge-neutral">${esc(modeLabel)}</span>
        </div>
        <div class="section-block">
          <div class="section-heading">采分点勾选明细</div>
          <div class="mock-rubric-list">${rubricRows}</div>
        </div>`;
    }

    const followUps = Array.isArray(attempt.followUps) ? attempt.followUps : [];
    const transcriptHtml = followUps.length
      ? `<div class="mock-followup-thread" style="margin-top: 12px;">
          <div class="section-heading">${fi("message")} 面试官连环追问完整记录（共 ${followUps.length} 条）</div>
          ${followUps
            .map((msg) => {
              const isInterviewer = msg.role === "interviewer";
              return `<div class="mock-followup-msg ${isInterviewer ? "role-interviewer" : "role-candidate"}">
                  <div class="section-heading" style="margin-bottom: 4px;">${isInterviewer ? `${fi("ai")} AI 面试官` : `${fi("user")} 你的回应`}</div>
                  ${defaultRenderMarkdownBlocks(msg.text || "")}
                </div>`;
            })
            .join("")}
        </div>`
      : "";

    return `
      <div class="section-block" style="margin-top: 10px;">
        <div class="section-heading">你的首轮作答</div>
        <div class="mock-user-answer-box">${esc(attempt.answer || "（空）")}</div>
      </div>
      ${evalHtml}
      ${transcriptHtml}`;
  }

  window.ForgeInterviewExport = {
    pad2,
    formatDateTime,
    formatFilenameStamp,
    getScoreClass,
    defaultEscapeHtml,
    defaultRenderInlineMarkdown,
    triggerDownload,
    buildReportMarkdown,
    exportReportMarkdown,
    buildPrintReportHtml,
    printReportPdf,
    renderAttemptReportBodyHtml,
  };
})();
