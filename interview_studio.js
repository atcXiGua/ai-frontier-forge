(() => {
  // Two-column Immersive Interview Studio Renderer & Event Controller.

  const MAX_FOLLOWUP_ROUNDS = 2;
  const fi = (n, c) => (window.ForgeIcons ? window.ForgeIcons.svg(n, c) : "");

  function renderStudioShellHtml() {
    return `
      <div id="interviewStudioModal" class="modal-backdrop studio-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="studioModalTitle">
        <div class="modal-dialog studio-dialog">
          <div class="studio-header"></div>
          <div class="studio-body">
            <section class="studio-left"></section>
            <section class="studio-right"></section>
          </div>
        </div>
      </div>`;
  }

  function renderStudioHeaderHtml(ctx, question) {
    const { TRACK_LABELS } = window.ForgeInterviewAI;
    const summary = ctx.getQuestionSummary(question.id);
    const byok = ctx.isByokConfigured();
    const cfg = ctx.getConfig();
    const trackLabel = TRACK_LABELS[question.track] || question.track || "";
    const scorePill =
      summary.attemptsCount > 0
        ? `<span class="badge badge-score">最高 ${summary.bestScore ?? "--"} 分 · ${summary.attemptsCount} 次</span>`
        : "";

    return `
      <div class="studio-header-main">
        <h2 id="studioModalTitle" style="margin: 0; font-size: 1.05rem; line-height: 1.35;">${fi("interview")} ${ctx.esc(question.title)}</h2>
        <div class="badges" style="margin-top: 5px;">
          <span class="badge">${ctx.esc(question.topic || "")}</span>
          ${question.difficulty ? `<span class="badge badge-neutral">${ctx.esc(question.difficulty)}</span>` : ""}
          ${trackLabel ? `<span class="badge badge-neutral">${ctx.esc(trackLabel)}</span>` : ""}
          ${scorePill}
        </div>
      </div>
      <div class="studio-header-actions">
        <button type="button" class="mock-mode-pill ${byok ? "is-byok" : ""} studio-config-btn" title="配置 AI 面试官（可选 BYOK）">
          ${byok ? `${fi("ai")} ${ctx.esc(cfg.model)}` : `${fi("note")} 免 Key 模式 · 配置 AI`}
        </button>
        <button type="button" class="btn btn-ghost btn-xs studio-open-global-archive-btn" title="查看全部题目归档">${fi("archive")} 全部档案</button>
        <button type="button" class="btn btn-ghost btn-xs studio-close-btn" aria-label="关闭演练室">${fi("close")} 关闭</button>
      </div>`;
  }

  function renderStudioLeftHtml(ctx, question) {
    const qid = question.id;
    const rec = ctx.ensureRecord(qid);
    const ps = ctx.ensurePanelState(qid);
    const rem = ctx.getRemainingSec(qid);
    const t = ctx.ensureTimer(qid);

    const timerCls = ["mock-timer-display", rem <= 0 ? "is-expired" : rem <= 30 ? "is-warning" : ""].filter(Boolean).join(" ");
    const timerBtnText = t.running
      ? `${fi("pause")} 暂停计时`
      : rem <= 0
        ? "▶ 重新计时"
        : rem < ctx.DEFAULT_TIMER_SEC
          ? `${fi("play")} 继续计时`
          : `${fi("play")} 开始 3 分钟计时`;

    const mdBlock = (val) => (ctx.mdBlocks ? ctx.mdBlocks(val) : `<p class="section-text">${ctx.md(val)}</p>`);

    const bodyHtml =
      ctx.studioState.leftTab === "reference"
        ? `
          <div class="section-block" style="margin-top: 0;"><div class="section-heading">参考高分回答</div>${mdBlock(question.reference_answer || "（无）")}</div>
          <div class="section-block"><div class="section-heading">核心采分点</div><ul class="bullet-list">${(question.key_points || []).map((pt) => `<li>${ctx.md(pt)}</li>`).join("")}</ul></div>
          <div class="section-block"><div class="section-heading">面试官 / 客户连环追问</div><ul class="bullet-list">${(question.follow_up_questions || []).map((fq) => `<li>${ctx.md(fq)}</li>`).join("")}</ul></div>
          <div class="section-block"><div class="section-heading">常见踩坑答法</div>${mdBlock(question.common_mistakes || "（无）")}</div>
          ${question.source_url ? `<div class="evidence-box">${question.evidence_quote ? `<strong>原文溯源：</strong>${ctx.md(question.evidence_quote)}<br/>` : ""}来源：${window.ForgePrimer ? window.ForgePrimer.renderSourceLink(question) : `<a href="${ctx.esc(question.source_url)}" target="_blank" rel="noopener noreferrer">${ctx.esc(question.source_title || question.source_url)} ↗</a>`}</div>` : ""}`
        : `
          <div class="studio-scenario"><div class="section-heading">实战 / 面试场景</div>${mdBlock(question.scenario || "")}</div>
          <div class="mock-timer-bar">
            <div style="display: flex; align-items: center; gap: 10px;"><span class="stat-sub">${fi("timer")} 3 分钟计时</span><span class="${timerCls}">${ctx.formatTime(rem)}</span></div>
            <div class="mock-timer-actions">
              <button type="button" class="btn btn-ghost btn-xs mock-timer-toggle-btn">${timerBtnText}</button>
              <button type="button" class="btn btn-ghost btn-xs mock-timer-reset-btn">↺ 重置</button>
            </div>
          </div>
          <textarea class="mock-textarea mock-answer-input" rows="9" placeholder="请像真实面试一样结构化作答：结论先行 -> 核心架构与权衡 -> 量化指标与容错兜底（草稿实时本地保存）...">${ctx.esc(rec.draft)}</textarea>
          <div class="mock-editor-meta">
            <span class="mock-char-count">已输入 ${rec.draft.length} 字</span>
            <span class="mock-draft-status">${rec.draft ? "草稿已自动保存" : "免 Key 自评 / 可选 BYOK 直连"}</span>
          </div>
          <div class="mock-actions-row">
            <button type="button" class="btn btn-primary btn-sm mock-self-eval-btn">${fi("note")} 提交并对照采分点自评</button>
            <button type="button" class="btn btn-sm mock-ai-grade-btn" ${ps.aiLoading ? "disabled" : ""}>${ps.aiLoading ? `${fi("timer")} AI 批改中...` : `${fi("ai")} AI 面试官打分并追问`}</button>
            <button type="button" class="btn btn-ghost btn-sm mock-copy-prompt-btn">${fi("copy")} 复制批改 Prompt</button>
          </div>`;

    return `
      <div class="studio-tabs">
        <button type="button" class="studio-tab-btn studio-left-tab ${ctx.studioState.leftTab === "answer" ? "active" : ""}" data-left-tab="answer">${fi("note")} 题目与作答</button>
        <button type="button" class="studio-tab-btn studio-left-tab ${ctx.studioState.leftTab === "reference" ? "active" : ""}" data-left-tab="reference">${fi("eye")} 参考高分解析</button>
      </div>
      <div class="studio-pane-scroll">${bodyHtml}</div>`;
  }

  function renderQuestionArchiveTabHtml(ctx, question, rec) {
    const Exp = window.ForgeInterviewExport;
    const attempts = rec.attempts || [];
    if (!attempts.length) {
      return `<div class="studio-empty-guide"><div style="margin-bottom: 8px;">${fi("archive", "fi-xl")}</div><p class="stat-sub" style="margin: 0;">本题暂无归档记录。完成一次「采分点自评」或「AI 面试官打分」后将自动归档到这里。</p></div>`;
    }
    if (ctx.studioState.selectedArchiveIdx === null || ctx.studioState.selectedArchiveIdx < 0 || ctx.studioState.selectedArchiveIdx >= attempts.length) {
      ctx.studioState.selectedArchiveIdx = attempts.length - 1;
    }

    const itemsHtml = attempts
      .map((a, idx) => ({ a, idx }))
      .reverse()
      .map(({ a, idx }) => {
        const active = idx === ctx.studioState.selectedArchiveIdx;
        const modeBadge = a.mode === "ai" ? "AI" : "自评";
        const qaCount = Array.isArray(a.followUps) ? a.followUps.length : 0;
        const scoreCls = Exp.getScoreClass(Number(a.score) || 0);
        return `
          <button type="button" class="archive-item ${active ? "active" : ""}" data-q-archive-idx="${idx}">
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; width: 100%;">
              <span><strong>${modeBadge}</strong> · ${ctx.esc(Exp.formatDateTime(a.ts))}</span>
              <span class="mock-score-num ${scoreCls}" style="font-size: 0.95rem;">${a.score ?? "--"} 分</span>
            </div>
            <div class="stat-sub" style="text-align: left; margin-top: 3px;">${qaCount ? `含 ${qaCount} 条连环追问对话` : "首轮作答与评分记录"}</div>
          </button>`;
      })
      .join("");

    const selectedAttempt = attempts[ctx.studioState.selectedArchiveIdx];
    return `
      <div class="archive-list" style="max-height: 190px; margin-bottom: 12px;">${itemsHtml}</div>
      <div class="archive-detail" style="padding: 12px; border: 1px solid var(--border); border-radius: 10px;">
        <div class="studio-report-actions" style="margin-bottom: 8px;">
          <button type="button" class="btn btn-ghost btn-xs studio-export-md-btn" data-attempt-idx="${ctx.studioState.selectedArchiveIdx}">${fi("exportIcon")} 导出 Markdown (.md)</button>
          <button type="button" class="btn btn-ghost btn-xs studio-print-pdf-btn" data-attempt-idx="${ctx.studioState.selectedArchiveIdx}">${fi("print")} 打印 / 另存 PDF</button>
          <button type="button" class="btn btn-ghost btn-xs studio-delete-attempt-btn" data-attempt-idx="${ctx.studioState.selectedArchiveIdx}" style="margin-left: auto; color: var(--red);">${fi("trash")} 删除此记录</button>
        </div>
        ${Exp.renderAttemptReportBodyHtml(question, selectedAttempt, ctx.esc, ctx.md)}
      </div>`;
  }

  function renderStudioRightHtml(ctx, question) {
    const Exp = window.ForgeInterviewExport;
    const qid = question.id;
    const rec = ctx.ensureRecord(qid);
    const ps = ctx.ensurePanelState(qid);
    const attemptsCount = rec.attempts.length;
    const cfg = ctx.getConfig();

    const tabsHtml = `
      <div class="studio-tabs">
        <button type="button" class="studio-tab-btn studio-right-tab ${ctx.studioState.rightTab === "live" ? "active" : ""}" data-right-tab="live">${fi("message")} 评分与追问对话</button>
        <button type="button" class="studio-tab-btn studio-right-tab ${ctx.studioState.rightTab === "archive" ? "active" : ""}" data-right-tab="archive">${fi("archive")} 本题归档 (${attemptsCount})</button>
      </div>`;

    if (ctx.studioState.rightTab === "archive") {
      return `${tabsHtml}<div class="studio-pane-scroll">${renderQuestionArchiveTabHtml(ctx, question, rec)}</div>`;
    }

    const scrollParts = [];
    if (!ps.selfEvalOpen && !ps.aiLoading && !ps.aiError && !ps.aiSession) {
      scrollParts.push(`
        <div class="studio-empty-guide">
          <div style="margin-bottom: 10px;">${fi("target", "fi-xl")}</div>
          <h3 style="margin: 0 0 8px; font-size: 0.98rem;">沉浸式双栏模拟演练室已就绪</h3>
          <p class="stat-sub" style="margin: 0 0 12px; line-height: 1.6;">在左侧写下你的面试回答（可开启 3 分钟计时），然后选择任一评估方式：</p>
          <ul class="bullet-list" style="text-align: left; font-size: 0.84rem; color: var(--text-muted);">
            <li><strong>免 Key 采分点自评</strong>：右侧即刻对照核心采分点勾选打分并归档。</li>
            <li><strong>AI 面试官打分并追问</strong>：支持 2 轮连环深度追问，底部固定回复栏免滚屏，全程自动归档。</li>
            <li><strong>复制批改 Prompt</strong>：一键复制含采分点与答案的严苛面试官提示词。</li>
          </ul>
          ${attemptsCount > 0 ? `<button type="button" class="btn btn-ghost btn-sm studio-jump-archive-btn" style="margin-top: 12px;">${fi("archive")} 查看本题 ${attemptsCount} 条历史归档</button>` : ""}
        </div>`);
    }

    if (ps.selfEvalOpen) {
      const keyPoints = Array.isArray(question.key_points) ? question.key_points : [];
      const checkedCount = Array.from(ps.checkedIndices).filter((i) => i >= 0 && i < keyPoints.length).length;
      const score = keyPoints.length ? Math.round((checkedCount / keyPoints.length) * 100) : 0;
      const rubricHtml = keyPoints.length
        ? keyPoints
            .map((pt, idx) => {
              const isChecked = ps.checkedIndices.has(idx);
              return `<label class="mock-rubric-item ${isChecked ? "is-checked" : ""}" data-rubric-idx="${idx}"><input type="checkbox" class="mock-rubric-check" data-rubric-idx="${idx}" ${isChecked ? "checked" : ""} /><span>${ctx.md(pt)}</span></label>`;
            })
            .join("")
        : `<div class="stat-sub">本题暂无预设采分点，可切到左侧「参考高分解析」对照复盘。</div>`;

      const savedSelfAttempt = ps.selfEvalSaved && ps.lastSavedSelfAttemptIdx !== null && rec.attempts[ps.lastSavedSelfAttemptIdx] ? rec.attempts[ps.lastSavedSelfAttemptIdx] : null;
      scrollParts.push(`
        <div class="mock-eval-col" style="margin-bottom: 12px;">
          <div class="section-heading">核心采分点自评（勾选已答中要点）</div>
          <div class="mock-rubric-list">${rubricHtml}</div>
          <div class="mock-score-banner">
            <div><span class="stat-sub">自评得分：</span><span class="mock-score-num ${Exp.getScoreClass(score)}">${score}</span><span class="stat-sub">/ 100（命中 ${checkedCount}/${keyPoints.length}）</span></div>
            <button type="button" class="btn btn-primary btn-sm mock-save-self-btn" ${ps.selfEvalSaved ? "disabled" : ""}>${ps.selfEvalSaved ? `${fi("checkCircle", "fi-ok")} 已归档本次自评` : `${fi("save")} 保存本次自评得分`}</button>
          </div>
          ${savedSelfAttempt ? `<div class="studio-report-actions" style="margin-top: 10px;"><button type="button" class="btn btn-ghost btn-xs studio-export-md-btn" data-attempt-idx="${ps.lastSavedSelfAttemptIdx}">${fi("exportIcon")} 导出 Markdown (.md)</button><button type="button" class="btn btn-ghost btn-xs studio-print-pdf-btn" data-attempt-idx="${ps.lastSavedSelfAttemptIdx}">${fi("print")} 打印 / 另存 PDF</button></div>` : ""}
        </div>`);
    }

    if (ps.aiLoading) {
      scrollParts.push(`<div class="mock-loading">${fi("ai")} AI 面试官正在对照采分点严格批改并生成追问，请稍候...</div>`);
    }
    if (ps.aiError) {
      scrollParts.push(`<div class="mock-error-box"><div><strong>${fi("alert", "fi-err")} AI 批改失败：</strong>${ctx.esc(ps.aiError)}</div><div style="margin-top: 8px; display: flex; gap: 8px; flex-wrap: wrap;"><button type="button" class="btn btn-ghost btn-xs mock-open-settings-inline-btn">${fi("wrench")} 检查 AI 配置</button></div></div>`);
    }

    let stickyReplyBarHtml = "";
    if (ps.aiSession && ps.aiSession.feedback) {
      const session = ps.aiSession;
      const fb = session.feedback;
      const mdBlockRight = (val) => (ctx.mdBlocks ? ctx.mdBlocks(val) : `<div class="section-text">${ctx.md(val)}</div>`);
      const hitItems = fb.hit_points.length ? fb.hit_points.map((x) => `<li>${ctx.md(x)}</li>`).join("") : `<li>暂未明确命中核心采分点，建议补充架构细节与量化指标。</li>`;
      const missItems = fb.missed_points.length ? fb.missed_points.map((x) => `<li>${ctx.md(x)}</li>`).join("") : fb.hit_points.length ? `<li>核心采分点基本覆盖，表现扎实！</li>` : `<li>请直接查看下方完整面试官点评。</li>`;
      const msgsHtml = (session.followUps || [])
        .map((msg) => {
          const isInterviewer = msg.role === "interviewer";
          return `<div class="mock-followup-msg ${isInterviewer ? "role-interviewer" : "role-candidate"}"><div class="section-heading" style="margin-bottom: 4px;">${isInterviewer ? `${fi("ai")} AI 面试官` : `${fi("user")} 你的回应`}</div>${mdBlockRight(msg.text)}</div>`;
        })
        .join("");

      scrollParts.push(`
        <div class="mock-ai-box" style="margin-top: 0;">
          <div class="mock-ai-header">
            <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;"><span class="mock-score-num ${Exp.getScoreClass(fb.score)}">${fb.score} 分</span><span class="mock-ai-verdict">${ctx.esc(fb.verdict)}</span></div>
            <span class="badge badge-neutral">${fi("ai")} ${ctx.esc(cfg.model || "AI 面试官")}</span>
          </div>
          <div class="studio-report-actions" style="margin-bottom: 10px;">
            <button type="button" class="btn btn-ghost btn-xs studio-export-md-btn" data-attempt-idx="${session.attemptIndex}">${fi("exportIcon")} 导出 Markdown (.md)</button>
            <button type="button" class="btn btn-ghost btn-xs studio-print-pdf-btn" data-attempt-idx="${session.attemptIndex}">${fi("print")} 打印 / 另存 PDF</button>
            <span class="stat-sub" style="margin-left: auto;">${fi("checkCircle", "fi-ok")} 已自动归档到本地</span>
          </div>
          <div class="mock-ai-lists">
            <div class="mock-ai-hit"><div class="section-heading">${fi("checkCircle", "fi-ok")} 命中采分点</div><ul class="bullet-list">${hitItems}</ul></div>
            <div class="mock-ai-miss"><div class="section-heading">${fi("alert", "fi-warn")} 遗漏 / 薄弱点</div><ul class="bullet-list">${missItems}</ul></div>
          </div>
          <div class="section-block"><div class="section-heading">${fi("bulb")} 面试官点评与改进建议</div>${mdBlockRight(fb.feedback)}</div>
          <div class="mock-followup-thread">
            <div class="section-heading">${fi("message")} 面试官连环追问（最多 ${MAX_FOLLOWUP_ROUNDS} 轮）</div>
            ${msgsHtml}
            ${session.followUpLoading ? `<div class="mock-loading">${fi("ai")} 面试官正在评估你的追问回答...</div>` : ""}
            ${session.followUpError ? `<div class="mock-error-box">${fi("alert", "fi-err")} ${ctx.esc(session.followUpError)}</div>` : ""}
            ${session.finished ? `<div class="stat-sub" style="margin-top: 6px;">${fi("checkCircle", "fi-ok")} 已完成全部 ${MAX_FOLLOWUP_ROUNDS} 轮深度追问，完整记录已归档，可随时导出 Markdown 或打印 PDF。</div>` : ""}
          </div>
        </div>`);

      if (!session.finished) {
        const nextRoundNum = Math.min(session.completedRounds + 1, MAX_FOLLOWUP_ROUNDS);
        stickyReplyBarHtml = `
          <div class="studio-reply-bar">
            <form class="mock-followup-form">
              <textarea class="mock-textarea mock-followup-input" rows="2" placeholder="在此回应面试官第 ${nextRoundNum}/${MAX_FOLLOWUP_ROUNDS} 轮追问（Ctrl+Enter 快捷发送）..." ${session.followUpLoading ? "disabled" : ""}>${ctx.esc(session.followUpDraft || "")}</textarea>
              <button type="submit" class="btn btn-primary btn-sm mock-followup-submit-btn" ${session.followUpLoading ? "disabled" : ""}>${nextRoundNum >= MAX_FOLLOWUP_ROUNDS ? `${fi("exportIcon")} 发送终轮回答` : `${fi("exportIcon")} 发送（第 ${nextRoundNum}/${MAX_FOLLOWUP_ROUNDS} 轮）`}</button>
            </form>
          </div>`;
      }
    }

    return `${tabsHtml}<div class="studio-chat-scroll">${scrollParts.join("")}</div>${stickyReplyBarHtml}`;
  }

  function bindStudioHeaderEvents(ctx, headerEl) {
    headerEl.querySelector(".studio-config-btn")?.addEventListener("click", () => ctx.openSettingsModal());
    headerEl.querySelector(".studio-open-global-archive-btn")?.addEventListener("click", () => ctx.openArchiveModal());
    headerEl.querySelector(".studio-close-btn")?.addEventListener("click", () => ctx.closeStudio());
  }

  function bindStudioLeftEvents(ctx, leftEl, question) {
    const AI = window.ForgeInterviewAI;
    const qid = question.id;
    const rec = ctx.ensureRecord(qid);
    const ps = ctx.ensurePanelState(qid);

    leftEl.querySelectorAll(".studio-left-tab").forEach((btn) => {
      btn.addEventListener("click", () => { ctx.studioState.leftTab = btn.dataset.leftTab || "answer"; ctx.refreshStudioLeft(); });
    });

    leftEl.querySelector(".mock-timer-toggle-btn")?.addEventListener("click", () => {
      const t = ctx.ensureTimer(qid);
      if (t.running) {
        ctx.pauseTimer(qid);
      } else {
        const currentRem = ctx.getRemainingSec(qid);
        const startSec = currentRem <= 0 ? ctx.DEFAULT_TIMER_SEC : currentRem;
        t.remainingSec = startSec;
        t.running = true;
        t.deadlineTs = Date.now() + startSec * 1000;
        ctx.attachStudioTimerInterval(qid);
      }
    });

    leftEl.querySelector(".mock-timer-reset-btn")?.addEventListener("click", () => {
      const t = ctx.ensureTimer(qid);
      ctx.stopStudioTimerInterval();
      t.running = false;
      t.deadlineTs = null;
      t.remainingSec = ctx.DEFAULT_TIMER_SEC;
      ctx.syncStudioTimerDom(qid);
    });

    const textarea = leftEl.querySelector(".mock-answer-input");
    const charCountEl = leftEl.querySelector(".mock-char-count");
    const draftStatusEl = leftEl.querySelector(".mock-draft-status");
    if (textarea) {
      textarea.addEventListener("input", () => {
        rec.draft = textarea.value;
        if (charCountEl) charCountEl.textContent = `已输入 ${textarea.value.length} 字`;
        if (draftStatusEl) draftStatusEl.textContent = "草稿自动保存中...";
        clearTimeout(ctx.draftTimers.get(qid));
        ctx.draftTimers.set(qid, setTimeout(() => {
          ctx.saveRecords();
          if (draftStatusEl && draftStatusEl.isConnected) draftStatusEl.textContent = textarea.value ? "草稿已自动保存" : "免 Key 自评 / 可选 BYOK 直连";
        }, 250));
      });
      textarea.addEventListener("blur", () => {
        clearTimeout(ctx.draftTimers.get(qid));
        rec.draft = textarea.value;
        ctx.saveRecords();
      });
    }

    leftEl.querySelector(".mock-self-eval-btn")?.addEventListener("click", () => {
      const rawVal = textarea ? textarea.value : rec.draft;
      const trimmed = rawVal.trim();
      if (!trimmed) {
        ctx.hooks.showToast("请先输入你的模拟面试回答，再对照采分点自评！");
        textarea?.focus();
        return;
      }
      rec.draft = rawVal;
      ctx.saveRecords();
      ctx.pauseTimer(qid);
      if (ps.selfEvalAnswer !== trimmed) { ps.selfEvalSaved = false; ps.lastSavedSelfAttemptIdx = null; }
      ps.selfEvalAnswer = trimmed;
      ps.selfEvalOpen = true;
      ctx.studioState.rightTab = "live";
      ctx.refreshStudioRight();
      if (window.innerWidth <= 960) document.querySelector("#interviewStudioModal .studio-right")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    leftEl.querySelector(".mock-copy-prompt-btn")?.addEventListener("click", () => {
      const rawVal = textarea ? textarea.value : rec.draft;
      ctx.copyTextToClipboard(AI.buildCopyGradingPrompt(question, rawVal))
        .then(() => ctx.hooks.showToast(rawVal.trim() ? "已复制批改 Prompt，可直接粘贴给外部 AI 助手 / LLM 批改！" : "已复制面试批改 Prompt（当前回答为空，粘贴后可补充作答）"))
        .catch(() => ctx.hooks.showToast("复制失败，请检查浏览器剪贴板权限"));
    });

    leftEl.querySelector(".mock-ai-grade-btn")?.addEventListener("click", async () => {
      if (!ctx.isByokConfigured()) {
        ctx.hooks.showToast("请先配置 AI 面试官 API Key（或先用免 Key 自评 / 复制 Prompt）");
        ctx.openSettingsModal();
        return;
      }
      const rawVal = textarea ? textarea.value : rec.draft;
      const trimmed = rawVal.trim();
      if (!trimmed) {
        ctx.hooks.showToast("请先写下你的模拟回答，再让 AI 面试官打分！");
        textarea?.focus();
        return;
      }
      rec.draft = rawVal;
      ctx.saveRecords();
      ctx.pauseTimer(qid);
      ps.aiLoading = true;
      ps.aiError = null;
      ctx.studioState.rightTab = "live";
      ctx.syncStudioAiButtonState(qid);
      ctx.refreshStudioRight({ scrollToBottom: true });

      try {
        const cfg = ctx.getConfig();
        const messages = AI.buildInitialGradingMessages(question, trimmed);
        const { text: replyText, truncated } = await AI.callChatCompletions(cfg, messages, { temperature: 0.3, max_tokens: 4096, timeoutMs: 120000 });
        const parsed = AI.parseInitialAiGrading(replyText, question, truncated);
        const followUps = parsed.follow_up_question ? [{ role: "interviewer", text: parsed.follow_up_question, round: 1, ts: Date.now() }] : [];
        rec.attempts.push({ ts: Date.now(), mode: "ai", model: cfg.model, score: parsed.score, checkedIndices: [], answer: trimmed, aiFeedback: parsed, followUps });
        ctx.saveRecords();

        ps.aiLoading = false;
        ps.aiError = null;
        ps.aiSession = { attemptIndex: rec.attempts.length - 1, feedback: parsed, followUps, completedRounds: 0, finished: !parsed.follow_up_question, followUpLoading: false, followUpError: null, followUpDraft: "" };
        ctx.hooks.showToast(`AI 面试官评分完成：${parsed.score} 分（已自动归档）`);
        ctx.hooks.onStatsChange();
        ctx.syncStudioAiButtonState(qid);
        ctx.refreshStudioHeader();
        ctx.refreshStudioRight({ scrollToBottom: true });
      } catch (err) {
        ps.aiLoading = false;
        ps.aiError = err && err.message ? err.message : "调用 AI 接口失败，请重试。";
        ctx.syncStudioAiButtonState(qid);
        ctx.refreshStudioRight({ scrollToBottom: true });
      }
    });
  }

  function bindStudioRightEvents(ctx, rightEl, question) {
    const AI = window.ForgeInterviewAI;
    const Exp = window.ForgeInterviewExport;
    const qid = question.id;
    const rec = ctx.ensureRecord(qid);
    const ps = ctx.ensurePanelState(qid);

    rightEl.querySelectorAll(".studio-right-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        ctx.studioState.rightTab = btn.dataset.rightTab || "live";
        if (ctx.studioState.rightTab === "archive" && rec.attempts.length) ctx.studioState.selectedArchiveIdx = rec.attempts.length - 1;
        ctx.refreshStudioRight();
      });
    });

    rightEl.querySelector(".studio-jump-archive-btn")?.addEventListener("click", () => {
      ctx.studioState.rightTab = "archive";
      ctx.studioState.selectedArchiveIdx = rec.attempts.length ? rec.attempts.length - 1 : null;
      ctx.refreshStudioRight();
    });

    rightEl.querySelectorAll(".mock-rubric-check").forEach((chk) => {
      chk.addEventListener("change", () => {
        const idx = Number(chk.dataset.rubricIdx);
        if (chk.checked) ps.checkedIndices.add(idx);
        else ps.checkedIndices.delete(idx);
        ps.selfEvalSaved = false;
        ps.lastSavedSelfAttemptIdx = null;
        ctx.refreshStudioRight();
      });
    });

    rightEl.querySelector(".mock-save-self-btn")?.addEventListener("click", () => {
      const keyPoints = Array.isArray(question.key_points) ? question.key_points : [];
      const checkedArr = Array.from(ps.checkedIndices).filter((i) => i >= 0 && i < keyPoints.length).sort((a, b) => a - b);
      const score = keyPoints.length ? Math.round((checkedArr.length / keyPoints.length) * 100) : 0;
      rec.attempts.push({ ts: Date.now(), mode: "self", score, checkedIndices: checkedArr, answer: ps.selfEvalAnswer || rec.draft.trim(), aiFeedback: null, followUps: [] });
      ctx.saveRecords();
      ps.selfEvalSaved = true;
      ps.lastSavedSelfAttemptIdx = rec.attempts.length - 1;
      ctx.hooks.showToast(`已保存并归档自评得分：${score} 分`);
      ctx.hooks.onStatsChange();
      ctx.refreshStudioHeader();
      ctx.refreshStudioRight();
    });

    rightEl.querySelector(".mock-open-settings-inline-btn")?.addEventListener("click", () => ctx.openSettingsModal());
    rightEl.querySelectorAll(".studio-export-md-btn").forEach((btn) => {
      btn.addEventListener("click", () => { const a = rec.attempts[Number(btn.dataset.attemptIdx)]; if (a) Exp.exportReportMarkdown(question, a, ctx.hooks.showToast); });
    });
    rightEl.querySelectorAll(".studio-print-pdf-btn").forEach((btn) => {
      btn.addEventListener("click", () => { const a = rec.attempts[Number(btn.dataset.attemptIdx)]; if (a) Exp.printReportPdf(question, a, ctx.hooks.showToast); });
    });
    rightEl.querySelectorAll("[data-q-archive-idx]").forEach((btn) => {
      btn.addEventListener("click", () => { ctx.studioState.selectedArchiveIdx = Number(btn.dataset.qArchiveIdx); ctx.refreshStudioRight(); });
    });

    rightEl.querySelector(".studio-delete-attempt-btn")?.addEventListener("click", () => {
      const idx = Number(rightEl.querySelector(".studio-delete-attempt-btn").dataset.attemptIdx);
      if (idx < 0 || idx >= rec.attempts.length) return;
      rec.attempts.splice(idx, 1);
      ctx.saveRecords();
      if (ps.aiSession) {
        if (ps.aiSession.attemptIndex === idx) ps.aiSession = null;
        else if (ps.aiSession.attemptIndex > idx) ps.aiSession.attemptIndex -= 1;
      }
      if (ps.lastSavedSelfAttemptIdx !== null) {
        if (ps.lastSavedSelfAttemptIdx === idx) { ps.selfEvalSaved = false; ps.lastSavedSelfAttemptIdx = null; }
        else if (ps.lastSavedSelfAttemptIdx > idx) ps.lastSavedSelfAttemptIdx -= 1;
      }
      ctx.studioState.selectedArchiveIdx = rec.attempts.length ? Math.min(idx, rec.attempts.length - 1) : null;
      ctx.hooks.showToast("已删除该条归档记录");
      ctx.hooks.onStatsChange();
      ctx.refreshStudioHeader();
      ctx.refreshStudioRight();
    });

    const followUpInput = rightEl.querySelector(".mock-followup-input");
    const followUpForm = rightEl.querySelector(".mock-followup-form");
    if (followUpInput && ps.aiSession) {
      followUpInput.addEventListener("input", () => { if (ps.aiSession) ps.aiSession.followUpDraft = followUpInput.value; });
      followUpInput.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && followUpForm) {
          e.preventDefault();
          followUpForm.requestSubmit ? followUpForm.requestSubmit() : followUpForm.dispatchEvent(new Event("submit", { cancelable: true }));
        }
      });
    }

    if (followUpForm && ps.aiSession) {
      followUpForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const session = ps.aiSession;
        if (!session || session.finished || session.followUpLoading) return;
        if (!ctx.isByokConfigured()) {
          ctx.hooks.showToast("AI 面试官配置已清除，请重新配置后再继续追问");
          ctx.openSettingsModal();
          return;
        }
        const replyVal = (followUpInput ? followUpInput.value : session.followUpDraft || "").trim();
        if (!replyVal) {
          ctx.hooks.showToast("请先输入对追问的回答再发送！");
          followUpInput?.focus();
          return;
        }
        const nextRound = session.completedRounds + 1;
        const isFinalRound = nextRound >= MAX_FOLLOWUP_ROUNDS;
        session.followUps.push({ role: "candidate", text: replyVal, round: nextRound, ts: Date.now() });
        session.followUpDraft = "";
        session.followUpLoading = true;
        session.followUpError = null;
        const persistedAttempt = rec.attempts[session.attemptIndex];
        if (persistedAttempt) { persistedAttempt.followUps = session.followUps.slice(); ctx.saveRecords(); }
        ctx.refreshStudioRight({ scrollToBottom: true });

        try {
          const initialAnswer = (persistedAttempt && persistedAttempt.answer) || rec.draft.trim();
          const msgs = AI.buildFollowUpMessages(question, initialAnswer, session, isFinalRound);
          const { text: aiReplyRaw, truncated } = await AI.callChatCompletions(ctx.getConfig(), msgs, { temperature: 0.3, max_tokens: 4096, timeoutMs: 120000 });
          const formattedReply = AI.parseFollowUpAiReply(aiReplyRaw, isFinalRound, truncated);
          session.followUps.push({ role: "interviewer", text: formattedReply, round: nextRound, isFinal: isFinalRound, ts: Date.now() });
          session.completedRounds = nextRound;
          session.finished = isFinalRound;
          session.followUpLoading = false;
          session.followUpError = null;
          if (persistedAttempt) { persistedAttempt.followUps = session.followUps.slice(); ctx.saveRecords(); }
          if (isFinalRound) ctx.hooks.showToast("2 轮连环追问已完成，完整对话已归档");
        } catch (err) {
          const lastMsg = session.followUps[session.followUps.length - 1];
          if (lastMsg && lastMsg.role === "candidate") { session.followUps.pop(); session.followUpDraft = lastMsg.text; }
          if (persistedAttempt) { persistedAttempt.followUps = session.followUps.slice(); ctx.saveRecords(); }
          session.followUpLoading = false;
          session.followUpError = err && err.message ? err.message : "追问请求失败，请重试。";
        }
        ctx.refreshStudioRight({ scrollToBottom: true });
      });
    }
  }

  window.ForgeInterviewStudio = {
    renderStudioShellHtml,
    renderStudioHeaderHtml,
    renderStudioLeftHtml,
    renderStudioRightHtml,
    bindStudioHeaderEvents,
    bindStudioLeftEvents,
    bindStudioRightEvents,
  };
})();
