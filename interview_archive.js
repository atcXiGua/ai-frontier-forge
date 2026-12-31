(() => {
  // Global Interview Archive Modal & BYOK Settings Modal.

  const fi = (n, c) => (window.ForgeIcons ? window.ForgeIcons.svg(n, c) : "");

  function renderArchiveShellHtml() {
    return `
      <div id="archiveModal" class="modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="archiveModalTitle">
        <div class="modal-dialog archive-dialog">
          <div class="modal-header">
            <h2 id="archiveModalTitle" style="margin: 0; font-size: 1.08rem;">${fi("archive")} 模拟面试历史档案库</h2>
            <button type="button" id="archiveModalCloseBtn" class="btn btn-ghost btn-xs" aria-label="关闭档案库">${fi("close")} 关闭</button>
          </div>
          <div class="modal-body archive-modal-content" style="padding: 14px 18px; display: flex; flex-direction: column; min-height: 0; flex: 1;"></div>
        </div>
      </div>`;
  }

  function renderSettingsModalHtml(ctx) {
    const { PRESETS } = window.ForgeInterviewAI;
    const cfg = ctx.getConfig();
    const esc = ctx.esc;
    const presetButtonsHtml = Object.values(PRESETS)
      .map(
        (p) =>
          `<button type="button" class="preset-btn ${cfg.preset === p.id ? "active" : ""}" data-preset="${esc(p.id)}">${esc(p.label)}</button>`
      )
      .join("");

    return `
      <div id="aiSettingsModal" class="modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="aiSettingsTitle">
        <div class="modal-dialog">
          <div class="modal-header">
            <h2 id="aiSettingsTitle" style="margin: 0; font-size: 1.08rem;">${fi("ai")} 配置 AI 模拟面试官（可选 BYOK）</h2>
            <button type="button" id="aiModalCloseBtn" class="btn btn-ghost btn-xs" aria-label="关闭弹窗">${fi("close")}</button>
          </div>
          <div class="modal-body">
            <div class="privacy-notice">
              <strong>${fi("lock")} 隐私与安全声明（零后端纯本地）：</strong>
              你的 API Key <strong>仅保存在当前浏览器的 <code>localStorage</code></strong>，本站无任何后端服务器，绝不上传或中转你的密钥；开启 AI 批改时，请求直接从浏览器发往你选择的 OpenAI 兼容服务商。不配置也可永久使用「免 Key 采分点自评」与「一键复制批改 Prompt」。
            </div>

            <div class="form-field">
              <div class="form-label">快捷服务商预设</div>
              <div class="preset-row">${presetButtonsHtml}</div>
            </div>

            <div class="form-field">
              <label class="form-label" for="aiBaseUrlInput">API Base URL（OpenAI 兼容，含 /v1）</label>
              <input id="aiBaseUrlInput" class="form-input" type="url" placeholder="例如：https://api.deepseek.com/v1" value="${esc(cfg.baseUrl)}" />
            </div>

            <div class="form-field">
              <label class="form-label" for="aiApiKeyInput">API Key</label>
              <div class="input-with-toggle">
                <input id="aiApiKeyInput" class="form-input" type="password" autocomplete="off" spellcheck="false" placeholder="sk-..." value="${esc(cfg.apiKey)}" />
                <button type="button" id="aiToggleKeyVisBtn" class="btn btn-ghost btn-sm" title="显示或隐藏 API Key">${fi("eye")}</button>
              </div>
            </div>

            <div class="form-field">
              <label class="form-label" for="aiModelInput">模型名称（Model）</label>
              <input id="aiModelInput" class="form-input" type="text" placeholder="例如：deepseek-chat / gpt-4o-mini" value="${esc(cfg.model)}" />
            </div>

            <div id="aiTestResultBox" class="test-result-box hidden" role="status" aria-live="polite"></div>
          </div>
          <div class="modal-footer">
            <button type="button" id="aiTestConnBtn" class="btn btn-ghost btn-sm">${fi("plug")} 测试连接</button>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button type="button" id="aiClearKeyBtn" class="btn btn-ghost btn-sm">清除 Key</button>
              <button type="button" id="aiSaveConfigBtn" class="btn btn-primary btn-sm">保存配置</button>
            </div>
          </div>
        </div>
      </div>`;
  }

  function collectAllArchivedEntries(ctx) {
    const records = ctx.getRecords();
    const entries = [];
    for (const qid of Object.keys(records)) {
      const rec = records[qid];
      const attempts = rec && Array.isArray(rec.attempts) ? rec.attempts : [];
      attempts.forEach((attempt, idx) => {
        entries.push({
          key: `${qid}::${idx}`,
          qid,
          attemptIndex: idx,
          attempt,
          question: ctx.resolveQuestion(qid),
        });
      });
    }
    entries.sort((a, b) => (Number(b.attempt.ts) || 0) - (Number(a.attempt.ts) || 0));
    return entries;
  }

  function exportAllArchivesJson(ctx) {
    const Exp = window.ForgeInterviewExport;
    const payload = {
      version: 1,
      app: "AI Frontier Forge",
      exportedAt: new Date().toISOString(),
      records: ctx.getRecords(),
    };
    const filename = `ai-frontier-forge-archive-${Exp.formatFilenameStamp(Date.now())}.json`;
    Exp.triggerDownload(filename, JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
    ctx.hooks.showToast(`已导出全部历史档案：${filename}`);
  }

  function importArchivesJsonFile(ctx, file) {
    if (!file) return;
    const { clampScore } = window.ForgeInterviewAI;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        const incomingRecords = parsed && typeof parsed.records === "object" ? parsed.records : parsed;
        if (!incomingRecords || typeof incomingRecords !== "object" || Array.isArray(incomingRecords)) {
          throw new Error("无效的档案 JSON 格式");
        }

        let importedAttempts = 0;
        for (const qid of Object.keys(incomingRecords)) {
          const inc = incomingRecords[qid];
          if (!inc || typeof inc !== "object") continue;
          const local = ctx.ensureRecord(qid);
          if (typeof inc.draft === "string" && inc.draft.trim() && !local.draft.trim()) local.draft = inc.draft;
          if (Array.isArray(inc.attempts)) {
            const existingSig = new Set(local.attempts.map((a) => `${a.ts}|${a.mode}|${a.score}`));
            for (const a of inc.attempts) {
              if (!a || typeof a !== "object") continue;
              const sig = `${a.ts}|${a.mode}|${a.score}`;
              if (!existingSig.has(sig)) {
                local.attempts.push({
                  ts: Number(a.ts) || Date.now(),
                  mode: a.mode === "ai" ? "ai" : "self",
                  model: typeof a.model === "string" ? a.model : "",
                  score: clampScore(a.score, 0),
                  checkedIndices: Array.isArray(a.checkedIndices) ? a.checkedIndices : [],
                  answer: typeof a.answer === "string" ? a.answer : "",
                  aiFeedback: a.aiFeedback && typeof a.aiFeedback === "object" ? a.aiFeedback : null,
                  followUps: Array.isArray(a.followUps) ? a.followUps : [],
                });
                existingSig.add(sig);
                importedAttempts += 1;
              }
            }
            local.attempts.sort((x, y) => (Number(x.ts) || 0) - (Number(y.ts) || 0));
          }
        }

        ctx.saveRecords();
        ctx.hooks.onStatsChange();
        renderArchiveModalContent(ctx);
        if (ctx.studioState.open) {
          ctx.refreshStudioHeader();
          ctx.refreshStudioRight();
        }
        ctx.hooks.showToast(
          importedAttempts > 0 ? `成功导入恢复 ${importedAttempts} 条模拟面试记录` : "导入完成（所有记录已存在，未重复添加）"
        );
      } catch (err) {
        ctx.hooks.showToast(`导入失败：${err && err.message ? err.message : "JSON 文件解析错误"}`);
      }
    };
    reader.readAsText(file, "utf-8");
  }

  function renderArchiveModalContent(ctx) {
    const modal = document.getElementById("archiveModal");
    if (!modal || !ctx.archiveState.open) return;
    const Exp = window.ForgeInterviewExport;
    const esc = ctx.esc;

    const allEntries = collectAllArchivedEntries(ctx);
    const aiCount = allEntries.filter((e) => e.attempt.mode === "ai").length;
    const selfCount = allEntries.filter((e) => e.attempt.mode !== "ai").length;
    const filtered = allEntries.filter((e) => {
      if (ctx.archiveState.filter === "ai") return e.attempt.mode === "ai";
      if (ctx.archiveState.filter === "self") return e.attempt.mode !== "ai";
      return true;
    });

    if (!filtered.some((e) => e.key === ctx.archiveState.selectedKey)) {
      ctx.archiveState.selectedKey = filtered.length ? filtered[0].key : null;
    }
    const selected = filtered.find((e) => e.key === ctx.archiveState.selectedKey) || null;

    const listHtml = filtered.length
      ? filtered
          .map((e) => {
            const active = selected && selected.key === e.key;
            const scoreCls = Exp.getScoreClass(Number(e.attempt.score) || 0);
            const modeLabel = e.attempt.mode === "ai" ? "AI" : "自评";
            const qaCount = Array.isArray(e.attempt.followUps) ? e.attempt.followUps.length : 0;
            return `
              <button type="button" class="archive-item ${active ? "active" : ""}" data-archive-key="${esc(e.key)}">
                <div style="font-weight: 600; font-size: 0.86rem; line-height: 1.35; text-align: left;">${esc(e.question.title)}</div>
                <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-top: 5px; width: 100%;">
                  <span class="stat-sub">${modeLabel} · ${esc(Exp.formatDateTime(e.attempt.ts))}${qaCount ? ` · ${qaCount}条对话` : ""}</span>
                  <span class="mock-score-num ${scoreCls}" style="font-size: 0.9rem;">${e.attempt.score ?? "--"} 分</span>
                </div>
              </button>`;
          })
          .join("")
      : `<div class="studio-empty-guide" style="padding: 24px 12px;"><p class="stat-sub" style="margin: 0;">当前筛选下暂无归档记录。</p></div>`;

    const detailHtml = selected
      ? `<div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; flex-wrap: wrap;">
           <h3 style="margin: 0; font-size: 1rem; line-height: 1.4;">${esc(selected.question.title)}</h3>
         </div>
         <div class="archive-meta-grid">
           <div><span class="stat-sub">专题：</span><strong>${esc(selected.question.topic || "-")}</strong></div>
           <div><span class="stat-sub">难度：</span><strong>${esc(selected.question.difficulty || "-")}</strong></div>
           <div><span class="stat-sub">时间：</span><strong>${esc(Exp.formatDateTime(selected.attempt.ts))}</strong></div>
           <div><span class="stat-sub">模式：</span><strong>${selected.attempt.mode === "ai" ? "AI 面试官" : "采分点自评"}</strong></div>
         </div>
         <div class="studio-report-actions" style="margin-top: 10px;">
           <button type="button" class="btn btn-primary btn-xs archive-export-md-btn">${fi("exportIcon")} 导出 Markdown (.md)</button>
           <button type="button" class="btn btn-ghost btn-xs archive-print-pdf-btn">${fi("print")} 打印 / 另存 PDF</button>
           <button type="button" class="btn btn-ghost btn-xs archive-open-studio-btn">${fi("interview")} 进入该题演练室</button>
           <button type="button" class="btn btn-ghost btn-xs archive-delete-btn" style="margin-left: auto; color: var(--red);">${fi("trash")} 删除</button>
         </div>
         ${Exp.renderAttemptReportBodyHtml(selected.question, selected.attempt, ctx.esc, ctx.md)}`
      : `<div class="studio-empty-guide">
           <div style="margin-bottom: 10px;">${fi("archive", "fi-xl")}</div>
           <h3 style="margin: 0 0 6px; font-size: 0.98rem;">暂无可查看的归档报告</h3>
           <p class="stat-sub" style="margin: 0;">完成任意题目的模拟自评或 AI 面试打分后，完整答卷、评分与多轮追问记录将自动归档于此，并支持导出 Markdown、打印 PDF 与 JSON 全量备份。</p>
         </div>`;

    const bodyEl = modal.querySelector(".archive-modal-content");
    if (!bodyEl) return;

    bodyEl.innerHTML = `
      <div class="archive-toolbar">
        <div style="display: flex; gap: 6px; flex-wrap: wrap;">
          <button type="button" class="preset-btn archive-filter-btn ${ctx.archiveState.filter === "all" ? "active" : ""}" data-filter="all">全部 (${allEntries.length})</button>
          <button type="button" class="preset-btn archive-filter-btn ${ctx.archiveState.filter === "ai" ? "active" : ""}" data-filter="ai">${fi("ai")} AI 面试官 (${aiCount})</button>
          <button type="button" class="preset-btn archive-filter-btn ${ctx.archiveState.filter === "self" ? "active" : ""}" data-filter="self">${fi("note")} 采分点自评 (${selfCount})</button>
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <button type="button" class="btn btn-ghost btn-xs archive-export-all-btn">${fi("exportIcon")} 导出全部档案 (.json)</button>
          <button type="button" class="btn btn-ghost btn-xs archive-import-btn">${fi("importIcon")} 导入恢复 (.json)</button>
          <input type="file" id="archiveImportFileInput" accept=".json,application/json" style="display: none;" />
        </div>
      </div>
      <div class="archive-layout">
        <div class="archive-list">${listHtml}</div>
        <div class="archive-detail">${detailHtml}</div>
      </div>`;

    bodyEl.querySelectorAll(".archive-filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => { ctx.archiveState.filter = btn.dataset.filter || "all"; renderArchiveModalContent(ctx); });
    });
    bodyEl.querySelectorAll("[data-archive-key]").forEach((btn) => {
      btn.addEventListener("click", () => { ctx.archiveState.selectedKey = btn.dataset.archiveKey; renderArchiveModalContent(ctx); });
    });
    bodyEl.querySelector(".archive-export-all-btn")?.addEventListener("click", () => exportAllArchivesJson(ctx));

    const fileInput = bodyEl.querySelector("#archiveImportFileInput");
    bodyEl.querySelector(".archive-import-btn")?.addEventListener("click", () => fileInput?.click());
    fileInput?.addEventListener("change", () => {
      if (fileInput.files && fileInput.files[0]) {
        importArchivesJsonFile(ctx, fileInput.files[0]);
        fileInput.value = "";
      }
    });

    if (selected) {
      bodyEl.querySelector(".archive-export-md-btn")?.addEventListener("click", () => Exp.exportReportMarkdown(selected.question, selected.attempt, ctx.hooks.showToast));
      bodyEl.querySelector(".archive-print-pdf-btn")?.addEventListener("click", () => Exp.printReportPdf(selected.question, selected.attempt, ctx.hooks.showToast));
      bodyEl.querySelector(".archive-open-studio-btn")?.addEventListener("click", () => { ctx.closeArchiveModal(); ctx.openStudio(selected.qid, { initialTab: "live" }); });
      bodyEl.querySelector(".archive-delete-btn")?.addEventListener("click", () => {
        const rec = ctx.ensureRecord(selected.qid);
        if (selected.attemptIndex >= 0 && selected.attemptIndex < rec.attempts.length) {
          rec.attempts.splice(selected.attemptIndex, 1);
          ctx.saveRecords();
          const ps = ctx.panelState[selected.qid];
          if (ps && ps.aiSession) {
            if (ps.aiSession.attemptIndex === selected.attemptIndex) ps.aiSession = null;
            else if (ps.aiSession.attemptIndex > selected.attemptIndex) ps.aiSession.attemptIndex -= 1;
          }
          ctx.hooks.showToast("已删除该条归档记录");
          ctx.hooks.onStatsChange();
          renderArchiveModalContent(ctx);
          if (ctx.studioState.open && ctx.studioState.questionId === selected.qid) {
            ctx.refreshStudioHeader();
            ctx.refreshStudioRight();
          }
        }
      });
    }
  }

  function setTestResult(status, message) {
    const box = document.getElementById("aiTestResultBox");
    if (!box) return;
    box.classList.remove("hidden", "is-ok", "is-err");
    if (status === "ok") box.classList.add("is-ok");
    else if (status === "err") box.classList.add("is-err");
    box.textContent = message;
  }

  function hideTestResult() {
    const box = document.getElementById("aiTestResultBox");
    if (!box) return;
    box.classList.add("hidden");
    box.classList.remove("is-ok", "is-err");
    box.textContent = "";
  }

  function syncModalInputsFromConfig(ctx) {
    const modal = document.getElementById("aiSettingsModal");
    if (!modal) return;
    const cfg = ctx.getConfig();
    ctx.setActivePreset(cfg.preset || "deepseek");

    const baseInput = document.getElementById("aiBaseUrlInput");
    const keyInput = document.getElementById("aiApiKeyInput");
    const modelInput = document.getElementById("aiModelInput");
    const toggleKeyBtn = document.getElementById("aiToggleKeyVisBtn");

    if (baseInput) baseInput.value = cfg.baseUrl || "";
    if (keyInput) { keyInput.value = cfg.apiKey || ""; keyInput.type = "password"; }
    if (toggleKeyBtn) toggleKeyBtn.innerHTML = fi("eye");
    if (modelInput) modelInput.value = cfg.model || "";

    modal.querySelectorAll(".preset-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.preset === ctx.getActivePreset());
    });
    hideTestResult();
  }

  function bindSettingsModalEvents(ctx) {
    const { PRESETS, callChatCompletions } = window.ForgeInterviewAI;
    const settingsModal = document.getElementById("aiSettingsModal");
    const baseInput = document.getElementById("aiBaseUrlInput");
    const keyInput = document.getElementById("aiApiKeyInput");
    const modelInput = document.getElementById("aiModelInput");
    const toggleKeyBtn = document.getElementById("aiToggleKeyVisBtn");
    const testBtn = document.getElementById("aiTestConnBtn");
    const saveBtn = document.getElementById("aiSaveConfigBtn");
    const clearBtn = document.getElementById("aiClearKeyBtn");
    const closeBtn = document.getElementById("aiModalCloseBtn");

    settingsModal?.addEventListener("click", (e) => { if (e.target === settingsModal) ctx.closeSettingsModal(); });
    closeBtn?.addEventListener("click", () => ctx.closeSettingsModal());

    settingsModal?.querySelectorAll(".preset-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = btn.dataset.preset;
        const p = PRESETS[pid];
        if (!p) return;
        ctx.setActivePreset(pid);
        settingsModal.querySelectorAll(".preset-btn").forEach((b) => b.classList.toggle("active", b.dataset.preset === pid));
        if (pid !== "custom") {
          if (baseInput) baseInput.value = p.baseUrl;
          if (modelInput) modelInput.value = p.model;
        }
        hideTestResult();
      });
    });

    toggleKeyBtn?.addEventListener("click", () => {
      if (!keyInput) return;
      const isPwd = keyInput.type === "password";
      keyInput.type = isPwd ? "text" : "password";
      toggleKeyBtn.innerHTML = isPwd ? fi("eyeOff") : fi("eye");
    });

    testBtn?.addEventListener("click", async () => {
      const candidate = {
        baseUrl: baseInput ? baseInput.value.trim() : "",
        apiKey: keyInput ? keyInput.value.trim() : "",
        model: modelInput ? modelInput.value.trim() : "",
      };
      if (!candidate.baseUrl || !candidate.apiKey || !candidate.model) {
        setTestResult("err", "请先完整填写 Base URL、API Key 和 Model 名称后再测试连接。");
        return;
      }
      testBtn.disabled = true;
      testBtn.innerHTML = `${fi("timer")} 测试中...`;
      setTestResult("", "正在从浏览器直连测试模型接口...");
      const startTs = Date.now();
      try {
        const { text: reply } = await callChatCompletions(
          candidate,
          [{ role: "user", content: "Reply with OK only." }],
          { max_tokens: 1024, temperature: 0, timeoutMs: 60000 }
        );
        setTestResult("ok", `连接成功（${Date.now() - startTs} ms）· 模型响应：${reply.slice(0, 40)}`);
      } catch (err) {
        setTestResult("err", `${err && err.message ? err.message : "连接测试失败"}`);
      } finally {
        testBtn.disabled = false;
        testBtn.innerHTML = `${fi("plug")} 测试连接`;
      }
    });

    saveBtn?.addEventListener("click", () => {
      const next = {
        preset: ctx.getActivePreset(),
        baseUrl: baseInput ? baseInput.value.trim() : "",
        apiKey: keyInput ? keyInput.value.trim() : "",
        model: modelInput ? modelInput.value.trim() : "",
      };
      if (!next.baseUrl || !next.apiKey || !next.model) {
        setTestResult("err", "保存失败：Base URL、API Key 和 Model 均不能为空（如需关闭 BYOK 请点「清除 Key」）。");
        return;
      }
      ctx.saveConfig(next);
      window.ForgeAnalytics?.track?.("byok_config_saved", { preset: next.preset || "custom" });
      ctx.updateTopbarButton();
      ctx.closeSettingsModal();
      ctx.hooks.showToast(`AI 面试官已配置为 ${next.model}（仅保存在本地）`);
      ctx.hooks.onStatsChange();
      if (ctx.studioState.open) ctx.refreshStudioHeader();
    });

    clearBtn?.addEventListener("click", () => {
      ctx.clearConfig();
      syncModalInputsFromConfig(ctx);
      ctx.updateTopbarButton();
      ctx.hooks.showToast("已清除本地保存的 API Key，已切回免 Key 自评模式");
      ctx.hooks.onStatsChange();
      if (ctx.studioState.open) ctx.refreshStudioHeader();
    });
  }

  window.ForgeInterviewArchive = {
    renderArchiveShellHtml,
    renderSettingsModalHtml,
    renderArchiveModalContent,
    syncModalInputsFromConfig,
    bindSettingsModalEvents,
  };
})();
