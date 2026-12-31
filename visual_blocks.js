(() => {
  // Zero-dependency, theme-aware visual diagram renderer for AI Frontier Forge.
  // Supports four declarative engineering visuals: flow, layers, bars, diff.
  const fi = (name, cls) => (window.ForgeIcons ? window.ForgeIcons.svg(name, cls) : "");

  const VALID_TONES = new Set(["normal", "info", "ok", "warn", "danger"]);
  const toneCls = (t) => (VALID_TONES.has(t) ? `tone-${t}` : "tone-normal");

  function renderFlow(block, esc, md) {
    const steps = Array.isArray(block.steps) ? block.steps : [];
    if (!steps.length) return "";
    const arrowSvg =
      '<span class="vb-flow-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>';
    const nodesHtml = steps
      .map((st, idx) => {
        const badge = st.badge ? `<span class="vb-node-badge">${esc(st.badge)}</span>` : "";
        const sub = st.sub ? `<div class="vb-node-sub">${md(st.sub)}</div>` : "";
        return `
          <div class="vb-flow-node ${toneCls(st.tone)}">
            <div class="vb-node-top">
              <span class="vb-node-idx">${String(idx + 1).padStart(2, "0")}</span>
              ${badge}
            </div>
            <div class="vb-node-label">${md(st.label || "")}</div>
            ${sub}
          </div>`;
      })
      .join(arrowSvg);
    return `<div class="vb-flow-track">${nodesHtml}</div>`;
  }

  function renderLayers(block, esc, md) {
    const layers = Array.isArray(block.layers) ? block.layers : [];
    if (!layers.length) return "";
    const rows = layers
      .map((ly, idx) => {
        const chips = Array.isArray(ly.chips) && ly.chips.length
          ? `<div class="vb-layer-chips">${ly.chips.map((c) => `<span class="vb-chip">${esc(c)}</span>`).join("")}</div>`
          : "";
        return `
          <div class="vb-layer-row ${toneCls(ly.tone)}">
            <div class="vb-layer-meta">
              <span class="vb-layer-tag">${esc(ly.tag || `L${idx + 1}`)}</span>
              <strong class="vb-layer-title">${esc(ly.title || "")}</strong>
            </div>
            <div class="vb-layer-body">
              <p class="vb-layer-desc">${md(ly.desc || "")}</p>
              ${chips}
            </div>
          </div>`;
      })
      .join("");
    return `<div class="vb-layers-stack">${rows}</div>`;
  }

  function renderBars(block, esc, md) {
    const items = Array.isArray(block.items) ? block.items : [];
    if (!items.length) return "";
    const rows = items
      .map((it) => {
        const pct = Math.max(4, Math.min(100, Number(it.pct) || 0));
        const note = it.note ? `<div class="vb-bar-note">${md(it.note)}</div>` : "";
        return `
          <div class="vb-bar-row ${toneCls(it.tone)}">
            <div class="vb-bar-head">
              <span class="vb-bar-label">${md(it.label || "")}</span>
              <strong class="vb-bar-val">${esc(it.value || "")}</strong>
            </div>
            <div class="vb-bar-track"><div class="vb-bar-fill" style="width:${pct}%"></div></div>
            ${note}
          </div>`;
      })
      .join("");
    return `<div class="vb-bars-list">${rows}</div>`;
  }

  function renderDiff(block, esc, md) {
    const renderSide = (sideCls, iconName, title, code, points) => {
      const codeStr = Array.isArray(code) ? code.join("\n") : String(code || "");
      const codeHtml = codeStr.trim() ? `<pre class="vb-diff-pre"><code>${esc(codeStr)}</code></pre>` : "";
      const pts = Array.isArray(points) && points.length
        ? `<ul class="vb-diff-list">${points.map((p) => `<li>${md(p)}</li>`).join("")}</ul>`
        : "";
      return `
        <div class="vb-diff-col ${sideCls}">
          <div class="vb-diff-head">${fi(iconName)} <span>${esc(title || "")}</span></div>
          ${codeHtml}
          ${pts}
        </div>`;
    };
    return `
      <div class="vb-diff-grid">
        ${renderSide("is-bad", "alert", block.left_title || "反例 / 常见踩坑", block.left_code, block.left_points)}
        ${renderSide("is-good", "checkCircle", block.right_title || "正解 / 生产方案", block.right_code, block.right_points)}
      </div>`;
  }

  function renderBlock(block, esc, md) {
    if (!block || typeof block !== "object") return "";
    const kind = String(block.type || "").toLowerCase();
    const kindBadge = {
      flow: "架构流程图",
      layers: "分层架构栈",
      bars: "实测数据对比",
      diff: "正反工程对照",
    }[kind];
    if (!kindBadge) return "";

    let inner = "";
    if (kind === "flow") inner = renderFlow(block, esc, md);
    else if (kind === "layers") inner = renderLayers(block, esc, md);
    else if (kind === "bars") inner = renderBars(block, esc, md);
    else if (kind === "diff") inner = renderDiff(block, esc, md);
    if (!inner) return "";

    const caption = block.caption ? `<figcaption class="vb-caption">${md(block.caption)}</figcaption>` : "";
    return `
      <figure class="vb-card vb-kind-${esc(kind)}">
        <div class="vb-card-head">
          <span class="vb-kind-pill">${fi("diagrams")} ${esc(kindBadge)}</span>
          <span class="vb-card-title">${esc(block.title || "")}</span>
        </div>
        <div class="vb-card-body">${inner}</div>
        ${caption}
      </figure>`;
  }

  function renderList(blocks, esc, md) {
    if (!Array.isArray(blocks) || !blocks.length) return "";
    return blocks.map((b) => renderBlock(b, esc, md)).filter(Boolean).join("");
  }

  window.ForgeVisuals = { renderBlock, renderList };
})();
