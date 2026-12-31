(() => {
  // Multi-token weighted relevance search engine, match highlighter,
  // cross-type knowledge graph recommender, and topic mastery diagnostics.

  const relatedCache = new Map();

  // Bilingual AI/Agent engineering synonym groups for cross-language recall
  const SYNONYM_GROUPS = [
    ["工具调用", "函数调用", "tool calling", "function calling", "tool_choice"],
    ["幻觉", "抗幻觉", "事实核查", "hallucination", "grounding", "grounded"],
    ["上下文缓存", "提示词缓存", "前缀缓存", "context caching", "prompt caching", "kv cache"],
    ["上下文工程", "上下文压缩", "滑动窗口", "context engineering", "compaction", "context window"],
    ["混合检索", "混合召回", "hybrid search", "bm25", "rrf"],
    ["重排", "精排", "rerank", "reranker", "cross-encoder"],
    ["向量", "词向量", "向量库", "embedding", "vector"],
    ["分块", "切片", "父子块", "chunk", "chunking"],
    ["多智能体", "多agent", "智能体编排", "multi-agent", "handoff", "orchestrator", "subagent"],
    ["反思", "自我纠错", "自我修正", "reflection", "self-correction", "critic"],
    ["评测", "评估", "基准测试", "eval", "evaluation", "benchmark", "llm-as-a-judge"],
    ["护栏", "安全护栏", "越狱", "提示注入", "guardrail", "guardrails", "prompt injection", "jailbreak"],
    ["可观测", "链路追踪", "监控", "observability", "tracing", "telemetry", "opentelemetry"],
    ["记忆", "长期记忆", "会话记忆", "memory", "episodic", "semantic memory"],
    ["结构化输出", "json输出", "structured output", "json schema", "pydantic"],
    ["流式", "流式输出", "首字延迟", "streaming", "sse", "ttft"],
    ["推理模型", "思维链", "慢思考", "reasoning", "chain of thought", "cot"],
    ["微调", "对齐", "强化学习", "fine-tuning", "sft", "rlhf", "dpo", "grpo"],
    ["小模型", "端侧", "量化", "蒸馏", "slm", "on-device", "quantization", "distillation"],
    ["词表", "分词器", "vocab", "vocabulary", "tokenizer"],
    ["沙箱", "代码执行", "隔离执行", "sandbox", "code execution", "e2b"],
    ["人机协同", "人工审批", "hitl", "human-in-the-loop", "approval"],
    ["路由", "意图识别", "分级路由", "router", "routing", "intent"],
    ["批处理", "异步批处理", "batch api", "batching"],
    ["延迟", "吞吐", "并发", "latency", "throughput", "p99"],
    ["降本", "成本优化", "token预算", "cost", "pricing", "token budget"],
    ["协议", "模型上下文协议", "mcp", "model context protocol", "a2a"],
    ["计算机控制", "浏览器自动化", "端侧控制", "computer use", "gui agent", "browser"],
    ["代码图谱", "安全审查", "漏洞扫描", "code graph", "code review", "vulnerability"],
    ["知识图谱", "图检索", "knowledge graph", "graphrag"],
    ["工作树", "并发写隔离", "worktree", "git worktree"],
    ["召回率", "平均倒数排名", "recall@5", "mrr"],
  ];

  const SYNONYM_MAP = (() => {
    const map = new Map();
    for (const grp of SYNONYM_GROUPS) {
      const lowered = grp.map((x) => x.toLowerCase());
      for (const term of lowered) {
        const prev = map.get(term) || [term];
        for (const peer of lowered) {
          if (!prev.includes(peer)) prev.push(peer);
        }
        map.set(term, prev);
      }
    }
    return map;
  })();

  function getTokenVariants(tok) {
    return SYNONYM_MAP.get(tok) || [tok];
  }

  function tokenizeQuery(raw) {
    const clean = String(raw || "").trim().toLowerCase();
    if (!clean) return [];
    return Array.from(new Set(clean.split(/[\s,，/|+]+/).filter((t) => t.length > 0)));
  }

  function scoreItem(item, tokens) {
    if (!tokens.length) return 1;
    const hay = item._searchText || "";
    const matchedSyns = [];
    for (const tok of tokens) {
      const variants = getTokenVariants(tok);
      const hit = variants.find((v) => hay.includes(v));
      if (!hit) return 0;
      matchedSyns.push({ tok, hit });
    }
    const titleL = String(item.title || item.source_title || item.headline || "").toLowerCase();
    const tagsL = Array.isArray(item.sub_tags) ? item.sub_tags.join(" ").toLowerCase() : "";
    const topicL = String(item.topic || (Array.isArray(item.topics) ? item.topics.join(" ") : "")).toLowerCase();
    const vendorL = String(item.vendor || "").toLowerCase();

    let score = 1;
    for (const { tok, hit } of matchedSyns) {
      const isDirect = hit === tok;
      if (titleL.includes(tok)) score += titleL.startsWith(tok) ? 14 : 10;
      else if (titleL.includes(hit)) score += 7;
      if (tagsL.includes(tok) || tagsL.includes(hit)) score += isDirect ? 6 : 4;
      if (topicL.includes(tok) || topicL.includes(hit)) score += 4;
      if (vendorL.includes(tok) || vendorL.includes(hit)) score += 3;
      score += isDirect ? 2 : 1;
    }
    return score;
  }

  function filterAndRankByQuery(list, rawQuery) {
    const tokens = tokenizeQuery(rawQuery);
    if (!tokens.length) return list;
    const scored = [];
    for (let i = 0; i < list.length; i += 1) {
      const s = scoreItem(list[i], tokens);
      if (s > 0) scored.push({ item: list[i], score: s, idx: i });
    }
    scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
    return scored.map((x) => x.item);
  }

  function escapeRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function highlightText(rawText, rawQuery) {
    const esc = window.ForgeCore.escapeHtml;
    const safe = esc(rawText);
    const expanded = [];
    for (const tok of tokenizeQuery(rawQuery)) {
      for (const v of getTokenVariants(tok)) {
        if ((v.length >= 2 || /[\u4e00-\u9fff]/.test(v)) && !expanded.includes(v)) expanded.push(v);
      }
    }
    if (!expanded.length) return safe;
    expanded.sort((a, b) => b.length - a.length);
    const pattern = new RegExp(`(${expanded.map(escapeRegex).join("|")})`, "gi");
    return safe.replace(pattern, '<mark class="search-hit">$1</mark>');
  }

  function filterListForTab(tabKey) {
    const { kb, state, getAllAssets, isLifecycleAllowed } = window.ForgeCore;
    const tokens = tokenizeQuery(state.query);

    if (tabKey === "overview") {
      return filterAndRankByQuery(kb.digests, state.query);
    }
    if (tabKey === "primer") {
      if (!tokens.length) return kb.lessons;
      return kb.lessons.filter((l) => {
        const concepts = (l.core_concepts || []).map((c) => `${c.term} ${c.plain}`).join(" ");
        const deepTxt = Array.isArray(l.deep_notes_md) ? l.deep_notes_md.join(" ") : "";
        const hay = `${l.title} ${l.subtitle} ${l.one_liner} ${l.topic} ${l.stage_title || ""} ${l.interview_group || ""} ${concepts} ${deepTxt}`.toLowerCase();
        return tokens.every((t) => getTokenVariants(t).some((v) => hay.includes(v)));
      });
    }
    if (tabKey === "courses") {
      const list = kb.open_courses || [];
      return list.map((c) => {
        const lecs = (c.lectures || []).filter((l) => {
          if (state.topic !== "all" && l.topic !== state.topic) return false;
          if (!tokens.length) return true;
          const concepts = (l.core_concepts || []).map((x) => `${x.term} ${x.plain}`).join(" ");
          const reads = (l.readings || []).map((r) => `${r.title} ${r.takeaway || ""}`).join(" ");
          const mdBody = Array.isArray(l.lecture_md) ? l.lecture_md.join(" ") : String(l.lecture_md || "");
          const hay = `${c.code} ${c.title} ${l.code} ${l.title} ${l.subtitle || ""} ${l.summary || ""} ${l.one_liner || ""} ${l.speaker || ""} ${l.topic || ""} ${concepts} ${reads} ${mdBody}`.toLowerCase();
          return tokens.every((t) => getTokenVariants(t).some((v) => hay.includes(v)));
        });
        return { ...c, lectures: lecs };
      });
    }
    if (tabKey === "scenarios") {
      const base = (kb.scenario_paths || []).filter((p) => state.topic === "all" || p.topic === state.topic);
      if (!tokens.length) return base;
      const nodeMap = new Map((kb.knowledge_nodes || []).map((n) => [n.id, n]));
      return base.filter((p) => {
        const scText = (p.scenarios || [])
          .map((s) => {
            const stTxt = (s.flow_steps || [])
              .map((st) => {
                const ecTxt = (st.edge_cases || []).map((ec) => `${ec.tag} ${ec.question} ${ec.tldr}`).join(" ");
                return `${st.label} ${st.detail || ""} ${st.how_to_steps || ""} ${st.code_or_config || ""} ${ecTxt}`;
              })
              .join(" ");
            const ndTxt = (s.knowledge_links || [])
              .map((lk) => {
                const n = nodeMap.get(lk.node_id);
                const kts = (n?.key_terms || []).map((t) => `${t.term} ${t.plain}`).join(" ");
                return `${lk.angle} ${lk.why_needed || ""} ${n?.title || ""} ${n?.summary || ""} ${kts}`;
              })
              .join(" ");
            return `${s.title} ${s.business_pain} ${s.solution_blueprint || ""} ${s.common_trap || ""} ${stTxt} ${ndTxt}`;
          })
          .join(" ");
        const hay = `${p.title} ${p.subtitle || ""} ${p.summary || ""} ${p.topic} ${scText}`.toLowerCase();
        return tokens.every((t) => getTokenVariants(t).some((v) => hay.includes(v)));
      });
    }
    if (tabKey === "articles") {
      const base = kb.articles.filter((a) => {
        if (state.vendor !== "all" && a.vendor_id !== state.vendor) return false;
        if (state.topic !== "all" && !(a.topics || []).includes(state.topic)) return false;
        if (state.level !== "all" && a.level !== state.level) return false;
        if (state.subTag !== "all" && !(a.sub_tags || []).includes(state.subTag)) return false;
        if (state.week !== "all" && a.week_key !== state.week) return false;
        return true;
      });
      return filterAndRankByQuery(base, state.query);
    }

    const list = tabKey === "all" ? getAllAssets() : kb[tabKey] || [];
    const base = list.filter((item) => {
      if (!isLifecycleAllowed(item)) return false;
      if (tabKey === "all" && state.allKind !== "all" && item._kind !== state.allKind) return false;
      if (state.vendor !== "all" && item.vendor_id !== state.vendor) return false;
      if (state.article !== "all" && item.source_title !== state.article) return false;
      if (state.topic !== "all" && item.topic !== state.topic) return false;
      if (state.level !== "all" && item.level !== state.level) return false;
      if (state.subTag !== "all" && !(item.sub_tags || []).includes(state.subTag)) return false;
      if (state.week !== "all" && item.week_key && item.week_key !== state.week) return false;
      if (state.onlyBookmarked && !window.ForgePlatform?.isBookmarked?.(item.id)) return false;
      if (
        tabKey !== "prompts" &&
        tabKey !== "diagrams" &&
        tabKey !== "all" &&
        state.track !== "all" &&
        item.track !== state.track
      ) {
        return false;
      }
      if (tabKey === "questions" && state.sub !== "all" && item.difficulty !== state.sub) return false;
      if (tabKey === "pitfalls" && state.sub !== "all" && item.severity !== state.sub) return false;
      if (tabKey === "questions" && state.onlyUnmastered && state.progress.questions[item.id] === "mastered") {
        return false;
      }
      return true;
    });
    return filterAndRankByQuery(base, state.query);
  }

  function extractTitleTokens(title) {
    const clean = String(title || "").toLowerCase();
    const out = new Set();
    const latin = clean.match(/[a-z0-9]{3,}/g) || [];
    latin.forEach((w) => out.add(w));
    const cjk = clean.replace(/[^\u4e00-\u9fff]/g, "");
    for (let i = 0; i < cjk.length - 1; i += 1) {
      out.add(cjk.slice(i, i + 2));
    }
    return out;
  }

  function getRelatedAssets(item, limit = 4) {
    if (!item || !item.id) return [];
    const cacheKey = `${item.id}:${limit}`;
    if (relatedCache.has(cacheKey)) return relatedCache.get(cacheKey);

    const { getAllAssets, isLifecycleAllowed } = window.ForgeCore;
    const pool = getAllAssets().filter((cand) => cand.id !== item.id && isLifecycleAllowed(cand));
    const srcTags = new Set(item.sub_tags || []);
    const srcTokens = extractTitleTokens(item.title);
    const srcUrl = String(item.source_url || "").trim();
    const srcTitle = String(item.source_title || "").trim();

    const scored = [];
    for (const cand of pool) {
      let score = 0;
      let reason = "";
      const sameSource =
        (srcUrl && cand.source_url && srcUrl === String(cand.source_url).trim()) ||
        (srcTitle && cand.source_title && srcTitle === String(cand.source_title).trim());
      if (sameSource) {
        score += 7;
        reason = "同源精炼";
      }

      let sharedTags = 0;
      for (const t of cand.sub_tags || []) {
        if (srcTags.has(t)) sharedTags += 1;
      }
      if (sharedTags > 0) {
        score += sharedTags * 4;
        if (!reason) reason = `共现标签 #${(cand.sub_tags || []).find((t) => srcTags.has(t))}`;
      }

      if (cand.topic && cand.topic === item.topic) {
        score += 2;
        if (!reason) reason = "同专题延伸";
      }

      if (cand._kind !== item._kind && score > 0) {
        score += 2.2;
      }

      if (srcTokens.size > 0 && score > 0) {
        const candTokens = extractTitleTokens(cand.title);
        let overlap = 0;
        for (const t of candTokens) {
          if (srcTokens.has(t)) overlap += 1;
        }
        score += Math.min(overlap, 5) * 0.7;
      }

      if (score >= 4) {
        scored.push({ item: cand, score, reason: reason || "相关推荐" });
      }
    }

    scored.sort((a, b) => b.score - a.score || (a.item.locked ? 1 : 0) - (b.item.locked ? 1 : 0));

    // Encourage cross-kind variety (at most 2 items of the same kind in top 4)
    const picked = [];
    const kindCounts = {};
    for (const entry of scored) {
      if (picked.length >= limit) break;
      const k = entry.item._kind || "questions";
      if ((kindCounts[k] || 0) >= 2 && scored.length > limit) continue;
      kindCounts[k] = (kindCounts[k] || 0) + 1;
      picked.push(entry);
    }

    relatedCache.set(cacheKey, picked);
    return picked;
  }

  function computeMasteryRadar() {
    const { kb, state, isLifecycleAllowed } = window.ForgeCore;
    const activeQs = kb.questions.filter(isLifecycleAllowed);
    const rows = kb.topics.map((topic) => {
      const list = activeQs.filter((q) => q.topic === topic);
      const total = list.length;
      let mastered = 0;
      let review = 0;
      let hard = 0;
      for (const q of list) {
        const st = state.progress.questions[q.id];
        if (st === "mastered") mastered += 1;
        else if (st === "review") review += 1;
        else if (st === "hard") hard += 1;
      }
      const pct = total ? Math.round((mastered / total) * 100) : 0;
      const unlockedUnmastered = list.filter((q) => !q.locked && state.progress.questions[q.id] !== "mastered").length;
      return { topic, total, mastered, review, hard, pct, unlockedUnmastered };
    });

    const nonEmpty = rows.filter((r) => r.total > 0);
    const weakest = nonEmpty.length
      ? [...nonEmpty].sort((a, b) => a.pct - b.pct || b.hard - a.hard || b.total - a.total)[0]
      : null;
    return { rows, weakest };
  }

  function rebuildIndex() {
    relatedCache.clear();
  }

  window.ForgeSearch = {
    tokenizeQuery,
    getTokenVariants,
    scoreItem,
    filterAndRankByQuery,
    highlightText,
    filterListForTab,
    getRelatedAssets,
    computeMasteryRadar,
    rebuildIndex,
  };
})();
