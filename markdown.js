(() => {
  // AI Frontier Forge — Unified Zero-Dependency Markdown & Math Engine
  // Delegates syntax highlighting to window.ForgeHighlight (markdown_highlight.js).

  const fi = (name, cls) => (window.ForgeIcons ? window.ForgeIcons.svg(name, cls) : "");
  const hl = () => window.ForgeHighlight || null;

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function joinLines(val) {
    if (Array.isArray(val)) return val.join("\n");
    return String(val ?? "");
  }

  const SAFE_HREF_PREFIXES = ["https://", "http://", "mailto:", "primer://", "/", "./", "#"];

  function isSafeHref(rawUrl) {
    const u = String(rawUrl || "").trim().toLowerCase();
    return Boolean(u) && SAFE_HREF_PREFIXES.some((p) => u.startsWith(p));
  }

  function highlightCode(code, lang) {
    return hl()?.highlightCode ? hl().highlightCode(code, lang) : escapeHtml(code);
  }

  function normalizeLang(lang) {
    return hl()?.normalizeLang ? hl().normalizeLang(lang) : String(lang || "").trim().toLowerCase();
  }

  // ==================== Inline Math (Currency-Safe) ====================

  const LATEX_SYMBOLS = {
    cdot: "·", times: "×", div: "÷", pm: "±", mp: "∓",
    dots: "…", ldots: "…", cdots: "⋯",
    leftarrow: "←", gets: "←", rightarrow: "→", to: "→", leftrightarrow: "↔",
    Rightarrow: "⇒", Leftarrow: "⇐", Leftrightarrow: "⇔",
    le: "≤", leq: "≤", ge: "≥", geq: "≥", ne: "≠", neq: "≠",
    approx: "≈", equiv: "≡", sim: "∼", propto: "∝", infty: "∞",
    in: "∈", notin: "∉", subset: "⊂", subseteq: "⊆", cup: "∪", cap: "∩",
    forall: "∀", exists: "∃", nabla: "∇", partial: "∂", sum: "∑", prod: "∏", int: "∫",
    alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε",
    theta: "θ", lambda: "λ", mu: "μ", pi: "π", rho: "ρ", sigma: "σ", tau: "τ", phi: "φ", omega: "ω",
    Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Pi: "Π", Sigma: "Σ", Omega: "Ω",
    ell: "ℓ", quad: " ", qquad: "  ",
  };

  function isLikelyMathExpr(expr) {
    if (!expr || expr.length > 100 || /^\s|\s$/.test(expr)) return false;
    if (/[\u4e00-\u9fa5\u3000-\u303f\uff00-\uffef]/.test(expr)) return false;
    if (/[~`*]/.test(expr) && !/\\/.test(expr) && !/[a-zA-Z]\s*\*/.test(expr)) return false;
    if (/^\d[\d,.]*(\s*[KkMmBb])?(\/[A-Za-z0-9]+)?$/.test(expr)) return false;
    return /\\[a-zA-Z]+|[_^]|[πσαβγλθμΔΣΩ]|^[a-zA-Z]$|[a-zA-Z].*[=+\-*/<>()]|[=+\-*/<>()].*[a-zA-Z]/.test(expr);
  }

  function formatMathHtml(escapedExpr) {
    return escapedExpr
      .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '<span class="md-math-frac"><span class="md-math-num">$1</span><span class="md-math-den">$2</span></span>')
      .replace(/\\sqrt\{([^{}]+)\}/g, '√<span class="md-math-sqrt">$1</span>')
      .replace(/\\(?:text|mathrm|operatorname)\{([^{}]+)\}/g, '<span class="md-math-rm">$1</span>')
      .replace(/\\(log|ln|exp|sin|cos|tan|min|max|arg|lim|softmax|sigmoid)\b/g, '<span class="md-math-rm">$1</span>')
      .replace(/\\([a-zA-Z]+)/g, (_, name) => (Object.prototype.hasOwnProperty.call(LATEX_SYMBOLS, name) ? LATEX_SYMBOLS[name] : name))
      .replace(/\\[,;:! ]/g, " ")
      .replace(/\^\{([^{}]+)\}/g, "<sup>$1</sup>")
      .replace(/_\{([^{}]+)\}/g, "<sub>$1</sub>")
      .replace(/\^([A-Za-z0-9+\-])/g, "<sup>$1</sup>")
      .replace(/_([A-Za-z0-9+\-])/g, "<sub>$1</sub>");
  }

  // ==================== Inline Markdown ====================

  function applyInlineEmphasis(text) {
    return text
      .replace(/\*\*\*((?:(?!\*\*\*).)+?)\*\*\*/g, "<strong><em>$1</em></strong>")
      .replace(/\*\*((?:(?!\*\*).)+?)\*\*/g, (m, inner) => (inner.trim() ? `<strong>${inner}</strong>` : m))
      .replace(/~~(?!\s)([^~\n]+?)(?<!\s)~~/g, "<del>$1</del>")
      .replace(/(^|[^A-Za-z0-9*])\*(?!\s)([^*\n]+?)(?<!\s)\*(?![A-Za-z0-9*])/g, "$1<em>$2</em>")
      .replace(/(^|[\s(（【「])_(?!\s)([^_\n]+?)(?<!\s)_(?=$|[\s.,;:!?）)】」])/g, "$1<em>$2</em>");
  }

  function renderInline(str, options = {}) {
    let text = escapeHtml(str);
    if (!text) return "";

    const tokens = [];
    const stash = (html) => {
      const idx = tokens.length;
      tokens.push(html);
      return `\uE000${idx}\uE001`;
    };

    text = text.replace(/``([^\n]+?)``/g, (_, code) => stash(`<code class="inline-code">${code.trim()}</code>`));
    text = text.replace(/`([^`\n]+?)`/g, (_, code) => stash(`<code class="inline-code">${code}</code>`));

    if (options.math !== false) {
      text = text.replace(/(^|[^\\$])\$([^$\n]{1,100})\$(?![0-9$])/g, (full, prefix, expr) => {
        if (!isLikelyMathExpr(expr)) return full;
        return `${prefix}${stash(`<span class="md-math">${formatMathHtml(expr)}</span>`)}`;
      });
    }

    if (!options.noLinks) {
      text = text.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (full, label, href, title) => {
        if (!isSafeHref(href)) return full;
        const inner = applyInlineEmphasis(label).replace(/\uE000(\d+)\uE001/g, (_, idx) => tokens[Number(idx)] ?? "");
        const titleAttr = title ? ` title="${title}"` : "";
        const extAttrs = /^https?:\/\//i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : "";
        return stash(`<a class="md-link" href="${href}"${titleAttr}${extAttrs}>${inner}</a>`);
      });
      text = text.replace(/&lt;(https?:\/\/[^\s&<>]+)&gt;/g, (_, href) =>
        stash(`<a class="md-link" href="${href}" target="_blank" rel="noopener noreferrer">${href}</a>`)
      );
    }

    text = applyInlineEmphasis(text);

    let guard = 0;
    while (text.includes("\uE000") && guard < 4) {
      text = text.replace(/\uE000(\d+)\uE001/g, (_, idx) => tokens[Number(idx)] ?? "");
      guard += 1;
    }
    return text;
  }

  // ==================== Block-Level Markdown Parser ====================

  function getIndentWidth(line) {
    let w = 0;
    for (let i = 0; i < line.length; i += 1) {
      if (line[i] === " ") w += 1;
      else if (line[i] === "\t") w += 2;
      else break;
    }
    return w;
  }

  function splitTableRow(ln) {
    const trimmed = ln.trim().replace(/^\|/, "").replace(/\|$/, "");
    const cells = [];
    let cur = "";
    let inCode = false;
    for (let i = 0; i < trimmed.length; i += 1) {
      const ch = trimmed[i];
      if (ch === "\\" && trimmed[i + 1] === "|") { cur += "|"; i += 1; continue; }
      if (ch === "`") { inCode = !inCode; cur += ch; continue; }
      if (ch === "|" && !inCode) { cells.push(cur.trim()); cur = ""; continue; }
      cur += ch;
    }
    cells.push(cur.trim());
    return cells;
  }

  const isTableSep = (ln) => ln.includes("-") && /^\|?(\s*:?-{2,}:?\s*\|)+(\s*:?-{2,}:?\s*)?\|?$/.test(ln.trim());
  const isFenceStart = (t) => /^(```+|~~~+)/.test(t);
  const isHrLine = (t) => /^(-{3,}|\*{3,}|_{3,})$/.test(t);
  const isHeadingLine = (t) => /^(#{1,6})\s+(.+)$/.test(t);

  function parseTableAlignments(sepLine) {
    return splitTableRow(sepLine).map((cell) => {
      const left = cell.startsWith(":");
      const right = cell.endsWith(":");
      if (left && right) return "center";
      if (right) return "right";
      return left ? "left" : "";
    });
  }

  function matchListItem(line) {
    const indent = getIndentWidth(line);
    const trimmed = line.trim();
    const ul = trimmed.match(/^[-*+]\s+(.*)$/);
    if (ul) return { type: "ul", indent, text: ul[1], start: 1 };
    const ol = trimmed.match(/^(\d+)\.\s+(.*)$/);
    if (ol) return { type: "ol", indent, text: ol[2], start: Number(ol[1]) || 1 };
    return null;
  }

  function renderCodeBlockHtml(codeText, rawLang, opts) {
    const lang = normalizeLang(rawLang);
    const diagram = hl()?.isAsciiDiagram ? hl().isAsciiDiagram(codeText, lang) : false;
    const displayLang = hl()?.getLangLabel ? hl().getLangLabel(rawLang, diagram) : (rawLang ? rawLang.toUpperCase() : "CODE");
    const highlighted = diagram ? escapeHtml(codeText) : highlightCode(codeText, lang);
    const showCopy = opts.copyableCode !== false;
    const preCls = diagram ? "md-code-pre is-diagram" : "md-code-pre";
    const langCls = lang ? ` lang-${escapeHtml(lang)}` : "";

    return `<div class="md-code-block${diagram ? " is-diagram" : ""}">
      <div class="md-code-head">
        <span class="md-code-lang">${escapeHtml(displayLang)}</span>
        ${showCopy ? `<button type="button" class="md-code-copy-btn" data-md-copy-code="1" aria-label="复制代码">${fi("copy")}<span class="md-code-copy-label">复制</span></button>` : ""}
      </div>
      <pre class="${preCls}"><code class="md-code-body${langCls}">${highlighted}</code></pre>
    </div>`;
  }

  function parseFencedCode(lines, startIdx, opts) {
    const trimmed = lines[startIdx].trim();
    const fenceMatch = trimmed.match(/^(```+|~~~+)(.*)$/);
    const fenceChar = fenceMatch[1][0];
    const fenceLen = fenceMatch[1].length;
    const rawLang = (fenceMatch[2] || "").trim();
    const baseIndent = getIndentWidth(lines[startIdx]);
    const codeLines = [];
    let i = startIdx + 1;
    const closeRe = new RegExp(`^${fenceChar}{${fenceLen},}\\s*$`);
    while (i < lines.length && !closeRe.test(lines[i].trim())) {
      const ln = lines[i];
      codeLines.push(baseIndent > 0 ? ln.replace(new RegExp(`^ {0,${baseIndent}}`), "") : ln);
      i += 1;
    }
    if (i < lines.length) i += 1;
    return { html: renderCodeBlockHtml(codeLines.join("\n"), rawLang, opts), nextIdx: i };
  }

  function renderListItemText(rawText, inlineFn) {
    const task = rawText.match(/^\[( |x|X)\]\s+(.*)$/);
    if (task) {
      const checked = task[1].toLowerCase() === "x";
      return {
        isTask: true,
        html: `<span class="md-task-box${checked ? " is-checked" : ""}" aria-hidden="true">${checked ? fi("check") : ""}</span><span class="md-task-label">${inlineFn(task[2])}</span>`,
      };
    }
    return { isTask: false, html: inlineFn(rawText) };
  }

  function parseList(lines, startIdx, opts, inlineFn, depth = 0) {
    const first = matchListItem(lines[startIdx]);
    if (!first) return { html: "", nextIdx: startIdx };

    const { type: listType, indent: baseIndent, start: startNum } = first;
    const items = [];
    let i = startIdx;

    while (i < lines.length) {
      const curMatch = matchListItem(lines[i]);
      if (!curMatch || curMatch.type !== listType || Math.abs(curMatch.indent - baseIndent) > 1) break;

      const itemInfo = renderListItemText(curMatch.text, inlineFn);
      const bodyParts = [itemInfo.html];
      const childBlocks = [];
      i += 1;

      while (i < lines.length) {
        if (!lines[i].trim()) {
          let peek = i;
          while (peek < lines.length && !lines[peek].trim()) peek += 1;
          if (peek >= lines.length) { i = peek; break; }
          const nextTrim = lines[peek].trim();
          const nextIndent = getIndentWidth(lines[peek]);
          const nextItem = matchListItem(lines[peek]);
          if (nextItem && nextItem.type === listType && Math.abs(nextItem.indent - baseIndent) <= 1) { i = peek; break; }
          if (nextIndent > baseIndent && (nextItem || isFenceStart(nextTrim))) { i = peek; continue; }
          i = peek;
          break;
        }

        const line = lines[i];
        const trimmed = line.trim();
        const indent = getIndentWidth(line);
        const nextItem = matchListItem(line);

        if (nextItem && indent <= baseIndent + 1) break;
        if (nextItem && indent > baseIndent + 1) {
          const sub = parseList(lines, i, opts, inlineFn, depth + 1);
          if (sub.html) childBlocks.push(sub.html);
          i = sub.nextIdx;
          continue;
        }
        if (indent > baseIndent && isFenceStart(trimmed)) {
          const fenced = parseFencedCode(lines, i, opts);
          childBlocks.push(fenced.html);
          i = fenced.nextIdx;
          continue;
        }
        if (indent > baseIndent && trimmed.startsWith(">")) {
          const qLines = [];
          while (i < lines.length && lines[i].trim().startsWith(">")) {
            qLines.push(lines[i].trim().replace(/^>\s?/, ""));
            i += 1;
          }
          childBlocks.push(`<blockquote class="md-quote">${renderBlocksInner(qLines, opts, inlineFn)}</blockquote>`);
          continue;
        }
        if (indent <= baseIndent && (isFenceStart(trimmed) || isHeadingLine(trimmed) || isHrLine(trimmed) || trimmed.startsWith(">"))) break;
        if (indent > baseIndent) {
          bodyParts.push(`<br />${inlineFn(trimmed)}`);
          i += 1;
          continue;
        }
        break;
      }

      items.push(`<li${itemInfo.isTask ? ' class="md-task-item"' : ""}>${bodyParts.join("")}${childBlocks.join("")}</li>`);
    }

    const cls = depth > 0 ? (listType === "ol" ? "md-sublist md-olist" : "md-sublist md-list") : listType === "ol" ? "md-olist" : "md-list";
    const startAttr = listType === "ol" && startNum !== 1 ? ` start="${startNum}"` : "";
    return { html: `<${listType} class="${cls}"${startAttr}>${items.join("")}</${listType}>`, nextIdx: i };
  }

  function renderBlocksInner(lines, opts, inlineFn) {
    const out = [];
    const visualsMap = opts.visualsMap || null;
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();
      if (!trimmed) { i += 1; continue; }

      if (visualsMap) {
        const visMatch = trimmed.match(/^\[visual:([a-zA-Z0-9_-]+)\]$/);
        if (visMatch && visualsMap[visMatch[1]] && window.ForgeVisuals?.renderBlock) {
          out.push(window.ForgeVisuals.renderBlock(visualsMap[visMatch[1]], escapeHtml, inlineFn));
          i += 1;
          continue;
        }
      }

      if (isFenceStart(trimmed)) {
        const fenced = parseFencedCode(lines, i, opts);
        out.push(fenced.html);
        i = fenced.nextIdx;
        continue;
      }

      if (trimmed.startsWith("$$")) {
        if (trimmed.length > 4 && trimmed.endsWith("$$")) {
          out.push(`<div class="md-math-block"><span class="md-math">${formatMathHtml(escapeHtml(trimmed.slice(2, -2).trim()))}</span></div>`);
          i += 1;
          continue;
        }
        const mLines = [];
        i += 1;
        while (i < lines.length && !lines[i].trim().startsWith("$$")) { mLines.push(lines[i].trim()); i += 1; }
        if (i < lines.length) i += 1;
        out.push(`<div class="md-math-block"><span class="md-math">${formatMathHtml(escapeHtml(mLines.join(" ")))}</span></div>`);
        continue;
      }

      if (isHrLine(trimmed)) { out.push('<hr class="md-hr" />'); i += 1; continue; }

      const hMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
      if (hMatch) {
        const rawLvl = hMatch[1].length;
        const tagLvl = Math.min(Math.max(rawLvl, 2), 4);
        const clsLvl = Math.min(rawLvl, 4);
        out.push(`<h${tagLvl} class="md-h${clsLvl}">${inlineFn(hMatch[2].replace(/\s+#+\s*$/, ""))}</h${tagLvl}>`);
        i += 1;
        continue;
      }

      if (trimmed.startsWith(">")) {
        const qLines = [];
        while (i < lines.length && lines[i].trim().startsWith(">")) {
          qLines.push(lines[i].trim().replace(/^>\s?/, ""));
          i += 1;
        }
        let calloutCls = "";
        if (qLines.length && /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i.test(qLines[0].trim())) {
          const kind = qLines[0].trim().match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i)[1].toLowerCase();
          calloutCls = ` md-quote-${kind}`;
          qLines[0] = qLines[0].trim().replace(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i, "");
          if (!qLines[0]) qLines.shift();
        }
        out.push(`<blockquote class="md-quote${calloutCls}">${renderBlocksInner(qLines, opts, inlineFn)}</blockquote>`);
        continue;
      }

      if (trimmed.includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1])) {
        const headers = splitTableRow(trimmed);
        const aligns = parseTableAlignments(lines[i + 1]);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim() && lines[i].trim().includes("|")) {
          rows.push(splitTableRow(lines[i]));
          i += 1;
        }
        const thHtml = headers.map((h, idx) => `<th${aligns[idx] ? ` style="text-align:${aligns[idx]}"` : ""}>${inlineFn(h)}</th>`).join("");
        const bodyHtml = rows
          .map((r) => `<tr>${headers.map((_, idx) => `<td${aligns[idx] ? ` style="text-align:${aligns[idx]}"` : ""}>${inlineFn(r[idx] ?? "")}</td>`).join("")}</tr>`)
          .join("");
        out.push(`<div class="md-table-wrap"><table class="md-table"><thead><tr>${thHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></div>`);
        continue;
      }

      if (matchListItem(line)) {
        const list = parseList(lines, i, opts, inlineFn, 0);
        out.push(list.html);
        i = list.nextIdx;
        continue;
      }

      const paraLines = [];
      while (i < lines.length) {
        const t = lines[i].trim();
        if (
          !t || isFenceStart(t) || t.startsWith("$$") || t.startsWith(">") ||
          isHeadingLine(t) || isHrLine(t) || matchListItem(lines[i]) ||
          (visualsMap && /^\[visual:[a-zA-Z0-9_-]+\]$/.test(t)) ||
          (t.includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1]))
        ) break;
        paraLines.push(inlineFn(t));
        i += 1;
      }
      if (paraLines.length) {
        out.push(`<p class="md-p">${paraLines.join("<br />")}</p>`);
      } else {
        out.push(`<p class="md-p">${inlineFn(trimmed)}</p>`);
        i += 1;
      }
    }
    return out.join("\n");
  }

  function renderBlocks(val, options = {}) {
    const raw = joinLines(val);
    if (!raw.trim()) return "";
    const lines = raw.replace(/\r\n?/g, "\n").split("\n");
    const inlineFn = typeof options.inlineFn === "function" ? options.inlineFn : (s) => renderInline(s, options);
    const inner = renderBlocksInner(lines, options, inlineFn);
    if (options.bare) return inner;
    const cls = ["md-body", options.compact ? "md-compact" : "", options.className || ""].filter(Boolean).join(" ");
    return `<div class="${cls}">${inner}</div>`;
  }

  function bindGlobalCodeCopy() {
    if (typeof document === "undefined" || bindGlobalCodeCopy._bound) return;
    bindGlobalCodeCopy._bound = true;
    document.addEventListener("click", (e) => {
      const btn = e.target?.closest?.(".md-code-copy-btn");
      if (!btn) return;
      const codeEl = btn.closest(".md-code-block")?.querySelector("code");
      if (!codeEl) return;
      const text = codeEl.textContent || "";
      if (window.ForgeCore?.copyTextToClipboard) {
        window.ForgeCore.copyTextToClipboard(text, "已复制代码块");
      } else if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
      const label = btn.querySelector(".md-code-copy-label");
      btn.classList.add("is-copied");
      if (label) label.textContent = "已复制";
      clearTimeout(btn._copyTimer);
      btn._copyTimer = setTimeout(() => {
        btn.classList.remove("is-copied");
        if (label) label.textContent = "复制";
      }, 1600);
    });
  }

  bindGlobalCodeCopy();

  window.ForgeMarkdown = {
    escapeHtml,
    joinLines,
    renderInline,
    renderBlocks,
    highlightCode,
    normalizeLang,
  };
})();
