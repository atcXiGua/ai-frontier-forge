(() => {
  // Custom geometric prism-line SVG icon system for AI Frontier Forge
  // Matches the faceted diamond & star brand mark with crisp 1.65px strokes.
  const PATHS = {
    // Primary Navigation & Core Modules
    overview: '<rect x="2.5" y="2.5" width="6" height="6" rx="1.4"/><rect x="11.5" y="2.5" width="6" height="6" rx="1.4"/><rect x="2.5" y="11.5" width="6" height="6" rx="1.4"/><path d="M11.5 14.5h6M14.5 11.5v6"/>',
    academy: '<path d="M10 2.5L2.5 6.5 10 10.5l7.5-4L10 2.5z"/><path d="M5 8.5v4.8c0 1.4 2.2 2.7 5 2.7s5-1.3 5-2.7V8.5"/><path d="M17.5 7v5.5"/>',
    all: '<path d="M10 2.2l7 4v7.6l-7 4-7-4V6.2l7-4z"/><path d="M3 6.2l7 4 7-4M10 10.2v7.6"/>',
    questions: '<path d="M10 2.5l6.8 6.8L10 16.1 3.2 9.3 10 2.5z"/><path d="M8.4 8a1.7 1.7 0 013.2.7c0 1.1-1.6 1.5-1.6 2.5"/><circle cx="10" cy="13.5" r="0.6" fill="currentColor" stroke="none"/>',
    prompts: '<path d="M10 2.2l2 5.3 5.3 2-5.3 2-2 5.3-2-5.3-5.3-2 5.3-2 2-5.3z"/><circle cx="15.8" cy="4.2" r="1"/>',
    pitfalls: '<path d="M10 2.4l6.5 2.7v4.7c0 4.2-2.7 6.8-6.5 8-3.8-1.2-6.5-3.8-6.5-8V5.1L10 2.4z"/><path d="M10 7v4"/><circle cx="10" cy="13.6" r="0.7" fill="currentColor" stroke="none"/>',
    diagrams: '<rect x="2.5" y="3" width="5" height="4.2" rx="1.2"/><rect x="12.5" y="3" width="5" height="4.2" rx="1.2"/><rect x="7.5" y="12.8" width="5" height="4.2" rx="1.2"/><path d="M5 7.2v2.4c0 .9.7 1.6 1.6 1.6h6.8c.9 0 1.6-.7 1.6-1.6V7.2M10 11.2v1.6"/>',
    articles: '<path d="M4 3.5h9.5a2 2 0 012 2v11H6a2 2 0 00-2 2v-15z"/><path d="M4 16.5a2 2 0 012-2h9.5"/><path d="M7.5 7.5h5M7.5 10.5h3.5"/>',
    courses: '<path d="M2.6 4.8c2.4-.8 5-.5 7.4 1 2.4-1.5 5-1.8 7.4-1v10.8c-2.4-.8-5-.5-7.4 1-2.4-1.5-5-1.8-7.4-1V4.8z"/><path d="M10 5.8v10.8"/>',
    slides: '<rect x="2.6" y="3.5" width="14.8" height="10" rx="1.6"/><path d="M6.5 17l3.5-3.5 3.5 3.5M10 13.5V17M6 7.5h5M6 10.2h8"/>',
    video: '<rect x="2.5" y="4" width="15" height="12" rx="2"/><path d="M8.4 7.6l4.4 2.4-4.4 2.4V7.6z"/>',
    digest: '<rect x="3" y="3" width="14" height="14" rx="2"/><path d="M6.5 7h7M6.5 10.5h7M6.5 14h4.2"/>',

    // Actions & Controls
    home: '<path d="M3 9.5L10 3.2l7 6.3"/><path d="M5.2 8.2v8.1c0 .7.5 1.2 1.2 1.2h7.2c.7 0 1.2-.5 1.2-1.2V8.2"/>',
    search: '<circle cx="9" cy="9" r="5.5"/><path d="M13.2 13.2l4 4"/>',
    share: '<circle cx="15" cy="4.8" r="2.2"/><circle cx="5" cy="10" r="2.2"/><circle cx="15" cy="15.2" r="2.2"/><path d="M7 9l6-3.2M7 11l6 3.2"/>',
    filter: '<path d="M3 5h14M6 10h8M8.5 15h3"/>',
    menu: '<path d="M3 5.5h14M3 10h14M3 14.5h14"/>',
    close: '<path d="M5 5l10 10M15 5L5 15"/>',
    sun: '<circle cx="10" cy="10" r="3.6"/><path d="M10 2.2v2M10 15.8v2M2.2 10h2M15.8 10h2M4.5 4.5l1.4 1.4M14.1 14.1l1.4 1.4M15.5 4.5l-1.4 1.4M5.9 14.1l-1.4 1.4"/>',
    moon: '<path d="M15.8 12.2A6.5 6.5 0 017.8 4.2a6.5 6.5 0 108 8z"/>',
    star: '<path d="M10 2.6l2.3 4.7 5.2.8-3.7 3.6.9 5.2-4.7-2.5-4.7 2.5.9-5.2-3.7-3.6 5.2-.8L10 2.6z"/>',
    starFilled: '<path fill="currentColor" d="M10 2.6l2.3 4.7 5.2.8-3.7 3.6.9 5.2-4.7-2.5-4.7 2.5.9-5.2-3.7-3.6 5.2-.8L10 2.6z"/>',
    copy: '<rect x="7" y="7" width="9.5" height="9.5" rx="1.8"/><path d="M4.8 13H4a1.5 1.5 0 01-1.5-1.5V4A1.5 1.5 0 014 2.5h7.5A1.5 1.5 0 0113 4v.8"/>',
    check: '<path d="M4.2 10.4l3.8 3.8 7.8-8"/>',
    checkCircle: '<circle cx="10" cy="10" r="7.2"/><path d="M6.6 10.2l2.3 2.3 4.6-4.8"/>',
    alert: '<path d="M10 3l7.3 13H2.7L10 3z"/><path d="M10 8v3.6"/><circle cx="10" cy="13.8" r="0.7" fill="currentColor" stroke="none"/>',
    info: '<circle cx="10" cy="10" r="7.2"/><path d="M10 9v4.5"/><circle cx="10" cy="6.6" r="0.7" fill="currentColor" stroke="none"/>',
    link: '<path d="M8.5 11.5l3-3"/><path d="M6.8 13.2a3.2 3.2 0 010-4.5l2-2a3.2 3.2 0 014.5 4.5l-.8.8"/><path d="M13.2 6.8a3.2 3.2 0 010 4.5l-2 2a3.2 3.2 0 01-4.5-4.5l.8-.8"/>',
    external: '<path d="M11 3.5h5.5V9M16.2 3.8L9.5 10.5"/><path d="M14.5 12v3a1.5 1.5 0 01-1.5 1.5H5A1.5 1.5 0 013.5 15V7A1.5 1.5 0 015 5.5h3"/>',

    // Interview, Academy & Studio
    interview: '<rect x="7" y="2.8" width="6" height="9.2" rx="3"/><path d="M4.5 9.8a5.5 5.5 0 0011 0M10 15.3v2.5M7 17.8h6"/>',
    dice: '<rect x="3" y="3" width="14" height="14" rx="2.6"/><circle cx="7" cy="7" r="1" fill="currentColor" stroke="none"/><circle cx="13" cy="7" r="1" fill="currentColor" stroke="none"/><circle cx="10" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="7" cy="13" r="1" fill="currentColor" stroke="none"/><circle cx="13" cy="13" r="1" fill="currentColor" stroke="none"/>',
    archive: '<path d="M3 5.5h14v2.8H3z"/><path d="M4.2 8.3v7.5c0 .9.7 1.7 1.7 1.7h8.2c.9 0 1.7-.7 1.7-1.7V8.3"/><path d="M8 11.5h4"/>',
    ai: '<path d="M10 2.6l6.4 3.7v7.4L10 17.4l-6.4-3.7V6.3L10 2.6z"/><circle cx="10" cy="10" r="2.1"/>',
    timer: '<circle cx="10" cy="11" r="6.2"/><path d="M10 7.6v3.4l2.3 1.4M7.5 2.5h5"/>',
    play: '<path d="M6.2 4.5l9.5 5.5-9.5 5.5V4.5z"/>',
    pause: '<path d="M6.5 4.5v11M13.5 4.5v11"/>',
    reset: '<path d="M4.2 10a5.8 5.8 0 101.6-4"/><path d="M4 3.5v3h3"/>',
    save: '<path d="M4 3.2h9.5l2.5 2.5V16a1 1 0 01-1 1H4a1 1 0 01-1-1V4.2a1 1 0 011-1z"/><path d="M6.5 3.2v4h6v-4M6.5 17v-5h7v5"/>',
    exportIcon: '<path d="M10 12.5V3.5M6.8 6.7L10 3.5l3.2 3.2"/><path d="M3.5 13v2.2A1.8 1.8 0 005.3 17h9.4a1.8 1.8 0 001.8-1.8V13"/>',
    importIcon: '<path d="M10 3.5v9M6.8 9.3L10 12.5l3.2-3.2"/><path d="M3.5 13v2.2A1.8 1.8 0 005.3 17h9.4a1.8 1.8 0 001.8-1.8V13"/>',
    print: '<path d="M5.5 7V3.2h9V7"/><rect x="3" y="7" width="14" height="6.2" rx="1.5"/><path d="M5.5 11.5h9V17h-9z"/>',
    trash: '<path d="M4 5.5h12M7.5 5.5V3.5h5v2M5.5 5.5l.8 11.2h7.4l.8-11.2"/>',
    eye: '<path d="M2.2 10s3-5.2 7.8-5.2S17.8 10 17.8 10s-3 5.2-7.8 5.2S2.2 10 2.2 10z"/><circle cx="10" cy="10" r="2.2"/>',
    eyeOff: '<path d="M3 3l14 14M8.5 5.1A8 8 0 0117.8 10a10.4 10.4 0 01-2.4 2.9M5.2 7.2A10 10 0 002.2 10s3 5.2 7.8 5.2a7.8 7.8 0 002.8-.5"/>',
    message: '<path d="M3.2 4.5h13.6a1.2 1.2 0 011.2 1.2v7.6a1.2 1.2 0 01-1.2 1.2H8.5L4.5 17v-2.5H3.2A1.2 1.2 0 012 13.3V5.7a1.2 1.2 0 011.2-1.2z"/>',
    code: '<path d="M7.2 6L3 10l4.2 4M12.8 6L17 10l-4.2 4M11 4.2l-2 11.6"/>',
    terminal: '<rect x="2.5" y="3.5" width="15" height="13" rx="2"/><path d="M6 8l2.5 2L6 12M10.5 12h3.5"/>',
    compass: '<circle cx="10" cy="10" r="7.2"/><path d="M12.8 7.2l-1.5 4.1-4.1 1.5 1.5-4.1 4.1-1.5z"/>',
    flag: '<path d="M4.5 3v14.5M4.5 3.8h10.5l-2.2 3.4 2.2 3.4H4.5"/>',
    trophy: '<path d="M6 3.5h8v4.2a4 4 0 01-8 0V3.5z"/><path d="M6 5H3.5v1.5A2.5 2.5 0 006 9M14 5h2.5v1.5A2.5 2.5 0 0114 9M10 11.7v3.8M7 17h6"/>',
    target: '<circle cx="10" cy="10" r="7.2"/><circle cx="10" cy="10" r="3.8"/><circle cx="10" cy="10" r="1.1" fill="currentColor" stroke="none"/>',
    layers: '<path d="M10 3L2.5 7 10 11l7.5-4L10 3z"/><path d="M2.5 10.5L10 14.5l7.5-4M2.5 14L10 18l7.5-4"/>',
    cpu: '<rect x="5.5" y="5.5" width="9" height="9" rx="1.6"/><path d="M8 2.5v3M12 2.5v3M8 14.5v3M12 14.5v3M2.5 8h3M2.5 12h3M14.5 8h3M14.5 12h3"/>',
    bulb: '<path d="M10 2.8a5.2 5.2 0 00-3.2 9.3c.6.5 1 1.2 1 2v.4h4.4v-.4c0-.8.4-1.5 1-2A5.2 5.2 0 0010 2.8z"/><path d="M8 17h4"/>',
    flask: '<path d="M7.5 3h5M8.5 3v4.5l-4.2 7.2a1.4 1.4 0 001.2 2.1h9a1.4 1.4 0 001.2-2.1L11.5 7.5V3"/><path d="M6.4 12.5h7.2"/>',
    wrench: '<path d="M13.8 3.6a4 4 0 00-4.9 4.9L3.6 13.8a1.7 1.7 0 002.4 2.4l5.3-5.3a4 4 0 004.9-4.9l-2.1 2.1-2.4-2.4 2.1-2.1z"/>',
    trend: '<path d="M3 14.5l4.5-4.5 3.2 3.2L17 6.8"/><path d="M13 6.8h4v4"/>',
    tag: '<path d="M3 10.5V4.2A1.2 1.2 0 014.2 3h6.3l6.5 6.5a1.5 1.5 0 010 2.1l-5.4 5.4a1.5 1.5 0 01-2.1 0L3 10.5z"/><circle cx="7" cy="7" r="1" fill="currentColor" stroke="none"/>',
    note: '<path d="M4.2 3.2h9.3l2.3 2.3v11.3H4.2z"/><path d="M7 8.5h6M7 11.8h6M7 15h3.5"/>',
    lock: '<rect x="4.2" y="8.8" width="11.6" height="8.2" rx="1.8"/><path d="M7 8.8V6.2a3 3 0 016 0v2.6"/>',
    unlock: '<rect x="4.2" y="8.8" width="11.6" height="8.2" rx="1.8"/><path d="M7 8.8V6.2a3 3 0 015.8-1"/>',
    key: '<circle cx="6.8" cy="10" r="3.4"/><path d="M10.2 10h7.2M14.8 10v2.6M17.2 10v2"/>',
    plug: '<path d="M7 2.8v4M13 2.8v4M5 6.8h10v2.4a5 5 0 01-10 0V6.8zM10 14.2v3.3"/>',
    building: '<rect x="3.5" y="3" width="13" height="14" rx="1.5"/><path d="M7 6.8h1.8M11.2 6.8H13M7 10.2h1.8M11.2 10.2H13M8.5 17v-3h3v3"/>',
    calendar: '<rect x="3" y="4.2" width="14" height="12.8" rx="1.8"/><path d="M3 8.2h14M6.8 2.5v3M13.2 2.5v3"/>',
    user: '<circle cx="10" cy="6.8" r="3.2"/><path d="M4 16.8c.8-3 3-4.6 6-4.6s5.2 1.6 6 4.6"/>',

    // Bespoke 4-tier geometric level glyphs (L0 -> L3)
    level_L0: '<path d="M10 4.5l5.5 5.5-5.5 5.5L4.5 10 10 4.5z"/>',
    level_L1: '<path d="M10 3.2l6.8 6.8-6.8 6.8L3.2 10 10 3.2z"/><circle cx="10" cy="10" r="1.8" fill="currentColor" stroke="none"/>',
    level_L2: '<path d="M10 2.6l7.2 7.2-7.2 7.2L2.8 9.8 10 2.6z"/><path d="M10 6.2l3.6 3.6-3.6 3.6-3.6-3.6L10 6.2z"/>',
    level_L3: '<path d="M10 2.4l7.4 7.4-7.4 7.4L2.6 9.8 10 2.4z"/><path fill="currentColor" stroke="none" d="M10 6l3.8 3.8L10 13.6 6.2 9.8 10 6z"/>',

    // Bespoke 5-stage Academy glyphs (S0 -> S4)
    stage_S0: '<circle cx="10" cy="10" r="6.8"/><circle cx="10" cy="10" r="2.2"/>',
    stage_S1: '<rect x="2.8" y="3.8" width="14.4" height="12.4" rx="2"/><path d="M6.2 8.2l2.4 1.8-2.4 1.8M10.4 11.8h3.4"/>',
    stage_S2: '<path d="M10 2.8l6.6 3.8v6.8L10 17.2l-6.6-3.8V6.6L10 2.8z"/><path d="M10 7v6M7 10h6"/>',
    stage_S3: '<circle cx="5.2" cy="5.5" r="2.2"/><circle cx="14.8" cy="5.5" r="2.2"/><circle cx="10" cy="14.5" r="2.2"/><path d="M7.4 5.5h5.2M6.4 7.4l2.4 5.1M13.6 7.4l-2.4 5.1"/>',
    stage_S4: '<path d="M10 2.5l6.8 3v4.8c0 4-2.8 6.5-6.8 7.7-4-1.2-6.8-3.7-6.8-7.7V5.5l6.8-3z"/><path d="M7 10l2.2 2.2L13.5 8"/>',
    stage_S5: '<circle cx="10" cy="10" r="7"/><circle cx="10" cy="10" r="3.6"/><path d="M10 3v2M10 15v2M3 10h2M15 10h2"/>',
  };

  function svg(name, extraClass = "") {
    const d = PATHS[name] || PATHS.all;
    const cls = extraClass ? `fi ${extraClass}` : "fi";
    return `<span class="${cls}" aria-hidden="true"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${d}</svg></span>`;
  }

  function level(lvl) {
    const key = `level_${String(lvl || "L2").toUpperCase()}`;
    return svg(PATHS[key] ? key : "level_L2", `fi-level fi-level-${String(lvl || "L2").toLowerCase()}`);
  }

  function stage(st) {
    const key = `stage_${String(st || "S0").toUpperCase()}`;
    return svg(PATHS[key] ? key : "stage_S0", "fi-stage");
  }

  function hydrateDom(root = document) {
    const nodes = root.querySelectorAll("[data-icon]");
    nodes.forEach((el) => {
      const name = el.getAttribute("data-icon");
      if (!name) return;
      const d = PATHS[name] || PATHS.all;
      el.classList.add("fi");
      el.setAttribute("aria-hidden", "true");
      el.innerHTML = `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => hydrateDom(document));
  } else {
    hydrateDom(document);
  }

  window.ForgeIcons = { svg, level, stage, hydrateDom, names: Object.keys(PATHS) };
})();
