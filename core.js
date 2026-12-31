(() => {
  const STORAGE_KEY = "ai_frontier_forge_progress_v1";
  const THEME_KEY = "ai_frontier_forge_theme";
  const PAGE_SIZE = 15;

  const TRACK_LABELS = {
    engineering: "工程落地",
    consulting: "咨询方案",
    both: "工程+咨询双修",
  };

  const SEVERITY_LABELS = {
    high: "高危",
    medium: "中危",
    low: "低危",
  };

  const VIEW_META = {
    overview: { title: "概览与特刊", icon: "overview", unit: "期特刊" },
    primer: { title: "Agent 成长学院", icon: "academy", unit: "课" },
    scenarios: { title: "场景知识图谱", icon: "compass", unit: "条路径" },
    courses: { title: "名校公开课", icon: "courses", unit: "讲" },
    all: { title: "全部资产", icon: "all", unit: "条" },
    questions: { title: "行业题库", icon: "questions", unit: "题" },
    prompts: { title: "提示词库", icon: "prompts", unit: "套" },
    pitfalls: { title: "避坑指南", icon: "pitfalls", unit: "条" },
    diagrams: { title: "交互架构图解", icon: "diagrams", unit: "张" },
    articles: { title: "原文文章库", icon: "articles", unit: "篇" },
  };

  const DEFAULT_LEVELS = [
    { id: "L0", label: "零基础通识 L0" },
    { id: "L1", label: "入门基础 L1" },
    { id: "L2", label: "工程进阶 L2" },
    { id: "L3", label: "架构深水 L3" },
  ];

  const KIND_META = {
    questions: { label: "题库", icon: "questions", badge: "题库" },
    prompts: { label: "提示词", icon: "prompts", badge: "提示词" },
    pitfalls: { label: "避坑", icon: "pitfalls", badge: "避坑" },
    diagrams: { label: "图解", icon: "diagrams", badge: "图解" },
  };

  const fi = (name, cls) => (window.ForgeIcons ? window.ForgeIcons.svg(name, cls) : "");
  const fiLevel = (lvl) => (window.ForgeIcons ? window.ForgeIcons.level(lvl) : "");

  const kb = {
    generated_at: "",
    build_version: "",
    lessons_count: 0,
    scenario_paths_count: 0,
    knowledge_nodes_count: 0,
    open_courses_count: 0,
    open_lectures_count: 0,
    analytics: {},
    vault_meta: null,
    topics: [],
    vendors: [],
    levels: DEFAULT_LEVELS,
    sub_tags: [],
    articles: [],
    questions: [],
    prompts: [],
    pitfalls: [],
    diagrams: [],
    lessons: [],
    scenario_paths: [],
    knowledge_nodes: [],
    open_courses: [],
    digests: [],
  };

  const questionById = new Map();
  const promptById = new Map();
  const pitfallById = new Map();
  const diagramById = new Map();

  function buildSearchText(item, fields) {
    return fields
      .map((f) => {
        const v = item[f];
        if (Array.isArray(v)) return v.join(" ");
        return v ? String(v) : "";
      })
      .join(" ")
      .toLowerCase();
  }

  function hydrateKnowledgeBase(source) {
    const src = source && typeof source === "object" ? source : {};
    kb.generated_at = src.generated_at || "";
    kb.build_version = src.build_version || kb.build_version || "";
    kb.lessons_count = Number(src.lessons_count) || (Array.isArray(src.lessons) ? src.lessons.length : kb.lessons_count) || 0;
    kb.scenario_paths_count = Number(src.scenario_paths_count) || (Array.isArray(src.scenario_paths) && src.scenario_paths.length ? src.scenario_paths.length : kb.scenario_paths_count) || 0;
    kb.knowledge_nodes_count = Number(src.knowledge_nodes_count) || (Array.isArray(src.knowledge_nodes) && src.knowledge_nodes.length ? src.knowledge_nodes.length : kb.knowledge_nodes_count) || 0;
    kb.open_courses_count = Number(src.open_courses_count) || (Array.isArray(src.open_courses) && src.open_courses.length ? src.open_courses.length : kb.open_courses_count) || 0;
    kb.open_lectures_count = Number(src.open_lectures_count) || (Array.isArray(src.open_courses) && src.open_courses.length ? src.open_courses.reduce((n, c) => n + (c.lectures || []).length, 0) : kb.open_lectures_count) || 0;
    kb.analytics = src.analytics && typeof src.analytics === "object" ? src.analytics : {};
    kb.vault_meta = src.vault_meta && typeof src.vault_meta === "object" ? src.vault_meta : kb.vault_meta;
    kb.topics = Array.isArray(src.topics) ? src.topics : [];
    kb.vendors = Array.isArray(src.vendors) ? src.vendors : [];
    kb.levels = Array.isArray(src.levels) && src.levels.length ? src.levels : DEFAULT_LEVELS;
    kb.sub_tags = Array.isArray(src.sub_tags) ? src.sub_tags : [];
    kb.articles = Array.isArray(src.articles) ? src.articles : [];
    kb.questions = Array.isArray(src.questions) ? src.questions : [];
    kb.prompts = Array.isArray(src.prompts) ? src.prompts : [];
    kb.pitfalls = Array.isArray(src.pitfalls) ? src.pitfalls : [];
    kb.diagrams = Array.isArray(src.diagrams) ? src.diagrams : [];
    kb.lessons = Array.isArray(src.lessons) ? src.lessons : [];
    kb.scenario_paths = Array.isArray(src.scenario_paths) && src.scenario_paths.length ? src.scenario_paths : kb.scenario_paths || [];
    kb.knowledge_nodes = Array.isArray(src.knowledge_nodes) && src.knowledge_nodes.length ? src.knowledge_nodes : kb.knowledge_nodes || [];
    kb.open_courses = Array.isArray(src.open_courses) && src.open_courses.length ? src.open_courses : kb.open_courses || [];
    kb.digests = Array.isArray(src.digests) ? src.digests : [];

    questionById.clear();
    promptById.clear();
    pitfallById.clear();
    diagramById.clear();

    kb.questions.forEach((q) => {
      q._kind = "questions";
      q.level = q.level || q.difficulty || "L2";
      q._searchText = buildSearchText(q, [
        "id", "title", "topic", "vendor", "level", "sub_tags", "scenario", "reference_answer", "key_points", "source_title", "week_key",
      ]);
      questionById.set(q.id, q);
    });
    kb.prompts.forEach((p) => {
      p._kind = "prompts";
      p.level = p.level || "L2";
      p._searchText = buildSearchText(p, [
        "id", "title", "topic", "vendor", "level", "sub_tags", "role", "use_case", "template", "source_title", "week_key",
      ]);
      promptById.set(p.id, p);
    });
    kb.pitfalls.forEach((k) => {
      k._kind = "pitfalls";
      k.level = k.level || (k.severity === "high" ? "L3" : k.severity === "low" ? "L1" : "L2");
      k._searchText = buildSearchText(k, [
        "id", "title", "topic", "vendor", "level", "sub_tags", "symptom", "root_cause", "architectural_fix", "source_title", "week_key",
      ]);
      pitfallById.set(k.id, k);
    });
    kb.diagrams.forEach((d) => {
      d._kind = "diagrams";
      d.level = d.level || "L3";
      d._searchText = buildSearchText(d, ["id", "title", "topic", "vendor", "level", "sub_tags", "subtitle", "source_title"]);
      diagramById.set(d.id, d);
    });
    kb.articles.forEach((a) => {
      a.level = a.level || "L2";
      a._searchText = buildSearchText(a, ["source_title", "source_url", "vendor", "level", "topics", "sub_tags", "week_key", "date"]);
    });
    kb.digests.forEach((d) => {
      d._searchText = buildSearchText(d, ["issue_label", "week_key", "headline", "summary", "date_range"]);
    });

    window.ForgeSearch?.rebuildIndex?.();
  }

  let lessonsPromise = null;
  let scenariosPromise = null;
  let coursesPromise = null;

  async function fetchJsonStrict(url, cacheMode = "no-cache") {
    const resp = await fetch(url, { cache: cacheMode });
    if (!resp.ok) throw new Error(`HTTP ${resp.status} for ${url}`);
    return resp.json();
  }

  async function ensureLessonsLoaded() {
    if (kb.lessons.length > 0) return kb.lessons;
    if (lessonsPromise) return lessonsPromise;
    if (typeof fetch !== "function" || location.protocol === "file:") return kb.lessons;
    const qs = kb.build_version ? `?v=${encodeURIComponent(kb.build_version)}` : "";
    lessonsPromise = fetchJsonStrict(`./data/lessons.json${qs}`, qs ? "default" : "no-cache")
      .then((list) => {
        if (Array.isArray(list)) {
          kb.lessons = list;
          kb.lessons_count = list.length;
          window.ForgeVault?.reapplyIfUnlocked?.();
        }
        return kb.lessons;
      })
      .catch(() => kb.lessons);
    return lessonsPromise;
  }

  async function ensureScenariosLoaded() {
    if (kb.scenario_paths.length > 0 && kb.knowledge_nodes.length > 0) return kb.scenario_paths;
    if (scenariosPromise) return scenariosPromise;
    if (typeof fetch !== "function" || location.protocol === "file:") return kb.scenario_paths;
    const qs = kb.build_version ? `?v=${encodeURIComponent(kb.build_version)}` : "";
    const mode = qs ? "default" : "no-cache";
    scenariosPromise = Promise.all([
      fetchJsonStrict(`./data/scenario_paths.json${qs}`, mode).catch(() => []),
      fetchJsonStrict(`./data/knowledge_nodes.json${qs}`, mode).catch(() => []),
    ]).then(([sp, kn]) => {
      if (Array.isArray(sp) && sp.length) { kb.scenario_paths = sp; kb.scenario_paths_count = sp.length; }
      if (Array.isArray(kn) && kn.length) { kb.knowledge_nodes = kn; kb.knowledge_nodes_count = kn.length; }
      return kb.scenario_paths;
    });
    return scenariosPromise;
  }

  async function ensureCoursesLoaded() {
    if (kb.open_courses.length > 0) return kb.open_courses;
    if (coursesPromise) return coursesPromise;
    if (typeof fetch !== "function" || location.protocol === "file:") return kb.open_courses;
    const qs = kb.build_version ? `?v=${encodeURIComponent(kb.build_version)}` : "";
    coursesPromise = fetchJsonStrict(`./data/open_courses.json${qs}`, qs ? "default" : "no-cache")
      .then((list) => {
        if (Array.isArray(list) && list.length) {
          kb.open_courses = list;
          kb.open_courses_count = list.length;
          kb.open_lectures_count = list.reduce((n, c) => n + (c.lectures || []).length, 0);
        }
        return kb.open_courses;
      })
      .catch(() => kb.open_courses);
    return coursesPromise;
  }

  function loadFallbackDataJs() {
    if (window.FORGE_KB && typeof window.FORGE_KB === "object") {
      return Promise.resolve(window.FORGE_KB);
    }
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "./data.js";
      s.onload = () => {
        if (window.FORGE_KB && typeof window.FORGE_KB === "object") resolve(window.FORGE_KB);
        else reject(new Error("window.FORGE_KB not found after loading data.js"));
      };
      s.onerror = () => reject(new Error("Failed to load fallback ./data.js"));
      document.head.appendChild(s);
    });
  }

  async function loadKnowledgeBaseData() {
    if (typeof fetch === "function" && location.protocol !== "file:") {
      try {
        const meta = await fetchJsonStrict("./data/meta.json", "no-cache");
        const ver = meta?.build_version ? String(meta.build_version) : "";
        const qs = ver ? `?v=${encodeURIComponent(ver)}` : "";
        const cacheMode = ver ? "default" : "no-cache";
        const hash = String(location.hash || "");
        const needLessonsNow = hash.includes("primer") || hash.includes("lesson-");
        const needScenariosNow = hash.includes("scenarios") || hash.includes("path=") || hash.includes("node=");
        const needCoursesNow = hash.includes("courses") || hash.includes("lecture=") || hash.includes("course=");
        const [questions, prompts, pitfalls, diagrams, digests, lessons, scenario_paths, knowledge_nodes, open_courses] = await Promise.all([
          fetchJsonStrict(`./data/questions.json${qs}`, cacheMode),
          fetchJsonStrict(`./data/prompts.json${qs}`, cacheMode),
          fetchJsonStrict(`./data/pitfalls.json${qs}`, cacheMode),
          fetchJsonStrict(`./data/diagrams.json${qs}`, cacheMode),
          fetchJsonStrict(`./data/digests.json${qs}`, cacheMode),
          needLessonsNow ? fetchJsonStrict(`./data/lessons.json${qs}`, cacheMode).catch(() => []) : Promise.resolve([]),
          needScenariosNow ? fetchJsonStrict(`./data/scenario_paths.json${qs}`, cacheMode).catch(() => []) : Promise.resolve([]),
          needScenariosNow ? fetchJsonStrict(`./data/knowledge_nodes.json${qs}`, cacheMode).catch(() => []) : Promise.resolve([]),
          needCoursesNow ? fetchJsonStrict(`./data/open_courses.json${qs}`, cacheMode).catch(() => []) : Promise.resolve([]),
        ]);
        hydrateKnowledgeBase({ ...meta, questions, prompts, pitfalls, diagrams, digests, lessons, scenario_paths, knowledge_nodes, open_courses });
        return true;
      } catch {
        // Fall through to window.FORGE_KB / ./data.js fallback
      }
    }

    try {
      const fallback = await loadFallbackDataJs();
      hydrateKnowledgeBase(fallback);
      return true;
    } catch {
      return false;
    }
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return {
        questions: parsed.questions || {},
        pitfalls: parsed.pitfalls || {},
      };
    } catch {
      return { questions: {}, pitfalls: {} };
    }
  }

  const state = {
    tab: "overview",
    allKind: "all",
    vendor: "all",
    article: "all",
    topic: "all",
    level: "all",
    subTag: "all",
    subTagSearch: "",
    track: "all",
    sub: "all",
    week: "all",
    query: "",
    onlyBookmarked: false,
    onlyUnmastered: false,
    onlyActiveLifecycle: true,
    page: 1,
    showAllOnPage: false,
    topicTreeOpen: true,
    levelTreeOpen: false,
    vendorTreeOpen: false,
    filterPopoverOpen: false,
    articleGroupBy: "week",
    selectedDigestIdx: 0,
    digestViewMode: "single",
    digestSocialOpen: {},
    digestSocialTab: {},
    drawer: { open: false, tab: null, id: null, showAnswer: true },
    cmd: { open: false, query: "", activeIndex: 0, items: [] },
    diagramState: {},
    progress: loadProgress(),
  };

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
    } catch {
      // Ignore storage quota errors
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderInlineMarkdown(str, options) {
    if (window.ForgeMarkdown?.renderInline) {
      return window.ForgeMarkdown.renderInline(str, options);
    }
    return escapeHtml(str)
      .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  }

  function renderMarkdownBlocks(val, options) {
    if (window.ForgeMarkdown?.renderBlocks) {
      return window.ForgeMarkdown.renderBlocks(val, options);
    }
    return `<p class="section-text">${renderInlineMarkdown(val)}</p>`;
  }

  function highlightCode(code, lang) {
    if (window.ForgeMarkdown?.highlightCode) {
      return window.ForgeMarkdown.highlightCode(code, lang);
    }
    return escapeHtml(code);
  }

  function highlightVars(templateText) {
    return escapeHtml(templateText).replace(
      /(\{\{[^{}\s]+\}\}|\{[A-Za-z0-9_\u4e00-\u9fa5-]+\})/g,
      '<span class="var-token">$1</span>'
    );
  }

  function showToast(message) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.remove("show"), 2200);
  }

  async function copyTextToClipboard(text, toastMessage) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(toastMessage);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      showToast(toastMessage);
    }
  }

  function downloadMarkdownFile(filename, content) {
    const blob = new Blob(["\uFEFF" + content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function getAllAssets() {
    return [...kb.questions, ...kb.prompts, ...kb.pitfalls, ...kb.diagrams];
  }

  function getDrawerItem(tabKey, id) {
    if (tabKey === "questions") return questionById.get(id);
    if (tabKey === "prompts") return promptById.get(id);
    if (tabKey === "pitfalls") return pitfallById.get(id);
    return null;
  }

  function isLifecycleAllowed(item) {
    if (!state.onlyActiveLifecycle) return true;
    const lc = item.lifecycle || "active";
    return lc === "active" || lc === "classic";
  }

  function formatIssueDateShort(digest) {
    if (!digest) return "";
    if (digest.display_range) return digest.display_range;
    const raw = String(digest.date_range || "");
    const parts = raw.split("~").map((s) => s.trim());
    if (parts.length === 2 && parts[0].length === 10 && parts[1].length === 10) {
      const [y1, m1, d1] = parts[0].split("-");
      const [y2, m2, d2] = parts[1].split("-");
      return y1 === y2 ? `${y1}.${m1}.${d1} – ${m2}.${d2}` : `${y1}.${m1}.${d1} – ${y2}.${m2}.${d2}`;
    }
    return raw;
  }

  function formatIssueMonthDay(digest) {
    const raw = String(digest?.date_range || "");
    const parts = raw.split("~").map((s) => s.trim());
    if (parts.length === 2 && parts[0].length === 10 && parts[1].length === 10) {
      const [, m1, d1] = parts[0].split("-");
      const [, m2, d2] = parts[1].split("-");
      return `${m1}/${d1} ~ ${m2}/${d2}`;
    }
    return formatIssueDateShort(digest);
  }

  function formatWeekHuman(weekKey) {
    if (!weekKey) return "未归档";
    const d = kb.digests.find((x) => x.week_key === weekKey);
    if (d) return `${d.issue_label}（${formatIssueDateShort(d)}）`;
    return weekKey;
  }

  function formatWeekBadge(weekKey) {
    if (!weekKey) return "";
    const d = kb.digests.find((x) => x.week_key === weekKey);
    return d ? d.issue_label : weekKey;
  }

  // Zero-Backend Analytics (file:// & localhost safe)
  const ForgeAnalytics = (() => {
    const isProd =
      typeof location !== "undefined" &&
      (location.protocol === "http:" || location.protocol === "https:") &&
      !["localhost", "127.0.0.1", "0.0.0.0", ""].includes(location.hostname);

    function init() {
      const cfg = kb.analytics || {};
      if (!isProd) return;

      if (cfg.vercount_enabled !== false) {
        const pill = document.getElementById("siteAnalyticsPill");
        const pvEl = document.getElementById("vercount_value_site_pv");
        if (pill && pvEl && typeof MutationObserver !== "undefined") {
          const obs = new MutationObserver(() => {
            const val = (pvEl.textContent || "").trim();
            if (val && val !== "--" && val !== "Loading") {
              pill.classList.remove("hidden");
              obs.disconnect();
            }
          });
          obs.observe(pvEl, { childList: true, characterData: true, subtree: true });
        }
        const s = document.createElement("script");
        s.defer = true;
        s.src = "https://events.vercount.one/js";
        document.head.appendChild(s);
      }

      if (cfg.umami_website_id) {
        const u = document.createElement("script");
        u.defer = true;
        u.src = cfg.umami_script_url || "https://cloud.umami.is/script.js";
        u.setAttribute("data-website-id", cfg.umami_website_id);
        document.head.appendChild(u);
      }
    }

    function track(eventName, props) {
      if (!isProd) return;
      try {
        if (window.umami && typeof window.umami.track === "function") {
          window.umami.track(eventName, props || {});
        }
      } catch {
        // Ignore analytics errors
      }
    }

    return { init, track, isProd };
  })();

  window.ForgeAnalytics = ForgeAnalytics;
  window.ForgeCore = {
    THEME_KEY,
    PAGE_SIZE,
    TRACK_LABELS,
    SEVERITY_LABELS,
    VIEW_META,
    DEFAULT_LEVELS,
    KIND_META,
    kb,
    state,
    questionById,
    promptById,
    pitfallById,
    diagramById,
    fi,
    fiLevel,
    hydrateKnowledgeBase,
    loadKnowledgeBaseData,
    ensureLessonsLoaded,
    ensureScenariosLoaded,
    ensureCoursesLoaded,
    saveProgress,
    escapeHtml,
    renderInlineMarkdown,
    renderMarkdownBlocks,
    highlightCode,
    highlightVars,
    showToast,
    copyTextToClipboard,
    downloadMarkdownFile,
    getAllAssets,
    getDrawerItem,
    isLifecycleAllowed,
    formatIssueDateShort,
    formatIssueMonthDay,
    formatWeekHuman,
    formatWeekBadge,
  };
})();
