(() => {
  let appApi = null;
  let noteSaveTimer = null;

  function openDrawer(tabKey, id, fromPop) {
    const { state, getDrawerItem } = window.ForgeCore;
    const item = getDrawerItem(tabKey, id);
    if (!item) return;
    if (item.locked) {
      window.ForgeVault?.openModal?.({ item, onUnlock: () => openDrawer(tabKey, id, fromPop) });
      return;
    }
    const wasOpen = state.drawer.open;
    state.drawer = { open: true, tab: tabKey, id, showAnswer: true };
    renderDrawer();
    document.getElementById("readerBackdrop")?.classList.remove("hidden");
    document.getElementById("readerDrawer")?.classList.remove("hidden");
    const body = document.getElementById("readerDrawerBody");
    if (body) body.scrollTop = 0;
    appApi?.syncBodyScrollLock?.();
    if (!wasOpen && !fromPop && window.ForgePlatform?.pushNavLayer) {
      window.ForgePlatform.pushNavLayer("drawer", { tab: tabKey, id });
    } else {
      appApi?.syncUrlState?.(false);
    }
  }

  function closeDrawer(fromPop) {
    const { state } = window.ForgeCore;
    if (!state.drawer.open) return;
    state.drawer.open = false;
    document.getElementById("readerBackdrop")?.classList.add("hidden");
    document.getElementById("readerDrawer")?.classList.add("hidden");
    document.querySelectorAll(".index-row.is-selected").forEach((el) => el.classList.remove("is-selected"));
    appApi?.syncBodyScrollLock?.();
    window.ForgePlatform?.popNavLayer?.("drawer", fromPop);
    if (fromPop) appApi?.syncUrlState?.(false);
  }

  function stepDrawer(delta) {
    const { state } = window.ForgeCore;
    if (!state.drawer.open) return;
    const list = window.ForgeSearch
      .filterListForTab(state.tab === "all" ? "all" : state.drawer.tab)
      .filter((x) => !x.locked && (x._kind || state.drawer.tab) !== "diagrams");
    const idx = list.findIndex((x) => x.id === state.drawer.id);
    if (idx < 0 || list.length <= 1) return;
    const nextIdx = (idx + delta + list.length) % list.length;
    const nextItem = list[nextIdx];
    state.drawer.id = nextItem.id;
    if (nextItem._kind) state.drawer.tab = nextItem._kind;
    renderDrawer();
    appApi?.syncUrlState?.();
    const body = document.getElementById("readerDrawerBody");
    if (body) body.scrollTop = 0;
  }

  function renderRelatedGraphHtml(item) {
    const { KIND_META, escapeHtml, fi } = window.ForgeCore;
    const related = window.ForgeSearch?.getRelatedAssets?.(item, 4) || [];
    if (!related.length) return "";
    const cardsHtml = related
      .map(({ item: rel, reason }) => {
        const kind = rel._kind || "questions";
        const meta = KIND_META[kind] || { label: kind, icon: "all" };
        const lockTag = rel.locked ? `<span class="badge badge-locked">${fi("lock")} 加密</span>` : "";
        return `
          <button type="button" class="related-graph-item" data-rel-kind="${escapeHtml(kind)}" data-rel-id="${escapeHtml(rel.id)}">
            <div class="related-graph-top">
              <span class="badge">${fi(meta.icon)} ${escapeHtml(meta.label)}</span>
              <span class="badge badge-level-${escapeHtml(rel.level || "L2")}">${escapeHtml(rel.level || "L2")}</span>
              <span class="related-reason-pill">${escapeHtml(reason)}</span>
              ${lockTag}
            </div>
            <div class="related-graph-title">${escapeHtml(rel.title)}</div>
          </button>`;
      })
      .join("");
    return `
      <section class="related-graph-box" aria-label="关联知识图谱推荐">
        <div class="section-heading" style="margin:0 0 10px;">${fi("layers")} 关联知识图谱（跨类型延伸推荐）</div>
        <div class="related-graph-grid">${cardsHtml}</div>
      </section>`;
  }

  function renderDrawer() {
    const {
      state,
      TRACK_LABELS,
      SEVERITY_LABELS,
      getDrawerItem,
      escapeHtml,
      renderInlineMarkdown,
      highlightVars,
      fi,
    } = window.ForgeCore;

    if (!state.drawer.open) return;
    const { tab: tabKey, id } = state.drawer;
    const item = getDrawerItem(tabKey, id);
    if (!item) {
      closeDrawer();
      return;
    }

    const list = window.ForgeSearch.filterListForTab(tabKey);
    const curIdx = list.findIndex((x) => x.id === id);
    const posText = curIdx >= 0 ? `${curIdx + 1} / ${list.length}` : "";

    const headerEl = document.getElementById("readerDrawerHeader");
    const bodyEl = document.getElementById("readerDrawerBody");
    const footerEl = document.getElementById("readerDrawerFooter");

    let primaryBtnHtml = "";
    if (tabKey === "questions") {
      primaryBtnHtml = `<button type="button" class="btn btn-primary btn-xs drawer-mock-btn">${fi("interview")} 沉浸模拟面试</button>`;
    } else if (tabKey === "prompts") {
      primaryBtnHtml = `<button type="button" class="btn btn-primary btn-xs drawer-copy-prompt-btn">${fi("copy")} 一键复制模板</button>`;
    }

    const isBookmarked = Boolean(window.ForgePlatform?.isBookmarked?.(item.id));
    if (headerEl) {
      headerEl.innerHTML = `
        <div class="drawer-nav-group">
          <button type="button" class="btn btn-ghost btn-xs drawer-prev-btn" ${list.length <= 1 ? "disabled" : ""}>← 上一条</button>
          <span class="stat-sub">${escapeHtml(posText)}</span>
          <button type="button" class="btn btn-ghost btn-xs drawer-next-btn" ${list.length <= 1 ? "disabled" : ""}>下一条 →</button>
        </div>
        <div class="drawer-nav-group">
          <button type="button" class="btn btn-ghost btn-xs drawer-bookmark-btn ${isBookmarked ? "btn-bookmark-active" : ""}" title="本地收藏此条目">${isBookmarked ? `${fi("starFilled", "fi-star-active")} 已收藏` : `${fi("star")} 收藏`}</button>
          <button type="button" class="btn btn-ghost btn-xs drawer-share-btn" title="复制直达链接与推荐文案">${fi("share")} 分享</button>
          ${primaryBtnHtml}
          <button type="button" class="btn btn-ghost btn-xs drawer-close-btn">← 返回</button>
        </div>`;
    }

    const subTagsHtml = (item.sub_tags || [])
      .map((t) => `<button type="button" class="badge badge-subtag drawer-subtag-btn" data-subtag="${escapeHtml(t)}"># ${escapeHtml(t)}</button>`)
      .join("");

    let lifecycleHtml = "";
    if (item.lifecycle === "superseded") {
      lifecycleHtml = `<div class="lifecycle-banner">${fi("alert", "fi-warn")} <strong>代际更新提示：</strong>该条目已标记为已被新模型/新范式取代${item.lifecycle_note ? `（${escapeHtml(item.lifecycle_note)}）` : ""}。</div>`;
    } else if (item.lifecycle === "archived") {
      lifecycleHtml = `<div class="lifecycle-banner">${fi("archive")} <strong>历史归档条目：</strong>仅作技术演进参考。</div>`;
    }

    const sourceLinkHtml = window.ForgePrimer
      ? window.ForgePrimer.renderSourceLink(item)
      : `<a href="${escapeHtml(item.source_url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.source_title)} ↗</a>`;

    let contentHtml = "";
    if (tabKey === "questions") {
      const summary = window.ForgeInterview?.getQuestionSummary?.(item.id);
      const scoreBadge =
        summary && summary.attemptsCount > 0
          ? `<span class="badge badge-green">模拟最高 ${summary.bestScore ?? "--"} 分 (${summary.attemptsCount}次)</span>`
          : "";
      contentHtml = `
        ${lifecycleHtml}
        <h2 class="drawer-title">${escapeHtml(item.title)}</h2>
        <div class="badges" style="margin-bottom: 14px;">
          <span class="badge badge-vendor-${escapeHtml(item.vendor_id || "community")}">${escapeHtml(item.vendor)}</span>
          <span class="badge">${escapeHtml(item.topic)}</span>
          <span class="badge badge-neutral">${escapeHtml(TRACK_LABELS[item.track] || item.track)}</span>
          <span class="badge badge-neutral">${escapeHtml(item.difficulty)}</span>
          ${scoreBadge}
          ${subTagsHtml}
        </div>
        <div class="section-block">
          <div class="section-heading">实战 / 面试场景</div>
          <p class="section-text">${renderInlineMarkdown(item.scenario)}</p>
        </div>
        ${window.ForgeInterview?.renderCardStripHtml ? window.ForgeInterview.renderCardStripHtml(item) : ""}
        <div style="margin-top: 14px;">
          <button type="button" class="btn btn-ghost btn-xs drawer-toggle-answer-btn">
            ${state.drawer.showAnswer ? `${fi("eyeOff")} 隐藏参考解析（自测模式）` : `${fi("eye")} 展开参考高分解析`}
          </button>
        </div>
        ${
          state.drawer.showAnswer
            ? `<div class="section-block">
                 <div class="section-heading">参考高分回答</div>
                 <p class="section-text">${renderInlineMarkdown(item.reference_answer)}</p>
               </div>
               <div class="section-block">
                 <div class="section-heading">核心采分点</div>
                 <ul class="bullet-list">${(item.key_points || []).map((pt) => `<li>${renderInlineMarkdown(pt)}</li>`).join("")}</ul>
               </div>
               <div class="section-block">
                 <div class="section-heading">面试官 / 客户连环追问</div>
                 <ul class="bullet-list">${(item.follow_up_questions || []).map((fq) => `<li>${renderInlineMarkdown(fq)}</li>`).join("")}</ul>
               </div>
               <div class="section-block">
                 <div class="section-heading">常见踩坑答法</div>
                 <p class="section-text">${renderInlineMarkdown(item.common_mistakes)}</p>
               </div>`
            : ""
        }
        <div class="evidence-box">
          <strong>原文溯源：</strong>${renderInlineMarkdown(item.evidence_quote)}<br/>
          来源：${sourceLinkHtml}
        </div>`;
    } else if (tabKey === "prompts") {
      contentHtml = `
        ${lifecycleHtml}
        <h2 class="drawer-title">${escapeHtml(item.title)}</h2>
        <div class="badges" style="margin-bottom: 14px;">
          <span class="badge badge-vendor-${escapeHtml(item.vendor_id || "community")}">${escapeHtml(item.vendor)}</span>
          <span class="badge">${escapeHtml(item.topic)}</span>
          <span class="badge badge-neutral">角色：${escapeHtml(item.role)}</span>
          ${subTagsHtml}
        </div>
        <div class="section-block">
          <div class="section-heading">适用场景</div>
          <p class="section-text">${renderInlineMarkdown(item.use_case)}</p>
        </div>
        <div class="section-block">
          <div class="section-heading">结构化提示词模板</div>
          <pre class="prompt-pre">${highlightVars(item.template)}</pre>
        </div>
        <div class="section-block">
          <div class="section-heading">可替换变量</div>
          <ul class="bullet-list">${(item.variables || []).map((v) => `<li><code class="inline-code">{{${escapeHtml(v.name)}}}</code>：${renderInlineMarkdown(v.description)}</li>`).join("")}</ul>
        </div>
        <div class="pitfall-grid">
          <div class="pitfall-cell">
            <div class="section-heading">${fi("alert", "fi-err")} 常见反例</div>
            <p class="section-text">${renderInlineMarkdown(item.anti_pattern)}</p>
          </div>
          <div class="pitfall-cell">
            <div class="section-heading">${fi("target")} 调优建议</div>
            <p class="section-text">${renderInlineMarkdown(item.tuning_tips)}</p>
          </div>
        </div>
        <div class="evidence-box">
          <strong>方法论溯源：</strong>${renderInlineMarkdown(item.evidence_quote)}<br/>
          来源：${sourceLinkHtml}
        </div>`;
    } else {
      contentHtml = `
        ${lifecycleHtml}
        <h2 class="drawer-title">${escapeHtml(item.title)}</h2>
        <div class="badges" style="margin-bottom: 14px;">
          <span class="badge badge-${escapeHtml(item.severity)}">${escapeHtml(SEVERITY_LABELS[item.severity] || item.severity)}</span>
          <span class="badge badge-vendor-${escapeHtml(item.vendor_id || "community")}">${escapeHtml(item.vendor)}</span>
          <span class="badge">${escapeHtml(item.topic)}</span>
          ${subTagsHtml}
        </div>
        <div class="pitfall-grid">
          <div class="pitfall-cell">
            <div class="section-heading">${fi("alert", "fi-err")} 线上 / 落地现象</div>
            <p class="section-text">${renderInlineMarkdown(item.symptom)}</p>
          </div>
          <div class="pitfall-cell">
            <div class="section-heading">${fi("search")} 底层根因</div>
            <p class="section-text">${renderInlineMarkdown(item.root_cause)}</p>
          </div>
          <div class="pitfall-cell">
            <div class="section-heading">${fi("close", "fi-err")} 踩坑做法</div>
            <p class="section-text">${renderInlineMarkdown(item.bad_practice)}</p>
          </div>
          <div class="pitfall-cell">
            <div class="section-heading">${fi("layers")} 架构级解法</div>
            <p class="section-text">${renderInlineMarkdown(item.architectural_fix)}</p>
          </div>
        </div>
        <div class="section-block">
          <div class="section-heading">${fi("checkCircle", "fi-ok")} 确定性验收锚点</div>
          <p class="section-text">${renderInlineMarkdown(item.verification_anchor)}</p>
        </div>
        <div class="evidence-box">
          <strong>案例溯源：</strong>${renderInlineMarkdown(item.evidence_quote)}<br/>
          来源：${sourceLinkHtml}
        </div>`;
    }

    const relatedHtml = renderRelatedGraphHtml(item);
    const savedNote = window.ForgePlatform?.getNote?.(item.id) || "";
    const noteAndFeedbackHtml = `
      <div class="drawer-note-box">
        <div class="drawer-note-head">
          <span class="section-heading" style="margin:0;">${fi("note")} 我的个人笔记（本地自动保存）</span>
          <span id="drawerNoteStatus" class="stat-sub">${savedNote ? "已保存" : "可记录面试心得或实战踩坑"}</span>
        </div>
        <textarea id="drawerNoteInput" class="drawer-note-input" placeholder="记下你对这条知识的提炼、项目类比或追问思路...">${escapeHtml(savedNote)}</textarea>
        <div class="drawer-feedback-row">
          <span class="stat-sub">发现勘误、有更好的实践或想补充案例？</span>
          <button type="button" class="btn btn-ghost btn-xs drawer-feedback-btn">${fi("message")} 纠错 / 补充反馈</button>
        </div>
      </div>`;

    if (bodyEl) {
      bodyEl.innerHTML = `${contentHtml}${relatedHtml}${noteAndFeedbackHtml}`;
      if (tabKey === "questions" && window.ForgeInterview?.bindCard) {
        window.ForgeInterview.bindCard(bodyEl, item);
      }
    }

    if (footerEl) {
      if (tabKey === "questions") {
        const st = state.progress.questions[item.id] || "";
        footerEl.innerHTML = `
          <div class="status-group">
            <button type="button" class="status-btn ${st === "mastered" ? "active-mastered" : ""}" data-drawer-qstatus="mastered">${fi("checkCircle", "fi-ok")} 已掌握</button>
            <button type="button" class="status-btn ${st === "review" ? "active-review" : ""}" data-drawer-qstatus="review">${fi("reset")} 需复习</button>
            <button type="button" class="status-btn ${st === "hard" ? "active-hard" : ""}" data-drawer-qstatus="hard">${fi("alert", "fi-warn")} 不会/重点</button>
          </div>
          <span class="stat-sub">ID: ${escapeHtml(item.id)}</span>`;
      } else if (tabKey === "pitfalls") {
        const checked = Boolean(state.progress.pitfalls[item.id]);
        footerEl.innerHTML = `
          <label class="toggle-inline">
            <input type="checkbox" id="drawerPitfallCheck" ${checked ? "checked" : ""} />
            <span>${checked ? `${fi("checkCircle", "fi-ok")} 已排查 / 内化` : "标记为已排查"}</span>
          </label>
          <span class="stat-sub">ID: ${escapeHtml(item.id)}</span>`;
      } else {
        footerEl.innerHTML = `
          <span class="stat-sub">点击顶部按钮可一键复制模板</span>
          <span class="stat-sub">ID: ${escapeHtml(item.id)}</span>`;
      }
    }
  }

  function bindEvents(api) {
    appApi = api;
    const { state, promptById, getDrawerItem, saveProgress, showToast, copyTextToClipboard } = window.ForgeCore;

    document.getElementById("readerBackdrop")?.addEventListener("click", () => closeDrawer());
    document.getElementById("readerDrawer")?.addEventListener("click", (e) => {
      const target = e.target;
      if (window.ForgePrimer?.handleClick?.(target)) return;

      const relBtn = target.closest(".related-graph-item");
      if (relBtn) {
        const rKind = relBtn.dataset.relKind;
        const rId = relBtn.dataset.relId;
        if (rKind === "diagrams") {
          closeDrawer(true);
          appApi.switchTab("diagrams");
          setTimeout(() => {
            document.getElementById(`card-${rId}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
          }, 60);
        } else if (rKind && rId) {
          openDrawer(rKind, rId);
        }
        return;
      }

      if (target.closest(".drawer-close-btn")) {
        closeDrawer();
      } else if (target.closest(".drawer-prev-btn")) {
        stepDrawer(-1);
      } else if (target.closest(".drawer-next-btn")) {
        stepDrawer(1);
      } else if (target.closest(".drawer-mock-btn")) {
        const qid = state.drawer.id;
        closeDrawer(true);
        window.ForgeInterview?.openStudio?.(qid);
      } else if (target.closest(".drawer-bookmark-btn")) {
        const nowStarred = window.ForgePlatform?.toggleBookmark?.(state.drawer.id);
        renderDrawer();
        appApi.renderContent();
        showToast(nowStarred ? "已加入本地收藏夹" : "已取消收藏");
      } else if (target.closest(".drawer-share-btn")) {
        const item = getDrawerItem(state.drawer.tab, state.drawer.id);
        if (item) {
          window.ForgePlatform?.shareResource?.("item", { tab: state.drawer.tab, id: item.id, title: item.title });
        }
      } else if (target.closest(".drawer-feedback-btn")) {
        const item = getDrawerItem(state.drawer.tab, state.drawer.id);
        if (item) {
          window.ForgePlatform?.submitFeedback?.({
            kind: state.drawer.tab,
            id: item.id,
            title: item.title,
            tab: state.drawer.tab,
            source_url: item.source_url,
          });
        }
      } else if (target.closest(".drawer-copy-prompt-btn")) {
        const p = promptById.get(state.drawer.id);
        if (p?.template) {
          const payload = window.ForgePlatform?.buildAttributedCopy
            ? window.ForgePlatform.buildAttributedCopy(p.template, { title: p.title, id: p.id, tab: "prompts" })
            : p.template;
          copyTextToClipboard(payload, "已复制结构化提示词到剪贴板（附来源链接）");
          window.ForgeAnalytics?.track?.("prompt_copied", { pid: p.id, role: p.role || "" });
        }
      } else if (target.closest(".drawer-toggle-answer-btn")) {
        state.drawer.showAnswer = !state.drawer.showAnswer;
        renderDrawer();
      } else if (target.closest(".drawer-subtag-btn")) {
        state.subTag = target.closest(".drawer-subtag-btn").dataset.subtag;
        state.page = 1;
        closeDrawer();
        appApi.renderFilterPopoverControls();
        appApi.renderContent();
      } else if (target.closest("[data-drawer-qstatus]")) {
        const nextSt = target.closest("[data-drawer-qstatus]").dataset.drawerQstatus;
        const id = state.drawer.id;
        if (state.progress.questions[id] === nextSt) delete state.progress.questions[id];
        else state.progress.questions[id] = nextSt;
        saveProgress();
        renderDrawer();
        appApi.renderContent();
      }
    });

    document.getElementById("readerDrawer")?.addEventListener("input", (e) => {
      if (e.target.id === "drawerNoteInput" && state.drawer.id) {
        const val = e.target.value;
        const id = state.drawer.id;
        clearTimeout(noteSaveTimer);
        const stEl = document.getElementById("drawerNoteStatus");
        if (stEl) stEl.textContent = "保存中...";
        noteSaveTimer = setTimeout(() => {
          const saved = window.ForgePlatform?.saveNote?.(id, val);
          const el = document.getElementById("drawerNoteStatus");
          if (el) el.textContent = saved ? "已自动保存" : "已清空";
        }, 250);
      }
    });

    document.getElementById("readerDrawer")?.addEventListener("change", (e) => {
      if (e.target.id === "drawerPitfallCheck") {
        state.progress.pitfalls[state.drawer.id] = e.target.checked;
        saveProgress();
        renderDrawer();
        appApi.renderContent();
      }
    });

    window.ForgeCmdPalette?.bindEvents?.(api);
  }

  window.ForgeDrawerView = {
    openDrawer,
    closeDrawer,
    stepDrawer,
    renderDrawer,
    openCmdPalette: () => window.ForgeCmdPalette?.openCmdPalette?.(),
    closeCmdPalette: (fromPop) => window.ForgeCmdPalette?.closeCmdPalette?.(fromPop),
    renderCmdPalette: () => window.ForgeCmdPalette?.renderCmdPalette?.(),
    bindEvents,
  };
})();
