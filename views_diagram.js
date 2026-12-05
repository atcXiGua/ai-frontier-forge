(() => {
  let diagramPlayTimer = null;

  function getDiagramRuntime(d) {
    const { state } = window.ForgeCore;
    if (!state.diagramState[d.id]) {
      state.diagramState[d.id] = { step: 0, inspectedNodeId: null, playing: true };
    }
    return state.diagramState[d.id];
  }

  function renderDiagramDetailInner(d, rt) {
    const { escapeHtml, renderInlineMarkdown, fi } = window.ForgeCore;
    const stage = d.stages[rt.step] || d.stages[0];
    const inspectedNode = rt.inspectedNodeId ? d.nodes.find((n) => n.id === rt.inspectedNodeId) : null;
    if (inspectedNode) {
      return `
        <div class="diagram-detail-head">
          <span class="badge">${escapeHtml(inspectedNode.badge)}</span>
          <button type="button" class="btn btn-ghost btn-xs diagram-back-stage-btn">返回当前步骤 (${rt.step + 1}/${d.stages.length})</button>
        </div>
        <h3 style="margin: 6px 0 8px;">${escapeHtml(inspectedNode.title)}</h3>
        <p class="section-text">${renderInlineMarkdown(inspectedNode.summary)}</p>
        <div class="pitfall-grid" style="margin-top: 12px;">
          <div class="pitfall-cell">
            <div class="section-heading">${fi("bulb")} 典型示例</div>
            <p class="section-text">${renderInlineMarkdown(inspectedNode.example)}</p>
          </div>
          <div class="pitfall-cell">
            <div class="section-heading">${fi("alert", "fi-warn")} 架构红线</div>
            <p class="section-text">${renderInlineMarkdown(inspectedNode.redline)}</p>
          </div>
        </div>`;
    }
    return `
      <div class="diagram-detail-head">
        <span class="badge">阶段 ${rt.step + 1} / ${d.stages.length} · ${escapeHtml(stage.title)}</span>
        <span class="stat-sub">提示：可直接点击上方任意节点查看详解</span>
      </div>
      <p class="section-text" style="margin-top: 8px;">${renderInlineMarkdown(stage.desc)}</p>
      <div class="pitfall-grid" style="margin-top: 12px;">
        <div class="pitfall-cell">
          <div class="section-heading">${fi("wrench")} 工程要点</div>
          <p class="section-text">${renderInlineMarkdown(stage.engineering_point)}</p>
        </div>
        <div class="pitfall-cell">
          <div class="section-heading">${fi("overview")} 实测案例</div>
          <p class="section-text">${renderInlineMarkdown(stage.case_study)}</p>
        </div>
      </div>`;
  }

  function renderDiagrams(items) {
    const { escapeHtml, fi } = window.ForgeCore;
    return items
      .map((d) => {
        if (d.locked && window.ForgeVault?.renderLockedDiagramCard) return window.ForgeVault.renderLockedDiagramCard(d);
        const rt = getDiagramRuntime(d);
        const stage = d.stages[rt.step] || d.stages[0];
        const inspectedNode = rt.inspectedNodeId ? d.nodes.find((n) => n.id === rt.inspectedNodeId) : null;

        const edgesSvg = d.edges
          .map((e) => {
            const active = !inspectedNode && stage.active_edges.includes(e.id);
            const marker = active ? "url(#arrow-active)" : "url(#arrow-muted)";
            const pillHtml = e.pill
              ? `<g class="edge-pill-group ${active ? "is-active" : ""}" data-edge-pill="${escapeHtml(e.id)}">
                   <rect class="edge-pill-bg" x="${e.pill.x}" y="${e.pill.y}" width="${e.pill.w}" height="22" rx="11"></rect>
                   <text class="edge-pill-text" x="${e.pill.x + e.pill.w / 2}" y="${e.pill.y + 14.5}">${escapeHtml(e.pill.text)}</text>
                 </g>`
              : "";
            return `<path class="flow-edge ${active ? "is-active" : ""}" data-edge-id="${escapeHtml(e.id)}" d="${e.d}" marker-end="${marker}"></path>${pillHtml}`;
          })
          .join("");

        const nodesSvg = d.nodes
          .map((n) => {
            const isInspected = inspectedNode && inspectedNode.id === n.id;
            const isActive = !inspectedNode && stage.active_nodes.includes(n.id);
            const cx = n.x + n.w / 2;
            const cy = n.y + n.h / 2;
            const cls = [
              "mem-node",
              n.kind === "engine" ? "is-engine" : "",
              isActive ? "is-active" : "",
              isInspected ? "is-inspected" : "",
            ]
              .filter(Boolean)
              .join(" ");
            const textLines = n.sub2
              ? `<text class="node-title" x="${cx}" y="${cy - 14}">${escapeHtml(n.label)}</text>
                 <text class="node-sub" x="${cx}" y="${cy + 6}">${escapeHtml(n.sub)}</text>
                 <text class="node-sub" x="${cx}" y="${cy + 24}">${escapeHtml(n.sub2)}</text>`
              : `<text class="node-title" x="${cx}" y="${cy - 4}">${escapeHtml(n.label)}</text>
                 <text class="node-sub" x="${cx}" y="${cy + 14}">${escapeHtml(n.sub)}</text>`;
            return `<g class="${cls}" data-node-id="${escapeHtml(n.id)}" role="button" tabindex="0">
                      <rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="${n.rx}"></rect>
                      ${textLines}
                    </g>`;
          })
          .join("");

        return `
        <article id="card-${escapeHtml(d.id)}" class="card diagram-card" data-diagram-id="${escapeHtml(d.id)}">
          <div class="card-header">
            <div>
              <h2 class="card-title">${escapeHtml(d.title)}</h2>
              <div class="badges">
                <span class="badge badge-vendor-${escapeHtml(d.vendor_id || "community")}">${escapeHtml(d.vendor)}</span>
                <span class="badge">${escapeHtml(d.topic)}</span>
                <span class="badge badge-green">交互动态图解</span>
              </div>
            </div>
            <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
              <button type="button" class="btn btn-ghost btn-sm share-diagram-btn" data-diagram-id="${escapeHtml(d.id)}">${fi("share")} 分享</button>
              <button type="button" class="btn btn-primary btn-sm diagram-play-btn">${rt.playing ? `${fi("pause")} 暂停演示` : `${fi("play")} 自动播放`}</button>
            </div>
          </div>
          <p class="stat-mini-desc">${escapeHtml(d.subtitle)}</p>

          <div class="diagram-stage-wrap">
            <svg class="diagram-svg" viewBox="${escapeHtml(d.viewBox || "0 0 680 416")}" role="img" aria-label="${escapeHtml(d.title)}">
              <defs>
                <marker id="arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8"></path>
                </marker>
                <marker id="arrow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8"></path>
                </marker>
              </defs>
              ${edgesSvg}
              ${nodesSvg}
            </svg>
          </div>

          <div class="diagram-controls">
            <div class="diagram-nav-left">
              <button type="button" class="btn btn-xs diagram-prev-btn">← 上一步</button>
              <span class="stat-sub diagram-step-counter"><strong>${rt.step + 1} / ${d.stages.length}</strong></span>
              <button type="button" class="btn btn-xs diagram-next-btn">下一步 →</button>
            </div>
            <div class="step-dots">
              ${d.stages
                .map(
                  (st, i) =>
                    `<button type="button" class="step-dot ${i === rt.step && !inspectedNode ? "active" : ""}" data-step="${i}" title="${escapeHtml(st.title)}"></button>`
                )
                .join("")}
            </div>
          </div>

          <div class="diagram-detail-panel">${renderDiagramDetailInner(d, rt)}</div>

          <div class="evidence-box">
            来源：${window.ForgePrimer ? window.ForgePrimer.renderSourceLink(d) : `<a href="${escapeHtml(d.source_url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(d.source_title)} ↗</a>`}
          </div>
        </article>`;
      })
      .join("");
  }

  function updateDiagramCardInPlace(card, d) {
    const { fi } = window.ForgeCore;
    const rt = getDiagramRuntime(d);
    const stage = d.stages[rt.step] || d.stages[0];
    const inspectedNode = rt.inspectedNodeId ? d.nodes.find((n) => n.id === rt.inspectedNodeId) : null;

    card.querySelectorAll(".flow-edge").forEach((el) => {
      const active = !inspectedNode && stage.active_edges.includes(el.dataset.edgeId);
      el.classList.toggle("is-active", active);
      el.setAttribute("marker-end", active ? "url(#arrow-active)" : "url(#arrow-muted)");
    });
    card.querySelectorAll(".edge-pill-group").forEach((el) => {
      const active = !inspectedNode && stage.active_edges.includes(el.dataset.edgePill);
      el.classList.toggle("is-active", active);
    });
    card.querySelectorAll(".mem-node").forEach((el) => {
      const nid = el.dataset.nodeId;
      el.classList.toggle("is-inspected", Boolean(inspectedNode && inspectedNode.id === nid));
      el.classList.toggle("is-active", !inspectedNode && stage.active_nodes.includes(nid));
    });
    const counter = card.querySelector(".diagram-step-counter");
    if (counter) counter.innerHTML = `<strong>${rt.step + 1} / ${d.stages.length}</strong>`;
    const playBtn = card.querySelector(".diagram-play-btn");
    if (playBtn) playBtn.innerHTML = rt.playing ? `${fi("pause")} 暂停演示` : `${fi("play")} 自动播放`;
    card.querySelectorAll(".step-dot").forEach((dot) => {
      dot.classList.toggle("active", Number(dot.dataset.step) === rt.step && !inspectedNode);
    });
    const panel = card.querySelector(".diagram-detail-panel");
    if (panel) panel.innerHTML = renderDiagramDetailInner(d, rt);
  }

  function syncDiagramAutoPlay() {
    const { kb, state } = window.ForgeCore;
    clearInterval(diagramPlayTimer);
    diagramPlayTimer = null;
    if (state.tab !== "diagrams") return;
    const activePlay = kb.diagrams.some((d) => {
      if (d.locked || !Array.isArray(d.stages) || !d.stages.length) return false;
      const rt = getDiagramRuntime(d);
      return rt.playing && !rt.inspectedNodeId;
    });
    if (!activePlay) return;
    diagramPlayTimer = setInterval(() => {
      if (state.tab !== "diagrams") return;
      for (const d of kb.diagrams) {
        if (d.locked || !Array.isArray(d.stages) || d.stages.length <= 1) continue;
        const rt = getDiagramRuntime(d);
        if (rt.playing && !rt.inspectedNodeId) {
          rt.step = (rt.step + 1) % d.stages.length;
          const card = document.querySelector(`.diagram-card[data-diagram-id="${CSS.escape(d.id)}"]`);
          if (card) updateDiagramCardInPlace(card, d);
        }
      }
    }, 3200);
  }

  function handleDiagramClick(target) {
    const { diagramById } = window.ForgeCore;
    const diagCard = target.closest(".diagram-card");
    if (!diagCard) return false;
    const d = diagramById.get(diagCard.dataset.diagramId);
    if (!d || d.locked) return false;
    const rt = getDiagramRuntime(d);

    if (target.closest(".diagram-play-btn")) {
      rt.playing = !rt.playing;
      if (rt.playing) rt.inspectedNodeId = null;
    } else if (target.closest(".diagram-prev-btn")) {
      rt.playing = false;
      rt.inspectedNodeId = null;
      rt.step = (rt.step - 1 + d.stages.length) % d.stages.length;
    } else if (target.closest(".diagram-next-btn")) {
      rt.playing = false;
      rt.inspectedNodeId = null;
      rt.step = (rt.step + 1) % d.stages.length;
    } else if (target.closest(".step-dot")) {
      rt.playing = false;
      rt.inspectedNodeId = null;
      rt.step = Number(target.closest(".step-dot").dataset.step) || 0;
    } else if (target.closest(".mem-node")) {
      rt.playing = false;
      rt.inspectedNodeId = target.closest(".mem-node").dataset.nodeId;
    } else if (target.closest(".diagram-back-stage-btn")) {
      rt.inspectedNodeId = null;
    } else {
      return false;
    }

    updateDiagramCardInPlace(diagCard, d);
    syncDiagramAutoPlay();
    return true;
  }

  window.ForgeDiagramView = {
    renderDiagrams,
    syncDiagramAutoPlay,
    handleDiagramClick,
  };
})();
