(() => {
  // Growable Scenario Field Notes (edge_cases micro-capsules) + 0->1 Single-File Mini-Lab
  const STORAGE_KEY = "ai_frontier_forge_field_notes_v1";
  const CONFIG_KEY = "ai_frontier_forge_interview_config_v1";
  const TAGS = ["脏数据兼容", "参数与选型", "报错排障", "生产加固"];
  const TAG_STYLE = { 脏数据兼容: "is-dirty", 参数与选型: "is-param", 报错排障: "is-debug", 生产加固: "is-prod" };

  const labUi = { openCapsules: {}, tagFilter: {}, showAllCapsules: {}, codeExpanded: {}, editor: null };
  let modalRoot = null;
  const getCore = () => window.ForgeCore;
  const normQ = (s) => String(s || "").toLowerCase().replace(/\s+/g, "");
  const getStepKey = (scId, idx) => `${scId}::${idx}`;

  function loadStore() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch { return {}; }
  }

  function saveStore(store) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); }
    catch { getCore()?.showToast?.("浏览器本地存储空间已满，请先导出备份补丁。"); }
  }

  function getMergedEdgeCases(scenario, stepIdx) {
    const step = scenario?.flow_steps?.[stepIdx];
    if (!step) return { merged: [], localOnly: [] };
    const official = (Array.isArray(step.edge_cases) ? step.edge_cases : []).map((ec) => ({ ...ec, _source: "official" }));
    const offIds = new Set(official.map((x) => x.id));
    const offQs = new Set(official.map((x) => normQ(x.question)));
    const rawLocal = loadStore()[getStepKey(scenario.id, stepIdx)];
    const localOnly = (Array.isArray(rawLocal) ? rawLocal : [])
      .filter((x) => x && !offIds.has(x.id) && !offQs.has(normQ(x.question)))
      .map((ec) => ({ ...ec, _source: "local" }));
    return { merged: [...official, ...localOnly], localOnly };
  }

  function getStepCounts(scenario, stepIdx) {
    const { merged, localOnly } = getMergedEdgeCases(scenario, stepIdx);
    return { total: merged.length, local: localOnly.length };
  }

  const pickCapsuleFields = ({ id, tag, question, tldr, patch }) => ({ id, tag, question, tldr, ...(patch ? { patch } : {}) });

  function collectAllLocalPatches() {
    const { kb } = getCore();
    const store = loadStore();
    const patches = [];
    for (const path of kb.scenario_paths || []) {
      for (const sc of path.scenarios || []) {
        (sc.flow_steps || []).forEach((st, idx) => {
          const { localOnly } = getMergedEdgeCases(sc, idx);
          if (localOnly.length) {
            patches.push({
              target: { path_id: path.id, scenario_id: sc.id, step_index: idx, step_label: st.label },
              edge_cases: localOnly.map(pickCapsuleFields),
            });
          }
        });
      }
    }
    for (const [key, list] of Object.entries(store)) {
      if (!Array.isArray(list) || !list.length) continue;
      const [scId, idxStr] = key.split("::");
      const idx = Number(idxStr);
      if (patches.some((p) => p.target.scenario_id === scId && p.target.step_index === idx)) continue;
      patches.push({
        target: { path_id: list[0].path_id || "", scenario_id: scId, step_index: idx, step_label: list[0].step_label || "" },
        edge_cases: list.map(pickCapsuleFields),
      });
    }
    return patches;
  }

  const countAllLocalNotes = () => collectAllLocalPatches().reduce((acc, p) => acc + p.edge_cases.length, 0);

  function buildStepPatchPayload(path, scenario, stepIdx, singleId = null) {
    const step = scenario?.flow_steps?.[stepIdx];
    const { localOnly } = getMergedEdgeCases(scenario, stepIdx);
    const picked = singleId ? localOnly.filter((x) => x.id === singleId) : localOnly;
    if (!step || !picked.length) return null;
    return {
      target: { path_id: path?.id || "", scenario_id: scenario.id, step_index: stepIdx, step_label: step.label },
      edge_cases: picked.map(pickCapsuleFields),
    };
  }

  function downloadJson(obj, filename) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2) + "\n"], { type: "application/json;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function renderStepFieldNotes(path, scenario, step, stepIdx, renderRichInline) {
    const { escapeHtml, fi } = getCore();
    const stepKey = getStepKey(scenario.id, stepIdx);
    const { merged, localOnly } = getMergedEdgeCases(scenario, stepIdx);
    const curTag = labUi.tagFilter[stepKey] || "all";
    const filtered = curTag === "all" ? merged : merged.filter((x) => x.tag === curTag);
    const showAll = Boolean(labUi.showAllCapsules[stepKey]);
    const visible = !showAll && filtered.length > 4 ? filtered.slice(0, 4) : filtered;
    const tagCounts = {};
    merged.forEach((x) => { tagCounts[x.tag] = (tagCounts[x.tag] || 0) + 1; });

    const filterHtml = merged.length >= 4
      ? `<div class="sc-fn-filters"><button type="button" class="subtag-pill ${curTag === "all" ? "active" : ""}" data-sclab-tag="all" data-sclab-step="${stepIdx}">全部 (${merged.length})</button>${TAGS.filter((t) => tagCounts[t]).map((t) => `<button type="button" class="subtag-pill ${curTag === t ? "active" : ""}" data-sclab-tag="${escapeHtml(t)}" data-sclab-step="${stepIdx}">${escapeHtml(t)} (${tagCounts[t]})</button>`).join("")}</div>`
      : "";

    const listHtml = visible.length
      ? `<div class="sc-capsule-list">${visible.map((ec) => {
          const capKey = `${stepKey}::${ec.id}`;
          const isOpen = Boolean(labUi.openCapsules[capKey]);
          const isLocal = ec._source === "local";
          const localBtns = isLocal
            ? `<button type="button" class="btn btn-ghost btn-xs" data-sclab-edit="${escapeHtml(ec.id)}" data-sclab-step="${stepIdx}">${fi("wrench")} 编辑</button><button type="button" class="btn btn-ghost btn-xs" data-sclab-copy-one="${escapeHtml(ec.id)}" data-sclab-step="${stepIdx}">${fi("exportIcon")} 复制入库 JSON</button><button type="button" class="btn btn-ghost btn-xs" data-sclab-del="${escapeHtml(ec.id)}" data-sclab-step="${stepIdx}">${fi("trash")} 删除</button>`
            : "";
          return `<div class="sc-capsule ${isOpen ? "is-open" : ""} ${isLocal ? "is-local" : ""}">
            <button type="button" class="sc-capsule-head" data-sclab-toggle="${escapeHtml(capKey)}" aria-expanded="${isOpen}">
              <span class="sc-capsule-tag ${TAG_STYLE[ec.tag] || "is-param"}">${escapeHtml(ec.tag)}</span>
              <span class="sc-capsule-q">${escapeHtml(ec.question)}</span>
              ${isLocal ? '<span class="badge badge-green sc-capsule-local-pill">本地沉淀</span>' : ""}
              <span class="sc-term-caret">${isOpen ? "▾" : "▸"}</span>
            </button>
            ${isOpen ? `<div class="sc-capsule-body">
              <div class="sc-capsule-tldr"><strong>核心处理：</strong>${renderRichInline(ec.tldr)}</div>
              ${ec.patch ? `<pre class="sc-code-pre sc-capsule-pre"><code>${window.ForgeMarkdown?.highlightCode ? window.ForgeMarkdown.highlightCode(ec.patch, "python") : escapeHtml(ec.patch)}</code></pre>` : ""}
              <div class="sc-capsule-actions">
                <button type="button" class="btn btn-ghost btn-xs" data-sclab-ask-ec="${escapeHtml(ec.id)}" data-sclab-step="${stepIdx}">${fi("ai")} 就此细节追问 AI 老师</button>
                ${ec.patch ? `<button type="button" class="btn btn-ghost btn-xs" data-sclab-copy-code="${escapeHtml(ec.id)}" data-sclab-step="${stepIdx}">${fi("copy")} 复制代码补丁</button>` : ""}
                ${localBtns}
              </div>
            </div>` : ""}
          </div>`;
        }).join("")}</div>`
      : `<div class="sc-fn-empty">本步暂未收录额外边缘细节。实操或问 AI 老师摸索出的新坑点，点右上角「+ 沉淀新细节」即可反哺挂载到这里。</div>`;

    const moreBtn = filtered.length > 4
      ? `<button type="button" class="btn btn-ghost btn-xs sc-fn-more-btn" data-sclab-more="${stepIdx}">${showAll ? "收起部分实战锦囊 ▴" : `展开其余 ${filtered.length - 4} 条实战锦囊 ▾`}</button>`
      : "";
    const promoteBar = localOnly.length
      ? `<div class="sc-fn-promote-bar"><span>${fi("checkCircle", "fi-ok")} 本步已有 <strong>${localOnly.length}</strong> 条本地实战沉淀：复制补丁后终端执行 <code>python scripts/grow_kb.py --from-clipboard</code> 即可正式写入知识库</span><div class="sc-modal-actions"><button type="button" class="btn btn-primary btn-xs" data-sclab-copy-patch="${stepIdx}">${fi("copy")} 复制本步入库补丁</button><button type="button" class="btn btn-ghost btn-xs" data-sclab-dl-patch="${stepIdx}">${fi("exportIcon")} 下载 .json</button></div></div>`
      : "";

    return `<div class="sc-field-notes">
      <div class="sc-fn-head"><div><div class="sc-subhead">${fi("bulb")} 实战延伸锦囊（可生长侧芽 · 默认单行折叠防刷屏） <span class="badge badge-neutral">${merged.length} 条</span></div><div class="stat-sub">主干只保留跑通 0→1 的核心动作；脏数据兼容、报错排障与选型边界统一折叠在此，随实战体验持续生长。</div></div><button type="button" class="btn btn-primary btn-xs" data-sclab-add="${stepIdx}">${fi("prompts")} + 沉淀新细节</button></div>
      ${promoteBar}${filterHtml}${listHtml}${moreBtn}
    </div>`;
  }

  function renderMiniLab(scenario, renderRichInline) {
    const lab = scenario?.mini_lab;
    if (!lab || !lab.code) return "";
    const { escapeHtml, fi } = getCore();
    const expanded = Boolean(labUi.codeExpanded[scenario.id]);
    const swaps = Array.isArray(lab.prod_swaps) ? lab.prod_swaps : [];
    const labLang = String(lab.filename || "").endsWith(".js") ? "javascript" : String(lab.filename || "").endsWith(".ts") ? "typescript" : String(lab.filename || "").endsWith(".sh") ? "bash" : "python";
    const swapsHtml = swaps.length
      ? `<div class="sc-subblock" style="margin-top:12px;"><div class="sc-subhead">${fi("layers")} 0→1 本地跑通零件 vs 1→100 企业生产级替换对照表</div><div class="sc-table-wrap"><table class="sc-table"><thead><tr><th>本实验 0→1 极简零件</th><th>1→100 企业生产级替换</th><th>出现什么信号时再升级</th></tr></thead><tbody>${swaps.map((s) => `<tr><td><code>${escapeHtml(s.demo_part)}</code></td><td><strong>${renderRichInline(s.prod_part)}</strong></td><td>${renderRichInline(s.when_to_swap)}</td></tr>`).join("")}</tbody></table></div></div>`
      : "";
    return `<section class="sc-minilab-box" aria-label="0到1单文件可运行实验包">
      <div class="sc-minilab-head">
        <div><div class="badges" style="margin-bottom:5px;"><span class="badge badge-green">${fi("terminal")} 0→1 单文件零数据库闭环实验</span><span class="badge badge-neutral">${escapeHtml(lab.filename)}</span></div><h3 class="sc-minilab-title">${escapeHtml(lab.title)}</h3>${lab.run_hint ? `<p class="stat-sub" style="margin:4px 0 0;">${renderRichInline(lab.run_hint)}</p>` : ""}</div>
        <div class="sc-modal-actions">
          <button type="button" class="btn btn-primary btn-xs" data-sclab-minilab="copy">${fi("copy")} 一键复制完整脚本</button>
          <button type="button" class="btn btn-ghost btn-xs" data-sclab-minilab="download">${fi("exportIcon")} 下载 ${escapeHtml(lab.filename)}</button>
          <button type="button" class="btn btn-ghost btn-xs" data-sclab-minilab="colab">${fi("external")} Colab 免装试跑</button>
          <button type="button" class="btn btn-ghost btn-xs" data-sclab-minilab="toggle">${expanded ? "收起源码高窗 ▴" : "展开完整源码 ▾"}</button>
        </div>
      </div>
      ${lab.deps ? `<div class="sc-minilab-deps">${fi("wrench")} <strong>运行环境：</strong>${renderRichInline(lab.deps)}</div>` : ""}
      <pre class="sc-code-pre sc-minilab-pre ${expanded ? "is-expanded" : ""}"><code>${window.ForgeMarkdown?.highlightCode ? window.ForgeMarkdown.highlightCode(lab.code, labLang) : escapeHtml(lab.code)}</code></pre>
      ${lab.expected_output ? `<div class="sc-minilab-out"><div class="sc-subhead" style="margin-bottom:6px;">${fi("checkCircle", "fi-ok")} 本地实测终端输出（保存后执行 <code>python ${escapeHtml(lab.filename)}</code> 即可复现）</div><pre class="sc-code-pre"><code>${escapeHtml(lab.expected_output)}</code></pre></div>` : ""}
      ${swapsHtml}
    </section>`;
  }

  function heuristicExtract(rawQuestion, rawAnswer) {
    const cleanAns = String(rawAnswer || "").replace(/\r\n/g, "\n").trim();
    const fence = cleanAns.match(/```[^\n]*\n([\s\S]*?)```/);
    const patch = fence ? fence[1].trim().split("\n").slice(0, 14).join("\n") : "";
    const prose = cleanAns.replace(/```[\s\S]*?```/g, "").split("\n").map((l) => l.replace(/^[#>*\-\d.)\s]+/, "").replace(/\*\*/g, "").trim()).filter((l) => l.length >= 12);
    let q = String(rawQuestion || "").replace(/\s+/g, " ").trim() || prose[0] || "";
    if (q.length > 56) q = q.slice(0, 55) + "？";
    const tldr = (prose.find((l) => l !== q && l.length >= 14) || prose[0] || "").slice(0, 155);
    const hay = `${q} ${cleanAns}`.toLowerCase();
    const tag = /报错|error|404|exception|排查|乱码|失败/.test(hay) ? "报错排障" : /参数|选型|对比|比例|还是|多少|阈值/.test(hay) ? "参数与选型" : /生产|高并发|上限|权限|加固|线上|监控/.test(hay) ? "生产加固" : "脏数据兼容";
    return { tag, question: q, tldr, patch };
  }

  function findScenarioAndPath(scenarioId, pathId) {
    const paths = getCore()?.kb?.scenario_paths || [];
    for (const p of paths) {
      if (pathId && p.id !== pathId) continue;
      const sc = (p.scenarios || []).find((s) => s.id === scenarioId);
      if (sc) return { path: p, scenario: sc };
    }
    for (const p of paths) {
      const sc = (p.scenarios || []).find((s) => s.id === scenarioId);
      if (sc) return { path: p, scenario: sc };
    }
    return { path: paths[0] || null, scenario: paths[0]?.scenarios?.[0] || null };
  }

  function ensureModalRoot() {
    if (modalRoot && document.body.contains(modalRoot)) return modalRoot;
    modalRoot = document.createElement("div");
    modalRoot.id = "scFieldNoteModalRoot";
    modalRoot.addEventListener("click", handleEditorClick);
    modalRoot.addEventListener("input", handleEditorInput);
    modalRoot.addEventListener("change", handleEditorInput);
    document.body.appendChild(modalRoot);
    return modalRoot;
  }

  function renderEditorModal() {
    const host = ensureModalRoot();
    const ed = labUi.editor;
    if (!ed) { host.innerHTML = ""; return; }
    const { escapeHtml, fi } = getCore();
    const { scenario } = findScenarioAndPath(ed.scenarioId, ed.pathId);
    const stepOpts = (scenario?.flow_steps || []).map((st, idx) => `<option value="${idx}" ${idx === ed.stepIdx ? "selected" : ""}>第 ${idx + 1} 步 · ${escapeHtml(st.label)}</option>`).join("");
    const tagPills = TAGS.map((t) => `<button type="button" class="subtag-pill ${ed.tag === t ? "active" : ""}" data-sced-tag="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join("");
    host.innerHTML = `<div class="sc-fn-modal-backdrop" data-sced-close="1" role="dialog" aria-modal="true" aria-label="沉淀实战细节微胶囊">
      <div class="sc-fn-modal-card" data-sced-stop="1">
        <header class="sc-modal-head">
          <div><div class="badges" style="margin-bottom:5px;"><span class="badge badge-green">${fi("prompts")} 沉淀实战锦囊微胶囊</span><span class="badge badge-neutral">${ed.distilling ? "AI 正在自动浓缩三段要点..." : "反膨胀约束：单行标题 + 一句话结论 + 微补丁"}</span></div><h3 class="sc-modal-title">${escapeHtml(scenario?.title || "挂载到流程步骤")}</h3></div>
          <button type="button" class="btn btn-ghost btn-xs" data-sced-close="1">${fi("close")} 关闭</button>
        </header>
        <div class="sc-modal-scroll sc-fn-form">
          <div class="sc-fn-paste-toggle"><span class="stat-sub">在外部问了 ChatGPT / DeepSeek？可粘贴整段回答自动拆填槽位：</span><button type="button" class="btn btn-ghost btn-xs" data-sced-toggle-paste="1">${ed.showPaste ? "收起粘贴框" : "粘贴外部 AI 总结一键拆填"}</button></div>
          ${ed.showPaste ? `<div class="sc-fn-paste-box"><textarea name="rawPaste" class="tutor-textarea" rows="3" placeholder="粘贴外部 AI 回答或你的排查笔记...">${escapeHtml(ed.rawPaste || "")}</textarea><button type="button" class="btn btn-primary btn-xs" data-sced-parse-paste="1">${fi("ai")} 智能拆填到下方槽位</button></div>` : ""}
          <label class="sc-fn-field"><span>挂载到当前场景的哪一步</span><select name="stepIdx" class="sc-path-select">${stepOpts}</select></label>
          <div class="sc-fn-field"><span>分类切面（4 选 1）</span><div class="sc-terms-chips">${tagPills}</div></div>
          <label class="sc-fn-field"><span>1. 单行折叠问题标题（6~64 字，平时默认只露这一行） · <em>${ed.question.trim().length}/64</em></span><input type="text" name="question" class="sc-fn-input" maxlength="64" placeholder="例：上游 Word 没用标准 Heading 样式怎么识别章节标题？" value="${escapeHtml(ed.question)}" /></label>
          <label class="sc-fn-field"><span>2. 一句话核心处理结论（10~180 字，拒绝长篇水文） · <em>${ed.tldr.trim().length}/180</em></span><textarea name="tldr" class="tutor-textarea" rows="2" maxlength="180" placeholder="直给工程解法结论与边界条件...">${escapeHtml(ed.tldr)}</textarea></label>
          <label class="sc-fn-field"><span>3. 可选：极简代码 / 配置微补丁（≤ 18 行）</span><textarea name="patch" class="tutor-textarea sc-fn-code-input" rows="5" placeholder="# 可留空；若有代码尽量只贴核心 5~12 行差异补丁...">${escapeHtml(ed.patch)}</textarea></label>
          <div class="sc-fn-form-foot"><span class="stat-sub">保存后立即挂载到该步折叠区（随全站备份持久化），并支持一键复制补丁合入知识库。</span><div class="sc-modal-actions"><button type="button" class="btn btn-ghost btn-sm" data-sced-close="1">取消</button><button type="button" class="btn btn-primary btn-sm" data-sced-save="1" ${ed.distilling ? "disabled" : ""}>${fi("save")} 保存到本步锦囊</button></div></div>
        </div>
      </div>
    </div>`;
  }

  function openEditor(opts) {
    const wasOpen = Boolean(labUi.editor);
    labUi.editor = {
      pathId: opts.pathId || "", scenarioId: opts.scenarioId || "", stepIdx: Number.isInteger(opts.stepIdx) ? opts.stepIdx : 0,
      editId: opts.editId || null, tag: TAGS.includes(opts.tag) ? opts.tag : "脏数据兼容",
      question: String(opts.question || ""), tldr: String(opts.tldr || ""), patch: String(opts.patch || ""),
      rawPaste: "", showPaste: Boolean(opts.showPaste), distilling: Boolean(opts.distilling), onSaved: opts.onSaved || null,
    };
    renderEditorModal();
    if (!wasOpen) window.ForgePlatform?.pushNavLayer?.("scLabEditor");
  }

  function closeModal(fromPop) {
    if (!labUi.editor) return false;
    labUi.editor = null; renderEditorModal();
    window.ForgePlatform?.popNavLayer?.("scLabEditor", Boolean(fromPop));
    return true;
  }

  async function openFromTutor(ctx, userQuestion, aiAnswer, onSaved) {
    const { path, scenario } = findScenarioAndPath(ctx?.scenarioId, ctx?.pathId);
    if (!scenario) return;
    const stepIdx = Number.isInteger(ctx?.stepIdx) ? ctx.stepIdx : 0;
    let cfg = null;
    try { cfg = JSON.parse(localStorage.getItem(CONFIG_KEY) || "null"); } catch { cfg = null; }
    const canCallAi = Boolean(cfg?.apiKey && cfg?.baseUrl && cfg?.model && window.ForgeInterviewAI?.callChatCompletions);
    openEditor({ pathId: path?.id || "", scenarioId: scenario.id, stepIdx, ...heuristicExtract(userQuestion, aiAnswer), distilling: canCallAi, onSaved });
    if (!canCallAi) return;
    try {
      const prompt = [
        "请将以下技术问答浓缩成 1 条极简实战微胶囊 JSON（严禁输出 JSON 以外的解释）：",
        `tag 只能取：${JSON.stringify(TAGS)}；格式：{"tag":"...","question":"12~48字具体问题标题","tldr":"25~140字一句话工程结论","patch":"可选<=12行代码补丁"}`,
        `所属步骤：${scenario.flow_steps?.[stepIdx]?.label || ""}\n用户问题：${userQuestion}\n导师回答：\n${String(aiAnswer || "").slice(0, 2400)}`,
      ].join("\n");
      const reply = await window.ForgeInterviewAI.callChatCompletions(cfg, [{ role: "user", content: prompt }], { temperature: 0.1, max_tokens: 520 });
      const m = labUi.editor ? String(reply?.text ?? reply?.content ?? "").match(/\{[\s\S]*\}/) : null;
      if (m && labUi.editor) {
        const p = JSON.parse(m[0]);
        if (TAGS.includes(p.tag)) labUi.editor.tag = p.tag;
        if (p.question) labUi.editor.question = String(p.question).trim().slice(0, 64);
        if (p.tldr) labUi.editor.tldr = String(p.tldr).trim().slice(0, 180);
        if (typeof p.patch === "string") labUi.editor.patch = p.patch.trim().split("\n").slice(0, 18).join("\n");
      }
    } catch { /* fallback to heuristic draft */ }
    finally { if (labUi.editor) { labUi.editor.distilling = false; renderEditorModal(); } }
  }

  function handleEditorInput(e) {
    const ed = labUi.editor;
    if (!ed) return;
    const { name, value } = e.target;
    if (name === "stepIdx") ed.stepIdx = Number(value) || 0;
    else if (["question", "tldr", "patch", "rawPaste"].includes(name)) {
      ed[name] = value;
      const em = (name === "question" || name === "tldr") ? e.target.closest("label")?.querySelector("em") : null;
      if (em) em.textContent = `${value.trim().length}/${name === "question" ? 64 : 180}`;
    }
  }

  function saveEditorNote() {
    const ed = labUi.editor;
    if (!ed) return;
    const q = ed.question.replace(/\s+/g, " ").trim();
    const tldr = ed.tldr.replace(/\s+/g, " ").trim();
    const patch = ed.patch.replace(/\r\n/g, "\n").trim().split("\n").slice(0, 18).join("\n");
    if (q.length < 6 || q.length > 64) { getCore().showToast("问题标题需在 6~64 字之间，保持单行清爽好扫读。"); return; }
    if (tldr.length < 10 || tldr.length > 180) { getCore().showToast("一句话结论需在 10~180 字之间，直给工程解法。"); return; }
    const { path, scenario } = findScenarioAndPath(ed.scenarioId, ed.pathId);
    const store = loadStore();
    const key = getStepKey(ed.scenarioId, ed.stepIdx);
    const list = Array.isArray(store[key]) ? [...store[key]] : [];
    const id = ed.editId || `local-${Date.now().toString(36)}`;
    const rec = {
      id, tag: ed.tag, question: q, tldr, ...(patch ? { patch } : {}),
      path_id: path?.id || "", scenario_id: ed.scenarioId, step_index: ed.stepIdx,
      step_label: scenario?.flow_steps?.[ed.stepIdx]?.label || "", created_at: new Date().toISOString().slice(0, 10),
    };
    const pos = list.findIndex((x) => x.id === ed.editId || normQ(x.question) === normQ(q));
    if (pos >= 0) list[pos] = { ...rec, id: list[pos].id };
    else list.push(rec);
    store[key] = list; saveStore(store);
    labUi.openCapsules[`${key}::${pos >= 0 ? list[pos].id : id}`] = true;
    const cb = ed.onSaved; closeModal(false); cb?.();
    getCore().showToast("已沉淀到本步实战锦囊！可随时一键复制补丁合入知识库。");
  }

  function handleEditorClick(e) {
    const t = e.target;
    if (!labUi.editor) return;
    if (t.closest?.("[data-sced-close]") && (!t.closest?.("[data-sced-stop]") || t.closest?.("button[data-sced-close]"))) { closeModal(false); return; }
    const tagBtn = t.closest?.("[data-sced-tag]");
    if (tagBtn) { labUi.editor.tag = tagBtn.dataset.scedTag; renderEditorModal(); return; }
    if (t.closest?.("[data-sced-toggle-paste]")) { labUi.editor.showPaste = !labUi.editor.showPaste; renderEditorModal(); return; }
    if (t.closest?.("[data-sced-parse-paste]")) {
      const ext = heuristicExtract("", labUi.editor.rawPaste);
      Object.assign(labUi.editor, { tag: ext.tag, showPaste: false }, ext.question ? { question: ext.question } : {}, ext.tldr ? { tldr: ext.tldr } : {}, ext.patch ? { patch: ext.patch } : {});
      renderEditorModal(); return;
    }
    if (t.closest?.("[data-sced-save]")) saveEditorNote();
  }

  function handleClick(target, path, scenario, rerender) {
    const { copyTextToClipboard, showToast } = getCore();
    const tog = target.closest?.("[data-sclab-toggle]");
    if (tog) { const k = tog.dataset.sclabToggle; labUi.openCapsules[k] = !labUi.openCapsules[k]; rerender(); return true; }
    const tagBtn = target.closest?.("[data-sclab-tag]");
    if (tagBtn && scenario) { labUi.tagFilter[getStepKey(scenario.id, Number(tagBtn.dataset.sclabStep))] = tagBtn.dataset.sclabTag; rerender(); return true; }
    const moreBtn = target.closest?.("[data-sclab-more]");
    if (moreBtn && scenario) { const k = getStepKey(scenario.id, Number(moreBtn.dataset.sclabMore)); labUi.showAllCapsules[k] = !labUi.showAllCapsules[k]; rerender(); return true; }
    const addBtn = target.closest?.("[data-sclab-add]");
    if (addBtn && scenario) { openEditor({ pathId: path?.id, scenarioId: scenario.id, stepIdx: Number(addBtn.dataset.sclabAdd), onSaved: rerender }); return true; }
    const editBtn = target.closest?.("[data-sclab-edit]");
    if (editBtn && scenario) {
      const idx = Number(editBtn.dataset.sclabStep);
      const it = getMergedEdgeCases(scenario, idx).localOnly.find((x) => x.id === editBtn.dataset.sclabEdit);
      if (it) openEditor({ pathId: path?.id, scenarioId: scenario.id, stepIdx: idx, editId: it.id, tag: it.tag, question: it.question, tldr: it.tldr, patch: it.patch, onSaved: rerender });
      return true;
    }
    const delBtn = target.closest?.("[data-sclab-del]");
    if (delBtn && scenario) {
      const store = loadStore(); const k = getStepKey(scenario.id, Number(delBtn.dataset.sclabStep));
      store[k] = (store[k] || []).filter((x) => x.id !== delBtn.dataset.sclabDel);
      if (!store[k].length) delete store[k];
      saveStore(store); rerender(); showToast("已删除该条本地锦囊。"); return true;
    }
    const copyCode = target.closest?.("[data-sclab-copy-code]");
    if (copyCode && scenario) {
      const it = getMergedEdgeCases(scenario, Number(copyCode.dataset.sclabStep)).merged.find((x) => x.id === copyCode.dataset.sclabCopyCode);
      if (it?.patch) copyTextToClipboard(it.patch, "已复制微补丁代码！");
      return true;
    }
    const copyOne = target.closest?.("[data-sclab-copy-one]");
    if (copyOne && scenario) {
      const p = buildStepPatchPayload(path, scenario, Number(copyOne.dataset.sclabStep), copyOne.dataset.sclabCopyOne);
      if (p) copyTextToClipboard(JSON.stringify(p, null, 2), "已复制单条入库补丁！运行 python scripts/grow_kb.py --from-clipboard 即可合入。");
      return true;
    }
    const copyPatch = target.closest?.("[data-sclab-copy-patch]");
    if (copyPatch && scenario) {
      const p = buildStepPatchPayload(path, scenario, Number(copyPatch.dataset.sclabCopyPatch));
      if (p) copyTextToClipboard(JSON.stringify(p, null, 2), "已复制本步入库补丁！运行 python scripts/grow_kb.py --from-clipboard 即可正式写入 data/kb/。");
      return true;
    }
    const dlPatch = target.closest?.("[data-sclab-dl-patch]");
    if (dlPatch && scenario) {
      const idx = Number(dlPatch.dataset.sclabDlPatch);
      const p = buildStepPatchPayload(path, scenario, idx);
      if (p) { downloadJson(p, `field_notes_${scenario.id}_step${idx + 1}.json`); showToast("已下载本步入库补丁 JSON！"); }
      return true;
    }
    if (target.closest?.("[data-sclab-export-all]")) {
      const patches = collectAllLocalPatches();
      if (patches.length) copyTextToClipboard(JSON.stringify({ patches }, null, 2), `已复制全部 ${countAllLocalNotes()} 条待入库补丁！运行 python scripts/grow_kb.py --from-clipboard 即可一键合入。`);
      return true;
    }
    const askEc = target.closest?.("[data-sclab-ask-ec]");
    if (askEc && scenario && window.ForgeTutor?.open) {
      const idx = Number(askEc.dataset.sclabStep);
      const st = scenario.flow_steps?.[idx];
      const ec = getMergedEdgeCases(scenario, idx).merged.find((x) => x.id === askEc.dataset.sclabAskEc);
      if (st && ec) {
        window.ForgeTutor.open({
          kind: "step", pathId: path?.id || "", scenarioId: scenario.id, stepIdx: idx, stepLabel: st.label,
          contextKey: `ec:${scenario.id}:${idx}:${ec.id}`, title: `细节深挖：${ec.question}`, subtitle: `第 ${idx + 1} 步 · ${ec.tag}`,
          contextText: `当前场景：${scenario.title}\n所属步骤（第 ${idx + 1} 步）：${st.label}\n主干代码：\n${st.code_or_config || ""}\n\n边缘细节 [${ec.tag}]：${ec.question}\n当前结论：${ec.tldr}${ec.patch ? `\n微补丁：\n\`\`\`python\n${ec.patch}\n\`\`\`` : ""}`,
        });
      }
      return true;
    }
    const mlBtn = target.closest?.("[data-sclab-minilab]");
    if (mlBtn && scenario?.mini_lab) {
      const act = mlBtn.dataset.sclabMinilab;
      const fakeLesson = { id: scenario.id, code_lab: scenario.mini_lab };
      if (act === "copy") copyTextToClipboard(scenario.mini_lab.code, `已复制 ${scenario.mini_lab.filename} 完整可运行代码！`);
      else if (act === "download") window.ForgeAcademyLab?.downloadCodeFile?.(fakeLesson, showToast);
      else if (act === "colab") window.ForgeAcademyLab?.openColabScratchpad?.(fakeLesson, showToast);
      else if (act === "toggle") { labUi.codeExpanded[scenario.id] = !labUi.codeExpanded[scenario.id]; rerender(); }
      return true;
    }
    return false;
  }

  window.ForgeScenariosLab = {
    STORAGE_KEY, TAGS, getStepCounts, countAllLocalNotes, renderStepFieldNotes,
    renderMiniLab, openFromTutor, handleClick, closeModal, isModalOpen: () => Boolean(labUi.editor),
  };
})();
