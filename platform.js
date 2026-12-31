(() => {
  const BOOKMARKS_KEY = "ai_frontier_forge_bookmarks_v1";
  const NOTES_KEY = "ai_frontier_forge_notes_v1";
  const BACKUP_KEYS = {
    progress: "ai_frontier_forge_progress_v1",
    bookmarks: BOOKMARKS_KEY,
    notes: NOTES_KEY,
    primer: "ai_frontier_forge_primer_v1",
    courses: "ai_frontier_forge_courses_v1",
    interview_records: "ai_frontier_forge_interview_records_v1",
    field_notes: "ai_frontier_forge_field_notes_v1",
  };

  let siteBaseUrl = "https://atcxigua.github.io/ai-frontier-forge/";
  let repoBaseUrl = "https://github.com/atcXiGua/ai-frontier-forge";
  let customShareRenderer = null;
  let toastFn = () => {};

  function safeReadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function safeWriteJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors
    }
  }

  async function writeClipboard(text) {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return Boolean(ok);
    } catch {
      return false;
    }
  }

  function getCanonicalBaseUrl() {
    if (location.protocol === "http:" || location.protocol === "https:") {
      return `${location.origin}${location.pathname}`;
    }
    return siteBaseUrl;
  }

  // ==================== 1. Deep-Link Router ====================

  function buildHash(params) {
    const sp = new URLSearchParams();
    const order = ["tab", "id", "course", "lecture", "path", "sc", "scview", "node", "step", "article", "diagram", "week", "level", "topic", "vendor"];
    for (const k of order) {
      const v = params && params[k];
      if (v && v !== "all" && !(k === "tab" && v === "overview" && !params.week && !params.id)) {
        sp.set(k, String(v));
      }
    }
    const qs = sp.toString();
    return qs ? `#${qs}` : "";
  }

  function buildDeepLink(params) {
    const base = getCanonicalBaseUrl().replace(/#.*$/, "");
    return `${base}${buildHash(params || {})}`;
  }

  function parseDeepLink(rawHash) {
    const h = String(rawHash !== undefined ? rawHash : location.hash || "").replace(/^#/, "");
    if (!h) return {};
    const sp = new URLSearchParams(h);
    const out = {};
    for (const [k, v] of sp.entries()) {
      if (v) out[k] = v;
    }
    return out;
  }

  function syncDeepLink(params, options) {
    try {
      const nextHash = buildHash(params || {});
      const curHash = location.hash || "";
      if (nextHash !== curHash) {
        const base = `${location.pathname}${location.search}`;
        const nextUrl = nextHash ? `${base}${nextHash}` : base;
        if (options && options.push) {
          history.pushState({ affNav: true, hash: nextHash }, "", nextUrl);
        } else {
          history.replaceState(history.state, "", nextUrl);
        }
      }
    } catch {
      // Ignore history API restrictions
    }
  }

  // ==================== 1.5 Mobile Back-Gesture / History Layer Guard ====================

  const navLayerStack = [];
  let ignorePopCount = 0;
  let backNavHandler = null;
  let popBound = false;

  function pushNavLayer(name, nextParams) {
    try {
      const base = `${location.pathname}${location.search}`;
      const nextHash = nextParams ? buildHash(nextParams) : location.hash || "";
      const nextUrl = nextHash ? `${base}${nextHash}` : base;
      navLayerStack.push(name);
      history.pushState({ affLayer: name, depth: navLayerStack.length }, "", nextUrl);
    } catch {
      // Ignore history API restrictions
    }
  }

  function popNavLayer(name, fromPopState) {
    const idx = navLayerStack.lastIndexOf(name);
    if (idx < 0) return;
    navLayerStack.splice(idx, 1);
    if (!fromPopState) {
      try {
        if (history.state && history.state.affLayer === name) {
          ignorePopCount += 1;
          history.back();
        }
      } catch {
        // Ignore history API restrictions
      }
    }
  }

  function onBackNavigation(handler) {
    backNavHandler = typeof handler === "function" ? handler : null;
    if (popBound) return;
    popBound = true;
    window.addEventListener("popstate", (e) => {
      if (ignorePopCount > 0) {
        ignorePopCount -= 1;
        return;
      }
      const poppedLayer = navLayerStack.length ? navLayerStack.pop() : null;
      if (backNavHandler) {
        backNavHandler({ poppedLayer, state: e.state || null, hash: location.hash || "" });
      }
    });
  }

  let lockedScrollY = 0;
  let isBodyScrollLocked = false;

  function setBodyScrollLock(locked) {
    const next = Boolean(locked);
    if (next === isBodyScrollLocked) return;
    isBodyScrollLocked = next;
    document.documentElement.classList.toggle("scroll-locked", next);
    document.body.classList.toggle("scroll-locked", next);
    if (next) {
      lockedScrollY = window.scrollY || document.documentElement.scrollTop || 0;
      Object.assign(document.body.style, { position: "fixed", top: `-${lockedScrollY}px`, left: "0", right: "0", width: "100%" });
    } else {
      Object.assign(document.body.style, { position: "", top: "", left: "", right: "", width: "" });
      window.scrollTo({ top: lockedScrollY, behavior: "instant" });
    }
  }

  function bindSwipeLeftClose(el, onClose) {
    if (!el) return;
    let sx = 0, sy = 0, active = false;
    el.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) return;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      active = true;
    }, { passive: true });
    el.addEventListener("touchend", (e) => {
      if (!active || !e.changedTouches.length) return;
      active = false;
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (dx < -68 && Math.abs(dx) > Math.abs(dy) * 1.4) onClose();
    }, { passive: true });
  }

  // ==================== 2. Minimalist One-Click Share ====================

  function buildSharePayload(kind, meta) {
    const m = meta || {};
    if (kind === "site") {
      const url = buildDeepLink({});
      return {
        title: "AI Frontier Forge · 前沿 AI 工程与咨询知识熔炉",
        text: "分享一个纯静态前沿 AI 知识库与模拟面试训练台（Anthropic / Google / OpenAI 一手工程实践 + 交互图解 + 免 Key 模拟面试）：",
        url,
      };
    }
    if (kind === "digest") {
      const url = buildDeepLink({ tab: "overview", week: m.week_key || "" });
      const title = m.headline || `AI Frontier Forge ${m.issue_label || "前沿周报"}`;
      return {
        title,
        text: `【AI Frontier Forge 周报】${title}`,
        url,
      };
    }
    if (kind === "article") {
      const url = buildDeepLink({ tab: "all", article: m.id || m.source_title || "" });
      const title = m.source_title || "精选一手工程文章";
      return {
        title,
        text: `【AI Frontier Forge 原文精读】${title}（共沉淀 ${m.total_assets || ""} 条题库/提示词/避坑资产）`,
        url,
      };
    }
    if (kind === "diagram") {
      const url = buildDeepLink({ tab: "diagrams", diagram: m.id || "" });
      const title = m.title || "交互式架构图解";
      return {
        title,
        text: `【AI Frontier Forge 交互架构图解】${title}`,
        url,
      };
    }
    if (kind === "scenario") {
      const url = buildDeepLink({ tab: "scenarios", path: m.path || "", sc: m.sc || "", scview: m.scview || "", node: m.node || "", step: m.step || "" });
      const title = m.title || "业务场景驱动 × 生产知识图谱";
      return {
        title,
        text: `【AI Frontier Forge 场景知识图谱】${title}`,
        url,
      };
    }
    if (kind === "course") {
      const url = buildDeepLink({ tab: "courses", course: m.course || "", lecture: m.lecture || "" });
      const title = m.title || "名校公开课精读小课堂";
      return {
        title,
        text: `【AI Frontier Forge 名校公开课】${title}`,
        url,
      };
    }
    // Single KB asset (question / prompt / pitfall)
    const tab = m.tab || "questions";
    const url = buildDeepLink({ tab, id: m.id || "" });
    const kindLabel = tab === "prompts" ? "实战提示词" : tab === "pitfalls" ? "生产避坑" : "行业场景题";
    const title = m.title || "前沿 AI 知识条目";
    return {
      title,
      text: `【AI Frontier Forge · ${kindLabel}】${title}`,
      url,
    };
  }

  async function shareResource(kind, meta) {
    const payload = buildSharePayload(kind, meta);
    if (typeof customShareRenderer === "function") {
      return customShareRenderer(payload, kind, meta);
    }
    const shareLine = `${payload.text}\n${payload.url}`;

    // Prefer native share sheet on touch/mobile devices when supported
    const isTouchDevice =
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      (navigator.maxTouchPoints > 0 || window.matchMedia?.("(max-width: 768px)")?.matches);

    if (isTouchDevice) {
      try {
        await navigator.share({ title: payload.title, text: payload.text, url: payload.url });
        toastFn("已唤起系统分享面板");
        return { method: "native", url: payload.url };
      } catch (err) {
        if (err && err.name === "AbortError") {
          return { method: "cancelled", url: payload.url };
        }
      }
    }

    const ok = await writeClipboard(shareLine);
    toastFn(ok ? "已复制推荐文案与直达链接，可直接粘贴分享" : "复制失败，请手动复制地址栏链接");
    return { method: ok ? "clipboard" : "failed", url: payload.url };
  }

  function buildAttributedCopy(rawText, meta) {
    const m = meta || {};
    const url = m.id
      ? buildDeepLink({ tab: m.tab || "questions", id: m.id })
      : buildDeepLink({});
    const label = m.title ? `AI Frontier Forge · ${m.title}` : "AI Frontier Forge";
    return `${String(rawText || "").trimEnd()}\n\n---\n来源：${label}\n直达：${url}`;
  }

  // ==================== 3. Thin Swappable Storage & Feedback Adapter ====================
  // Future migration to Cloudflare Workers / REST backend only swaps this adapter object.

  function createLocalAdapter() {
    let bookmarks = safeReadJson(BOOKMARKS_KEY, {});
    let notes = safeReadJson(NOTES_KEY, {});

    return {
      isBookmarked(id) {
        return Boolean(id && bookmarks[id]);
      },
      toggleBookmark(id) {
        if (!id) return false;
        if (bookmarks[id]) {
          delete bookmarks[id];
        } else {
          bookmarks[id] = new Date().toISOString();
        }
        safeWriteJson(BOOKMARKS_KEY, bookmarks);
        return Boolean(bookmarks[id]);
      },
      getBookmarkIds() {
        return Object.keys(bookmarks);
      },
      getBookmarkCount() {
        return Object.keys(bookmarks).length;
      },
      getNote(id) {
        if (!id || !notes[id]) return "";
        return typeof notes[id] === "string" ? notes[id] : String(notes[id].text || "");
      },
      saveNote(id, text) {
        if (!id) return "";
        const clean = String(text || "").trim();
        if (!clean) {
          delete notes[id];
        } else {
          notes[id] = { text: clean, updated_at: new Date().toISOString() };
        }
        safeWriteJson(NOTES_KEY, notes);
        return clean;
      },
      buildFeedbackUrl(payload) {
        const p = payload || {};
        const kind = p.kind || "item";
        const titleText = p.title || "站点体验 / 内容反馈";
        const deepUrl = p.url || buildDeepLink(p.id ? { tab: p.tab || "questions", id: p.id } : {});
        const issueTitle =
          kind === "contribute"
            ? `[内容推荐] ${titleText}`
            : `[反馈/纠错] ${p.id ? `${p.id} · ` : ""}${titleText}`;
        const bodyLines = [
          "### 关联上下文（自动填充）",
          `- **类型**：${kind}`,
          p.id ? `- **条目 ID**：\`${p.id}\`` : null,
          `- **标题**：${titleText}`,
          `- **直达链接**：${deepUrl}`,
          p.source_url ? `- **原始出处**：${p.source_url}` : null,
          "",
          "### 你的建议 / 纠错 / 补充内容",
          "<!-- 请在此填写你的具体意见、勘误说明或补充案例 -->",
        ].filter((x) => x !== null);
        const sp = new URLSearchParams({
          title: issueTitle.slice(0, 120),
          body: bodyLines.join("\n"),
        });
        return `${repoBaseUrl.replace(/\/+$/, "")}/issues/new?${sp.toString()}`;
      },
      submitFeedback(payload) {
        const url = this.buildFeedbackUrl(payload);
        window.open(url, "_blank", "noopener,noreferrer");
        return { mode: "github_issue", url };
      },
    };
  }

  let adapter = createLocalAdapter();
  let backupModalOpen = false;

  function collectLearningSummary() {
    const prog = safeReadJson(BACKUP_KEYS.progress, {});
    const bms = safeReadJson(BACKUP_KEYS.bookmarks, {});
    const nts = safeReadJson(BACKUP_KEYS.notes, {});
    const prm = safeReadJson(BACKUP_KEYS.primer, {});
    const crs = safeReadJson(BACKUP_KEYS.courses, {});
    const ivs = safeReadJson(BACKUP_KEYS.interview_records, {});
    return {
      questionsMarked: Object.keys(prog.questions || {}).length,
      pitfallsChecked: Object.keys(prog.pitfalls || {}).length,
      bookmarks: Object.keys(bms || {}).length,
      notes: Object.keys(nts || {}).length,
      lessonsCompleted: Object.keys(prm.completed || {}).length + Object.keys(crs.completed || {}).length,
      interviewQuestions: Object.keys(ivs || {}).length,
    };
  }

  function exportLearningBackup() {
    const data = {};
    for (const [slot, lsKey] of Object.entries(BACKUP_KEYS)) {
      data[slot] = safeReadJson(lsKey, {});
    }
    const payload = {
      app: "ai-frontier-forge",
      schema_version: 1,
      exported_at: new Date().toISOString(),
      note: "Excludes BYOK API keys and unlock passphrases by design.",
      summary: collectLearningSummary(),
      data,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const day = payload.exported_at.slice(0, 10);
    a.href = url;
    a.download = `ai-frontier-forge-backup-${day}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toastFn("已导出本地学习备份文件（自动剔除 API Key 与解锁口令）");
    return payload;
  }

  function importLearningBackupObject(parsed) {
    if (!parsed || typeof parsed !== "object" || parsed.app !== "ai-frontier-forge" || !parsed.data || typeof parsed.data !== "object") {
      throw new Error("无效的备份文件格式，请选择 AI Frontier Forge 导出的 .json 备份");
    }
    let restoredSlots = 0;
    for (const [slot, lsKey] of Object.entries(BACKUP_KEYS)) {
      const val = parsed.data[slot];
      if (val && typeof val === "object" && !Array.isArray(val)) {
        safeWriteJson(lsKey, val);
        restoredSlots += 1;
      }
    }
    if (!restoredSlots) throw new Error("备份文件中未检测到有效的学习进度数据");
    adapter = createLocalAdapter();
    return restoredSlots;
  }

  function closeBackupModal(fromPop) {
    if (!backupModalOpen) return false;
    backupModalOpen = false;
    document.getElementById("backupBackdrop")?.classList.add("hidden");
    popNavLayer("backup", fromPop);
    return true;
  }

  function openBackupModal() {
    const fi = (n) => (window.ForgeIcons ? window.ForgeIcons.svg(n) : "");
    let host = document.getElementById("backupModalRoot");
    if (!host) {
      host = document.createElement("div");
      host.id = "backupModalRoot";
      document.body.appendChild(host);
    }
    const s = collectLearningSummary();
    host.innerHTML = `
      <div id="backupBackdrop" class="vault-backdrop" role="dialog" aria-modal="true" aria-labelledby="backupModalTitle">
        <div class="vault-dialog" style="max-width:520px;">
          <div class="vault-dialog-head">
            <div class="vault-head-title-wrap">
              <span class="vault-head-icon">${fi("save")}</span>
              <div>
                <h2 id="backupModalTitle" class="vault-dialog-title">学习数据备份与跨设备恢复</h2>
                <div class="vault-dialog-sub">纯本地 JSON 归档 · 自动剔除 API Key 与访问口令防泄漏</div>
              </div>
            </div>
            <button id="backupCloseBtn" type="button" class="btn btn-ghost btn-xs" aria-label="关闭窗口">${fi("close")}</button>
          </div>
          <div class="vault-dialog-body">
            <div class="backup-stats-grid">
              <div class="backup-stat-pill"><strong>${s.lessonsCompleted}</strong><span>已通关课节</span></div>
              <div class="backup-stat-pill"><strong>${s.questionsMarked}</strong><span>刷题标记</span></div>
              <div class="backup-stat-pill"><strong>${s.bookmarks}</strong><span>收藏条目</span></div>
              <div class="backup-stat-pill"><strong>${s.notes}</strong><span>个人笔记</span></div>
              <div class="backup-stat-pill"><strong>${s.pitfallsChecked}</strong><span>已排查避坑</span></div>
              <div class="backup-stat-pill"><strong>${s.interviewQuestions}</strong><span>模拟面试题</span></div>
            </div>
            <p class="vault-copy" style="margin-top:12px;">由于本站采用零后端隐私设计，刷题掌握度、26 课学习进度、收藏笔记与面试档案均保存在当前浏览器。换电脑或清理缓存前建议一键导出备份。</p>
            <div class="vault-actions-row" style="margin-top:14px;">
              <button id="backupExportBtn" type="button" class="btn btn-primary btn-sm">${fi("exportIcon")} 导出备份 (.json)</button>
              <button id="backupImportBtn" type="button" class="btn btn-ghost btn-sm">${fi("importIcon")} 导入恢复备份</button>
              <input id="backupFileInput" type="file" accept=".json,application/json" class="hidden" />
            </div>
            <div id="backupMsgBox" class="stat-sub" style="margin-top:10px;"></div>
          </div>
        </div>
      </div>`;
    backupModalOpen = true;
    pushNavLayer("backup");
    document.getElementById("backupCloseBtn")?.addEventListener("click", () => closeBackupModal(false));
    document.getElementById("backupBackdrop")?.addEventListener("click", (e) => { if (e.target.id === "backupBackdrop") closeBackupModal(false); });
    document.getElementById("backupExportBtn")?.addEventListener("click", () => exportLearningBackup());
    const fileInput = document.getElementById("backupFileInput");
    document.getElementById("backupImportBtn")?.addEventListener("click", () => fileInput?.click());
    fileInput?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const msgEl = document.getElementById("backupMsgBox");
      try {
        const text = await file.text();
        importLearningBackupObject(JSON.parse(text));
        toastFn("学习数据恢复成功，正在刷新页面...");
        setTimeout(() => location.reload(), 320);
      } catch (err) {
        if (msgEl) msgEl.textContent = err?.message || "导入失败：JSON 解析错误";
      }
    });
  }

  let globalBackupBound = false;
  function init(options) {
    const opts = options || {};
    if (opts.siteUrl) siteBaseUrl = String(opts.siteUrl);
    if (opts.repoUrl) repoBaseUrl = String(opts.repoUrl);
    if (typeof opts.showToast === "function") toastFn = opts.showToast;
    if (opts.adapter && typeof opts.adapter === "object") {
      adapter = Object.assign(createLocalAdapter(), opts.adapter);
    }
    if (!globalBackupBound) {
      globalBackupBound = true;
      document.addEventListener("click", (e) => {
        if (e.target?.closest?.("[data-open-backup]")) openBackupModal();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && backupModalOpen) closeBackupModal(false);
      });
    }
  }

  window.ForgePlatform = {
    init,
    buildDeepLink,
    parseDeepLink,
    syncDeepLink,
    pushNavLayer,
    popNavLayer,
    onBackNavigation,
    setBodyScrollLock,
    bindSwipeLeftClose,
    shareResource,
    buildAttributedCopy,
    registerShareRenderer(fn) {
      customShareRenderer = typeof fn === "function" ? fn : null;
    },
    isBookmarked: (id) => adapter.isBookmarked(id),
    toggleBookmark: (id) => adapter.toggleBookmark(id),
    getBookmarkIds: () => adapter.getBookmarkIds(),
    getBookmarkCount: () => adapter.getBookmarkCount(),
    getNote: (id) => adapter.getNote(id),
    saveNote: (id, text) => adapter.saveNote(id, text),
    buildFeedbackUrl: (payload) => adapter.buildFeedbackUrl(payload),
    submitFeedback: (payload) => adapter.submitFeedback(payload),
    exportLearningBackup,
    importLearningBackupObject,
    openBackupModal,
    closeBackupModal,
    setAdapter(custom) {
      if (custom && typeof custom === "object") {
        adapter = Object.assign(adapter, custom);
      }
    },
  };
})();
