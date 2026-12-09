(() => {
  // Contextual AI Tutor Assistant ("哪里不会点哪里")
  // Reuses existing BYOK config (ai_frontier_forge_interview_config_v1) & ForgeInterviewAI client.
  const CONFIG_KEY = "ai_frontier_forge_interview_config_v1";

  const tState = {
    open: false,
    ctx: null, // { kind, contextKey, title, subtitle, contextText, quickPrompts }
    messages: [], // { role: "user"|"assistant", content: string }
    lastError: null, // { message: string, retryText: string } | null
    loading: false,
    draft: "",
    reqSeq: 0,
  };

  let rootEl = null;
  let onLockSync = null;

  const getCore = () => window.ForgeCore;

  function loadApiConfig() {
    try {
      const raw = localStorage.getItem(CONFIG_KEY);
      if (!raw) return { preset: "deepseek", baseUrl: "", apiKey: "", model: "" };
      const p = JSON.parse(raw);
      return {
        preset: p?.preset || "deepseek",
        baseUrl: String(p?.baseUrl || "").trim(),
        apiKey: String(p?.apiKey || "").trim(),
        model: String(p?.model || "").trim(),
      };
    } catch {
      return { preset: "deepseek", baseUrl: "", apiKey: "", model: "" };
    }
  }

  function isApiReady(cfg) {
    return Boolean(cfg.apiKey && cfg.baseUrl && cfg.model && window.ForgeInterviewAI?.callChatCompletions);
  }

  function buildTutorInstruction(ctx) {
    return [
      "你是一位极其耐心、重工程落地的资深 AI 应用架构师与 1 对 1 实战导师。你的使命是帮学习者把概念消化成“照着就能做出来”的落地能力。",
      "",
      "## 回答必须严格遵守 4 条教学准则",
      "1. **准确第一、先讲大白话**：遇到专业术语或复杂机制，先用精准不失真的生活类比讲清直觉，严禁概念偷换或堆砌黑话。",
      "2. **按提问意图精准响应**：",
      "   - 当学习者问**怎么落地 / 代码怎么写 / 怎么排障**时：直给「第 1 步 / 第 2 步 / 第 3 步」具体操作、选型边界、极简可运行代码/配置片段与验收标准；",
      "   - 当学习者要求**出题考考我 / 自测检验**时：**只出一道贴合当前上下文的小场景思考题与破题提示，严禁提前剧透标准答案**，等学习者作答后再逐点点评揭晓；",
      "   - 当学习者问**概念对比 / 面试怎么讲**时：给清核心直觉、架构权衡（Trade-offs）与高分表达框架。",
      "3. **有问题必给解法**：只要提到痛点、风险或失效边界，必须配对给出具体的工程处理方案。",
      "4. **排版清爽好读**：使用简短小标题、要点列表和行内代码，每段不超过 3 行，不要写密密麻麻的长段落。",
      "",
      "## 当前学习者停留的页面上下文",
      ctx?.contextText || "（通用 AI 工程落地问答）",
    ].join("\n");
  }

  function buildCopyablePrompt(ctx, question) {
    const q = String(question || "").trim() || "请先用大白话帮我讲透这个内容的核心原理，再按第 1 步、第 2 步给我一个最小可落地的实操方案。";
    return `${buildTutorInstruction(ctx)}\n\n## 我的问题\n${q}`;
  }

  function renderMdSimple(text) {
    if (window.ForgeScenariosView?.renderMdBlocks) {
      return window.ForgeScenariosView.renderMdBlocks(text);
    }
    const { renderInlineMarkdown } = getCore();
    return String(text || "")
      .split(/\n+/)
      .filter((s) => s.trim())
      .map((s) => `<p class="sc-para">${renderInlineMarkdown(s)}</p>`)
      .join("");
  }

  function renderCodeAndMd(raw) {
    const { escapeHtml } = getCore();
    const norm = String(raw || "").replace(/\r\n/g, "\n");
    const fenceRe = /^```[^\n]*\n([\s\S]*?)^```[ \t]*$/gm;
    let html = "";
    let lastIdx = 0;
    let match;
    while ((match = fenceRe.exec(norm)) !== null) {
      const prose = norm.slice(lastIdx, match.index);
      if (prose.trim()) html += `<div class="sc-md-wrap">${renderMdSimple(prose)}</div>`;
      html += `<pre class="sc-code-pre"><code>${escapeHtml(match[1].replace(/\n$/, ""))}</code></pre>`;
      lastIdx = fenceRe.lastIndex;
    }
    const tail = norm.slice(lastIdx);
    if (tail.trim()) html += `<div class="sc-md-wrap">${renderMdSimple(tail)}</div>`;
    return html || `<p class="sc-para">${escapeHtml(norm)}</p>`;
  }

  function ensureRoot() {
    if (rootEl && document.body.contains(rootEl)) return rootEl;
    rootEl = document.createElement("div");
    rootEl.id = "tutorModalRoot";
    rootEl.addEventListener("click", handleRootClick);
    rootEl.addEventListener("input", (e) => {
      if (e.target.id === "tutorInput") tState.draft = e.target.value;
    });
    rootEl.addEventListener("keydown", (e) => {
      if (e.target.id === "tutorInput" && e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendQuestion(tState.draft);
      }
    });
    document.body.appendChild(rootEl);
    return rootEl;
  }

  function getQuickPrompts(ctx) {
    if (Array.isArray(ctx?.quickPrompts) && ctx.quickPrompts.length) return ctx.quickPrompts;
    if (ctx?.kind === "term") {
      return [
        "用更生活化的例子再给我讲一遍",
        "它在当前业务场景里具体怎么用？",
        "如果不用它会引发什么线上问题，怎么解决？",
        "给一段 10 行以内的极简代码示例帮我消化",
      ];
    }
    if (ctx?.kind === "step") {
      return [
        "这一步从零动手具体第一步、第二步怎么操作？",
        "逐行帮我拆解这一步的代码/配置关键参数",
        "这一步线上最容易踩什么坑，怎么排查解决？",
        "面试官顺着这一步深挖，通常会怎么追问？",
      ];
    }
    return [
      "用大白话帮我彻底讲透这里的核心逻辑",
      "手把手带我走一遍最小可落地的实操步骤",
      "这个方案的成本/延迟权衡该怎么向面试官讲清？",
      "给我出一道小场景题考考我真懂没懂（先别剧透答案）",
    ];
  }

  function render() {
    const host = ensureRoot();
    if (!tState.open || !tState.ctx) {
      host.innerHTML = "";
      return;
    }
    const { escapeHtml, fi } = getCore();
    const cfg = loadApiConfig();
    const ready = isApiReady(cfg);
    const quicks = getQuickPrompts(tState.ctx);
    const askedSet = new Set(tState.messages.filter((m) => m.role === "user").map((m) => m.content));
    const remainingQuicks = quicks.filter((q) => !askedSet.has(q));

    const statusBanner = ready
      ? `<div class="tutor-status-bar is-ready">
           <span>${fi("checkCircle", "fi-ok")} 已连接模型：<code>${escapeHtml(cfg.model)}</code>（复用站内 API 配置）</span>
           <div class="tutor-status-actions">
             <button type="button" class="btn btn-ghost btn-xs" data-tutor-action="copy-prompt">${fi("copy")} 复制导师提示词</button>
             <button type="button" class="btn btn-ghost btn-xs" data-tutor-action="open-settings">${fi("wrench")} 切换模型</button>
           </div>
         </div>`
      : `<div class="tutor-status-bar is-unconfigured">
           <span>${fi("info")} 尚未配置 API Key（支持 DeepSeek / 硅基流动 / OpenAI）。配好即可站内直聊，或直接复制封装提示词去外部 AI 提问。</span>
           <div class="tutor-status-actions">
             <button type="button" class="btn btn-primary btn-xs" data-tutor-action="open-settings">${fi("key")} 配置 API Key</button>
             <button type="button" class="btn btn-ghost btn-xs" data-tutor-action="copy-prompt">${fi("copy")} 复制封装提示词</button>
           </div>
         </div>`;

    const canPrecipitate = Boolean(tState.ctx?.scenarioId && window.ForgeScenariosLab?.openFromTutor);
    const msgsHtml = tState.messages.length || tState.lastError || tState.loading
      ? tState.messages
          .map((m, idx) =>
            m.role === "user"
              ? `<div class="tutor-msg is-user"><div class="tutor-bubble">${escapeHtml(m.content)}</div></div>`
              : `<div class="tutor-msg is-ai"><div class="tutor-avatar">${fi("ai")}</div><div class="tutor-bubble">${renderCodeAndMd(m.content)}${canPrecipitate ? `<div class="tutor-bubble-foot"><button type="button" class="btn btn-ghost btn-xs" data-tutor-distill="${idx}">${fi("prompts")} 提炼沉淀到本步锦囊</button></div>` : ""}</div></div>`
          )
          .join("")
      : `<div class="tutor-welcome">
           <div class="tutor-welcome-title">${fi("bulb")} 哪里不会点哪里 · 已自动加载当前上下文</div>
           <p class="stat-sub" style="margin:4px 0 10px;">直接点下方快捷问题，或输入任何卡壳的细节，AI 老师会结合当前页面代码与场景为你拆解。</p>
           <div class="tutor-quick-grid">
             ${quicks.map((q) => `<button type="button" class="tutor-quick-btn" data-tutor-quick="${escapeHtml(q)}">${escapeHtml(q)}</button>`).join("")}
           </div>
         </div>`;

    const errHtml = tState.lastError
      ? `<div class="tutor-msg is-error"><div class="tutor-bubble">${fi("alert", "fi-err")} ${escapeHtml(tState.lastError.message)} <button type="button" class="btn btn-ghost btn-xs" data-tutor-action="retry" style="margin-left:6px;">${fi("reset")} 重试发送</button></div></div>`
      : "";

    const loadingHtml = tState.loading
      ? `<div class="tutor-msg is-ai"><div class="tutor-avatar">${fi("ai")}</div><div class="tutor-bubble tutor-loading">AI 老师正在结合当前场景与代码拆解...</div></div>`
      : "";

    const followupHtml = tState.messages.length && remainingQuicks.length && !tState.loading
      ? `<div class="tutor-followup-bar" aria-label="继续追问建议">${remainingQuicks
          .map((q) => `<button type="button" class="tutor-followup-chip" data-tutor-quick="${escapeHtml(q)}">${escapeHtml(q)}</button>`)
          .join("")}</div>`
      : "";

    host.innerHTML = `
      <div class="tutor-backdrop" data-tutor-close="1" role="dialog" aria-modal="true" aria-label="AI 实战导师助手">
        <div class="tutor-panel" data-tutor-stop="1">
          <header class="tutor-head">
            <div>
              <div class="badges" style="margin-bottom:5px;">
                <span class="badge badge-green">${fi("ai")} AI 实战老师</span>
                <span class="badge badge-neutral">${escapeHtml(tState.ctx.subtitle || "上下文已挂载")}</span>
              </div>
              <h3 class="tutor-title">${escapeHtml(tState.ctx.title || "哪里不会点哪里")}</h3>
            </div>
            <div class="sc-modal-actions">
              ${tState.messages.length || tState.lastError ? `<button type="button" class="btn btn-ghost btn-xs" data-tutor-action="clear">${fi("reset")} 清空对话</button>` : ""}
              <button type="button" class="btn btn-ghost btn-xs" data-tutor-close="1">${fi("close")} 关闭</button>
            </div>
          </header>
          ${statusBanner}
          <div id="tutorChatScroll" class="tutor-chat-scroll">${msgsHtml}${errHtml}${loadingHtml}</div>
          ${followupHtml}
          <div class="tutor-composer">
            <textarea id="tutorInput" class="tutor-textarea" rows="2" placeholder="输入你卡壳的地方（Enter 发送，Shift+Enter 换行）..." ${tState.loading ? "disabled" : ""}>${escapeHtml(tState.draft)}</textarea>
            <button type="button" class="btn btn-primary btn-sm" data-tutor-action="send" ${tState.loading ? "disabled" : ""}>${fi("play")} 提问</button>
          </div>
        </div>
      </div>`;

    const scrollEl = document.getElementById("tutorChatScroll");
    if (scrollEl) scrollEl.scrollTop = scrollEl.scrollHeight;
  }

  async function sendQuestion(rawText) {
    const text = String(rawText || "").trim();
    if (!text || tState.loading) return;
    const cfg = loadApiConfig();
    if (!isApiReady(cfg)) {
      getCore().copyTextToClipboard(
        buildCopyablePrompt(tState.ctx, text),
        "未配置 API Key：已为你复制封装好上下文的完整老师提示词，可直接粘贴到任意 AI 对话框！"
      );
      return;
    }
    const mySeq = (tState.reqSeq += 1);
    const activeCtx = tState.ctx;
    const historyPairs = tState.messages
      .filter((m) => m.role === "user" || m.role === "assistant")
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    tState.messages.push({ role: "user", content: text });
    tState.lastError = null;
    tState.draft = "";
    tState.loading = true;
    render();

    const apiMessages = [
      { role: "system", content: buildTutorInstruction(activeCtx) },
      ...historyPairs,
      { role: "user", content: text },
    ];

    try {
      const reply = await window.ForgeInterviewAI.callChatCompletions(cfg, apiMessages, {
        temperature: 0.35,
        max_tokens: 2048,
      });
      if (mySeq !== tState.reqSeq) return;
      let answer = String(reply?.text ?? reply?.content ?? "").trim();
      if (!answer) throw new Error("模型未返回有效文本，请重试或切换模型。");
      if (reply?.truncated) {
        answer += "\n\n> 提示：本次回答较长已达单次输出上限，可输入“继续讲完下半部分”接着拆解。";
      }
      tState.messages.push({ role: "assistant", content: answer });
    } catch (err) {
      if (mySeq !== tState.reqSeq) return;
      // Pop unanswered user turn so subsequent messages keep strict user/assistant alternation
      if (tState.messages.length && tState.messages[tState.messages.length - 1].role === "user") {
        tState.messages.pop();
      }
      tState.draft = text;
      tState.lastError = {
        message: err?.message || "请求失败，请检查网络或 API 配置。",
        retryText: text,
      };
    } finally {
      if (mySeq === tState.reqSeq) {
        tState.loading = false;
        render();
      }
    }
  }

  function handleRootClick(e) {
    const target = e.target;
    if (target.closest?.("[data-tutor-close]") && (!target.closest?.("[data-tutor-stop]") || target.closest?.("button[data-tutor-close]"))) {
      close(false);
      return;
    }
    const quick = target.closest?.("[data-tutor-quick]");
    if (quick) {
      sendQuestion(quick.dataset.tutorQuick);
      return;
    }
    const distillBtn = target.closest?.("[data-tutor-distill]");
    if (distillBtn && tState.ctx?.scenarioId && window.ForgeScenariosLab?.openFromTutor) {
      const aIdx = Number(distillBtn.dataset.tutorDistill);
      const aiMsg = tState.messages[aIdx]?.content || "";
      let userMsg = "";
      for (let i = aIdx - 1; i >= 0; i -= 1) {
        if (tState.messages[i]?.role === "user") { userMsg = tState.messages[i].content; break; }
      }
      window.ForgeScenariosLab.openFromTutor(tState.ctx, userMsg, aiMsg, () => tState.ctx?.onNoteSaved?.());
      return;
    }
    const act = target.closest?.("[data-tutor-action]")?.dataset.tutorAction;
    if (act === "send") {
      sendQuestion(tState.draft);
    } else if (act === "retry" && tState.lastError?.retryText) {
      sendQuestion(tState.lastError.retryText);
    } else if (act === "clear") {
      tState.reqSeq += 1;
      tState.loading = false;
      tState.messages = [];
      tState.lastError = null;
      render();
    } else if (act === "open-settings") {
      window.ForgeInterview?.openSettingsModal?.();
    } else if (act === "copy-prompt") {
      getCore().copyTextToClipboard(
        buildCopyablePrompt(tState.ctx, tState.draft),
        "已复制封装好上下文与教学指令的 AI 老师提示词！"
      );
    }
  }

  function open(ctx) {
    const wasOpen = tState.open;
    const nextCtx = ctx || { kind: "general", contextKey: "general", title: "AI 工程落地答疑", subtitle: "自由提问", contextText: "" };
    const nextKey = nextCtx.contextKey || `${nextCtx.kind || ""}:${nextCtx.title || ""}:${nextCtx.subtitle || ""}`;
    const prevKey = tState.ctx ? tState.ctx.contextKey || `${tState.ctx.kind || ""}:${tState.ctx.title || ""}:${tState.ctx.subtitle || ""}` : "";
    tState.open = true;
    tState.ctx = { ...nextCtx, contextKey: nextKey };
    if (nextKey !== prevKey) {
      tState.reqSeq += 1;
      tState.loading = false;
      tState.messages = [];
      tState.lastError = null;
      tState.draft = "";
    }
    render();
    if (!wasOpen) {
      window.ForgePlatform?.pushNavLayer?.("tutor");
      onLockSync?.();
    }
  }

  function close(fromPop) {
    if (window.ForgeScenariosLab?.closeModal?.(fromPop)) return true;
    if (!tState.open) return false;
    tState.open = false;
    render();
    window.ForgePlatform?.popNavLayer?.("tutor", Boolean(fromPop));
    onLockSync?.();
    return true;
  }

  function refresh() {
    if (tState.open) render();
  }

  function bindLockSync(fn) {
    onLockSync = typeof fn === "function" ? fn : null;
  }

  window.ForgeTutor = { open, close, refresh, bindLockSync, renderCodeAndMd, isOpen: () => tState.open };
})();
