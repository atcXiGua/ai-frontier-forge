(() => {
  // AI Frontier Forge — Zero-Dependency Syntax Highlighter & Language Classifier
  // Exposed as window.ForgeHighlight for use by markdown.js and interactive code labs.

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const LANG_ALIASES = {
    py: "python",
    python3: "python",
    python: "python",
    js: "javascript",
    jsx: "javascript",
    mjs: "javascript",
    cjs: "javascript",
    javascript: "javascript",
    ts: "typescript",
    tsx: "typescript",
    typescript: "typescript",
    json: "json",
    jsonc: "json",
    json5: "json",
    sh: "bash",
    bash: "bash",
    shell: "bash",
    zsh: "bash",
    console: "bash",
    yml: "yaml",
    yaml: "yaml",
    sql: "sql",
    html: "html",
    xml: "html",
    svg: "html",
    css: "css",
    scss: "css",
    diff: "diff",
    patch: "diff",
    go: "go",
    golang: "go",
    rs: "rust",
    rust: "rust",
    java: "java",
    c: "c",
    cpp: "cpp",
    "c++": "cpp",
    md: "markdown",
    markdown: "markdown",
    txt: "text",
    text: "text",
    plaintext: "text",
    ascii: "ascii",
  };

  const LANG_LABELS = {
    python: "Python",
    javascript: "JavaScript",
    typescript: "TypeScript",
    json: "JSON",
    bash: "Shell",
    yaml: "YAML",
    sql: "SQL",
    html: "HTML",
    css: "CSS",
    diff: "Diff",
    go: "Go",
    rust: "Rust",
    java: "Java",
    c: "C",
    cpp: "C++",
    markdown: "Markdown",
    text: "Text",
    ascii: "Diagram",
  };

  const KW_SETS = {
    python: new Set([
      "and", "as", "assert", "async", "await", "break", "class", "continue", "def", "del",
      "elif", "else", "except", "False", "finally", "for", "from", "global", "if", "import",
      "in", "is", "lambda", "None", "nonlocal", "not", "or", "pass", "raise", "return",
      "True", "try", "while", "with", "yield", "match", "case",
    ]),
    python_bi: new Set([
      "print", "len", "range", "dict", "list", "set", "tuple", "str", "int", "float", "bool",
      "enumerate", "zip", "map", "filter", "sorted", "sum", "min", "max", "open", "isinstance",
      "type", "super", "self", "cls", "Exception", "ValueError", "RuntimeError", "KeyError",
    ]),
    js: new Set([
      "async", "await", "break", "case", "catch", "class", "const", "continue", "debugger",
      "default", "delete", "do", "else", "enum", "export", "extends", "false", "finally",
      "for", "from", "function", "if", "implements", "import", "in", "instanceof", "interface",
      "let", "new", "null", "of", "package", "private", "protected", "public", "readonly",
      "return", "static", "super", "switch", "this", "throw", "true", "try", "type", "typeof",
      "undefined", "var", "void", "while", "with", "yield", "as",
    ]),
    js_bi: new Set([
      "console", "Promise", "Array", "Object", "Map", "Set", "JSON", "Math", "Date", "Error",
      "RegExp", "Number", "String", "Boolean", "fetch", "window", "document", "process",
    ]),
    bash: new Set([
      "if", "then", "else", "elif", "fi", "for", "while", "do", "done", "case", "esac", "in",
      "function", "export", "local", "return", "exit", "set", "unset", "source", "echo", "cd",
      "mkdir", "rm", "cp", "mv", "cat", "grep", "rg", "sed", "awk", "curl", "python", "python3",
      "pip", "uv", "npm", "npx", "node", "git", "docker", "kubectl", "pytest", "sudo", "chmod",
    ]),
    sql: new Set([
      "SELECT", "FROM", "WHERE", "INSERT", "INTO", "VALUES", "UPDATE", "SET", "DELETE",
      "CREATE", "TABLE", "INDEX", "ALTER", "DROP", "JOIN", "LEFT", "RIGHT", "INNER", "OUTER",
      "ON", "AS", "AND", "OR", "NOT", "IN", "IS", "NULL", "ORDER", "BY", "GROUP", "HAVING",
      "LIMIT", "OFFSET", "DISTINCT", "UNION", "ALL", "CASE", "WHEN", "THEN", "ELSE", "END",
      "WITH", "PRIMARY", "KEY", "FOREIGN", "REFERENCES", "COUNT", "SUM", "AVG", "MIN", "MAX",
    ]),
    clike: new Set([
      "auto", "break", "case", "catch", "class", "const", "continue", "default", "defer",
      "else", "enum", "export", "extends", "false", "final", "fn", "for", "func", "go", "if",
      "impl", "import", "in", "interface", "let", "loop", "match", "mod", "mut", "namespace",
      "new", "nil", "null", "package", "private", "protected", "pub", "public", "return",
      "self", "Self", "static", "struct", "super", "switch", "template", "this", "throw",
      "trait", "true", "try", "type", "typedef", "typename", "unsafe", "use", "using", "var",
      "void", "where", "while", "async", "await",
    ]),
  };

  function normalizeLang(rawLang) {
    const clean = String(rawLang || "").trim().toLowerCase().split(/\s+/)[0];
    return LANG_ALIASES[clean] || clean || "";
  }

  function getLangLabel(rawLang, isDiagram) {
    if (isDiagram) return "DIAGRAM";
    const lang = normalizeLang(rawLang);
    return LANG_LABELS[lang] || (rawLang ? String(rawLang).trim().toUpperCase() : "CODE");
  }

  function isAsciiDiagram(code, lang) {
    if (lang === "ascii") return true;
    if (lang && lang !== "text" && lang !== "plaintext") return false;
    return /[┌┐└┘├┤┬┴┼─│═║╔╗╚╝▼▲▶◀]/.test(code);
  }

  function highlightDiff(code) {
    return code
      .split("\n")
      .map((line) => {
        const esc = escapeHtml(line);
        if (/^\+(?!\+\+)/.test(line)) return `<span class="tok-add">${esc}</span>`;
        if (/^-(?!--)/.test(line)) return `<span class="tok-del">${esc}</span>`;
        if (/^@@/.test(line)) return `<span class="tok-dec">${esc}</span>`;
        if (/^(diff |index |--- |\+\+\+ )/.test(line)) return `<span class="tok-cmt">${esc}</span>`;
        return esc;
      })
      .join("\n");
  }

  function highlightJson(code) {
    const re = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\/\/[^\n]*/g;
    let out = "";
    let last = 0;
    let m;
    while ((m = re.exec(code)) !== null) {
      if (m.index > last) out += escapeHtml(code.slice(last, m.index));
      const full = m[0];
      if (full.startsWith("//")) {
        out += `<span class="tok-cmt">${escapeHtml(full)}</span>`;
      } else if (m[1]) {
        const cls = m[2] ? "tok-key" : "tok-str";
        out += `<span class="${cls}">${escapeHtml(m[1])}</span>${m[2] ? escapeHtml(m[2]) : ""}`;
      } else if (m[3]) {
        out += `<span class="tok-kw">${escapeHtml(m[3])}</span>`;
      } else {
        out += `<span class="tok-num">${escapeHtml(full)}</span>`;
      }
      last = re.lastIndex;
    }
    if (last < code.length) out += escapeHtml(code.slice(last));
    return out;
  }

  function highlightYaml(code) {
    return code
      .split("\n")
      .map((line) => {
        if (/^\s*#/.test(line)) return `<span class="tok-cmt">${escapeHtml(line)}</span>`;
        const kv = line.match(/^(\s*(?:-\s+)?)([A-Za-z0-9_.-]+)(\s*:\s*)(.*)$/);
        if (kv) {
          const [, lead, key, colon, val] = kv;
          const trimVal = val.trim();
          let valHtml = escapeHtml(val);
          if (/^#/.test(trimVal)) valHtml = `<span class="tok-cmt">${valHtml}</span>`;
          else if (/^["'].*["']$/.test(trimVal)) valHtml = `<span class="tok-str">${valHtml}</span>`;
          else if (/^(true|false|null|~)$/i.test(trimVal)) valHtml = `<span class="tok-kw">${valHtml}</span>`;
          else if (/^-?\d+(?:\.\d+)?$/.test(trimVal)) valHtml = `<span class="tok-num">${valHtml}</span>`;
          return `${escapeHtml(lead)}<span class="tok-key">${escapeHtml(key)}</span>${escapeHtml(colon)}${valHtml}`;
        }
        return escapeHtml(line);
      })
      .join("\n");
  }

  function highlightHtml(code) {
    const re = /<!--[\s\S]*?-->|<\/?[A-Za-z][A-Za-z0-9:-]*|\/?>|([A-Za-z_:][A-Za-z0-9_.:-]*)(=)("[^"]*"|'[^']*')/g;
    let out = "";
    let last = 0;
    let m;
    while ((m = re.exec(code)) !== null) {
      if (m.index > last) out += escapeHtml(code.slice(last, m.index));
      const full = m[0];
      if (full.startsWith("<!--")) {
        out += `<span class="tok-cmt">${escapeHtml(full)}</span>`;
      } else if (m[1]) {
        out += `<span class="tok-key">${escapeHtml(m[1])}</span>${escapeHtml(m[2])}<span class="tok-str">${escapeHtml(m[3])}</span>`;
      } else {
        out += `<span class="tok-kw">${escapeHtml(full)}</span>`;
      }
      last = re.lastIndex;
    }
    if (last < code.length) out += escapeHtml(code.slice(last));
    return out;
  }

  function highlightGeneric(code, lang) {
    const isPy = lang === "python";
    const isBash = lang === "bash";
    const isSql = lang === "sql";
    const isJs = lang === "javascript" || lang === "typescript";

    const pattern = isPy
      ? /#[^\n]*|(?:[rRbBfFuU]{0,2})(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|@[A-Za-z_][A-Za-z0-9_.]*|\b0[xXoObB][0-9a-fA-F_]+\b|\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b/g
      : isBash
        ? /#[^\n]*|"(?:\\.|[^"\\])*"|'[^']*'|\$\{?[A-Za-z_][A-Za-z0-9_]*\}?|--?[A-Za-z0-9_-]+|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_-]*\b/g
        : isSql
          ? /--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b/g
          : /\/\/[^\n]*|\/\*[\s\S]*?\*\/|`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|@[A-Za-z_][A-Za-z0-9_]*|\b0[xX][0-9a-fA-F_]+\b|\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b|\b[A-Za-z_$][A-Za-z0-9_$]*\b/g;

    const kws = isPy ? KW_SETS.python : isJs ? KW_SETS.js : isBash ? KW_SETS.bash : isSql ? KW_SETS.sql : KW_SETS.clike;
    const bis = isPy ? KW_SETS.python_bi : isJs ? KW_SETS.js_bi : null;

    let out = "";
    let last = 0;
    let m;
    while ((m = pattern.exec(code)) !== null) {
      if (m.index > last) out += escapeHtml(code.slice(last, m.index));
      const tok = m[0];
      const escTok = escapeHtml(tok);

      if ((isPy || isBash) && tok.startsWith("#")) {
        out += `<span class="tok-cmt">${escTok}</span>`;
      } else if (!isPy && !isBash && (tok.startsWith("//") || tok.startsWith("/*") || (isSql && tok.startsWith("--")))) {
        out += `<span class="tok-cmt">${escTok}</span>`;
      } else if (/^([rRbBfFuU]{0,2}["'`])/.test(tok)) {
        out += `<span class="tok-str">${escTok}</span>`;
      } else if (tok.startsWith("@")) {
        out += `<span class="tok-dec">${escTok}</span>`;
      } else if (isBash && tok.startsWith("$")) {
        out += `<span class="tok-key">${escTok}</span>`;
      } else if (isBash && tok.startsWith("-")) {
        out += `<span class="tok-dec">${escTok}</span>`;
      } else if (/^\d/.test(tok)) {
        out += `<span class="tok-num">${escTok}</span>`;
      } else if (kws.has(isSql ? tok.toUpperCase() : tok)) {
        out += `<span class="tok-kw">${escTok}</span>`;
      } else if (bis && bis.has(tok)) {
        out += `<span class="tok-bi">${escTok}</span>`;
      } else if (code[pattern.lastIndex] === "(" && !isBash) {
        out += `<span class="tok-fn">${escTok}</span>`;
      } else {
        out += escTok;
      }
      last = pattern.lastIndex;
    }
    if (last < code.length) out += escapeHtml(code.slice(last));
    return out;
  }

  function highlightCode(rawCode, rawLang) {
    const code = String(rawCode ?? "");
    const lang = normalizeLang(rawLang);
    if (!code) return "";
    if (!lang || lang === "text" || lang === "ascii" || lang === "markdown") return escapeHtml(code);
    if (lang === "diff") return highlightDiff(code);
    if (lang === "json") return highlightJson(code);
    if (lang === "yaml") return highlightYaml(code);
    if (lang === "html") return highlightHtml(code);
    return highlightGeneric(code, lang);
  }

  window.ForgeHighlight = {
    escapeHtml,
    normalizeLang,
    getLangLabel,
    isAsciiDiagram,
    highlightCode,
  };
})();
