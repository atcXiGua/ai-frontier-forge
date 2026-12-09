(() => {
  const ui = {
    subView: "paths", // "paths" | "ranking"
    activePathId: null,
    activeScenarioId: null,
    modalKind: null, // null | "step" | "node" | "solution"
    modalId: null,
    prevStepIdx: null,
    activeTermKey: null,
    showAllTerms: false,
    rankCrossPathOnly: false,
    lastQueryMatchedKey: "",
  };

  let onStateChange = null;
  const getCore = () => window.ForgeCore;

  function renderRichInline(str) {
    return getCore()
      .renderInlineMarkdown(str)
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  }

  function renderMdBlocks(raw) {
    const lines = String(raw || "").replace(/\r\n/g, "\n").split("\n");
    const out = [];
    let listType = null;
    const flush = () => { if (listType) { out.push(`</${listType}>`); listType = null; } };
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) { flush(); continue; }
      if (/^-{3,}$/.test(line)) { flush(); out.push('<hr style="border:none;border-top:1px solid var(--border);margin:6px 0;"/>'); continue; }
      const h = line.match(/^#{1,6}\s+(.+)$/);
      if (h) { flush(); out.push(`<h4 class="sc-md-h">${renderRichInline(h[1])}</h4>`); continue; }
      if (line.startsWith("> ")) { flush(); out.push(`<blockquote class="sc-md-quote">${renderRichInline(line.slice(2))}</blockquote>`); continue; }
      const ul = line.match(/^[-*]\s+(.+)$/);
      if (ul) {
        if (listType !== "ul") { flush(); listType = "ul"; out.push('<ul class="sc-md-list">'); }
        out.push(`<li>${renderRichInline(ul[1])}</li>`);
        continue;
      }
      const ol = line.match(/^\d+\.\s+(.+)$/);
      if (ol) {
        if (listType !== "ol") { flush(); listType = "ol"; out.push('<ol class="sc-md-list sc-md-ol">'); }
        out.push(`<li>${renderRichInline(ol[1])}</li>`);
        continue;
      }
      flush();
      out.push(`<p class="sc-para">${renderRichInline(line)}</p>`);
    }
    flush();
    return out.join("");
  }

  function getNodeMap() {
    const map = new Map();
    for (const n of getCore().kb.knowledge_nodes || []) map.set(n.id, n);
    return map;
  }

  function scenarioMatchesQuery(sc, rawQuery, nodeMap) {
    const tokens = window.ForgeSearch?.tokenizeQuery?.(rawQuery) || [];
    if (!tokens.length) return false;
    const stepText = (sc.flow_steps || []).map((st) => {
      const ecText = (st.edge_cases || []).map((ec) => `${ec.tag} ${ec.question} ${ec.tldr}`).join(" ");
      return `${st.label} ${st.detail || ""} ${st.how_to_steps || ""} ${st.code_or_config || ""} ${ecText}`;
    }).join(" ");
    const nodeText = (sc.knowledge_links || []).map((lk) => {
      const n = nodeMap.get(lk.node_id);
      return `${lk.angle} ${n?.title || ""} ${(n?.key_terms || []).map((t) => t.term).join(" ")}`;
    }).join(" ");
    const hay = `${sc.title} ${sc.business_pain} ${sc.solution_blueprint || ""} ${stepText} ${nodeText}`.toLowerCase();
    return tokens.every((t) => (window.ForgeSearch?.getTokenVariants?.(t) || [t]).some((v) => hay.includes(v)));
  }

  function ensureSelection(paths) {
    if (!paths.length) return { path: null, scenario: null };
    const { state } = getCore();
    const path = paths.find((p) => p.id === ui.activePathId) || paths[0];
    ui.activePathId = path.id;
    const scenarios = Array.isArray(path.scenarios) ? path.scenarios : [];
    const q = (state.query || "").trim();
    const qKey = `${path.id}::${q}`;
    if (q && ui.lastQueryMatchedKey !== qKey) {
      ui.lastQueryMatchedKey = qKey;
      const matchedSc = scenarios.find((s) => scenarioMatchesQuery(s, q, getNodeMap()));
      if (matchedSc) ui.activeScenarioId = matchedSc.id;
    } else if (!q) {
      ui.lastQueryMatchedKey = "";
    }
    const scenario = scenarios.find((s) => s.id === ui.activeScenarioId) || scenarios[0] || null;
    ui.activeScenarioId = scenario ? scenario.id : null;
    return { path, scenario };
  }

  function renderFlowDiagram(scenario) {
    const { escapeHtml, fi } = getCore();
    const steps = scenario?.flow_steps;
    if (!Array.isArray(steps) || !steps.length) return "";
    const statusLabel = { pain: "痛点", fix: "核心改造", gate: "验收门禁", normal: "关键步骤" };
    const ctaMap = { pain: "查看定位与解法 →", fix: "查看实操与代码 →", gate: "查看验收与回归 →", normal: "查看操作细节 →" };
    const nodesHtml = steps.map((st, idx) => {
      const stType = ["pain", "fix", "gate", "normal"].includes(st.status) ? st.status : "normal";
      const hasDetail = Boolean(st.how_to_steps || st.inputs || st.controls);
      const counts = window.ForgeScenariosLab?.getStepCounts?.(scenario, idx) || { total: (st.edge_cases || []).length, local: 0 };
      const fnBadge = counts.total > 0
        ? `<span class="sc-flow-fn-pill ${counts.local > 0 ? "has-local" : ""}">${fi("bulb")} 锦囊 ${counts.total}${counts.local > 0 ? ` (+${counts.local})` : ""}</span>`
        : "";
      const arrow = idx > 0 ? '<span class="sc-flow-arrow" aria-hidden="true"><svg viewBox="0 0 24 16" width="20" height="14" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 8h18M15 3l5 5-5 5"/></svg></span>' : "";
      return `${arrow}<button type="button" class="sc-flow-node is-${stType} ${hasDetail ? "is-clickable" : ""}" data-sc-open-step="${idx}">
        <div class="sc-flow-top"><span class="sc-flow-idx">${idx + 1}</span><span class="sc-flow-tag">${statusLabel[stType]}</span>${fnBadge}</div>
        <div class="sc-flow-label">${escapeHtml(st.label)}</div>
        ${st.detail ? `<div class="sc-flow-detail">${escapeHtml(st.detail)}</div>` : ""}
        ${hasDetail ? `<div class="sc-flow-cta">${ctaMap[stType]}</div>` : ""}
      </button>`;
    }).join("");
    return `<section class="sc-flow-box" aria-label="业务场景施工流水线">
      <div class="sc-flow-head"><div class="sc-subhead">${fi("trend")} 0→1 落地施工流水线（按顺序点开每一步看输入输出快照、函数代码与可生长实战锦囊）</div><span class="sc-flow-scroll-hint">共 ${steps.length} 步 · 支持键盘 ←/→ 切步</span></div>
      <div class="sc-flow-track">${nodesHtml}</div>
    </section>`;
  }

  function renderInteractiveTerms(terms, scopeKey, heading, capLimit = 0) {
    const { escapeHtml, fi } = getCore();
    if (!Array.isArray(terms) || !terms.length) return "";
    const seen = new Set();
    const dedup = terms.filter((t) => t?.term && !seen.has(t.term) && seen.add(t.term));
    if (!dedup.length) return "";

    const shouldCap = capLimit > 0 && dedup.length > capLimit && !ui.showAllTerms;
    const visible = shouldCap ? dedup.slice(0, capLimit) : dedup;
    let activeObj = null;
    const chipsHtml = visible.map((t) => {
      const key = `${scopeKey}:${t.term}`;
      const isOpen = ui.activeTermKey === key;
      if (isOpen) activeObj = t;
      return `<button type="button" class="sc-term-chip ${isOpen ? "is-open" : ""}" data-sc-term-key="${escapeHtml(key)}" aria-expanded="${isOpen}"><span>${escapeHtml(t.term)}</span><span class="sc-term-caret">${isOpen ? "▾" : "?"}</span></button>`;
    }).join("");
    const toggleBtn = capLimit > 0 && dedup.length > capLimit
      ? `<button type="button" class="sc-term-chip" data-sc-toggle-all-terms="1">${ui.showAllTerms ? "收起部分术语" : `+${dedup.length - capLimit} 个术语展开`}</button>`
      : "";
    const popHtml = activeObj
      ? `<div class="sc-term-popover" role="region" aria-label="术语解释卡片">
           <div class="sc-term-pop-head"><strong>${escapeHtml(activeObj.term)}</strong>
             <div class="sc-modal-actions">
               <button type="button" class="btn btn-ghost btn-xs" data-sc-ask-tutor="term" data-sc-term-name="${escapeHtml(activeObj.term)}" data-sc-term-tech="${escapeHtml(activeObj.tech || "")}" data-sc-term-plain="${escapeHtml(activeObj.plain || "")}">${fi("ai")} 问 AI 老师</button>
               <button type="button" class="btn btn-ghost btn-xs" data-sc-term-close="1" aria-label="关闭术语解释">${fi("close")}</button>
             </div>
           </div>
           ${activeObj.tech ? `<div class="sc-term-pop-row"><span class="sc-term-badge is-tech">名词解释</span><span>${renderRichInline(activeObj.tech)}</span></div>` : ""}
           <div class="sc-term-pop-row"><span class="sc-term-badge is-plain">大白话</span><span>${renderRichInline(activeObj.plain)}</span></div>
         </div>`
      : "";
    return `<div class="sc-terms-interactive"><div class="sc-terms-bar"><span class="sc-terms-label">${fi("tag")} ${escapeHtml(heading || "专业术语速查（点击弹解释）")}</span><div class="sc-terms-chips">${chipsHtml}${toggleBtn}</div></div>${popHtml}</div>`;
  }

  function renderTrapContrast(rawTrap) {
    const { fi } = getCore();
    const parts = String(rawTrap || "").split(/\n?\*\*正确破局\*\*：|\n?正确破局：/);
    if (parts.length >= 2) {
      return `<div class="sc-fm-card">
        <div class="sc-fm-row"><span class="sc-term-badge is-issue">踩坑直觉</span><span>${renderRichInline(parts[0].trim())}</span></div>
        <div class="sc-fm-row"><span class="sc-term-badge is-plain">正确破局</span><span>${renderRichInline(parts.slice(1).join(" ").trim())}</span></div>
      </div>`;
    }
    return `<div class="sc-trap-callout"><strong>${fi("alert", "fi-err")} 常见踩坑直觉：</strong>${renderRichInline(rawTrap)}</div>`;
  }

  function wrapModal(ariaLabel, badgesHtml, title, actionsHtml, bodyHtml) {
    const { escapeHtml, fi } = getCore();
    return `<div class="sc-modal-backdrop" data-sc-modal-close="1" role="dialog" aria-modal="true" aria-label="${escapeHtml(ariaLabel)}">
      <div class="sc-modal-card" data-sc-stop="1">
        <header class="sc-modal-head">
          <div><div class="badges" style="margin-bottom:6px;">${badgesHtml}</div><h3 class="sc-modal-title">${escapeHtml(title)}</h3></div>
          <div class="sc-modal-actions">${actionsHtml || ""}<button type="button" class="btn btn-ghost btn-xs" data-sc-modal-close="1" aria-label="关闭面板">${fi("close")} 关闭</button></div>
        </header>
        <div class="sc-modal-scroll">${bodyHtml}</div>
      </div>
    </div>`;
  }

  function renderNodeModalBody(node, currentScenarioId) {
    const { escapeHtml, fi } = getCore();
    const usedList = node.used_in_scenarios || [];
    const tradeoffsHtml = (node.tradeoffs || []).length
      ? `<div class="sc-subblock"><div class="sc-subhead">${fi("layers")} 架构权衡（Trade-offs）</div><div class="sc-table-wrap"><table class="sc-table"><thead><tr><th>方案选择</th><th>适用条件</th><th>成本、风险与缓解</th></tr></thead><tbody>${node.tradeoffs.map((tr) => `<tr><td><strong>${escapeHtml(tr.option)}</strong></td><td>${renderRichInline(tr.when_to_use)}</td><td>${renderRichInline(tr.cost_or_risk)}</td></tr>`).join("")}</tbody></table></div></div>`
      : "";
    const failuresHtml = (node.failure_modes || []).length
      ? `<div class="sc-subblock"><div class="sc-subhead">${fi("alert", "fi-err")} 生产常见失效边界与工程解法</div><div class="sc-fm-list">${node.failure_modes.map((fm) => {
          const issue = typeof fm === "string" ? fm : fm.issue;
          const fix = typeof fm === "object" && fm ? fm.fix : "";
          return `<div class="sc-fm-card"><div class="sc-fm-row"><span class="sc-term-badge is-issue">失效现象</span><span>${renderRichInline(issue)}</span></div>${fix ? `<div class="sc-fm-row"><span class="sc-term-badge is-plain">处理方案</span><div class="sc-md-wrap">${renderMdBlocks(fix)}</div></div>` : ""}</div>`;
        }).join("")}</div></div>`
      : "";
    const crossRefsHtml = usedList.length
      ? `<div class="sc-subblock"><div class="sc-subhead">${fi("trend")} 反向引用：该知识点在 ${usedList.length} 个场景中的不同侧重</div><div class="sc-crossref-list">${usedList.map((ref) => {
          const isCur = ref.scenario_id === currentScenarioId;
          return `<button type="button" class="sc-crossref-item ${isCur ? "is-current" : ""}" data-sc-jump-path="${escapeHtml(ref.path_id)}" data-sc-jump-scenario="${escapeHtml(ref.scenario_id)}">
            <div class="sc-crossref-top"><span class="badge badge-stage-${escapeHtml(ref.stage)}">${escapeHtml(ref.stage)} · ${escapeHtml(ref.stage_label)}</span><span class="sc-crossref-path">${escapeHtml(ref.path_title)}</span>${isCur ? '<span class="badge badge-green">当前场景</span>' : '<span class="sc-jump-hint">跳转 →</span>'}</div>
            <div class="sc-crossref-title">${escapeHtml(ref.scenario_title)}</div>
            <div class="sc-crossref-angle"><strong>侧重：</strong>${renderRichInline(ref.angle)}</div>
          </button>`;
        }).join("")}</div></div>`
      : "";

    return `<div class="sc-modal-body-stack">
      <p class="sc-node-summary">${renderRichInline(node.summary)}</p>
      <div class="sc-analogy-box"><div class="sc-analogy-label">${fi("bulb")} 准确生活类比：${escapeHtml(node.plain_analogy?.title || "")}</div><div class="sc-md-wrap">${renderMdBlocks(node.plain_analogy?.body || "")}</div></div>
      ${renderInteractiveTerms(node.key_terms, `modal-${node.id}`, "本知识点术语小卡片（点击展开大白话）")}
      <div class="sc-subblock"><div class="sc-subhead">${fi("cpu")} 底层生产机制与核心原理</div><div class="sc-md-wrap">${renderMdBlocks(node.deep_mechanism)}</div></div>
      ${tradeoffsHtml}${failuresHtml}${crossRefsHtml}
    </div>`;
  }

  function collectStepTerms(step, linkedNodes) {
    const stepText = `${step.label || ""} ${step.detail || ""} ${step.inputs || ""} ${step.outputs || ""} ${step.how_to_steps || ""} ${step.controls || ""} ${step.code_or_config || ""}`.toLowerCase();
    const allTerms = linkedNodes.flatMap((n) => n.key_terms || []);
    const hits = allTerms.filter((t) => String(t.term || "").toLowerCase().split(/[\s/（）()]+/).some((w) => w.length >= 2 && stepText.includes(w)));
    return (hits.length ? hits : allTerms).slice(0, 8);
  }

  function renderStepModalBody(path, scenario, step, stepIdx, nodeMap) {
    const { escapeHtml, fi } = getCore();
    const pitfallHtml = step.before_pitfall
      ? `<div class="sc-step-pitfall"><strong>${fi("alert", "fi-err")} 如果跳过/做错这一步：</strong>${renderRichInline(step.before_pitfall)}</div>`
      : "";
    const ioHtml = step.inputs || step.outputs
      ? `<div class="sc-io-grid"><div class="sc-io-card"><div class="sc-io-label">${fi("importIcon")} 本环节输入 / 前置条件</div><div class="sc-io-text">${renderRichInline(step.inputs || "承接上一环节产物")}</div></div><div class="sc-io-card"><div class="sc-io-label">${fi("exportIcon")} 本环节产物 / 交付物</div><div class="sc-io-text">${renderRichInline(step.outputs || "进入下一环节的结构化产出")}</div></div></div>`
      : "";
    const snapHtml = step.data_snapshot?.before && step.data_snapshot?.after
      ? `<div class="sc-snapshot-grid"><div class="sc-snap-card is-before"><div class="sc-snap-label">处理前真实数据形态</div><pre class="sc-snap-pre"><code>${escapeHtml(step.data_snapshot.before)}</code></pre></div><div class="sc-snap-card is-after"><div class="sc-snap-label">本步处理后输出快照</div><pre class="sc-snap-pre"><code>${escapeHtml(step.data_snapshot.after)}</code></pre></div></div>`
      : "";
    const codeHtml = step.code_or_config ? `<div class="sc-subblock"><div class="sc-subhead">${fi("code")} 主干核心函数 / 配置示例</div><pre class="sc-code-pre"><code>${escapeHtml(step.code_or_config)}</code></pre></div>` : "";
    const controlHtml = step.controls ? `<div class="sc-control-box"><div class="sc-subhead" style="margin-bottom:4px;">${fi("checkCircle", "fi-ok")} 本环节把控与验收标准</div><div class="sc-para" style="margin:0;">${renderRichInline(step.controls)}</div></div>` : "";
    const fieldNotesHtml = window.ForgeScenariosLab?.renderStepFieldNotes?.(path, scenario, step, stepIdx, renderRichInline) || "";
    const linkedNodes = (step.node_ids || []).map((id) => nodeMap.get(id)).filter(Boolean);
    const linkedHtml = linkedNodes.length
      ? `<div class="sc-subblock"><div class="sc-subhead">${fi("layers")} 底层原理延伸（点击切换查看知识点剖析）</div><div class="sc-terms-chips">${linkedNodes.map((n) => `<button type="button" class="sc-term-chip" data-sc-open-node="${escapeHtml(n.id)}" data-sc-from-step="${stepIdx}"><span>${escapeHtml(n.title)}</span><span class="sc-term-caret">→</span></button>`).join("")}</div></div>`
      : "";
    return `<div class="sc-modal-body-stack">
      ${step.detail ? `<p class="sc-node-summary">${renderRichInline(step.detail)}</p>` : ""}
      ${pitfallHtml}${ioHtml}${snapHtml}
      ${renderInteractiveTerms(collectStepTerms(step, linkedNodes), `step-${stepIdx}`, "本步涉及专业术语（点开看大白话）")}
      ${step.how_to_steps ? `<div class="sc-subblock"><div class="sc-subhead">${fi("compass")} 恒定主干操作步骤</div><div class="sc-md-wrap">${renderMdBlocks(step.how_to_steps)}</div></div>` : ""}
      ${codeHtml}${controlHtml}${fieldNotesHtml}${linkedHtml}
    </div>`;
  }

  function renderActiveModal(activePath, currentScenario) {
    const { escapeHtml, fi } = getCore();
    if (!ui.modalKind || ui.modalId === null || ui.modalId === undefined) return "";
    if (ui.modalKind === "step" && currentScenario && Array.isArray(currentScenario.flow_steps)) {
      const idx = Number(ui.modalId);
      const steps = currentScenario.flow_steps;
      const step = steps[idx];
      if (!step) return "";
      const stType = ["pain", "fix", "gate", "normal"].includes(step.status) ? step.status : "normal";
      const stName = { pain: "痛点拆解", fix: "工程改造", gate: "质量门禁", normal: "落地步骤" }[stType];
      const badges = `<span class="badge sc-step-pill-${stType}">第 ${idx + 1} / ${steps.length} 步 · ${stName}</span><span class="badge badge-neutral">${escapeHtml(currentScenario.stage)} · ${escapeHtml(currentScenario.stage_label)}</span>`;
      const actions = `<button type="button" class="btn btn-primary btn-xs" data-sc-ask-tutor="step" data-sc-step-idx="${idx}">${fi("ai")} 问 AI 老师</button><button type="button" class="btn btn-ghost btn-xs" data-sc-open-step="${idx - 1}" ${idx <= 0 ? "disabled" : ""}>← 上一步</button><button type="button" class="btn btn-ghost btn-xs" data-sc-open-step="${idx + 1}" ${idx >= steps.length - 1 ? "disabled" : ""}>下一步 →</button>`;
      return wrapModal("环节实操指南", badges, step.label, actions, renderStepModalBody(activePath, currentScenario, step, idx, getNodeMap()));
    }
    if (ui.modalKind === "node") {
      const node = getNodeMap().get(ui.modalId);
      if (!node) return "";
      const count = node.scenario_count || (node.used_in_scenarios || []).length;
      const badges = `<span class="badge">${escapeHtml(node.topic)}</span><span class="badge badge-green">${fi("trend")} 关联 ${count} 个生产场景${node.path_count > 1 ? ` · 跨 ${node.path_count} 条路径` : ""}</span>`;
      const backBtn = ui.prevStepIdx !== null && currentScenario?.flow_steps?.[ui.prevStepIdx]
        ? `<button type="button" class="btn btn-ghost btn-xs" data-sc-open-step="${ui.prevStepIdx}">← 返回第 ${ui.prevStepIdx + 1} 步实操</button>`
        : "";
      const actions = `${backBtn}<button type="button" class="btn btn-primary btn-xs" data-sc-ask-tutor="node" data-sc-node-id="${escapeHtml(node.id)}">${fi("ai")} 问 AI 老师</button>`;
      return wrapModal("技术知识点深度剖析", badges, node.title, actions, renderNodeModalBody(node, ui.subView === "ranking" ? null : currentScenario?.id || null));
    }
    if (ui.modalKind === "solution" && currentScenario && currentScenario.id === ui.modalId) {
      const badges = `<span class="badge badge-stage-${escapeHtml(currentScenario.stage)}">${escapeHtml(currentScenario.stage)} · ${escapeHtml(currentScenario.stage_label)}</span><span class="badge badge-green">参考落地方案</span>`;
      const actions = `<button type="button" class="btn btn-primary btn-xs" data-sc-ask-tutor="scenario">${fi("ai")} 问 AI 老师</button>`;
      const body = `<div class="sc-modal-body-stack"><div class="sc-md-wrap">${renderMdBlocks(currentScenario.solution_blueprint)}</div><div class="sc-subblock"><div class="sc-subhead">${fi("alert", "fi-err")} 踩坑直觉与破局对照</div>${renderTrapContrast(currentScenario.common_trap)}</div></div>`;
      return wrapModal("参考落地方案", badges, currentScenario.title, actions, body);
    }
    return "";
  }

  function renderPathSelector(paths, activePath) {
    const { escapeHtml } = getCore();
    if (paths.length > 4) {
      const opts = paths.map((p) => `<option value="${escapeHtml(p.id)}" ${p.id === activePath.id ? "selected" : ""}>[${escapeHtml(p.topic)}] ${escapeHtml(p.title)}（${p.scenario_count || (p.scenarios || []).length} 阶）</option>`).join("");
      return `<div class="sc-path-compact-bar"><span class="badge">${escapeHtml(activePath.topic)}</span><select id="scPathSelect" class="sc-path-select" aria-label="切换业务场景路径">${opts}</select><span class="stat-sub">共 ${paths.length} 条路径 · 当前 ${(activePath.unique_node_ids || []).length} 个复用知识点</span></div>`;
    }
    return `<div class="sc-path-grid">${paths.map((p) => `<button type="button" class="sc-path-card ${p.id === activePath.id ? "is-active" : ""}" data-sc-select-path="${escapeHtml(p.id)}">
      <div class="sc-path-card-top"><span class="badge">${escapeHtml(p.topic)}</span><span class="stat-sub">${p.scenario_count || (p.scenarios || []).length} 阶 · ${(p.unique_node_ids || []).length} 知识点</span></div>
      <div class="sc-path-card-title">${escapeHtml(p.title)}</div>
      ${p.subtitle ? `<div class="sc-path-card-sub">${escapeHtml(p.subtitle)}</div>` : ""}
    </button>`).join("")}</div>`;
  }

  function renderPathsSubView(paths) {
    const { escapeHtml, fi } = getCore();
    const nodeMap = getNodeMap();
    const { path, scenario } = ensureSelection(paths);
    if (!path || !scenario) return '<div class="empty-state">当前条件下暂无匹配的场景路径。</div>';

    const ladderHtml = (path.scenarios || []).map((sc, idx) => `${idx > 0 ? '<span class="sc-ladder-arrow" aria-hidden="true">→</span>' : ""}<button type="button" class="sc-ladder-step ${sc.id === scenario.id ? "is-active" : ""}" data-sc-select-scenario="${escapeHtml(sc.id)}"><span class="sc-step-badge badge-stage-${escapeHtml(sc.stage)}">${escapeHtml(sc.stage)} · ${escapeHtml(sc.stage_label)}</span><span class="sc-step-title">${escapeHtml(sc.title)}</span></button>`).join("");
    const links = scenario.knowledge_links || [];
    const scenarioTerms = links.flatMap((lk) => nodeMap.get(lk.node_id)?.key_terms || []);
    const thinkingHtml = (scenario.thinking_prompts || []).length
      ? `<div class="sc-thinking-box"><div class="sc-subhead">${fi("compass")} 先别急着看答案 · 顺着这 ${scenario.thinking_prompts.length} 个问题破题</div><ol class="sc-md-list sc-md-ol">${scenario.thinking_prompts.map((q) => `<li>${renderRichInline(q)}</li>`).join("")}</ol></div>`
      : "";
    const branchesHtml = links.map((lk) => {
      const node = nodeMap.get(lk.node_id);
      const scCount = node ? node.scenario_count || (node.used_in_scenarios || []).length : 1;
      const isActive = ui.modalKind === "node" && ui.modalId === lk.node_id;
      return `<div class="sc-branch-row"><span class="sc-branch-connector" aria-hidden="true"></span>
        <button type="button" class="sc-branch-card ${isActive ? "is-active" : ""}" data-sc-open-node="${escapeHtml(lk.node_id)}">
          <div class="sc-branch-top"><span class="sc-branch-name">${escapeHtml(node?.title || lk.node_id)}</span><span class="badge ${scCount >= 3 ? "badge-green" : "badge-neutral"}">关联 ${scCount} 场景</span></div>
          <div class="sc-branch-angle"><strong>本场景侧重：</strong>${renderRichInline(lk.angle)}</div>
          <div class="sc-branch-why">${renderRichInline(lk.why_needed)}</div>
          <div class="sc-branch-cta">点击弹出小面板：生活类比 + 底层机制 + 多场景对比 →</div>
        </button></div>`;
    }).join("");

    const sampleFailureHtml = scenario.sample_input
      ? `<div class="sc-sample-grid"><div class="sc-sample-card"><div class="sc-subhead">${fi("note")} ${escapeHtml(scenario.sample_input.title)}</div><pre class="sc-snap-pre"><code>${escapeHtml(scenario.sample_input.content)}</code></pre><div class="sc-sample-query"><strong>实测提问：</strong>“${escapeHtml(scenario.sample_input.query)}”</div></div>${scenario.naive_failure ? `<div class="sc-sample-card is-failure"><div class="sc-subhead">${fi("alert", "fi-err")} 为什么 0→0.5 朴素 Demo 在这份样本上必翻车？</div><div class="sc-md-wrap">${renderMdBlocks(scenario.naive_failure)}</div></div>` : ""}</div>`
      : "";
    const continuityHtml = scenario.continuity_note ? `<div class="sc-continuity-bar">${fi("trend")} <div>${renderRichInline(scenario.continuity_note)}</div></div>` : "";
    const miniLabHtml = window.ForgeScenariosLab?.renderMiniLab?.(scenario, renderRichInline) || "";
    const localNotesTotal = window.ForgeScenariosLab?.countAllLocalNotes?.() || 0;
    const localExportBtn = localNotesTotal > 0 ? `<button type="button" class="btn btn-ghost btn-xs" data-sclab-export-all="1">${fi("exportIcon")} 导出全部本地锦囊 (${localNotesTotal})</button>` : "";

    return `${renderPathSelector(paths, path)}
      ${path.summary ? `<div class="sc-path-intro"><div class="sc-md-wrap">${renderMdBlocks(path.summary)}</div></div>` : ""}
      <div class="sc-ladder-bar" role="tablist" aria-label="场景由简到深阶梯">${ladderHtml}</div>
      <section class="sc-root-card">
        <div class="sc-root-top">
          <div class="badges"><span class="badge badge-stage-${escapeHtml(scenario.stage)}">${escapeHtml(scenario.stage)} · ${escapeHtml(scenario.stage_label)}</span><span class="badge badge-neutral">${(scenario.flow_steps || []).length} 步施工链路 · 关联 ${links.length} 个核心知识点</span></div>
          <div class="sc-modal-actions">${localExportBtn}<button type="button" class="btn btn-ghost btn-xs" data-sc-ask-tutor="scenario">${fi("ai")} 问 AI 老师</button><button type="button" class="btn btn-primary btn-xs" data-sc-open-solution="${escapeHtml(scenario.id)}">${fi("eye")} 查看架构总览与避坑</button></div>
        </div>
        <h3 class="sc-scenario-title">${escapeHtml(scenario.title)}</h3>
        ${continuityHtml}<div class="sc-md-wrap">${renderMdBlocks(scenario.business_pain)}</div>${sampleFailureHtml}${thinkingHtml}
      </section>
      ${renderFlowDiagram(scenario)}${miniLabHtml}
      ${renderInteractiveTerms(scenarioTerms, `sc-${scenario.id}`, "本场景高频专业术语速查（点击弹大白话解释）", 8)}
      <section class="sc-branches-section"><div class="sc-branches-label">${fi("diagrams")} 知其所以然 · 底层原理拆解脑图（点击任一知识点弹出生活类比 + 机制 + 跨场景对比）</div><div class="sc-branches-grid">${branchesHtml}</div></section>${renderActiveModal(path, scenario)}`;
  }

  function getFilteredRankingNodes() {
    const { kb, state } = getCore();
    const q = (state.query || "").trim().toLowerCase();
    return (kb.knowledge_nodes || []).filter((n) => {
      if (state.topic !== "all" && n.topic !== state.topic) return false;
      if (ui.rankCrossPathOnly && (n.path_count || 0) < 2) return false;
      if (!q) return true;
      const terms = (n.key_terms || []).map((t) => `${t.term} ${t.plain}`).join(" ");
      return `${n.title} ${n.topic} ${n.summary} ${n.deep_mechanism} ${terms}`.toLowerCase().includes(q);
    });
  }

  function renderRankingSubView() {
    const { kb, state, escapeHtml, fi } = getCore();
    const nodes = getFilteredRankingNodes();
    const topics = Array.from(new Set((kb.knowledge_nodes || []).map((n) => n.topic).filter(Boolean)));
    const topicChips = [`<button type="button" class="subtag-pill ${state.topic === "all" ? "active" : ""}" data-sc-rank-topic="all">全部专题</button>`, ...topics.map((t) => `<button type="button" class="subtag-pill ${state.topic === t ? "active" : ""}" data-sc-rank-topic="${escapeHtml(t)}">${escapeHtml(t)}</button>`)].join("");
    const toolbarHtml = `<div class="sc-rank-toolbar"><div class="sc-terms-chips">${topicChips}</div><button type="button" class="btn btn-xs ${ui.rankCrossPathOnly ? "btn-primary" : "btn-ghost"}" data-sc-rank-cross="1">仅看跨多路径复用</button></div>`;
    if (!nodes.length) return `<section class="sc-ranking-wrap"><div class="sc-ranking-intro"><div class="sc-subhead">${fi("trend")} 高频知识点边际收益榜</div>${toolbarHtml}</div><div class="empty-state">当前条件下暂无匹配的技术知识点。</div></section>`;

    const maxCount = Math.max(1, ...nodes.map((n) => n.scenario_count || (n.used_in_scenarios || []).length || 1));
    const listHtml = nodes.map((n, idx) => {
      const count = n.scenario_count || (n.used_in_scenarios || []).length || 0;
      const pct = Math.max(14, Math.round((Math.sqrt(Math.max(1, count)) / Math.sqrt(maxCount)) * 100));
      return `<button type="button" class="sc-rank-item sc-rank-row" data-sc-open-node="${escapeHtml(n.id)}">
        <span class="sc-rank-num">#${idx + 1}</span>
        <div class="sc-rank-main">
          <div class="sc-rank-top"><span class="sc-rank-title">${escapeHtml(n.title)}</span><span class="badge">${escapeHtml(n.topic)}</span><span class="badge ${count >= 3 ? "badge-green" : "badge-neutral"}">覆盖 ${count} 场景${n.path_count > 1 ? ` · 跨 ${n.path_count} 路径` : ""}</span></div>
          <div class="sc-rank-summary">${escapeHtml(n.summary)}</div>
          <div class="sc-rank-bar-track"><div class="sc-rank-bar-fill" style="width:${pct}%;"></div></div>
        </div>
        <span class="sc-jump-hint" style="align-self:center;white-space:nowrap;">弹出剖析 →</span>
      </button>`;
    }).join("");
    return `<section class="sc-ranking-wrap"><div class="sc-ranking-intro"><div class="sc-subhead" style="margin:0 0 4px;">${fi("trend")} 高频知识点边际收益榜（按关联业务场景数自动排序）</div><p class="stat-sub" style="margin:0;">关联的生产场景越多，学懂该知识点的边际收益越高。点击任意条目弹出深度剖析小面板。</p>${toolbarHtml}</div><div class="sc-rank-list">${listHtml}</div></section>${renderActiveModal(null, null)}`;
  }

  function renderView(filteredPaths) {
    const { kb, fi } = getCore();
    const paths = Array.isArray(filteredPaths) ? filteredPaths : kb.scenario_paths || [];
    const totalPaths = (kb.scenario_paths || []).length || kb.scenario_paths_count || 0;
    const totalScenarios = (kb.scenario_paths || []).reduce((acc, p) => acc + (p.scenarios || []).length, 0);
    const totalNodes = (kb.knowledge_nodes || []).length || kb.knowledge_nodes_count || 0;
    return `<div class="sc-shell">
      <section class="sc-hero">
        <div>
          <div class="badges" style="margin-bottom:6px;"><span class="badge badge-green">全量免费开放 · 可生长图谱</span><span class="badge badge-neutral">${totalPaths} 条路径 · ${totalScenarios} 场景 · ${totalNodes} 复用知识点</span></div>
          <h2 class="sc-hero-title">业务场景驱动 × 生产知识图谱</h2>
          <p class="sc-hero-sub">由简到深拆解真实业务痛点：点击流程图任意环节看手把手落地实操与代码，术语点开即看大白话，点击脑图分支弹出专注面板，一屏掌控。</p>
        </div>
        <div class="sc-mode-tabs" role="tablist" aria-label="场景知识图谱视图切换">
          <button type="button" class="btn btn-sm ${ui.subView === "paths" ? "btn-primary" : "btn-ghost"}" data-sc-subview="paths">${fi("diagrams")} 场景阶梯脑图</button>
          <button type="button" class="btn btn-sm ${ui.subView === "ranking" ? "btn-primary" : "btn-ghost"}" data-sc-subview="ranking">${fi("trend")} 高频收益榜 (${totalNodes})</button>
        </div>
      </section>
      ${ui.subView === "ranking" ? renderRankingSubView() : renderPathsSubView(paths)}
    </div>`;
  }

  function rerenderPreservingScroll(renderContent) {
    if (typeof renderContent !== "function") return;
    const flowLeft = document.querySelector(".sc-flow-track")?.scrollLeft || 0;
    const ladderLeft = document.querySelector(".sc-ladder-bar")?.scrollLeft || 0;
    renderContent();
    const nextFlow = document.querySelector(".sc-flow-track");
    if (nextFlow && flowLeft > 0) nextFlow.scrollLeft = flowLeft;
    const nextLadder = document.querySelector(".sc-ladder-bar");
    if (nextLadder && ladderLeft > 0) nextLadder.scrollLeft = ladderLeft;
    onStateChange?.();
  }

  function setModalState(kind, id, prevStepIdx = null) {
    const wasOpen = Boolean(ui.modalKind);
    ui.modalKind = kind; ui.modalId = id; ui.prevStepIdx = prevStepIdx; ui.activeTermKey = null;
    if (!wasOpen && kind) window.ForgePlatform?.pushNavLayer?.("scModal");
    else if (wasOpen && !kind) window.ForgePlatform?.popNavLayer?.("scModal", false);
  }

  function closeModal(renderContent, fromPop) {
    if (window.ForgeScenariosLab?.closeModal?.(fromPop)) return true;
    if (!ui.modalKind) return false;
    ui.modalKind = null; ui.modalId = null; ui.prevStepIdx = null; ui.activeTermKey = null;
    window.ForgePlatform?.popNavLayer?.("scModal", Boolean(fromPop));
    rerenderPreservingScroll(renderContent);
    return true;
  }

  function stepModal(delta, renderContent) {
    if (ui.modalKind !== "step") return false;
    const { scenario } = ensureSelection(getCore().kb.scenario_paths || []);
    const steps = scenario?.flow_steps || [];
    const nextIdx = Number(ui.modalId) + delta;
    if (nextIdx < 0 || nextIdx >= steps.length) return false;
    ui.modalId = nextIdx; ui.activeTermKey = null;
    rerenderPreservingScroll(renderContent);
    return true;
  }

  function openTutorFor(btn, renderContent) {
    if (!window.ForgeTutor?.open) return;
    const { kb } = getCore();
    const kind = btn.dataset.scAskTutor;
    const { path, scenario } = ensureSelection(kb.scenario_paths || []);
    const inRanking = ui.subView === "ranking";
    const onNoteSaved = () => rerenderPreservingScroll(renderContent);
    const activeStepIdx = ui.modalKind === "step" && ui.modalId !== null ? Number(ui.modalId) : 0;
    const scBind = !inRanking && scenario ? { pathId: path?.id || "", scenarioId: scenario.id, stepIdx: activeStepIdx, onNoteSaved } : {};
    if (kind === "term") {
      const term = btn.dataset.scTermName || "";
      window.ForgeTutor.open({
        ...scBind,
        kind: "term",
        contextKey: `term:${inRanking ? "rank" : scenario?.id || ""}:${term}`,
        title: `术语答疑：${term}`,
        subtitle: !inRanking && scenario ? `${scenario.stage} · ${scenario.title.slice(0, 18)}` : "术语速查",
        contextText: `术语：${term}\n专业定义：${btn.dataset.scTermTech || ""}\n大白话：${btn.dataset.scTermPlain || ""}${!inRanking && scenario ? `\n当前所在业务场景：${scenario.title}\n场景痛点：${scenario.business_pain}` : ""}`,
      });
      return;
    }
    if (kind === "step" && scenario) {
      const idx = Number(btn.dataset.scStepIdx);
      const st = (scenario.flow_steps || [])[idx];
      if (!st) return;
      window.ForgeTutor.open({
        ...scBind,
        stepIdx: idx,
        stepLabel: st.label,
        kind: "step",
        contextKey: `step:${scenario.id}:${idx}`,
        title: `第 ${idx + 1} 步实操答疑：${st.label}`,
        subtitle: `${scenario.stage} · ${path?.topic || ""}`,
        contextText: [
          `业务路径：${path?.title || ""}\n当前场景：${scenario.title}`,
          `当前流程环节（第 ${idx + 1} 步）：${st.label}（${st.detail || ""}）\n输入：${st.inputs || ""}\n产物：${st.outputs || ""}`,
          `操作步骤：\n${st.how_to_steps || ""}`,
          st.code_or_config ? `参考代码/配置示例：\n\`\`\`\n${st.code_or_config}\n\`\`\`` : "",
          `把控验收：${st.controls || ""}`,
        ].filter(Boolean).join("\n"),
      });
      return;
    }
    if (kind === "node") {
      const node = getNodeMap().get(btn.dataset.scNodeId);
      if (!node) return;
      const tradeoffsText = (node.tradeoffs || []).map((t) => `- ${t.option}：适用=${t.when_to_use}；风险/缓解=${t.cost_or_risk}`).join("\n");
      const fmText = (node.failure_modes || []).map((f) => `- 失效：${f.issue} -> 解法：${f.fix}`).join("\n");
      const scContext = inRanking
        ? `关联生产场景（共 ${node.scenario_count || 0} 个）：${(node.used_in_scenarios || []).map((u) => u.scenario_title).join(" / ")}`
        : `当前关联业务场景：${scenario?.title || ""}`;
      window.ForgeTutor.open({
        ...scBind,
        kind: "node",
        contextKey: `node:${inRanking ? "rank" : scenario?.id || ""}:${node.id}`,
        title: `知识点深挖：${node.title}`,
        subtitle: node.topic || "技术知识点",
        contextText: `知识点：${node.title}（${node.topic}）\n本质：${node.summary}\n生活类比：${node.plain_analogy?.title || ""} — ${node.plain_analogy?.body || ""}\n核心机制：\n${node.deep_mechanism}\n架构权衡：\n${tradeoffsText}\n常见失效与解法：\n${fmText}\n${scContext}`,
      });
      return;
    }
    if (scenario) {
      const stepsSummary = (scenario.flow_steps || []).map((s, i) => `${i + 1}. ${s.label}：${s.detail || ""}`).join("\n");
      const promptsSummary = (scenario.thinking_prompts || []).map((q, i) => `${i + 1}. ${q}`).join("\n");
      window.ForgeTutor.open({
        ...scBind,
        kind: "scenario",
        contextKey: `scenario:${scenario.id}`,
        title: `场景带练：${scenario.title}`,
        subtitle: `${scenario.stage} · ${scenario.stage_label}`,
        contextText: `业务路径：${path?.title || ""}\n当前场景（${scenario.stage} ${scenario.stage_label}）：${scenario.title}\n业务痛点：\n${scenario.business_pain}\n破题思考：\n${promptsSummary}\n流程走向：\n${stepsSummary}\n参考落地方案：\n${scenario.solution_blueprint}\n常见踩坑与破局：\n${scenario.common_trap || ""}`,
      });
    }
  }

  function handleClick(target, renderContent) {
    const tutorBtn = target.closest?.("[data-sc-ask-tutor]");
    if (tutorBtn) { openTutorFor(tutorBtn, renderContent); return true; }
    const { path: curPath, scenario: curScenario } = ensureSelection(getCore().kb.scenario_paths || []);
    if (window.ForgeScenariosLab?.handleClick?.(target, curPath, curScenario, () => rerenderPreservingScroll(renderContent))) return true;
    if (target.closest?.("[data-sc-modal-close]") && (!target.closest?.("[data-sc-stop]") || target.closest?.("button[data-sc-modal-close]"))) { closeModal(renderContent, false); return true; }
    if (target.closest?.("[data-sc-term-close]")) { ui.activeTermKey = null; rerenderPreservingScroll(renderContent); return true; }
    if (target.closest?.("[data-sc-toggle-all-terms]")) { ui.showAllTerms = !ui.showAllTerms; rerenderPreservingScroll(renderContent); return true; }
    const termBtn = target.closest?.("[data-sc-term-key]");
    if (termBtn) { const k = termBtn.dataset.scTermKey; ui.activeTermKey = ui.activeTermKey === k ? null : k; rerenderPreservingScroll(renderContent); return true; }
    const subBtn = target.closest?.("[data-sc-subview]");
    if (subBtn) { ui.subView = subBtn.dataset.scSubview || "paths"; setModalState(null, null); rerenderPreservingScroll(renderContent); return true; }
    const rankTopicBtn = target.closest?.("[data-sc-rank-topic]");
    if (rankTopicBtn) { getCore().state.topic = rankTopicBtn.dataset.scRankTopic || "all"; rerenderPreservingScroll(renderContent); return true; }
    if (target.closest?.("[data-sc-rank-cross]")) { ui.rankCrossPathOnly = !ui.rankCrossPathOnly; rerenderPreservingScroll(renderContent); return true; }
    const pathBtn = target.closest?.("[data-sc-select-path]");
    if (pathBtn) { ui.activePathId = pathBtn.dataset.scSelectPath; ui.activeScenarioId = null; ui.showAllTerms = false; setModalState(null, null); renderContent(); onStateChange?.(); return true; }
    const scBtn = target.closest?.("[data-sc-select-scenario]");
    if (scBtn) { ui.activeScenarioId = scBtn.dataset.scSelectScenario; ui.showAllTerms = false; setModalState(null, null); renderContent(); onStateChange?.(); return true; }
    const stepBtn = target.closest?.("[data-sc-open-step]");
    if (stepBtn && !stepBtn.disabled) { setModalState("step", Number(stepBtn.dataset.scOpenStep)); rerenderPreservingScroll(renderContent); return true; }
    const nodeBtn = target.closest?.("[data-sc-open-node]");
    if (nodeBtn) {
      const fromStep = nodeBtn.dataset.scFromStep !== undefined ? Number(nodeBtn.dataset.scFromStep) : null;
      setModalState("node", nodeBtn.dataset.scOpenNode, fromStep);
      rerenderPreservingScroll(renderContent);
      return true;
    }
    const solBtn = target.closest?.("[data-sc-open-solution]");
    if (solBtn) { setModalState("solution", solBtn.dataset.scOpenSolution); rerenderPreservingScroll(renderContent); return true; }
    const jumpBtn = target.closest?.("[data-sc-jump-scenario]");
    if (jumpBtn) { ui.subView = "paths"; ui.activePathId = jumpBtn.dataset.scJumpPath; ui.activeScenarioId = jumpBtn.dataset.scJumpScenario; ui.showAllTerms = false; setModalState(null, null); renderContent(); onStateChange?.(); return true; }
    return false;
  }

  function handleChange(target, renderContent) {
    if (target?.id !== "scPathSelect") return false;
    ui.activePathId = target.value; ui.activeScenarioId = null; ui.showAllTerms = false; setModalState(null, null);
    renderContent(); onStateChange?.();
    return true;
  }

  function getRouteParams() {
    if (ui.subView === "ranking") return { scview: "ranking", node: ui.modalKind === "node" ? ui.modalId : "" };
    return { path: ui.activePathId || "", sc: ui.activeScenarioId || "", node: ui.modalKind === "node" ? ui.modalId : "", step: ui.modalKind === "step" && ui.modalId !== null ? String(ui.modalId + 1) : "" };
  }

  function applyRouteParams(params) {
    if (!params) return;
    if (params.scview === "ranking") ui.subView = "ranking";
    else if (params.path || params.sc) ui.subView = "paths";
    if (params.path) ui.activePathId = params.path;
    if (params.sc) ui.activeScenarioId = params.sc;
    if (params.node) { ui.modalKind = "node"; ui.modalId = params.node; }
    else if (params.step && !Number.isNaN(Number(params.step))) { ui.modalKind = "step"; ui.modalId = Math.max(0, Number(params.step) - 1); }
  }

  function getHeaderBadgeText(filteredPaths) {
    return ui.subView === "ranking" ? `${getFilteredRankingNodes().length} 个知识点` : `${(filteredPaths || []).length} 条路径`;
  }

  window.ForgeScenariosView = {
    renderView, handleClick, handleChange, closeModal, stepModal, renderMdBlocks,
    getRouteParams, applyRouteParams, getHeaderBadgeText,
    isModalOpen: () => Boolean(ui.modalKind) || Boolean(window.ForgeScenariosLab?.isModalOpen?.()),
    bindStateChange: (fn) => { onStateChange = typeof fn === "function" ? fn : null; },
  };
})();
