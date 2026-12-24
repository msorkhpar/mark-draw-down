/*! MarkDrawDown 0.2.0 | MIT | https://github.com/msorkhpar/mark-draw-down */
"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // src/core/config.ts
  var VERSION = true ? "0.2.0" : "0.0.0";
  var REPO_URL = "https://github.com/msorkhpar/mark-draw-down";
  var demoGifUrl = (version2 = VERSION) => "https://cdn.jsdelivr.net/gh/msorkhpar/mark-draw-down@v" + version2 + "/docs/media/demo.gif";
  var cdnUrl = (version2 = VERSION) => "https://cdn.jsdelivr.net/gh/msorkhpar/mark-draw-down@cdn-v" + version2 + "/";
  var PAGE_HEADER = ["X-MDD", "1"];
  var VERSION_HEADER = "X-Note-Version";
  var LIMITS = {
    noteBytes: 2 * 1024 * 1024,
    pictureBytes: 8 * 1024 * 1024,
    assistantRequestBytes: 40 * 1024 * 1024,
    maxNotes: 2e4,
    /** Pictures added in the editor are scaled down past these. */
    uploadSide: 2400,
    uploadBytes: 6 * 1024 * 1024,
    /** Pictures sent to the assistant. */
    chatPictures: 8,
    chatSide: 2e3,
    chatBytes: 3 * 1024 * 1024,
    chatMessages: 20,
    snippets: 3,
    snippetWidth: 180
  };
  var PICTURE_KINDS = {
    png: { mime: "image/png", magic: [137, 80, 78, 71] },
    jpg: { mime: "image/jpeg", magic: [255, 216, 255] },
    gif: { mime: "image/gif", magic: [71, 73, 70, 56] },
    webp: { mime: "image/webp", magic: [82, 73, 70, 70], at8: "WEBP" }
  };
  var FILES = {
    pins: ".mdd/pins.json",
    instructions: ".mdd/instructions.md",
    drafts: ".mdd/drafts/",
    order: ".mdd-order.json"
  };
  var EXCALIDRAW_URL = "https://esm.sh/@excalidraw/excalidraw@0.18.0/dist/";
  var ELK_URL = "https://esm.sh/elkjs@0.9.3/lib/elk.bundled.js";
  var REACT = "https://esm.sh/react@19.0.0";
  var REACT_DOM = "https://esm.sh/react-dom@19.0.0";
  var IMPORT_MAP = { imports: { react: REACT, "react/jsx-runtime": REACT + "/jsx-runtime", "react-dom": REACT_DOM, "react-dom/client": REACT_DOM + "/client" } };
  var LIB_BASE = "https://raw.githubusercontent.com/excalidraw/excalidraw-libraries/main/libraries/";
  var ICON_LIBRARIES = [
    { id: "aws", name: "AWS Architecture Icons", url: LIB_BASE + "childishgirl/aws-architecture-icons.excalidrawlib" },
    { id: "awsless", name: "AWS Serverless Icons v2", url: LIB_BASE + "stojanovic/aws-serverless-icons-v2.excalidrawlib" },
    { id: "logos", name: "IT Logos", url: LIB_BASE + "pclainchard/it-logos.excalidrawlib" },
    { id: "k8s", name: "Kubernetes icons", url: LIB_BASE + "boemska-nik/kubernetes-icons.excalidrawlib" },
    { id: "data", name: "Data Platform", url: LIB_BASE + "chuqbach/data-platform.excalidrawlib" },
    { id: "sysdesign", name: "System Design Components", url: LIB_BASE + "rohanp/system-design.excalidrawlib" }
  ];
  var SIMPLE_ICONS_VERSION = "16.41.0";
  var LUCIDE_VERSION = "1.96.0";
  var ICON_SETS = {
    simple: { name: "Simple Icons", url: (n) => "https://cdn.jsdelivr.net/npm/simple-icons@" + SIMPLE_ICONS_VERSION + "/icons/" + n + ".svg" },
    lucide: { name: "Lucide", url: (n) => "https://cdn.jsdelivr.net/npm/lucide-static@" + LUCIDE_VERSION + "/icons/" + n + ".svg" }
  };
  var MERMAID_SERIES = {
    dark: ["#2f6fb0", "#b0892f", "#3f8f5f", "#a04a5a", "#6f5fb0", "#2f9fa0", "#8a6f3a", "#4a7f9f", "#7f4a7f", "#5f8f3f", "#9f5f3a", "#3a5f9f"],
    light: ["#9cc3ec", "#ecd39a", "#a6d8b6", "#e8a9b4", "#c3b8ec", "#9fdcdc", "#e0c69d", "#a9cbe0", "#d6aad6", "#bcdca3", "#ecb796", "#a3b6e0"]
  };
  var MERMAID_BASE = { startOnLoad: false, securityLevel: "strict", fontFamily: "inherit", layout: "dagre", look: "classic" };
  var PAGE_STYLES = ["vendor/codemirror.css", "vendor/katex.min.css", "markdrawdown.css"];
  var PAGE_SCRIPTS = ["vendor/marked.umd.js", "vendor/prism.js", "vendor/katex.min.js", "vendor/mermaid.min.js", "vendor/codemirror.js", "vendor/cm-modes.js", "markdrawdown.js"];
  var THEME_KEY = "markdrawdown/theme";
  var PRISM = ["core", "clike", "markup", "javascript", "typescript", "java", "python", "kotlin", "sql", "bash", "json", "yaml"];
  var CM_MODES = [
    "addon/mode/overlay.js",
    "mode/meta.js",
    "mode/xml/xml.js",
    "mode/markdown/markdown.js",
    "mode/gfm/gfm.js",
    "mode/clike/clike.js",
    "mode/python/python.js",
    "mode/javascript/javascript.js",
    "mode/sql/sql.js",
    "mode/shell/shell.js",
    "mode/yaml/yaml.js",
    "addon/edit/continuelist.js",
    "addon/edit/matchbrackets.js",
    "addon/edit/closebrackets.js"
  ];
  var VENDOR = {
    "marked.umd.js": ["marked", "lib/marked.umd.js"],
    "prism.js": ["prismjs", ...PRISM.map((c) => "components/prism-" + c + ".min.js")],
    "katex.min.js": ["katex", "dist/katex.min.js"],
    "katex.min.css": ["katex", "dist/katex.min.css"],
    "mermaid.min.js": ["mermaid", "dist/mermaid.min.js"],
    "codemirror.js": ["codemirror", "lib/codemirror.js"],
    "codemirror.css": ["codemirror", "lib/codemirror.css"],
    "cm-modes.js": ["codemirror", ...CM_MODES]
  };
  var SERVER = {
    notes: "./notes",
    port: 4655,
    host: "127.0.0.1",
    rescanSeconds: 3,
    assistantTimeoutSeconds: 600,
    /** How long a finished assistant job can still be replayed. */
    keepJobsMs: 30 * 60 * 1e3,
    assistantPictures: 8,
    eventsPingMs: 25e3
  };

  // src/core/errors.ts
  var Conflict = class extends Error {
    constructor(text, version2) {
      super("The note changed since it was opened.");
      __publicField(this, "text", text);
      __publicField(this, "version", version2);
      __publicField(this, "conflict", true);
    }
  };
  var Refused = class extends Error {
    constructor(message2, status2 = 400) {
      super(message2);
      __publicField(this, "status", status2);
    }
  };
  var taken = (message2) => Object.assign(new Error(message2), { taken: true });
  var isTaken = (e) => !!e && e.taken === true;
  var message = (e) => String(e?.message || e);

  // src/core/note-file.ts
  var note_file_exports = {};
  __export(note_file_exports, {
    body: () => body,
    clean: () => clean,
    decodePath: () => decodePath,
    encodePath: () => encodePath,
    fileName: () => fileName,
    folderOf: () => folderOf,
    groupPath: () => groupPath,
    header: () => header,
    isNote: () => isNote,
    isTextFile: () => isTextFile,
    parse: () => parse,
    parseHeader: () => parseHeader,
    shown: () => shown,
    stem: () => stem,
    tagList: () => tagList,
    tagsLine: () => tagsLine,
    titleOf: () => titleOf,
    validPath: () => validPath,
    withMeta: () => withMeta,
    withTags: () => withTags
  });
  function clean(s) {
    let t2 = String(s ?? "").replace(/\|/g, "/").replace(/[\r\n]+/g, " ").trim();
    while (t2.includes("-->")) t2 = t2.replace(/-->/g, "->");
    return t2;
  }
  var stem = (path) => String(path).replace(/\.md$/i, "");
  var groupPath = (g) => String(g).replace(/^\/+/, "").replace(/\/?$/, "/");
  var fileName = (path) => path.split("/").pop() || "";
  var folderOf = (path) => path.slice(0, path.lastIndexOf("/") + 1);
  var header = (path, title, url) => "<!-- note: " + stem(path) + " | " + clean(title) + " | " + clean(url) + " -->";
  var HEAD = /^\uFEFF?<!-- note: (.*?) \| (.*?) \| (.*?) ?-->[ \t]*(?:\r?\n|$)/;
  var TAGS = /^<!-- tags:([^\n]*?)-->[ \t]*(?:\r?\n|$)/;
  function parseHeader(text) {
    const m2 = HEAD.exec(String(text || ""));
    return m2 ? { path: m2[1] + ".md", title: m2[2], url: m2[3] } : null;
  }
  var tagOf = (t2) => String(t2).toLowerCase().trim().replace(/\s+/g, "-").replace(/[^\p{L}\p{N}-]/gu, "").replace(/^-+|-+$/g, "");
  var tagList = (list) => [...new Set((list || []).map(tagOf).filter(Boolean))];
  var tagsLine = (tags) => {
    const t2 = tagList(tags);
    return t2.length ? "<!-- tags: " + t2.join(", ") + " -->" : "";
  };
  function parse(text) {
    let s = String(text || "").replace(/^\uFEFF/, "");
    const head = parseHeader(s);
    if (head) s = s.replace(HEAD, "");
    let tags = [];
    const t2 = TAGS.exec(s);
    if (t2) {
      tags = tagList(t2[1].split(","));
      s = s.replace(TAGS, "");
    }
    return { header: head, tags, body: s.replace(/\r\n?/g, "\n") };
  }
  var body = (text) => String(text || "").replace(/^\uFEFF/, "").replace(HEAD, "").replace(/\r\n?/g, "\n");
  var shown = (text) => parse(text).body;
  function titleOf(text, path) {
    const p = parse(text);
    if (p.header && p.header.title) return p.header.title;
    const h = /^#[ \t]+(.+?)[ \t#]*$/m.exec(p.body);
    return h ? h[1].trim() : stem(fileName(String(path || "")));
  }
  function withTags(text, tags) {
    const s = String(text || "").replace(/^\uFEFF/, "");
    const m2 = HEAD.exec(s);
    const head = m2 ? m2[0].replace(/\r?\n?$/, "\n") : "";
    const rest = s.slice(m2 ? m2[0].length : 0).replace(TAGS, "");
    const line = tagsLine(tags);
    return head + (line ? line + "\n" : "") + rest;
  }
  function withMeta(text, path, meta) {
    const p = parse(text);
    return withTags(header(path, meta.title, p.header ? p.header.url : "") + "\n" + body(text), meta.tags);
  }
  var SEGMENT = /^(?![.\s])[\p{L}\p{N} ._-]{1,80}(?<![\s.])$/u;
  function validPath(path) {
    const parts = String(path || "").split("/");
    if (parts.length > 5 || !/\.md$/.test(parts[parts.length - 1])) return false;
    if (parts.length > 1 && parts[0] === "pictures") return false;
    return parts.every((p, i) => SEGMENT.test(i === parts.length - 1 ? stem(p) : p));
  }
  var isNote = (p) => /\.md$/i.test(p) && !p.split("/").some((s) => s.startsWith(".")) && !p.startsWith("pictures/");
  var isTextFile = (p) => /\.(md|json|excalidraw)$/i.test(p);
  var encodePath = (p) => String(p).split("/").map(encodeURIComponent).join("/");
  var decodePath = (p) => p.split("/").map(decodeURIComponent).join("/");

  // src/core/text.ts
  var esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  var unesc = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  var fold = (s) => String(s).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  function slug(text, { max = 40, unicode = false } = {}) {
    const s = unicode ? String(text ?? "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-") : fold(text ?? "").replace(/[^a-z0-9]+/g, "-");
    return s.replace(/^-+|-+$/g, "").slice(0, max).replace(/-+$/, "");
  }
  function toBase64(bytes) {
    if (typeof Buffer !== "undefined") return Buffer.from(bytes).toString("base64");
    let s = "";
    for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(s);
  }
  function fromBase64(b64) {
    if (typeof Buffer !== "undefined") return new Uint8Array(Buffer.from(b64, "base64"));
    return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  }
  var asText = (d) => typeof d === "string" ? d : new TextDecoder().decode(d);
  var asBytes = (d) => typeof d === "string" ? new TextEncoder().encode(d) : d;
  async function bytesOf(data) {
    if (data == null) return new Uint8Array(0);
    if (data instanceof Uint8Array) return data;
    if (typeof data.arrayBuffer === "function") return new Uint8Array(await data.arrayBuffer());
    if (data instanceof ArrayBuffer) return new Uint8Array(data);
    if (typeof data === "string") return new TextEncoder().encode(data);
    return new Uint8Array(data);
  }

  // src/core/export.ts
  var hide = (s) => s.replace(/<(\\*)(\/?script|!--)/gi, "<\\$1$2");
  var unhide = (s) => s.replace(/<\\(\\*)(\/?script|!--)/gi, "<$1$2");
  var bundleWanted = (p) => !p.startsWith(FILES.drafts) && (/\.md$/i.test(p) || p.startsWith("pictures/") || p === FILES.pins || p === FILES.order || p.endsWith("/" + FILES.order));
  function inScope(p, scope = {}) {
    if (!bundleWanted(p)) return false;
    if (p === FILES.pins) return true;
    if (scope.note) return p === scope.note || p.startsWith("pictures/" + stem(scope.note) + "/");
    if (scope.group) {
      const g = groupPath(scope.group);
      return p.startsWith(g) || p.startsWith("pictures/" + g);
    }
    return true;
  }
  var pickFiles = (files, scope = {}) => Object.fromEntries(Object.entries(files).filter(([p]) => inScope(p, scope)));
  function exportName(format, o, when2 = /* @__PURE__ */ new Date()) {
    const base = slug(o.note ? stem(fileName(o.note)) : o.group ? o.group.replace(/\/$/, "").replace(/\//g, "-") : o.title || "notes", { unicode: true, max: 70 }) || "notes";
    const day = when2.getFullYear() + "-" + String(when2.getMonth() + 1).padStart(2, "0") + "-" + String(when2.getDate()).padStart(2, "0");
    return format === "zip" ? base + "-" + day + ".zip" : base + ".mdd.html";
  }
  var THEME_BOOT = `<script>(function(d){var t="system";try{t=localStorage.getItem(${JSON.stringify(THEME_KEY)})||t}catch(e){}d.dataset.mddTheme=t;d.dataset.mddScheme=t==="system"?(window.matchMedia&&matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):t})(document.documentElement)<\/script>`;
  var FALLBACK = (assets) => String.raw`(function(){var d=document,b=d.getElementById("markdrawdown-app"),m=d.createElement("div");
m.className="mdd-fallback";m.style.cssText="font:15px/1.5 system-ui,sans-serif;max-width:52rem;margin:2rem auto;padding:0 1rem";
var p=d.createElement("p");p.textContent="MarkDrawDown's code couldn't be loaded from "+${JSON.stringify(assets).replace(/</g, "\\u003c")}+" (offline?). The notes are inside this file as Markdown: open it in a text editor to read them, or try again online.";m.appendChild(p);
d.querySelectorAll('script[type="text/markdown"][data-path]').forEach(function(s){var t=s.textContent.replace(/^\n|\n$/g,"").replace(/<\\(\\*)(\/?script|!--)/gi,"<$1$2"),h=/^\x3c!-- note: [^|]*\|([^|]*)/.exec(t)||/^#[ \t]+(.+)$/m.exec(t),
x=d.createElement("details"),y=d.createElement("summary"),z=d.createElement("pre");y.textContent=(h&&h[1].trim()||s.dataset.path)+"  ("+s.dataset.path+")";z.style.whiteSpace="pre-wrap";z.textContent=t;x.append(y,z);m.appendChild(x)});
b.replaceChildren(m)})()`;
  function pageHtml(o) {
    const a = esc(String(o.assets || "").replace(/\/?$/, "/"));
    const v = "?v=" + encodeURIComponent(o.version || VERSION);
    const attrs = Object.entries(o.attrs || {}).map(([k, v2]) => " " + k + '="' + esc(v2) + '"').join("");
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="MarkDrawDown ${esc(o.version || VERSION)}">
<title>${esc(o.title || "MarkDrawDown")}</title>
${o.head || ""}${THEME_BOOT}
<!-- Sketches load Excalidraw from esm.sh when one is on screen; React comes through this map. -->
<script type="importmap">${JSON.stringify(IMPORT_MAP)}<\/script>
${PAGE_STYLES.map((f) => `<link rel="stylesheet" href="${a}${f}${v}">`).join("\n")}
</head>
<body class="markdrawdown-page">
<div id="markdrawdown-app"${attrs}>${o.inside || ""}</div>
${o.after ? o.after + "\n" : ""}${PAGE_SCRIPTS.map((f) => `<script src="${a}${f}${v}"><\/script>`).join("\n")}
<script>${o.fallback ? `if(window.MarkDrawDown)MarkDrawDown.app(document.getElementById("markdrawdown-app"));else${FALLBACK(String(o.assets || ""))}` : 'MarkDrawDown.app(document.getElementById("markdrawdown-app"));'}<\/script>
</body>
</html>
`;
  }
  function exportBundle(o) {
    const title = o.title || "Notes";
    const notes = [], binary = {};
    for (const [p, data] of Object.entries(o.files || {}).sort((a, b) => a[0].localeCompare(b[0]))) {
      if (!bundleWanted(p)) continue;
      if (/\.(md|json|excalidraw)$/i.test(p) && typeof data === "string") notes.push('<script type="text/markdown" data-path="' + esc(p) + '">\n' + hide(data) + "\n<\/script>");
      else binary[p] = toBase64(typeof data === "string" ? new TextEncoder().encode(data) : data);
    }
    return pageHtml({
      assets: o.assets,
      title,
      version: o.version,
      fallback: true,
      attrs: { "data-mode": "bundle", "data-title": title, ...o.readOnly ? { "data-read-only": "1" } : {} },
      inside: "\n<noscript><p>These notes open in a browser with JavaScript. Their text is in this file as Markdown (view the page source).</p></noscript>\n",
      after: "<!-- The notes, as Markdown. -->\n" + notes.join("\n") + '\n<script type="application/json" id="markdrawdown-files">' + JSON.stringify(binary) + "<\/script>"
    });
  }
  function readBundle(source) {
    const files = {};
    let doc = source;
    if (typeof source === "string") {
      if (typeof DOMParser === "undefined") {
        for (const m2 of source.matchAll(/<script type="text\/markdown" data-path="([^"]*)">\n([\s\S]*?)\n<\/script>/g)) files[unesc(m2[1])] = unhide(m2[2]);
        const bin2 = /<script type="application\/json" id="markdrawdown-files">([\s\S]*?)<\/script>/.exec(source);
        for (const [p, b] of Object.entries(bin2 ? JSON.parse(bin2[1]) : {})) files[p] = fromBase64(b);
        const t2 = /<title>([\s\S]*?)<\/title>/.exec(source);
        return { title: t2 ? unesc(t2[1]) : "", files };
      }
      doc = new DOMParser().parseFromString(source, "text/html");
    }
    const d = doc;
    for (const s of d.querySelectorAll('script[type="text/markdown"][data-path]')) files[s.dataset.path] = unhide((s.textContent || "").replace(/^\n/, "").replace(/\n$/, ""));
    const bin = d.getElementById("markdrawdown-files");
    for (const [p, b] of Object.entries(bin ? JSON.parse(bin.textContent || "{}") : {})) files[p] = fromBase64(b);
    return { title: d.title || "", files };
  }

  // src/core/memory-backend.ts
  function clock() {
    const last2 = /* @__PURE__ */ new Map();
    return (path) => {
      const t2 = Math.max(Date.now(), (last2.get(path) || 0) + 1);
      last2.set(path, t2);
      return t2;
    };
  }
  var exists = (path) => taken(path + " exists");
  var reader = (read) => read;
  var as = (data, kind) => data == null ? null : kind === "bytes" ? asBytes(data) : asText(data);
  async function snapshotOf(b, skip = (_p) => false) {
    const out = {};
    for (const f of await b.files()) if (!skip(f.path)) out[f.path] = await b.read(f.path, isTextFile(f.path) ? "text" : "bytes");
    return out;
  }
  function memoryBackend(initial = {}, options = {}) {
    const files = /* @__PURE__ */ new Map();
    const tick = clock();
    for (const [p, data] of Object.entries(initial)) files.set(p, { data, mtime: tick(p) });
    const size = (d) => asBytes(d).length;
    const backend = {
      readOnly: !!options.readOnly,
      async files() {
        return [...files].map(([path, f]) => ({ path, mtime: f.mtime, size: size(f.data) }));
      },
      read: reader(async (path, kind) => as(files.get(path)?.data, kind)),
      async write(path, data) {
        const f = { data, mtime: tick(path) };
        files.set(path, f);
        return { mtime: f.mtime, size: size(data) };
      },
      async create(path, data) {
        if (files.has(path)) throw exists(path);
        return backend.write(path, data);
      },
      async remove(path) {
        files.delete(path);
      },
      async rename(from, to) {
        if (files.has(to)) throw exists(to);
        const f = files.get(from);
        if (!f) return;
        files.delete(from);
        files.set(to, { data: f.data, mtime: tick(to) });
      },
      snapshot: () => Object.fromEntries([...files].map(([p, f]) => [p, f.data]))
    };
    return backend;
  }

  // src/core/drafts.ts
  var DRAFT_ID = /^\d{8}T\d{6}Z-[0-9a-f]{4}$/;
  var DRAFT_FILE = /^\.mdd\/drafts\/(.+)\/([^/]+)\.md$/;
  var HEAD2 = /^<!-- draft: by=(.*?) \| base=(.*?) \| request=(.*?) -->\r?\n?/;
  var pad = (n) => String(n).padStart(2, "0");
  function newDraftId(d = /* @__PURE__ */ new Date()) {
    return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + "T" + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + "Z-" + Math.floor(Math.random() * 65536).toString(16).padStart(4, "0");
  }
  var draftFolder = (path) => FILES.drafts + stem(path) + "/";
  function draftFile(path, id) {
    if (!DRAFT_ID.test(id)) throw new Refused("Not a draft id: " + id);
    return draftFolder(path) + id + ".md";
  }
  var field = (s) => clean(s).slice(0, 200);
  var draftText = (text, m2) => "<!-- draft: by=" + field(m2.by || "assistant") + " | base=" + m2.base + " | request=" + field(m2.request) + " -->\n" + String(text);
  function parseDraft(text) {
    const h = HEAD2.exec(text) || [];
    return { by: h[1] || "", base: h[2] || "0", request: h[3] || "", body: text.replace(HEAD2, "") };
  }

  // src/core/pictures.ts
  var SEG = "(?!\\.)[^/\\\\\\0]+";
  var EXTS = [...Object.keys(PICTURE_KINDS), "jpeg"];
  var PICTURE_FILE = new RegExp("^pictures\\/((?:" + SEG + "\\/){1,5})(" + SEG + ")\\.(" + [...EXTS, "excalidraw"].join("|") + ")$", "i");
  var DRAWING_ADDRESS = new RegExp("^\\/pictures\\/(?:" + SEG + "\\/){1,5}" + SEG + "\\.excalidraw$");
  var PICTURE_LINKS = new RegExp(`\\/pictures\\/[^\\s)"']+\\.(?:` + EXTS.join("|") + ")", "gi");
  var pictureFolder = (notePath) => "/pictures/" + stem(notePath) + "/";
  var kindOf = (ext) => PICTURE_KINDS[ext.toLowerCase() === "jpeg" ? "jpg" : ext.toLowerCase()];
  var extOf = (mime) => Object.keys(PICTURE_KINDS).find((e) => PICTURE_KINDS[e].mime === mime);
  var PICTURE_ACCEPT = Object.values(PICTURE_KINDS).map((k) => k.mime).join(",");
  var PICTURE_NAMES = "PNG, JPEG, GIF or WebP";
  function typeOf(address) {
    const ext = (/\.([a-z]+)$/i.exec(address) || [])[1] || "";
    if (ext.toLowerCase() === "excalidraw") return "application/json";
    return kindOf(ext)?.mime || "application/octet-stream";
  }
  function bytesMatch(bytes, ext) {
    const k = kindOf(ext);
    return !!k && k.magic.every((b, i) => bytes[i] === b) && (!k.at8 || String.fromCharCode(...bytes.slice(8, 12)) === k.at8);
  }

  // src/core/fences.ts
  var FENCE = /^ {0,3}(`{3,}|~{3,})\s*([^\s`]*)/;
  function fences(lines3) {
    const out = [];
    for (let i = 0; i < lines3.length; i++) {
      const m2 = FENCE.exec(lines3[i]);
      if (!m2) continue;
      const closing = new RegExp("^ {0,3}" + (m2[1][0] === "`" ? "`" : "~") + "{" + m2[1].length + ",}\\s*$");
      let j = i + 1;
      while (j < lines3.length && !closing.test(lines3[j])) j++;
      out.push({ lang: m2[2].toLowerCase(), from: i, to: Math.min(j, lines3.length - 1), close: j, body: lines3.slice(i + 1, j).join("\n"), closed: j < lines3.length });
      i = j;
    }
    return out;
  }
  function fenceOfLine(lines3) {
    const out = lines3.map(() => null);
    for (const f of fences(lines3)) for (let i = f.from; i <= f.to; i++) out[i] = f;
    return out;
  }
  function openFence(text) {
    const all = fences(String(text || "").split("\n"));
    const last2 = all[all.length - 1];
    return last2 && !last2.closed ? last2.lang : null;
  }
  function splitFences(text) {
    const lines3 = String(text).split("\n"), out = [];
    let at = 0;
    for (const f of fences(lines3)) {
      if (f.from > at) out.push({ text: lines3.slice(at, f.from).join("\n"), code: false });
      out.push({ text: lines3.slice(f.from, f.close + 1).join("\n"), code: true });
      at = f.close + 1;
    }
    if (at < lines3.length) out.push({ text: lines3.slice(at).join("\n"), code: false });
    return out;
  }

  // src/core/search.ts
  var WEIGHT = { title: 8, tags: 5, headings: 3, text: 1, code: 0.6 };
  var FIELDS = Object.keys(WEIGHT);
  var words = (s) => fold(s).match(/[\p{L}\p{N}]+/gu) || [];
  var PICTURE_FENCES = /* @__PURE__ */ new Set(["mermaid", "sketch", "slides", "math"]);
  var pictureAlt = (s) => s.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1");
  function plainText(line) {
    let s = line.replace(/^\s{0,3}#{1,6}[ \t]+(.*?)[ \t#]*$/, "$1").replace(/^\s*(?:>\s?)+/, "").replace(/^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/, "").replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/<\/?[a-zA-Z][^>]*>/g, "").replace(/\*\*|~~|`|(?<![\w*])\*|\*(?![\w*])|(?<!\w)_+|_+(?!\w)/g, "");
    if (/^\s*\|/.test(s)) s = /^[\s|:-]+$/.test(s) ? "" : s.replace(/^\s*\||\|\s*$/g, "").split("|").map((c) => c.trim()).join(" \xB7 ");
    return s.replace(/\s+/g, " ").trim();
  }
  function mermaidText(line) {
    return line.replace(/#quot;/g, '"').replace(/\b[\w-]+\s*(?:\[\[|\[\(|\(\(|\{\{|\[|\(|\{)"?([^\])}"]*?)"?(?:\]\]|\)\]|\)\)|\}\}|\]|\)|\})/g, "$1").replace(/([-=.]+>*)\s*\|"?([^|"]*)"?\|/g, "$1 $2 $1").replace(/\s*[<|}{*]*(?:[-=.]{2,}|[-=.]+(?=>))[>|}{*)]*(?:[ox](?!\w))?\s*/g, " \u2192 ").replace(/"/g, "").replace(/\s+/g, " ").trim();
  }
  var LABEL_KEYS = /* @__PURE__ */ new Set(["label", "title", "text", "name", "boxes", "arrows", "groups"]);
  function sketchText(line, labels) {
    const out = [];
    let key = "";
    for (const m2 of line.matchAll(/"((?:[^"\\]|\\.)*)"(\s*:)?/g)) {
      if (m2[2]) {
        key = m2[1];
        continue;
      }
      if (labels && !LABEL_KEYS.has(key)) continue;
      let v = m2[1];
      try {
        v = JSON.parse('"' + m2[1] + '"');
      } catch {
      }
      out.push(v.replace(/\s*\n\s*/g, " "));
    }
    return out.join(labels ? " \xB7 " : " ");
  }
  function shownLine(line, kind) {
    if (kind === "code") return line.trim();
    if (kind === "sketch") return sketchText(line, true);
    if (kind === "mermaid") return mermaidText(line);
    if (kind === "label") return pictureAlt(line).trim();
    return kind === "fence" ? "" : plainText(line);
  }
  function analyse(text, path) {
    const p = parse(text);
    const lines3 = p.body.split("\n");
    const inFence = fenceOfLine(lines3);
    const has = /* @__PURE__ */ new Set(), headings = [], prose = [], code = [], kinds = [];
    lines3.forEach((line, i) => {
      const f = inFence[i];
      let kind;
      if (f) {
        kind = i === f.from || i === f.close ? "fence" : f.lang === "sketch" ? "sketch" : f.lang === "mermaid" ? "mermaid" : PICTURE_FENCES.has(f.lang) ? "label" : "code";
        if (i === f.from) has.add(PICTURE_FENCES.has(f.lang) ? f.lang : f.lang ? "code:" + f.lang : "");
        if (kind === "sketch") prose.push(sketchText(line, false));
        else if (kind === "code") code.push(line);
        else if (kind !== "fence") prose.push(kind === "mermaid" ? mermaidText(line) : pictureAlt(line));
      } else if (/^#{1,6}[ \t]+\S/.test(line)) {
        kind = "heading";
        headings.push(plainText(line));
      } else {
        kind = "text";
        if (/!\[[^\]]*\]\([^)]+\)/.test(line)) has.add("pictures");
        if (/\$\$|(^|[^\\$\w])\$[^\s$][^$]*\$/.test(line)) has.add("math");
        prose.push(plainText(line));
      }
      kinds.push(kind);
    });
    has.delete("");
    return {
      title: titleOf(text, path),
      tags: p.tags,
      url: p.header ? p.header.url : "",
      headings: headings.join("\n"),
      text: prose.join("\n"),
      code: code.join("\n"),
      has: [...has],
      lines: lines3,
      kinds,
      shown: lines3.map((l, i) => shownLine(l, kinds[i]))
    };
  }
  function within(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return false;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      let best = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        best = Math.min(best, cur[j]);
      }
      if (best > max) return false;
      prev = cur;
    }
    return prev[b.length] <= max;
  }
  function parseQuery(q3) {
    const out = { terms: [], phrases: [], not: [], group: "", tags: [], has: [], updated: null };
    for (const m2 of String(q3 || "").matchAll(/(-?)"([^"]*)"|(\S+)/g)) {
      if (m2[2] != null) {
        if (m2[1]) out.not.push(...words(m2[2]));
        else if (m2[2].trim()) out.phrases.push(fold(m2[2].trim()));
        continue;
      }
      const t2 = m2[3];
      const f = /^(group|tag|has|lang|updated):(.+)$/i.exec(t2);
      if (f) {
        const key = f[1].toLowerCase(), v = f[2];
        if (key === "group") out.group = groupPath(v);
        else if (key === "tag") out.tags.push(tagList([v])[0] || v.toLowerCase());
        else if (key === "has") out.has.push(v.toLowerCase());
        else if (key === "lang") out.has.push("code:" + v.toLowerCase());
        else {
          const u = /^([<>])(\d+)([dwm])$/.exec(v);
          if (u) out.updated = { newer: u[1] === "<", ms: Number(u[2]) * { d: 864e5, w: 6048e5, m: 2592e6 }[u[3]] };
        }
      } else if (t2[0] === "-" && t2.length > 1) out.not.push(...words(t2.slice(1)));
      else out.terms.push(...words(t2));
    }
    return out;
  }
  function foldMap(s) {
    let folded = "";
    const at = [];
    for (let i = 0; i < s.length; ) {
      const ch = String.fromCodePoint(s.codePointAt(i));
      const f = fold(ch);
      for (let k = 0; k < f.length; k++) at.push(i);
      folded += f;
      i += ch.length;
    }
    at.push(s.length);
    return { folded, at };
  }
  function matchRanges(text, matched) {
    const { folded, at } = foldMap(text);
    const found = [];
    for (const w of matched) {
      for (let k = folded.indexOf(w); k >= 0; k = folded.indexOf(w, k + w.length)) {
        if (k && /[\p{L}\p{N}]/u.test(folded[k - 1])) continue;
        let e = k + w.length;
        while (e < at.length - 1 && at[e] === at[e - 1]) e++;
        found.push([at[k], at[e]]);
      }
    }
    found.sort((a, b) => a[0] - b[0]);
    const out = [];
    for (const r of found) {
      const last2 = out[out.length - 1];
      if (last2 && r[0] <= last2[1]) last2[1] = Math.max(last2[1], r[1]);
      else out.push([...r]);
    }
    return out;
  }
  function searchIndex() {
    const docs = /* @__PURE__ */ new Map();
    const postings = /* @__PURE__ */ new Map();
    function remove(path) {
      const d = docs.get(path);
      if (!d) return;
      for (const w of d.words) {
        const p = postings.get(w);
        if (p) {
          p.delete(path);
          if (!p.size) postings.delete(w);
        }
      }
      docs.delete(path);
    }
    function set(path, text, meta) {
      remove(path);
      const a = analyse(text, path);
      const value = { title: a.title, tags: a.tags.join(" "), headings: a.headings, text: a.text, code: a.code };
      const scores = /* @__PURE__ */ new Map();
      for (const field2 of FIELDS) {
        const counts = /* @__PURE__ */ new Map();
        for (const w of words(value[field2])) counts.set(w, (counts.get(w) || 0) + 1);
        for (const [w, n] of counts) scores.set(w, (scores.get(w) || 0) + WEIGHT[field2] * (1 + Math.log(n)));
      }
      for (const [w, s] of scores) {
        if (!postings.has(w)) postings.set(w, /* @__PURE__ */ new Map());
        postings.get(w).set(path, s);
      }
      const m2 = meta || {};
      docs.set(path, {
        path,
        title: a.title,
        tags: a.tags,
        url: a.url,
        has: a.has,
        version: String(m2.version ?? "0"),
        updated: m2.updated || (/* @__PURE__ */ new Date(0)).toISOString(),
        size: m2.size ?? text.length,
        words: [...scores.keys()],
        folded: fold([a.title, a.headings, a.text, a.code].join("\n")),
        shown: a.shown,
        kinds: a.kinds,
        bodyStart: text.split("\n").length - a.lines.length
      });
    }
    function expand(term) {
      const out = /* @__PURE__ */ new Map();
      const max = term.length >= 8 ? 2 : term.length >= 4 ? 1 : 0;
      for (const w of postings.keys()) {
        if (w === term) out.set(w, 1);
        else if (w.startsWith(term)) out.set(w, 0.7);
        else if (max && within(term, w, max)) out.set(w, 0.4);
      }
      return out;
    }
    function snippetsOf(d, matched) {
      const out = [];
      for (let i = 0; i < d.shown.length && out.length < LIMITS.snippets; i++) {
        const line = d.shown[i];
        const ranges = line ? matchRanges(line, matched) : [];
        if (!ranges.length) continue;
        const start = Math.max(0, ranges[0][0] - 60), end = start + LIMITS.snippetWidth, lead = start ? 1 : 0;
        out.push({
          field: d.kinds[i] === "heading" ? "headings" : d.kinds[i] === "code" ? "code" : "text",
          text: (start ? "\u2026" : "") + line.slice(start, end) + (end < line.length ? "\u2026" : ""),
          ranges: ranges.filter((r) => r[1] <= end).map((r) => [r[0] - start + lead, r[1] - start + lead]),
          line: d.bodyStart + i + 1
        });
      }
      return out;
    }
    const note = (d, extra) => {
      const { path, title, tags, url, has, version: version2, updated, size } = d;
      return { path, title, tags, url, has, version: version2, updated, size, ...extra };
    };
    function groupsAndTags() {
      const groups = /* @__PURE__ */ new Map(), tags = /* @__PURE__ */ new Map();
      for (const d of docs.values()) {
        const parts = d.path.split("/");
        for (let i = 1; i < parts.length; i++) {
          const g = parts.slice(0, i).join("/") + "/";
          groups.set(g, (groups.get(g) || 0) + 1);
        }
        for (const t2 of d.tags) tags.set(t2, (tags.get(t2) || 0) + 1);
      }
      return {
        groups: [...groups].sort((a, b) => a[0].localeCompare(b[0])).map(([path, count]) => ({ path, name: path.slice(0, -1).split("/").pop(), count })),
        tags: [...tags].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([tag, count]) => ({ tag, count }))
      };
    }
    function query(o = {}) {
      const pq = parseQuery(o.q);
      if (o.group) pq.group = groupPath(o.group);
      if (o.tag) pq.tags.push(...tagList([].concat(o.tag)));
      const now = Date.now();
      let pool = [...docs.values()].filter((d) => (!pq.group || pq.group === "/" || d.path.startsWith(pq.group)) && pq.tags.every((t2) => d.tags.includes(t2)) && pq.has.every((h) => h === "code" ? d.has.some((x) => x.startsWith("code:")) : d.has.includes(h)) && (!pq.updated || now - Date.parse(d.updated) <= pq.updated.ms === pq.updated.newer) && pq.phrases.every((p) => d.folded.includes(p)));
      const scored = /* @__PURE__ */ new Map();
      const matched = new Set(pq.phrases.flatMap(words));
      pq.terms.forEach((term, n) => {
        const hits = /* @__PURE__ */ new Map();
        for (const [w, quality] of expand(term)) {
          matched.add(w);
          for (const [path, s] of postings.get(w)) hits.set(path, Math.max(hits.get(path) || 0, s * quality));
        }
        if (!n) for (const [p, s] of hits) scored.set(p, s);
        else for (const p of [...scored.keys()]) {
          if (hits.has(p)) scored.set(p, scored.get(p) + hits.get(p));
          else scored.delete(p);
        }
      });
      if (pq.terms.length) pool = pool.filter((d) => scored.has(d.path));
      if (pq.not.length) {
        const bad = /* @__PURE__ */ new Set();
        for (const t2 of pq.not) for (const [w, p] of postings) if (w.startsWith(t2)) for (const path of p.keys()) bad.add(path);
        pool = pool.filter((d) => !bad.has(d.path));
      }
      const searching = pq.terms.length > 0 || pq.phrases.length > 0;
      const pins = new Set(o.pins || []);
      const byTitle = (a, b) => a.title.localeCompare(b.title, void 0, { sensitivity: "base", numeric: true });
      const pos = (d) => {
        const g = folderOf(d.path), i = (o.order?.[g] || []).indexOf(d.path.slice(g.length));
        return i < 0 ? Infinity : i;
      };
      const sorts = {
        relevance: (a, b) => (scored.get(b.path) || 0) - (scored.get(a.path) || 0) || byTitle(a, b),
        updated: (a, b) => Date.parse(b.updated) - Date.parse(a.updated) || byTitle(a, b),
        title: byTitle,
        manual: (a, b) => pos(a) - pos(b) || byTitle(a, b)
      };
      const cmp = sorts[o.sort || (searching ? "relevance" : "updated")] || byTitle;
      pool.sort((a, b) => Number(pins.has(b.path)) - Number(pins.has(a.path)) || cmp(a, b));
      const total = pool.length;
      if (o.limit) pool = pool.slice(0, Number(o.limit));
      const notes = pool.map((d) => note(d, {
        pinned: pins.has(d.path) || void 0,
        ...searching ? { score: Math.round((scored.get(d.path) || 1) * 100) / 100, snippets: snippetsOf(d, matched) } : {}
      }));
      return { notes, total, ...groupsAndTags() };
    }
    return {
      set,
      remove,
      query,
      parseQuery,
      has: (path) => docs.has(path),
      get: (path) => {
        const d = docs.get(path);
        return d ? note(d) : null;
      },
      paths: () => [...docs.keys()],
      get size() {
        return docs.size;
      }
    };
  }

  // src/core/notes-store.ts
  var version = (mtime) => String(Math.floor(mtime || 0));
  var readOnly = () => new Refused("This copy is read-only.", 403);
  function notesStore(backend, options = {}) {
    const maxNotes = options.maxNotes ?? LIMITS.maxNotes;
    const index = searchIndex();
    const known = /* @__PURE__ */ new Map();
    let orders = {};
    let pins = { pins: [], version: "0" };
    const listeners2 = /* @__PURE__ */ new Set();
    const locks = /* @__PURE__ */ new Map();
    const pictureUrls = /* @__PURE__ */ new Map();
    let scanning = null;
    let draftsKnown = /* @__PURE__ */ new Map(), draftsSeen = false;
    const emit = (what) => {
      for (const f of listeners2) {
        try {
          f(what);
        } catch {
        }
      }
    };
    const writable = () => {
      if (backend.readOnly) throw readOnly();
    };
    async function locked(path, fn) {
      const before = locks.get(path) || Promise.resolve();
      let release;
      const mine = new Promise((r) => {
        release = r;
      });
      locks.set(path, before.then(() => mine));
      await before.catch(() => {
      });
      try {
        return await fn();
      } finally {
        release();
        if (locks.get(path) === mine) locks.delete(path);
      }
    }
    function checkPath(path) {
      if (!validPath(path)) throw new Refused("Not a note path: " + path + '. See FORMAT.md, "Paths and groups".');
    }
    async function current(path) {
      const f = (await backend.files()).find((x) => x.path === path);
      return f ? version(f.mtime) : "0";
    }
    async function conflict(path, now) {
      return new Conflict(now === "0" ? "" : await backend.read(path, "text") || "", now);
    }
    async function indexOne(path, mtime, size) {
      const text = await backend.read(path, "text");
      if (text == null) {
        index.remove(path);
        known.delete(path);
        return;
      }
      index.set(path, text, { version: version(mtime), updated: new Date(mtime || 0).toISOString(), size });
      known.set(path, mtime);
    }
    const readJson2 = async (path) => {
      try {
        return JSON.parse(await backend.read(path, "text") || "null");
      } catch {
        return null;
      }
    };
    const dropTree = async (prefix) => {
      for (const f of await backend.files()) if (f.path.startsWith(prefix)) await backend.remove(f.path);
    };
    const prune = async (...folders) => {
      if (backend.prune) for (const f of folders) await backend.prune(f);
    };
    async function refresh() {
      if (scanning) return scanning;
      scanning = (async () => {
        const files2 = await backend.files();
        const changed2 = [], seen = /* @__PURE__ */ new Set(), nextOrders = {};
        const nextDrafts = /* @__PURE__ */ new Map(), draftNotes = /* @__PURE__ */ new Set();
        let pinsFile = null;
        for (const f of files2) {
          if (f.path === FILES.pins) pinsFile = f;
          const d = DRAFT_FILE.exec(f.path);
          if (d) {
            nextDrafts.set(f.path, f.mtime);
            if (draftsKnown.get(f.path) !== f.mtime) draftNotes.add(d[1] + ".md");
          }
          if (f.path === FILES.order || f.path.endsWith("/" + FILES.order)) {
            const list = await readJson2(f.path);
            if (Array.isArray(list)) nextOrders[f.path.slice(0, -FILES.order.length)] = list.map(String);
          }
          if (!isNote(f.path) || seen.size >= maxNotes) continue;
          seen.add(f.path);
          if (known.get(f.path) !== f.mtime) {
            await indexOne(f.path, f.mtime, f.size);
            changed2.push(f.path);
          }
        }
        for (const p of [...known.keys()]) if (!seen.has(p)) {
          index.remove(p);
          known.delete(p);
          changed2.push(p);
        }
        for (const p of draftsKnown.keys()) if (!nextDrafts.has(p)) draftNotes.add(DRAFT_FILE.exec(p)[1] + ".md");
        const firstScan = !draftsSeen;
        draftsKnown = nextDrafts;
        draftsSeen = true;
        orders = nextOrders;
        if (!pinsFile) pins = { pins: [], version: "0" };
        else if (version(pinsFile.mtime) !== pins.version) {
          const v = await readJson2(pinsFile.path);
          if (v) pins = { pins: Array.isArray(v.pins) ? v.pins.map(String) : [], version: version(pinsFile.mtime) };
        }
        if (changed2.length) emit({ changed: changed2 });
        if (draftNotes.size && !firstScan) emit({ drafts: [...draftNotes] });
        return changed2;
      })();
      try {
        return await scanning;
      } finally {
        scanning = null;
      }
    }
    async function read(path) {
      checkPath(path);
      const text = await backend.read(path, "text");
      return text == null ? null : { text, version: await current(path) };
    }
    async function write(path, text, ver) {
      writable();
      checkPath(path);
      return locked(path, async () => {
        const now = await current(path);
        if (String(ver) !== now) throw await conflict(path, now);
        const r = await backend.write(path, String(text));
        await indexOne(path, r.mtime, r.size);
        emit({ changed: [path] });
        return { version: version(r.mtime) };
      });
    }
    async function remove(path, ver) {
      writable();
      checkPath(path);
      return locked(path, async () => {
        const now = await current(path);
        if (now === "0") return;
        if (String(ver) !== now) throw await conflict(path, now);
        await backend.remove(path);
        index.remove(path);
        known.delete(path);
        await dropTree(draftFolder(path));
        await prune(folderOf(path), draftFolder(path));
        emit({ changed: [path] });
      });
    }
    async function move(from, to, ver) {
      writable();
      const group = from.endsWith("/");
      if (group !== to.endsWith("/")) throw new Refused("Move a note to a note path, a group to a group path (ending in /).");
      const files2 = await backend.files();
      const notes = group ? files2.filter((f) => isNote(f.path) && f.path.startsWith(from)).map((f) => f.path) : [from];
      if (!notes.length) throw new Refused("Nothing to move at " + from + ".", 404);
      const plan = notes.map((p) => [p, group ? to + p.slice(from.length) : to]);
      for (const [, b] of plan) checkPath(b);
      if (group && to.startsWith(from)) throw new Refused("A group cannot move inside itself.");
      if (plan.some(([, b]) => files2.some((f) => f.path === b))) throw new Refused("Something is already at " + to + ".", 409);
      if (!group) {
        const now = files2.find((f) => f.path === from);
        if (!now) throw new Refused("No note at " + from + ".", 404);
        if (ver != null && String(ver) !== version(now.mtime)) throw await conflict(from, version(now.mtime));
      }
      const moved = [];
      for (const [a, b] of plan) {
        const text = await backend.read(a, "text") || "";
        const fixed = text.replace(/^(\uFEFF?<!-- note: )(.*?)( \|)/, (_m, x, _p, y) => x + stem(b) + y).split("/pictures/" + stem(a) + "/").join("/pictures/" + stem(b) + "/");
        for (const f of files2) {
          for (const [dirA, dirB] of [["pictures/" + stem(a) + "/", "pictures/" + stem(b) + "/"], [draftFolder(a), draftFolder(b)]]) {
            if (!f.path.startsWith(dirA)) continue;
            const rest = f.path.slice(dirA.length);
            if (dirA.startsWith("pictures/") && rest.includes("/")) continue;
            await backend.rename(f.path, dirB + rest);
          }
        }
        if (fixed !== text) {
          await backend.write(b, fixed);
          await backend.remove(a);
        } else await backend.rename(a, b);
        index.remove(a);
        known.delete(a);
        moved.push(a, b);
      }
      for (const [a] of plan) await prune(folderOf(a), "pictures/" + stem(a) + "/", draftFolder(a));
      await refresh();
      emit({ changed: moved });
    }
    async function drafts(path) {
      const dir = draftFolder(path), out = [];
      for (const f of await backend.files()) {
        if (!f.path.startsWith(dir) || f.path.slice(dir.length).includes("/") || !f.path.endsWith(".md")) continue;
        const { by, base, request } = parseDraft(await backend.read(f.path, "text") || "");
        out.push({ id: f.path.slice(dir.length, -3), by, base, request, created: new Date(f.mtime).toISOString() });
      }
      return out.sort((a, b) => a.id.localeCompare(b.id));
    }
    async function allDrafts() {
      const out = [];
      for (const f of await backend.files()) {
        const m2 = DRAFT_FILE.exec(f.path);
        if (m2) out.push({ path: m2[1] + ".md", id: m2[2] });
      }
      return out;
    }
    async function readDraft(path, id) {
      checkPath(path);
      const text = await backend.read(draftFile(path, id), "text");
      return text == null ? null : parseDraft(text).body;
    }
    async function dropDraft(path, id) {
      checkPath(path);
      const p = draftFile(path, id);
      if (await backend.read(p, "text") != null) await backend.remove(p);
      await prune(draftFolder(path));
      emit({ drafts: [path] });
    }
    async function proposeDraft(path, text, meta = {}) {
      checkPath(path);
      const id = newDraftId();
      await backend.write(draftFile(path, id), draftText(text, { ...meta, base: await current(path) }));
      emit({ drafts: [path] });
      return { id };
    }
    const fileOf = (address) => {
      const p = decodeURI(String(address)).replace(/^\/+/, "");
      if (!PICTURE_FILE.test(p)) throw new Refused("Not a picture address: " + address);
      return p;
    };
    const files = {
      served: true,
      read: (address) => backend.read(fileOf(address), "text"),
      bytes: (address) => backend.read(fileOf(address), "bytes"),
      async exists(address) {
        const p = fileOf(address);
        return (await backend.files()).some((f) => f.path === p);
      },
      /** A new picture, never replacing one (a taken name throws { taken }); its bytes must be the kind its name says. */
      async upload(address, blob) {
        writable();
        const p = fileOf(address);
        const ext = PICTURE_FILE.exec(p)[3].toLowerCase();
        if (ext === "excalidraw") throw new Refused("Drawings are saved with write().");
        const bytes = await bytesOf(blob);
        if (bytes.length > LIMITS.pictureBytes) throw new Refused("Pictures can be " + LIMITS.pictureBytes / 1048576 + " MB at most.", 413);
        if (!bytesMatch(bytes, ext)) throw new Refused("That file is not a " + ext.toUpperCase() + " picture.", 415);
        try {
          await backend.create(p, bytes);
        } catch (e) {
          throw isTaken(e) ? taken(address + " is taken") : e;
        }
        pictureUrls.delete(address);
      },
      /** A drawing, replaced on each save. */
      async write(address, body2) {
        writable();
        const p = fileOf(address);
        if (!p.endsWith(".excalidraw")) throw new Refused("Only drawings are written over.");
        const text = typeof body2 === "string" ? body2 : new TextDecoder().decode(await bytesOf(body2));
        let ok = false;
        try {
          ok = JSON.parse(text).type === "excalidraw";
        } catch {
        }
        if (!ok) throw new Refused("Not an Excalidraw drawing.");
        await backend.write(p, text);
      },
      type: typeOf,
      /** For pages whose pictures are not served (browser storage): a blob: URL, once loaded with prefetch(). */
      url: (address) => pictureUrls.get(address) || address,
      async prefetch(text) {
        if (typeof URL === "undefined" || !URL.createObjectURL || typeof Blob === "undefined") return;
        for (const [a] of String(text).matchAll(PICTURE_LINKS)) {
          if (pictureUrls.has(a)) continue;
          try {
            const b = await backend.read(fileOf(a), "bytes");
            if (b) pictureUrls.set(a, URL.createObjectURL(new Blob([b], { type: typeOf(a) })));
          } catch {
          }
        }
      }
    };
    const store2 = {
      Conflict,
      Refused,
      index,
      backend,
      get readOnly() {
        return !!backend.readOnly;
      },
      async ready() {
        await refresh();
        return store2;
      },
      refresh,
      list: async (query) => ({ ...index.query({ ...query, pins: pins.pins, order: orders }), ...backend.readOnly ? { readOnly: true } : {} }),
      read,
      write,
      writeLater: write,
      remove,
      move,
      drafts,
      allDrafts,
      readDraft,
      dropDraft,
      proposeDraft,
      pins: {
        read: async () => ({ ...pins }),
        write: (list, ver) => locked(FILES.pins, async () => {
          if (String(ver) !== pins.version) throw new Conflict(JSON.stringify({ pins: pins.pins }), pins.version);
          const next = [...new Set(list.map(String))];
          const r = await backend.write(FILES.pins, JSON.stringify({ pins: next }, null, 2) + "\n");
          pins = { pins: next, version: version(r.mtime) };
          emit({ pins: true });
          return { version: pins.version };
        })
      },
      files,
      async instructions() {
        try {
          return await backend.read(FILES.instructions, "text") || "";
        } catch {
          return "";
        }
      },
      watch(fn) {
        listeners2.add(fn);
        return () => {
          listeners2.delete(fn);
        };
      }
    };
    return store2;
  }

  // src/browser/dom.ts
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function button(text, cls, onClick, title) {
    const b = el("button", cls, text);
    b.type = "button";
    if (title) b.title = title;
    if (onClick) b.addEventListener("click", onClick);
    return b;
  }
  function setStatus(box, text, kind = "") {
    box.textContent = text;
    box.dataset.kind = kind;
  }
  function onEscape(dialog3, fn) {
    dialog3.addEventListener("cancel", (e) => {
      if (e.target !== dialog3) return;
      e.preventDefault();
      fn();
    });
  }
  var imageFiles = (list) => [...list || []].filter((f) => f && f.type && f.type.startsWith("image/"));
  function onImages(target, fn) {
    target.addEventListener("paste", (e) => {
      const files = imageFiles(e.clipboardData?.files);
      if (files.length) {
        e.preventDefault();
        fn(files, e);
      }
    });
    target.addEventListener("dragover", (e) => {
      if (e.dataTransfer && [...e.dataTransfer.types].includes("Files")) e.preventDefault();
    });
    target.addEventListener("drop", (e) => {
      const files = imageFiles(e.dataTransfer?.files);
      if (files.length) {
        e.preventDefault();
        fn(files, e);
      }
    });
  }
  function filePicker(accept, fn, multiple = true) {
    const input = el("input");
    input.type = "file";
    input.accept = accept;
    input.multiple = multiple;
    input.hidden = true;
    input.addEventListener("change", () => {
      fn([...input.files || []]);
      input.value = "";
    });
    return Object.assign(input, { pick: () => input.click() });
  }
  function download(name, href) {
    const a = el("a");
    a.href = href;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
  }
  function downloadText(name, text, type = "text/html") {
    const url = URL.createObjectURL(new Blob([text], { type }));
    download(name, url);
    setTimeout(() => URL.revokeObjectURL(url), 1e4);
  }
  var debounce = (fn, ms) => {
    let t2 = 0;
    return (...a) => {
      clearTimeout(t2);
      t2 = window.setTimeout(() => fn(...a), ms);
    };
  };
  var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  var pageHeaders = (h = PAGE_HEADER) => ({ [h[0]]: h[1] });
  function store(prefix) {
    const k = (key) => prefix + key;
    const tryIt = (fn, fallback) => {
      try {
        return fn();
      } catch {
        return fallback;
      }
    };
    return {
      get: (key, fallback) => tryIt(() => localStorage.getItem(k(key)) ?? fallback, fallback),
      set: (key, value) => tryIt(() => localStorage.setItem(k(key), value), void 0),
      remove: (key) => tryIt(() => localStorage.removeItem(k(key)), void 0),
      json: (key, fallback) => tryIt(() => JSON.parse(localStorage.getItem(k(key)) || "null") ?? fallback, fallback),
      setJson: (key, value) => tryIt(() => localStorage.setItem(k(key), JSON.stringify(value)), void 0)
    };
  }
  function label(labels, name, fallback, arg) {
    const v = labels && labels[name] != null ? labels[name] : fallback;
    return typeof v === "function" ? v(arg) : v;
  }
  var toasts = null;
  function toastBox() {
    if (toasts && toasts.isConnected) return toasts;
    toasts = el("div", "markdrawdown mdd-toasts");
    toasts.setAttribute("popover", "manual");
    toasts.setAttribute("role", "status");
    toasts.setAttribute("aria-live", "polite");
    document.body.append(toasts);
    return toasts;
  }
  function raise(box) {
    const b = box;
    try {
      if (b.showPopover) {
        if (b.matches(":popover-open")) b.hidePopover();
        b.showPopover();
      }
    } catch {
    }
  }
  function toast(text, o = {}) {
    const box = toastBox(), t2 = el("div", "mdd-toast " + (o.kind || "info"));
    t2.setAttribute("role", o.kind === "error" ? "alert" : "status");
    t2.append(el("p", "mdd-toast-text", text));
    if (o.detail?.length) {
      const ul = el("ul", "mdd-toast-detail");
      for (const d of o.detail.slice(0, 8)) ul.append(el("li", "", d));
      if (o.detail.length > 8) ul.append(el("li", "", "\u2026 and " + (o.detail.length - 8) + " more"));
      t2.append(ul);
    }
    const acts = el("div", "mdd-toast-acts");
    const close = () => {
      t2.classList.add("leaving");
      setTimeout(() => {
        t2.remove();
        if (!box.children.length) try {
          box.hidePopover?.();
        } catch {
        }
      }, 180);
    };
    if (o.action) acts.append(button(o.action[0], "btn primary", () => {
      close();
      o.action[1]();
    }));
    acts.append(button("\u2715", "btn mdd-toast-x", close, "Close"));
    t2.append(acts);
    box.append(t2);
    raise(box);
    const ms = o.ms ?? (o.kind === "error" || o.action ? 0 : 4500);
    if (ms) setTimeout(close, ms);
    return close;
  }
  function ask2(text, yes, no = "Cancel") {
    return new Promise((resolve) => {
      const box = toastBox(), t2 = el("div", "mdd-toast info ask");
      t2.append(el("p", "mdd-toast-text", text));
      const acts = el("div", "mdd-toast-acts");
      const done3 = (v) => {
        t2.remove();
        if (!box.children.length) try {
          box.hidePopover?.();
        } catch {
        }
        resolve(v);
      };
      acts.append(button(no, "btn", () => done3(false)), button(yes, "btn primary", () => done3(true)));
      t2.append(acts);
      box.append(t2);
      raise(box);
      acts.lastElementChild.focus();
    });
  }

  // src/browser/backends.ts
  var done = (req) => new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  function openDb(name, stores) {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(name, 1);
      req.onupgradeneeded = () => {
        for (const s of stores) req.result.createObjectStore(s, s === "meta" ? { keyPath: "path" } : void 0);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  function browserBackend(name) {
    const tick = clock();
    let dbp = null;
    async function tx(mode, fn) {
      const t2 = (await (dbp || (dbp = openDb("markdrawdown:" + (name || "notes"), ["meta", "data"])))).transaction(["meta", "data"], mode);
      const result = await fn(t2.objectStore("meta"), t2.objectStore("data"));
      await new Promise((resolve, reject) => {
        t2.oncomplete = resolve;
        t2.onerror = () => reject(t2.error);
        t2.onabort = () => reject(t2.error);
      });
      return result;
    }
    const put = (path, data, fresh) => {
      const meta = { path, mtime: tick(path), size: asBytes(data).length };
      return tx("readwrite", async (m2, d) => {
        if (fresh && await done(m2.get(path))) throw exists(path);
        m2.put(meta);
        d.put(data, path);
        return meta;
      });
    };
    const backend = {
      files: () => tx("readonly", (m2) => done(m2.getAll())),
      read: reader(async (path, kind) => as(await tx("readonly", (_m, d) => done(d.get(path))), kind)),
      write: (path, data) => put(path, data, false),
      create: (path, data) => put(path, data, true),
      async remove(path) {
        await tx("readwrite", (m2, d) => {
          m2.delete(path);
          d.delete(path);
        });
      },
      async rename(from, to) {
        const raw = await tx("readonly", (_m, d) => done(d.get(from)));
        if (raw == null) return;
        await backend.create(to, raw);
        await backend.remove(from);
      },
      /** Every note and picture, for an export. */
      snapshot: () => snapshotOf(backend),
      async clear() {
        await tx("readwrite", (m2, d) => {
          m2.clear();
          d.clear();
        });
      }
    };
    return backend;
  }
  function folderBackend(dir) {
    async function handleOf(path, create = false) {
      const parts = path.split("/");
      let d = dir;
      for (const p of parts.slice(0, -1)) d = await d.getDirectoryHandle(p, { create });
      return { dir: d, name: parts[parts.length - 1] };
    }
    async function fileHandle(path, create = false) {
      try {
        const h = await handleOf(path, create);
        return await h.dir.getFileHandle(h.name, { create });
      } catch (e) {
        if (e?.name === "NotFoundError" || e?.name === "TypeError") return null;
        throw e;
      }
    }
    const last2 = /* @__PURE__ */ new Map();
    const backend = {
      name: dir.name,
      async files() {
        const out = [];
        async function walk(d, prefix, depth) {
          for await (const [name, h] of d.entries()) {
            if (h.kind === "directory") {
              if (depth < 8 && name !== "node_modules" && name !== ".git") await walk(h, prefix + name + "/", depth + 1);
              continue;
            }
            const f = await h.getFile();
            out.push({ path: prefix + name, mtime: f.lastModified, size: f.size });
            last2.set(prefix + name, f.lastModified);
          }
        }
        await walk(dir, "", 0);
        return out;
      },
      read: reader(async (path, kind) => {
        const h = await fileHandle(path);
        if (!h) return null;
        const f = await h.getFile();
        return kind === "bytes" ? new Uint8Array(await f.arrayBuffer()) : f.text();
      }),
      async write(path, data) {
        const prev = last2.get(path) || 0;
        if (Date.now() <= prev) await sleep(prev - Date.now() + 1);
        const h = await fileHandle(path, true);
        const w = await h.createWritable();
        await w.write(data);
        await w.close();
        const f = await h.getFile();
        last2.set(path, f.lastModified);
        return { mtime: f.lastModified, size: f.size };
      },
      async create(path, data) {
        if (await fileHandle(path)) throw exists(path);
        return backend.write(path, data);
      },
      async remove(path) {
        const h = await handleOf(path).catch(() => null);
        if (h) await h.dir.removeEntry(h.name).catch((e) => {
          if (e.name !== "NotFoundError") throw e;
        });
        last2.delete(path);
      },
      async rename(from, to) {
        if (await fileHandle(to)) throw exists(to);
        const data = await backend.read(from, "bytes");
        if (data == null) return;
        await backend.write(to, data);
        await backend.remove(from);
      },
      /** Empty folders from `folder` (a path ending in "/") up to the top. */
      async prune(folder) {
        const parts = folder.replace(/\/$/, "").split("/").filter(Boolean);
        for (let n = parts.length; n > 0; n--) {
          try {
            let parent = dir;
            for (const p of parts.slice(0, n - 1)) parent = await parent.getDirectoryHandle(p);
            const d = await parent.getDirectoryHandle(parts[n - 1]);
            for await (const _ of d.keys()) return;
            await parent.removeEntry(parts[n - 1]);
          } catch {
            return;
          }
        }
      },
      snapshot: () => snapshotOf(backend, (p) => p.startsWith(".git/"))
    };
    return backend;
  }

  // src/core/github.ts
  var GitHubError = class extends Error {
    constructor(status2, message2) {
      super(message2);
      __publicField(this, "status");
      this.status = status2;
    }
  };
  function tracked(path) {
    if (path.startsWith(FILES.drafts) || /\.from-github\.md$/i.test(path)) return false;
    if (path === FILES.pins || path === FILES.instructions || path === FILES.order || path.endsWith("/" + FILES.order)) return true;
    if (/(^|\/)\./.test(path)) return false;
    return /\.md$/i.test(path) || /^pictures\//.test(path);
  }
  var utf8 = (s) => new TextEncoder().encode(s);
  var bytesOf2 = (data) => typeof data === "string" ? utf8(data) : data;
  function toBase642(bytes) {
    let s = "";
    for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(s);
  }
  function fromBase642(b64) {
    const s = atob(b64.replace(/\s/g, "")), out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }
  var TEXT = /\.(md|json|excalidraw|svg|txt)$/i;
  async function blobSha(data) {
    const body2 = bytesOf2(data), head = utf8("blob " + body2.length + "\0"), all = new Uint8Array(head.length + body2.length);
    all.set(head);
    all.set(body2, head.length);
    const sum = new Uint8Array(await crypto.subtle.digest("SHA-1", all));
    return [...sum].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  function githubApi(token, o = {}) {
    const f = o.fetch || ((u, i) => fetch(u, i)), base = o.base || "https://api.github.com";
    async function call(method, path, body2, allow = []) {
      const t2 = typeof token === "function" ? await token() : token;
      const res = await f(base + path, {
        method,
        headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + t2, "X-GitHub-Api-Version": "2022-11-28", ...body2 ? { "Content-Type": "application/json" } : {} },
        body: body2 ? JSON.stringify(body2) : void 0,
        cache: "no-store"
      });
      if (allow.includes(res.status)) return null;
      if (!res.ok) {
        let msg = res.statusText;
        try {
          msg = (await res.json()).message || msg;
        } catch {
        }
        throw new GitHubError(res.status, msg);
      }
      return res.status === 204 ? null : await res.json();
    }
    const r = (repo) => "/repos/" + encodeURIComponent(repo.owner) + "/" + encodeURIComponent(repo.name);
    return {
      call,
      user: () => call("GET", "/user"),
      /** Only the repositories the user gave the app: those of its installations. */
      async repos() {
        const out = [];
        const inst = await call("GET", "/user/installations?per_page=100");
        for (const i of inst.installations) {
          for (let page = 1; page < 50; page++) {
            const res = await call("GET", "/user/installations/" + i.id + "/repositories?per_page=100&page=" + page);
            for (const x of res.repositories) out.push({ owner: x.owner.login, name: x.name, branch: x.default_branch || "main", private: x.private, full: x.full_name });
            if (res.repositories.length < 100) break;
          }
        }
        return out.sort((a, b) => a.full.localeCompare(b.full));
      },
      /** The branch's last commit, or null for an empty repository (it has no commits). */
      async head(repo) {
        const ref = await call("GET", r(repo) + "/git/ref/heads/" + encodeURIComponent(repo.branch), void 0, [404, 409]);
        return ref ? ref.object.sha : null;
      },
      async tree(repo, commit2) {
        const c = await call("GET", r(repo) + "/git/commits/" + commit2);
        const t2 = await call("GET", r(repo) + "/git/trees/" + c.tree.sha + "?recursive=1");
        if (t2.truncated) throw new GitHubError(413, "This repository has too many files to open here.");
        return t2.tree.filter((e) => e.type === "blob");
      },
      async blob(repo, sha) {
        const b = await call("GET", r(repo) + "/git/blobs/" + sha);
        return fromBase642(b.content);
      },
      async createBlob(repo, data) {
        return (await call("POST", r(repo) + "/git/blobs", { content: toBase642(bytesOf2(data)), encoding: "base64" })).sha;
      },
      async commitTree(repo, parent, entries, message2) {
        const p = await call("GET", r(repo) + "/git/commits/" + parent);
        const tree = await call("POST", r(repo) + "/git/trees", { base_tree: p.tree.sha, tree: entries.map((e) => ({ path: e.path, mode: "100644", type: "blob", sha: e.sha })) });
        return (await call("POST", r(repo) + "/git/commits", { message: message2, tree: tree.sha, parents: [parent] })).sha;
      },
      /** Moves the branch to `sha` only if that adds to it (never force): false when the branch moved meanwhile. */
      async advance(repo, sha) {
        const res = await call("PATCH", r(repo) + "/git/refs/heads/" + encodeURIComponent(repo.branch), { sha, force: false }, [422]);
        return res !== null;
      },
      /** The first commit of an empty repository: the Git data API needs one to exist, the contents API makes it. */
      async firstFile(repo, path, data, message2) {
        const res = await call("PUT", r(repo) + "/contents/" + path.split("/").map(encodeURIComponent).join("/"), { message: message2, content: toBase642(bytesOf2(data)), branch: repo.branch });
        return res.commit.sha;
      }
    };
  }
  async function localShas(backend) {
    const out = {};
    for (const f of await backend.files()) {
      if (!tracked(f.path)) continue;
      const data = await backend.read(f.path, "bytes");
      if (data) out[f.path] = await blobSha(data);
    }
    return out;
  }
  async function clone(api3, repo, backend) {
    const commit2 = await api3.head(repo);
    if (!commit2) return { commit: null, files: {} };
    const files = {};
    for (const e of await api3.tree(repo, commit2)) {
      if (!tracked(e.path)) continue;
      const bytes = await api3.blob(repo, e.sha);
      await backend.write(e.path, TEXT.test(e.path) ? new TextDecoder().decode(bytes) : bytes);
      files[e.path] = e.sha;
    }
    return { commit: commit2, files };
  }
  async function status(backend, base) {
    const now = await localShas(backend), s = { added: [], changed: [], removed: [] };
    for (const [p, sha] of Object.entries(now)) if (!(p in base.files)) s.added.push(p);
    else if (base.files[p] !== sha) s.changed.push(p);
    for (const p of Object.keys(base.files)) if (!(p in now)) s.removed.push(p);
    for (const k of ["added", "changed", "removed"]) s[k].sort();
    return s;
  }
  var changeCount = (s) => s.added.length + s.changed.length + s.removed.length;
  var BehindError = class extends Error {
    constructor() {
      super("The repository has newer commits: pull them first.");
    }
  };
  async function commit(api3, repo, backend, base, message2, only) {
    const all = await status(backend, base), keep = (p) => !only || only.includes(p);
    const s = { added: all.added.filter(keep), changed: all.changed.filter(keep), removed: all.removed.filter(keep) };
    if (!changeCount(s)) return { base, commit: null, status: s };
    const head = await api3.head(repo);
    if (head !== base.commit) throw new BehindError();
    const files = { ...base.files };
    let parent = head, todo = [...s.added, ...s.changed];
    if (!parent) {
      const first = todo.shift(), data = await backend.read(first, "bytes");
      parent = await api3.firstFile(repo, first, data, message2);
      files[first] = await blobSha(data);
      if (!todo.length && !s.removed.length) return { base: { commit: parent, files }, commit: parent, status: s };
    }
    const entries = [];
    for (const p of todo) {
      const data = await backend.read(p, "bytes");
      const sha2 = await api3.createBlob(repo, data);
      entries.push({ path: p, sha: sha2 });
      files[p] = sha2;
    }
    for (const p of s.removed) {
      entries.push({ path: p, sha: null });
      delete files[p];
    }
    const sha = await api3.commitTree(repo, parent, entries, message2);
    if (!await api3.advance(repo, sha)) throw new BehindError();
    return { base: { commit: sha, files }, commit: sha, status: s };
  }
  async function discard(api3, repo, backend, base, paths) {
    for (const p of paths) {
      const sha = base.files[p];
      if (!sha) {
        await backend.remove(p).catch(() => {
        });
        continue;
      }
      const b = await api3.blob(repo, sha);
      await backend.write(p, TEXT.test(p) ? new TextDecoder().decode(b) : b);
    }
  }
  async function unusedPictures(backend, s) {
    const added = s.added.filter((p) => p.startsWith("pictures/"));
    if (!added.length) return [];
    let text = "";
    for (const f of await backend.files()) if (/\.md$/i.test(f.path) && !f.path.startsWith(FILES.drafts)) text += await backend.read(f.path, "text") || "";
    return added.filter((p) => !text.includes("/" + p) && !text.includes(encodeURI("/" + p)));
  }
  async function pull(api3, repo, backend, base) {
    const head = await api3.head(repo);
    if (!head || head === base.commit) return { taken: [], conflicts: [], base };
    const remote = {};
    for (const e of await api3.tree(repo, head)) if (tracked(e.path)) remote[e.path] = e.sha;
    const local2 = await localShas(backend), taken2 = [], conflicts = [];
    for (const p of /* @__PURE__ */ new Set([...Object.keys(remote), ...Object.keys(base.files)])) {
      const was = base.files[p], theirs = remote[p], mine = local2[p];
      if (theirs === was) continue;
      if (mine === theirs) continue;
      if (mine === was) {
        if (theirs) {
          const b = await api3.blob(repo, theirs);
          await backend.write(p, TEXT.test(p) ? new TextDecoder().decode(b) : b);
        } else await backend.remove(p);
        taken2.push(p);
        continue;
      }
      if (theirs && /\.md$/i.test(p)) {
        const b = await api3.blob(repo, theirs);
        await backend.write(p.replace(/\.md$/i, ".from-github.md"), new TextDecoder().decode(b));
      }
      conflicts.push(p);
    }
    return { taken: taken2.sort(), conflicts: conflicts.sort(), base: { commit: head, files: remote } };
  }
  function defaultMessage(s) {
    const names = [...s.added, ...s.changed, ...s.removed].filter((p) => /\.md$/i.test(p)).map((p) => p.split("/").pop());
    const all = names.length ? names : [...s.added, ...s.changed, ...s.removed].map((p) => p.split("/").pop());
    return "Update notes: " + all.slice(0, 3).join(", ") + (all.length > 3 ? " and " + (all.length - 3) + " more" : "");
  }

  // src/browser/github.ts
  var TOKENS = "markdrawdown/github";
  var SIGNIN = "markdrawdown/github-signin";
  var LAST = "markdrawdown/github-last";
  var baseKey = (r) => "markdrawdown/github-base:" + r.owner + "/" + r.name + "@" + r.branch;
  function githubConfig(root3) {
    try {
      const c = JSON.parse(root3.dataset.github || "null");
      return c && c.clientId && c.app && c.auth && c.turnstile ? c : null;
    } catch {
      return null;
    }
  }
  var redirectUri = () => location.origin + location.pathname;
  var b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  var random = (n) => b64url(crypto.getRandomValues(new Uint8Array(n)));
  var readJson = (s, k) => {
    try {
      return JSON.parse(s.getItem(k) || "null");
    } catch {
      return null;
    }
  };
  function saveTokens(t2, login) {
    const now = Date.now(), tokens = {
      access: t2.access_token,
      expires: t2.expires_in ? now + t2.expires_in * 1e3 : now + 8 * 36e5,
      refresh: t2.refresh_token,
      refreshExpires: t2.refresh_token_expires_in ? now + t2.refresh_token_expires_in * 1e3 : void 0,
      login
    };
    sessionStorage.setItem(TOKENS, JSON.stringify(tokens));
    return tokens;
  }
  var signedIn = () => !!readJson(sessionStorage, TOKENS);
  function signOut() {
    sessionStorage.removeItem(TOKENS);
  }
  async function signIn(cfg) {
    const state2 = random(16), verifier = random(48);
    const challenge = b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
    sessionStorage.setItem(SIGNIN, JSON.stringify({ state: state2, verifier, hash: location.hash }));
    const u = new URL(cfg.authorize || "https://github.com/login/oauth/authorize");
    u.search = new URLSearchParams({ client_id: cfg.clientId, redirect_uri: redirectUri(), state: state2, code_challenge: challenge, code_challenge_method: "S256", allow_signup: "true" }).toString();
    location.assign(u.toString());
  }
  function turnstile(siteKey) {
    return new Promise((resolve) => {
      const dlg3 = el("dialog", "markdrawdown mdd-dialog mdd-turnstile");
      dlg3.innerHTML = '<h2>One moment</h2><p>A quick check that you are not a bot, then GitHub signs you in.</p><div data-box></div><div class="mdd-form-acts"><button type="button" class="btn" data-x>Cancel</button></div>';
      document.body.append(dlg3);
      let done3 = false;
      const finish = (v) => {
        if (done3) return;
        done3 = true;
        dlg3.close();
        dlg3.remove();
        resolve(v);
      };
      dlg3.querySelector("[data-x]").addEventListener("click", () => finish(null));
      dlg3.addEventListener("cancel", () => finish(null));
      dlg3.showModal();
      const draw3 = () => window.turnstile.render(dlg3.querySelector("[data-box]"), {
        sitekey: siteKey,
        callback: (t2) => finish(t2),
        "error-callback": () => {
          dlg3.querySelector("p").textContent = "The check failed. Reload the page to try again.";
        }
      });
      if (window.turnstile) return draw3();
      const s = el("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.async = true;
      s.onload = draw3;
      s.onerror = () => {
        dlg3.querySelector("p").textContent = "The check could not load. Is something blocking challenges.cloudflare.com?";
      };
      document.head.append(s);
    });
  }
  async function helper(cfg, path, body2) {
    const res = await fetch(cfg.auth.replace(/\/$/, "") + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body2), credentials: "omit", cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.access_token) throw new Error(data.error_description || data.error || "Sign-in failed (" + res.status + ")");
    return data;
  }
  async function finishSignIn(cfg) {
    const q3 = new URLSearchParams(location.search), code = q3.get("code"), state2 = q3.get("state");
    if (!code && !q3.get("error")) return false;
    const saved = readJson(sessionStorage, SIGNIN);
    sessionStorage.removeItem(SIGNIN);
    history.replaceState(null, "", redirectUri() + (saved?.hash || ""));
    if (!code || !saved || state2 !== saved.state) throw new Error(q3.get("error_description") || "The sign-in did not finish. Try again.");
    const ts = await turnstile(cfg.turnstile);
    if (!ts) throw new Error("Sign-in cancelled.");
    const t2 = await helper(cfg, "/token", { code, code_verifier: saved.verifier, redirect_uri: redirectUri(), turnstile: ts });
    const tokens = saveTokens(t2);
    try {
      tokens.login = (await githubApi(tokens.access, { base: cfg.api }).user()).login;
      sessionStorage.setItem(TOKENS, JSON.stringify(tokens));
    } catch {
    }
    return true;
  }
  function tokenSource(cfg) {
    let renewing = null;
    return async () => {
      const t2 = readJson(sessionStorage, TOKENS);
      if (!t2) throw new NeedSignIn();
      if (t2.expires > Date.now() + 6e4) return t2.access;
      if (!t2.refresh || t2.refreshExpires && t2.refreshExpires < Date.now()) {
        signOut();
        throw new NeedSignIn();
      }
      renewing || (renewing = helper(cfg, "/refresh", { refresh_token: t2.refresh }).then((d) => saveTokens(d, t2.login).access, (e) => {
        signOut();
        throw new NeedSignIn(String(e.message || e));
      }).finally(() => {
        renewing = null;
      }));
      return renewing;
    };
  }
  var NeedSignIn = class extends Error {
    constructor(why = "Sign in to GitHub again.") {
      super(why);
    }
  };
  function lastRepo() {
    return readJson(localStorage, LAST);
  }
  async function openRepo(cfg, repo) {
    const api3 = githubApi(tokenSource(cfg), { base: cfg.api });
    const backend = browserBackend("github:" + repo.owner + "/" + repo.name + "@" + repo.branch);
    let base = readJson(localStorage, baseKey(repo));
    const keep = (b) => {
      base = b;
      localStorage.setItem(baseKey(repo), JSON.stringify(b));
    };
    if (!base) keep(await clone(api3, repo, backend));
    else await pull(api3, repo, backend, base).then((r) => keep(r.base), () => {
    });
    localStorage.setItem(LAST, JSON.stringify(repo));
    const sync = {
      repo,
      url: "https://github.com/" + repo.owner + "/" + repo.name,
      status: () => status(backend, base),
      async commit(message2, only) {
        const r = await commit(api3, repo, backend, base, message2, only);
        keep(r.base);
        return r;
      },
      discard: (paths) => discard(api3, repo, backend, base, paths),
      unused: (s) => unusedPictures(backend, s),
      async pull() {
        const r = await pull(api3, repo, backend, base);
        keep(r.base);
        return r;
      },
      defaultMessage,
      /** Errors the library tells apart. */
      BehindError,
      NeedSignIn,
      signIn: () => signIn(cfg)
    };
    return { backend, sync };
  }
  function pickRepo(root3, cfg) {
    return new Promise((resolve) => {
      const api3 = githubApi(tokenSource(cfg), { base: cfg.api });
      const who = readJson(sessionStorage, TOKENS)?.login;
      root3.innerHTML = `
      <div class="mdd-start">
        <div class="mdd-start-card">
          <div class="mdd-start-brand"><h1>Your GitHub repositories</h1><span class="mdd-grow"></span></div>
          <p class="mdd-tagline">${who ? "Signed in as <b>" + esc(who) + "</b>. " : ""}Only the repositories you gave MarkDrawDown are listed.
            It can read and commit notes in them, and nothing else: it cannot see your other repositories, or delete one.</p>
          <div class="mdd-start-choices" data-list><p>Loading\u2026</p></div>
          <p class="mdd-start-foot">
            <a href="https://github.com/apps/${encodeURIComponent(cfg.app)}/installations/new" target="_blank" rel="noopener" data-add>\uFF0B Give it a repository, or take one away</a> \xB7
            <a href="https://github.com/new?name=notes&visibility=private" target="_blank" rel="noopener" data-new>New repository on GitHub</a> \xB7
            <button type="button" class="mdd-link" data-reload>\u21BB Refresh the list</button> \xB7
            <button type="button" class="mdd-link" data-out>Sign out</button> \xB7
            <button type="button" class="mdd-link" data-back>\u2190 Back</button>
          </p>
        </div>
      </div>`;
      const list = root3.querySelector("[data-list]");
      async function load2() {
        list.innerHTML = "<p>Loading\u2026</p>";
        try {
          const repos = await api3.repos();
          list.replaceChildren();
          if (!repos.length) list.innerHTML = "<p>No repository yet. Give MarkDrawDown one with the first link below (make a new one first if you like), then refresh the list.</p>";
          for (const r of repos) {
            const b = el("button", "mdd-choice");
            b.type = "button";
            b.dataset.repo = r.full;
            b.innerHTML = "<b>" + (r.private ? "\u{1F512} " : "\u{1F4D6} ") + esc(r.full) + "</b><span>Branch " + esc(r.branch) + "</span>";
            b.addEventListener("click", () => resolve(r));
            list.append(b);
          }
        } catch (e) {
          if (e instanceof NeedSignIn) {
            signIn(cfg);
            return;
          }
          list.innerHTML = "<p>Could not list the repositories: " + esc(e.message) + "</p>";
        }
      }
      root3.querySelector("[data-reload]").addEventListener("click", load2);
      root3.querySelector("[data-out]").addEventListener("click", () => {
        signOut();
        resolve(null);
      });
      root3.querySelector("[data-back]").addEventListener("click", () => resolve(null));
      load2();
    });
  }

  // src/browser/theme.ts
  var THEMES = ["dark", "light", "system"];
  var listeners = /* @__PURE__ */ new Set();
  var media = () => typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: light)") : null;
  var theme = () => {
    const t2 = document.documentElement.dataset.mddTheme;
    return t2 && THEMES.includes(t2) ? t2 : "dark";
  };
  var resolvedTheme = (t2 = theme()) => t2 === "system" ? media()?.matches ? "light" : "dark" : t2;
  var last = null;
  function changed() {
    const r = resolvedTheme();
    document.documentElement.dataset.mddScheme = r;
    for (const b of document.querySelectorAll("[data-mdd-theme-btn]")) b.setAttribute("aria-pressed", String(b.dataset.mddThemeBtn === theme()));
    if (r === last) return;
    last = r;
    for (const f of listeners) f(r);
  }
  function setTheme(t2, remember = true) {
    if (!THEMES.includes(t2)) throw new Error("A theme is dark, light or system.");
    document.documentElement.dataset.mddTheme = t2;
    if (remember) {
      try {
        localStorage.setItem(THEME_KEY, t2);
      } catch {
      }
    }
    changed();
  }
  function onTheme(fn) {
    listeners.add(fn);
    fn(resolvedTheme());
    return () => listeners.delete(fn);
  }
  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(THEME_KEY);
    } catch {
    }
    setTheme(THEMES.includes(saved) ? saved : "system", false);
  }
  if (typeof document !== "undefined") media()?.addEventListener?.("change", () => changed());
  function themeSwitch() {
    const box = el("span", "mdd-theme");
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Theme");
    for (const [t2, text, title] of [["dark", "\u263E", "Dark"], ["light", "\u2600", "Light"], ["system", "auto", "Follow the system"]]) {
      const b = button(text, "mdd-theme-btn", () => setTheme(t2), title);
      b.dataset.mddThemeBtn = t2;
      b.dataset.a = "theme-" + t2;
      b.setAttribute("aria-pressed", String(theme() === t2));
      box.append(b);
    }
    return box;
  }

  // src/browser/sketch/contents.ts
  function contents(all) {
    const els = all.filter((e) => e && !e.isDeleted);
    const one = (t2) => String(t2 || "").replace(/\s*\n\s*/g, " ").trim();
    const R = (e) => ({ x: Math.min(e.x, e.x + e.width), y: Math.min(e.y, e.y + e.height), w: Math.abs(e.width), h: Math.abs(e.height) });
    const within2 = (a, b, pad2) => a.x >= b.x - pad2 && a.y >= b.y - pad2 && a.x + a.w <= b.x + b.w + pad2 && a.y + a.h <= b.y + b.h + pad2;
    const holds = (b, p, pad2) => p.x >= b.x - pad2 && p.x <= b.x + b.w + pad2 && p.y >= b.y - pad2 && p.y <= b.y + b.h + pad2;
    const mid = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
    const area = (r) => r.w * r.h;
    const iconOf = (e) => e.customData && e.customData.icon;
    const bound = /* @__PURE__ */ new Map();
    for (const e of els) if (e.type === "text" && e.containerId) bound.set(e.containerId, one(e.originalText || e.text));
    const shapes = els.filter((e) => ["rectangle", "ellipse", "diamond", "frame", "magicframe"].includes(e.type) && !iconOf(e)).map((e) => ({ ids: [e.id], r: R(e), label: /frame/.test(e.type) ? one(e.name) : bound.get(e.id) || "", icon: "", kids: 0 }));
    for (const a of shapes) a.kids = shapes.filter((b) => b !== a && within2(b.r, a.r, 0) && area(b.r) < area(a.r)).length;
    const clusters = [];
    for (const e of els) {
      const icon = iconOf(e);
      if (!icon) continue;
      const r = R(e), g = (e.groupIds || [])[(e.groupIds || []).length - 1] || null;
      const near = (a, b) => a.x <= b.x + b.w + 12 && b.x <= a.x + a.w + 12 && a.y <= b.y + b.h + 12 && b.y <= a.y + a.h + 12;
      const c = clusters.find((c2) => c2.icon === icon && (g ? c2.group === g : !c2.group && near(r, c2.r)));
      if (!c) {
        clusters.push({ icon, group: g, r: { ...r }, ids: [e.id] });
        continue;
      }
      const x2 = Math.max(c.r.x + c.r.w, r.x + r.w), y2 = Math.max(c.r.y + c.r.h, r.y + r.h);
      c.r.x = Math.min(c.r.x, r.x);
      c.r.y = Math.min(c.r.y, r.y);
      c.r.w = x2 - c.r.x;
      c.r.h = y2 - c.r.y;
      c.ids.push(e.id);
    }
    const free = els.filter((e) => e.type === "text" && !e.containerId && !iconOf(e)).map((e) => ({ id: e.id, r: R(e), text: one(e.originalText || e.text), used: false })).filter((t2) => t2.text);
    const smallest = (list, test) => list.filter(test).sort((a, b) => area(a.r) - area(b.r))[0] || null;
    const loose = [];
    for (const c of clusters) {
      const s = smallest(shapes, (s2) => holds(s2.r, mid(c.r), 0) && area(s2.r) > area(c.r));
      if (s && !s.icon) {
        s.icon = c.icon;
        s.ids.push(...c.ids);
        continue;
      }
      const t2 = free.filter((t3) => !t3.used && holds({ x: c.r.x - 60, y: c.r.y - 40, w: c.r.w + 120, h: c.r.h + 100 }, mid(t3.r), 0)).sort((a, b) => Math.hypot(mid(a.r).x - mid(c.r).x, mid(a.r).y - mid(c.r).y) - Math.hypot(mid(b.r).x - mid(c.r).x, mid(b.r).y - mid(c.r).y))[0];
      if (t2) t2.used = true;
      loose.push({ ids: c.ids, r: c.r, label: t2 ? t2.text : "", icon: c.icon, kids: 0 });
    }
    for (const s of shapes) {
      if (s.label) continue;
      const t2 = free.filter((t3) => !t3.used && within2(t3.r, s.r, 2) && !shapes.some((o) => o !== s && area(o.r) < area(s.r) && within2(o.r, s.r, 0) && within2(t3.r, o.r, 2))).sort((a, b) => a.r.y - b.r.y)[0];
      if (t2) {
        t2.used = true;
        s.label = t2.text;
        s.ids.push(t2.id);
      }
    }
    const arrows = els.filter((e) => e.type === "arrow");
    const things = [...shapes, ...loose];
    const owner = (id) => things.find((t2) => t2.ids.includes(id)) || null;
    const at = (p) => smallest(things.filter((t2) => !t2.kids), (t2) => holds(t2.r, p, 24)) || smallest(things, (t2) => holds(t2.r, p, 24));
    const touched = /* @__PURE__ */ new Set();
    const ends = arrows.map((a) => {
      const pts = a.points && a.points.length ? a.points : [[0, 0], [a.width, a.height]];
      const p0 = { x: a.x + pts[0][0], y: a.y + pts[0][1] }, p1 = { x: a.x + pts[pts.length - 1][0], y: a.y + pts[pts.length - 1][1] };
      const end = (binding, p) => binding && owner(binding.elementId) || at(p);
      const from = end(a.startBinding, p0), to = end(a.endBinding, p1);
      if (from) touched.add(from);
      if (to) touched.add(to);
      return { a, from, to };
    });
    const iconName = (icon) => icon.replace(/^[\w-]+:\s*/, "");
    const name = (t2) => t2 ? t2.label || (t2.icon ? iconName(t2.icon) : "unnamed box") : "?";
    const parent = (t2) => smallest(shapes.filter((s) => s.kids && s !== t2), (s) => within2(t2.r, s.r, 0) && area(s.r) > area(t2.r));
    const where = (t2) => {
      const p = parent(t2);
      return p ? " \xB7 in " + name(p) : "";
    };
    const out = {};
    const groups = shapes.filter((s) => s.kids);
    const boxes = things.filter((t2) => !t2.kids && (t2.label || t2.icon || touched.has(t2)));
    if (groups.length) out.groups = groups.map((g) => name(g) + (g.icon ? " \xB7 icon " + g.icon : "") + where(g));
    if (boxes.length) out.boxes = boxes.map((b) => name(b) + (b.icon ? " \xB7 icon " + b.icon : "") + where(b));
    const arrowLines = ends.map(({ a, from, to }) => {
      const both = a.startArrowhead && a.endArrowhead, back = a.startArrowhead && !a.endArrowhead;
      const sign = both ? " \u2194 " : a.strokeStyle !== "solid" ? " \u21E2 " : " \u2192 ";
      const label2 = bound.get(a.id);
      return (back ? name(to) + sign + name(from) : name(from) + sign + name(to)) + (label2 ? ": " + label2 : "");
    });
    if (arrowLines.length) out.arrows = arrowLines;
    const text = free.filter((t2) => !t2.used && !things.some((s) => s.ids.includes(t2.id))).map((t2) => t2.text).slice(0, 30);
    if (text.length) out.text = text;
    return out;
  }

  // src/browser/sketch/kinds.ts
  var K = (icons, stroke, fill = "#ffffff") => ({ icons, stroke, fill });
  var BASE = {
    // groups
    cloud: K(["aws: AWS Cloud", "lucide: cloud"], "#232f3e", "#f8f9fa"),
    region: K(["aws: Region", "lucide: map-pin"], "#1971c2", "#f1f8ff"),
    vpc: K(["aws: VPC", "lucide: network"], "#2f9e44", "#ebfbee"),
    subnet: K(["lucide: network"], "#2b8a3e", "#f4fce3"),
    az: K(["lucide: building-2"], "#868e96", "#f8f9fa"),
    eks: K(["aws: EKS", "simple: kubernetes"], "#f08c00", "#fff9db"),
    ecs: K(["aws: ECS", "simple: docker"], "#f08c00", "#fff9db"),
    cluster: K(["logos: Kubernetes", "simple: kubernetes"], "#1c7ed6", "#e7f5ff"),
    namespace: K(["k8s: ns"], "#1c7ed6", "#f1f8ff"),
    msk: K(["aws: Managed Streaming for Apache Kafka", "simple: apachekafka"], "#495057", "#f1f3f5"),
    // messaging
    kafka: K(["simple: apachekafka", "logos: Kafka"], "#343a40"),
    topic: K(["lucide: logs"], "#343a40"),
    queue: K(["lucide: inbox"], "#e8590c"),
    rabbitmq: K(["simple: rabbitmq"], "#e8590c"),
    sqs: K(["aws: SQS", "awsless: SQS"], "#e8590c"),
    sns: K(["aws: SNS", "awsless: SNS"], "#e8590c"),
    eventbridge: K(["aws: EventBridge", "awsless: EventBridge"], "#e8590c"),
    kinesis: K(["aws: Kinesis", "awsless: Kinesis"], "#7048e8"),
    email: K(["lucide: mail"], "#495057"),
    // compute
    service: K(["lucide: box"], "#495057"),
    server: K(["lucide: server"], "#495057"),
    api: K(["lucide: plug"], "#7048e8"),
    function: K(["lucide: square-function"], "#e8590c"),
    spring: K(["simple: spring"], "#2f9e44"),
    nodejs: K(["simple: nodedotjs"], "#2f9e44"),
    python: K(["simple: python"], "#1971c2"),
    java: K(["simple: openjdk"], "#495057"),
    go: K(["simple: go"], "#1c7ed6"),
    graphql: K(["simple: graphql"], "#c2255c"),
    nginx: K(["simple: nginx"], "#2f9e44"),
    docker: K(["simple: docker", "logos: Docker"], "#1c7ed6"),
    pod: K(["k8s: pod"], "#1c7ed6"),
    deploy: K(["k8s: deploy"], "#1c7ed6"),
    "k8s-service": K(["k8s: svc"], "#1c7ed6"),
    ingress: K(["k8s: ing"], "#1c7ed6"),
    "k8s-node": K(["k8s: node"], "#1c7ed6"),
    ec2: K(["aws: EC2", "lucide: server"], "#e8590c"),
    lambda: K(["aws: Lambda", "awsless: Lambda"], "#e8590c"),
    fargate: K(["aws: Fargate"], "#e8590c"),
    github: K(["simple: github"], "#343a40"),
    gitlab: K(["simple: gitlab"], "#e8590c"),
    // data
    db: K(["lucide: database"], "#1971c2"),
    cache: K(["lucide: zap"], "#c92a2a"),
    storage: K(["lucide: hard-drive"], "#2f9e44"),
    file: K(["lucide: file-text"], "#495057"),
    postgres: K(["simple: postgresql"], "#1971c2"),
    mysql: K(["simple: mysql"], "#1971c2"),
    mongodb: K(["simple: mongodb"], "#2f9e44"),
    cassandra: K(["simple: apachecassandra", "data: Cassandra"], "#1971c2"),
    elasticsearch: K(["simple: elasticsearch", "data: Elasticsearch"], "#f08c00"),
    redis: K(["simple: redis"], "#c92a2a"),
    rds: K(["aws: RDS", "awsless: Aurora"], "#1971c2"),
    aurora: K(["aws: Aurora", "awsless: Aurora"], "#1971c2"),
    dynamodb: K(["aws: DynamoDB", "awsless: DynamoDB"], "#1971c2"),
    elasticache: K(["aws: ElastiCache", "simple: redis"], "#c92a2a"),
    s3: K(["aws: S3", "awsless: S3"], "#2f9e44"),
    // network and edge
    lb: K(["lucide: split"], "#7048e8"),
    cdn: K(["lucide: globe"], "#7048e8"),
    internet: K(["lucide: cloud"], "#495057"),
    auth: K(["lucide: key-round"], "#c92a2a"),
    alb: K(["aws: ALB", "aws: ELB"], "#7048e8"),
    apigw: K(["aws: API Gateway", "awsless: APIGateway"], "#7048e8"),
    cloudfront: K(["aws: CloudFront", "awsless: CloudFront"], "#7048e8"),
    route53: K(["aws: Route 53"], "#7048e8"),
    cognito: K(["aws: Cognito", "awsless: Cognito"], "#c92a2a"),
    cloudwatch: K(["aws: CloudWatch", "awsless: CloudWatch"], "#c2255c"),
    iam: K(["aws: IAM"], "#c92a2a"),
    // people and devices
    user: K(["lucide: user"], "#495057"),
    users: K(["lucide: users"], "#495057"),
    client: K(["lucide: monitor-smartphone"], "#495057"),
    browser: K(["lucide: app-window"], "#495057"),
    mobile: K(["lucide: smartphone"], "#495057"),
    laptop: K(["lucide: laptop"], "#495057")
  };
  var KIND_ALIASES = {
    aws: "cloud",
    elb: "alb",
    k8s: "cluster",
    kubernetes: "cluster",
    postgresql: "postgres",
    database: "db",
    phone: "mobile",
    person: "user",
    bucket: "storage",
    web: "browser"
  };
  var KINDS = { ...BASE, ...Object.fromEntries(Object.entries(KIND_ALIASES).map(([a, k]) => [a, BASE[k]])) };
  var GROUP_DEFAULT = K([], "#868e96", "#f8f9fa");
  var NODE_DEFAULT = K([], "#495057");
  var BRAND = {
    kubernetes: "326CE5",
    docker: "6172FF",
    apachekafka: "231F20",
    rabbitmq: "FF6600",
    spring: "6DB33F",
    nodedotjs: "5FA04E",
    python: "3776AB",
    openjdk: "000000",
    go: "00ADD8",
    graphql: "E10098",
    nginx: "009639",
    github: "181717",
    gitlab: "FC6D26",
    postgresql: "4169E1",
    mysql: "4479A1",
    mongodb: "47A248",
    apachecassandra: "1287B1",
    elasticsearch: "005571",
    redis: "FF4438"
  };

  // src/browser/sketch/sketch.ts
  var host = null;
  var FILE = DRAWING_ADDRESS;
  var CDN = EXCALIDRAW_URL;
  var norm = (s) => String(s || "").toLowerCase().replace(/[\s_-]+/g, " ").trim();
  var kindOf2 = (k) => KINDS[norm(k).replace(/ /g, "-")];
  var load = (url) => import(
    /* @vite-ignore */
    url
  );
  var svgUrl = (svg) => URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" }));
  var libPromise = null;
  function lib() {
    if (!libPromise) {
      libPromise = (async () => {
        const w = window;
        if (!w.EXCALIDRAW_ASSET_PATH) w.EXCALIDRAW_ASSET_PATH = CDN + "prod/";
        let X;
        try {
          X = await load(CDN + "prod/index.js?external=react,react-dom");
        } catch {
          X = await load(CDN + "dev/index.js?external=react,react-dom");
        }
        const [elk, R, RD] = await Promise.all([load(ELK_URL), load("react"), load("react-dom/client")]);
        const React = R.createElement ? R : R.default;
        return { X, ELK: elk.default || elk, h: React.createElement, createRoot: (RD.createRoot ? RD : RD.default).createRoot };
      })();
      libPromise.catch(() => {
        libPromise = null;
      });
    }
    return libPromise;
  }
  function css() {
    if (document.getElementById("excalidraw-css")) return;
    const link = el("link");
    link.id = "excalidraw-css";
    link.rel = "stylesheet";
    link.href = CDN + "prod/index.css";
    link.onerror = () => {
      link.onerror = null;
      link.href = CDN + "dev/index.css";
    };
    document.head.append(link);
  }
  var extraLibs = () => host ? host.store.json("sketch-libs", []) : [];
  var libs = /* @__PURE__ */ new Map();
  var libsPromise = null;
  async function fetchLib(def) {
    try {
      const res = await fetch(def.url);
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      const items = (data.libraryItems || (data.library || []).map((elements, i) => ({ id: def.id + "-" + i, name: "", elements }))).filter((it) => Array.isArray(it.elements) && it.elements.length).map((it, i) => {
        const name = it.name || "";
        const icon = def.id + ": " + (name || "item " + (i + 1));
        const elements = it.elements.map((e) => ({ ...e, customData: { ...e.customData || {}, icon } }));
        return { ...it, elements, id: it.id || def.id + "-" + i, name, status: "published", created: it.created || 1 };
      });
      libs.set(def.id, { ...def, items });
    } catch (e) {
      console.warn("Sketch: the icon library " + def.url + " did not load", e);
      libs.set(def.id, { ...def, items: [], failed: true });
    }
  }
  function libraries() {
    if (!libsPromise) libsPromise = Promise.all([...ICON_LIBRARIES, ...extraLibs()].map(fetchLib));
    return libsPromise;
  }
  var allItems = () => [...libs.values()].flatMap((l) => l.items.map((item) => ({ lib: l, item })));
  var svgTexts = /* @__PURE__ */ new Map();
  function fetchSvg(set, name) {
    const url = ICON_SETS[set].url(name);
    if (!svgTexts.has(url)) {
      const p = fetch(url).then((r) => r.ok ? r.text() : null, () => {
        svgTexts.delete(url);
        return null;
      }).then((t2) => t2 && /<svg[\s>]/.test(t2) ? t2 : null);
      svgTexts.set(url, p);
    }
    return svgTexts.get(url);
  }
  var INK = "#1e1e1e";
  function svgFile(set, name, text) {
    const colour2 = set === "simple" ? "#" + (BRAND[name] || INK.slice(1)) : INK;
    let svg = text.replace(/<!--[\s\S]*?-->/g, "").trim();
    svg = svg.replace(/<svg\b([^>]*)>/, (_m, attrs) => {
      let a = attrs.replace(/\s(width|height|class)="[^"]*"/g, "");
      if (set === "simple") a += ' fill="' + colour2 + '"';
      else a = a.replace(/stroke="currentColor"/, 'stroke="' + colour2 + '"').replace(/stroke-width="[^"]*"/, 'stroke-width="1.75"');
      return "<svg" + a + ' width="96" height="96">';
    });
    const bytes = new TextEncoder().encode(svg);
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return { id: "mdd-" + set + "-" + name + "-" + colour2.slice(1).toLowerCase(), mimeType: "image/svg+xml", dataURL: "data:image/svg+xml;base64," + btoa(bin), created: 1 };
  }
  function libMatch(ids, name) {
    const want = norm(name);
    for (const how of ["exact", "start", "word"]) {
      for (const id of ids) {
        const hit = libs.get(id)?.items.find((i) => {
          const n = norm(i.name);
          return how === "exact" ? n === want : how === "start" ? n.startsWith(want + " ") : (" " + n + " ").includes(" " + want + " ");
        });
        if (hit) return hit;
      }
    }
    return null;
  }
  async function resolveIcon(source) {
    const m2 = /^\s*([\w-]+)\s*:\s*(.+?)\s*$/.exec(source);
    if (!m2) return null;
    const [, from, name] = m2;
    if (Object.hasOwn(ICON_SETS, from)) {
      const slugged = from === "simple" ? name.toLowerCase().replace(/[^a-z0-9]/g, "") : name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const text = await fetchSvg(from, slugged);
      return text ? { source: from + ": " + slugged, file: svgFile(from, slugged, text) } : null;
    }
    if (from === "any") {
      const item2 = libMatch([...libs.keys()], name);
      if (item2) return { source: name, item: item2 };
      return await resolveIcon("simple: " + name) || await resolveIcon("lucide: " + name);
    }
    const item = libMatch([from], name);
    return item ? { source, item } : null;
  }
  async function findIcon(icon, kind) {
    const tries = [];
    if (icon) {
      const m2 = /^\s*([\w-]+)\s*:\s*(.+)$/.exec(icon);
      tries.push(m2 && (libs.has(m2[1]) || Object.hasOwn(ICON_SETS, m2[1])) ? icon : "any: " + icon);
    }
    tries.push(...kindOf2(kind)?.icons || []);
    for (const t2 of tries) {
      const hit = await resolveIcon(t2);
      if (hit) return hit;
    }
    return null;
  }
  var newId = () => Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 6);
  function placeItem(item, x, y, size, groupId) {
    const els = item.elements.filter((e) => !e.isDeleted);
    const minX = Math.min(...els.map((e) => e.x)), minY = Math.min(...els.map((e) => e.y));
    const maxX = Math.max(...els.map((e) => e.x + Math.abs(e.width))), maxY = Math.max(...els.map((e) => e.y + Math.abs(e.height)));
    const s = size / Math.max(maxX - minX, maxY - minY, 1);
    const dx = x + (size - (maxX - minX) * s) / 2, dy = y + (size - (maxY - minY) * s) / 2;
    const ids = {}, groups = {};
    els.forEach((e) => {
      ids[e.id] = newId();
    });
    const map = (id) => ids[id] || null;
    return els.map((e) => {
      const c = structuredClone(e);
      c.id = ids[e.id];
      c.x = dx + (e.x - minX) * s;
      c.y = dy + (e.y - minY) * s;
      c.width = e.width * s;
      c.height = e.height * s;
      if (c.points) c.points = e.points.map(([px, py]) => [px * s, py * s]);
      if (c.fontSize) c.fontSize = Math.max(1, e.fontSize * s);
      c.strokeWidth = Math.max(0.5, Math.min(e.strokeWidth || 1, (e.strokeWidth || 1) * s * 1.5));
      c.groupIds = [...(e.groupIds || []).map((g) => groups[g] || (groups[g] = newId())), ...groupId ? [groupId] : []];
      c.frameId = null;
      c.index = null;
      if (c.containerId) c.containerId = map(c.containerId);
      if (c.boundElements) c.boundElements = c.boundElements.map((b) => ({ ...b, id: map(b.id) })).filter((b) => b.id);
      if (c.startBinding) c.startBinding = map(c.startBinding.elementId) ? { ...c.startBinding, elementId: map(c.startBinding.elementId) } : null;
      if (c.endBinding) c.endBinding = map(c.endBinding.elementId) ? { ...c.endBinding, elementId: map(c.endBinding.elementId) } : null;
      c.seed = Math.floor(Math.random() * 2 ** 31);
      c.version = 1;
      c.versionNonce = Math.floor(Math.random() * 2 ** 31);
      c.updated = Date.now();
      return c;
    });
  }
  function check(spec) {
    if (!spec || typeof spec !== "object" || Array.isArray(spec)) throw new Error("A sketch is a JSON object.");
    if (spec.file != null) {
      if (!FILE.test(spec.file)) throw new Error('"file" must be /pictures/<note path>/<name>.excalidraw.');
      return;
    }
    if (!Array.isArray(spec.nodes) || !spec.nodes.length) throw new Error('A sketch needs "nodes" (or a "file").');
    const ids = /* @__PURE__ */ new Set();
    for (const x of [...spec.nodes, ...spec.groups || []]) {
      if (!x || typeof x.id !== "string" || !x.id) throw new Error('Every node and group needs an "id".');
      if (x.id === "root" || /^(__e\d|g-|grp-|node-)/.test(x.id)) throw new Error('The id "' + x.id + '" is reserved: pick another.');
      if (ids.has(x.id)) throw new Error('The id "' + x.id + '" is used twice.');
      ids.add(x.id);
    }
  }
  var lines = (s) => String(s == null ? "" : s).split("\n");
  async function build(spec) {
    const L = await lib();
    await libraries();
    const groups = (spec.groups || []).filter((g) => g && g.id);
    const gIds = new Set(groups.map((g) => g.id)), nIds = new Set(spec.nodes.map((n) => n.id));
    const rawParent = (g) => g.parent && gIds.has(g.parent) && g.parent !== g.id ? g.parent : "root";
    const rooted = (g) => {
      for (let p = g, n = 0; rawParent(p) !== "root"; n++) {
        if (n > groups.length) return false;
        p = groups.find((q3) => q3.id === rawParent(p));
      }
      return true;
    };
    const parentOf = (g) => rooted(g) ? rawParent(g) : "root";
    const icons = /* @__PURE__ */ new Map(), missing = [];
    await Promise.all([...spec.nodes, ...groups].map(async (x) => {
      const it = await findIcon(x.icon, x.kind);
      if (it) icons.set(x.id, it);
      else if (x.icon || x.kind && kindOf2(x.kind)?.icons.length) missing.push(x.icon || x.kind);
    }));
    const size = (n) => {
      const ls = lines(n.label || n.id), icon = icons.has(n.id);
      const w = Math.min(280, Math.max(icon ? 170 : 140, Math.max(...ls.map((l) => l.length)) * 8.6 + 40));
      return { w, h: (icon ? 74 : 26) + ls.length * 22 };
    };
    const dir = /^(RIGHT|DOWN|LEFT|UP)$/i.test(spec.direction || "") ? spec.direction.toUpperCase() : "RIGHT";
    const byId = { root: { id: "root", children: [], edges: [], layoutOptions: {
      "elk.algorithm": "layered",
      "elk.direction": dir,
      "elk.hierarchyHandling": "INCLUDE_CHILDREN",
      "elk.edgeRouting": "ORTHOGONAL",
      "elk.json.edgeCoords": "ROOT",
      "elk.spacing.nodeNode": "40",
      "elk.layered.spacing.nodeNodeBetweenLayers": "100",
      "elk.spacing.edgeNode": "28",
      "elk.spacing.edgeLabel": "6"
    } } };
    for (const g of groups) byId[g.id] = { id: g.id, children: [], layoutOptions: {
      "elk.padding": "[top=" + (34 + lines(g.label).length * 24) + ",left=26,bottom=26,right=26]",
      "elk.direction": dir
    } };
    for (const g of groups) byId[parentOf(g)].children.push(byId[g.id]);
    for (const n of spec.nodes) {
      const s = size(n);
      byId[n.id] = { id: n.id, width: s.w, height: s.h };
      byId[n.group && gIds.has(n.group) ? n.group : "root"].children.push(byId[n.id]);
    }
    const edges = (spec.edges || []).filter((e) => e && nIds.has(e.from) && nIds.has(e.to) && e.from !== e.to);
    edges.forEach((e, i) => {
      const ls = e.label ? lines(e.label) : [];
      byId.root.edges.push({
        id: "__e" + i,
        sources: [e.from],
        targets: [e.to],
        labels: ls.length ? [{ text: String(e.label), width: Math.max(...ls.map((l) => l.length)) * 7.6 + 14, height: ls.length * 18 + 4 }] : []
      });
    });
    for (const g of groups) if (!byId[g.id].children.length) Object.assign(byId[g.id], { width: 160, height: 80 });
    const laid = await new L.ELK().layout(byId.root);
    const box = {};
    (function walk(node, ox, oy) {
      for (const c of node.children || []) {
        const x = ox + c.x, y = oy + c.y;
        box[c.id] = { x, y, w: c.width, h: c.height };
        walk(c, x, y);
      }
    })(laid, 0, 0);
    const skel = [], iconEls = [], pics = [], files = {};
    const addIcon = (id, x, y, s, gid) => {
      const it = icons.get(id);
      if (it?.item) iconEls.push(...placeItem(it.item, x, y, s, gid));
      else if (it?.file) {
        const p = Math.round(s * (it.source.startsWith("simple:") ? 0.1 : 0.04));
        files[it.file.id] = it.file;
        pics.push({ type: "image", fileId: it.file.id, x: x + p, y: y + p, width: s - 2 * p, height: s - 2 * p, groupIds: [gid], customData: { icon: it.source } });
      }
      return !!it;
    };
    const depth = (g) => {
      let d = 0;
      for (let p = g; p && parentOf(p) !== "root" && d < 10; p = groups.find((q3) => q3.id === parentOf(p))) d++;
      return d;
    };
    for (const g of [...groups].sort((a, b) => depth(a) - depth(b))) {
      const r = box[g.id], k = kindOf2(g.kind) || GROUP_DEFAULT, gid = "grp-" + g.id;
      skel.push({
        type: "rectangle",
        id: "g-" + g.id,
        x: r.x,
        y: r.y,
        width: r.w,
        height: r.h,
        strokeColor: k.stroke,
        backgroundColor: k.fill,
        fillStyle: "solid",
        strokeStyle: "dashed",
        strokeWidth: 2,
        roundness: { type: 3 },
        groupIds: [gid]
      });
      const has = addIcon(g.id, r.x + 12, r.y + 12, 32, gid);
      if (g.label) skel.push({ type: "text", x: r.x + (has ? 52 : 16), y: r.y + 16, text: String(g.label), fontSize: 18, strokeColor: k.stroke, groupIds: [gid] });
    }
    for (const n of spec.nodes) {
      const r = box[n.id], k = kindOf2(n.kind) || NODE_DEFAULT, gid = "node-" + n.id, icon = icons.has(n.id);
      skel.push({
        type: "rectangle",
        id: n.id,
        x: r.x,
        y: r.y,
        width: r.w,
        height: r.h,
        strokeColor: k.stroke,
        backgroundColor: "#ffffff",
        fillStyle: "solid",
        roundness: { type: 3 },
        groupIds: [gid],
        label: { text: String(n.label || n.id), fontSize: 16, verticalAlign: icon ? "bottom" : "middle" }
      });
      addIcon(n.id, r.x + (r.w - 50) / 2, r.y + 12, 50, gid);
    }
    const route = Object.fromEntries((laid.edges || []).map((e) => [e.id, e.sections && e.sections[0]]));
    const near = (p, r) => p && p.x >= r.x - 4 && p.x <= r.x + r.w + 4 && p.y >= r.y - 4 && p.y <= r.y + r.h + 4;
    edges.forEach((e, i) => {
      const s = route["__e" + i];
      let pts = s ? [s.startPoint, ...s.bendPoints || [], s.endPoint] : null;
      if (!pts || !near(pts[0], box[e.from]) || !near(pts[pts.length - 1], box[e.to])) pts = straight(box[e.from], box[e.to]);
      const x0 = pts[0].x, y0 = pts[0].y, rel = pts.map((p) => [p.x - x0, p.y - y0]);
      const xs = rel.map((p) => p[0]), ys = rel.map((p) => p[1]);
      skel.push({
        type: "arrow",
        x: x0,
        y: y0,
        points: rel,
        width: Math.max(...xs) - Math.min(...xs),
        height: Math.max(...ys) - Math.min(...ys),
        start: { id: e.from },
        end: { id: e.to },
        endArrowhead: "arrow",
        startArrowhead: e.both ? "arrow" : null,
        roundness: null,
        strokeStyle: e.dashed ? "dashed" : "solid",
        strokeColor: "#343a40",
        ...e.label ? { label: { text: String(e.label), fontSize: 14 } } : {}
      });
    });
    const shapes = L.X.convertToExcalidrawElements(skel, { regenerateIds: false });
    const images = L.X.convertToExcalidrawElements(pics).map((e, i) => ({ ...e, groupIds: pics[i].groupIds, customData: pics[i].customData, status: "saved" }));
    iconEls.push(...images);
    const cut = shapes.findIndex((x) => x.type === "arrow");
    const at = cut < 0 ? shapes.length : cut;
    return { elements: [...shapes.slice(0, at), ...iconEls, ...shapes.slice(at)], files, missing };
  }
  function straight(a, b) {
    const ca = { x: a.x + a.w / 2, y: a.y + a.h / 2 }, cb = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    const dx = cb.x - ca.x, dy = cb.y - ca.y;
    const t2 = (r) => Math.min(Math.abs(dx) ? r.w / 2 / Math.abs(dx) : Infinity, Math.abs(dy) ? r.h / 2 / Math.abs(dy) : Infinity);
    const ta = t2(a), tb = t2(b);
    return [{ x: ca.x + dx * ta, y: ca.y + dy * ta }, { x: cb.x - dx * tb, y: cb.y - dy * tb }];
  }
  async function loadFile(file) {
    if (!host || !host.storage.files) throw new Error("A drawing's file needs the notes' storage.");
    const text = await host.storage.files.read(file);
    if (text == null) throw new Error("The drawing " + file + " is not there.");
    const L = await lib();
    const scene = await L.X.loadFromBlob(new Blob([text], { type: "application/json" }), null, null);
    let spec = null;
    try {
      spec = JSON.parse(text).spec || null;
    } catch {
    }
    return { elements: scene.elements, files: scene.files || {}, appState: scene.appState || {}, spec };
  }
  var drawnPictures = /* @__PURE__ */ new Map();
  var versions = /* @__PURE__ */ new Map();
  var keyOf = (src, spec) => resolvedTheme() + ":" + (spec.file ? spec.file + "#" + (versions.get(spec.file) || 0) : src);
  var heights = /* @__PURE__ */ new Map();
  function picture(key, spec) {
    if (!drawnPictures.has(key)) {
      const dark = resolvedTheme() === "dark";
      const p = (async () => {
        const L = await lib();
        let elements, files = null, missing = [];
        if (spec.file) ({ elements, files } = await loadFile(spec.file));
        else ({ elements, files, missing } = await build(spec));
        const svg = await L.X.exportToSvg({
          elements,
          files,
          appState: { exportBackground: true, viewBackgroundColor: "#ffffff", exportWithDarkMode: dark },
          exportPadding: 18
        });
        const w = parseFloat(svg.getAttribute("width")) || 0, h = parseFloat(svg.getAttribute("height")) || 0;
        return { url: svgUrl(svg), w, h, missing };
      })();
      drawnPictures.set(key, p);
      p.catch(() => drawnPictures.delete(key));
      if (drawnPictures.size > 100) {
        const [k] = drawnPictures.keys();
        drawnPictures.get(k).then((x) => URL.revokeObjectURL(x.url), () => {
        });
        drawnPictures.delete(k);
      }
    }
    return drawnPictures.get(key);
  }
  function fail(box, src, why) {
    box.classList.remove("sketch-loading");
    box.innerHTML = '<pre class="math-error" title="' + esc(why) + '"><code>' + esc(src) + '</code></pre><p class="mermaid-error">Sketch: ' + esc(why) + "</p>";
  }
  function draw(box) {
    const src = box.dataset.src || "";
    let spec;
    try {
      spec = JSON.parse(src);
      check(spec);
    } catch (e) {
      return fail(box, src, e instanceof SyntaxError ? "not valid JSON (" + e.message + ")" : message(e));
    }
    box.classList.add("sketch-loading");
    box.style.minHeight = (heights.get(src) || 140) + "px";
    box.textContent = "Drawing the sketch\u2026";
    picture(keyOf(src, spec), spec).then((p) => {
      if (!box.isConnected) return;
      box.classList.remove("sketch-loading");
      box.style.minHeight = "";
      box.replaceChildren();
      const img = el("img");
      img.src = p.url;
      img.alt = spec.title || "Sketch";
      if (p.w) img.width = Math.round(p.w);
      if (p.h) img.height = Math.round(p.h);
      img.addEventListener("load", () => heights.set(src, box.offsetHeight), { once: true });
      box.append(img);
      if (spec.title) box.append(el("p", "sketch-title", spec.title));
      if (p.missing.length) img.title = "No icon found for: " + [...new Set(p.missing)].join(", ");
      if (host && box.closest(".note-preview")) {
        const b = el("button", "btn sketch-edit", "\u270F Edit");
        b.type = "button";
        b.title = "Open this sketch in Excalidraw: move things, draw, add icons";
        b.addEventListener("click", () => edit(host, { src, spec }));
        box.append(b);
      }
    }, (e) => {
      if (box.isConnected) fail(box, src, message(e) || "could not draw it (is the internet there?)");
    });
  }
  function redrawFile(file) {
    for (const box of document.querySelectorAll(".sketch-diagram")) if ((box.dataset.src || "").includes(file)) draw(box);
  }
  var dlg = null;
  var root = null;
  var api = null;
  var session = null;
  var q = (sel) => dlg.querySelector(sel);
  function dialog() {
    if (dlg) return dlg;
    dlg = el("dialog", "sketch-editor markdrawdown");
    dlg.setAttribute("aria-label", "Sketch");
    dlg.innerHTML = `<div class="sketch-bar"><strong>\u270F Sketch</strong><input type="text" class="sketch-name" placeholder="Title, e.g. Orders on EKS with Kafka" aria-label="Title"><span class="sketch-status" role="status"></span><button type="button" class="btn" data-act="icons" aria-pressed="true" title="Search the icon libraries (AWS, Kafka, Kubernetes, databases\u2026)">\u{1F50D} Icons</button><button type="button" class="btn" data-act="cancel">Cancel</button><button type="button" class="btn primary" data-act="save" title="Save the drawing beside the note and show it in the note">Save to note</button></div><div class="sketch-main"><div class="sketch-host"></div><aside class="sketch-icons"><input type="search" class="sketch-find" placeholder="Search icons: kafka, eks, rds, pod\u2026" aria-label="Search icons"><p class="sketch-hint">Click one to put it in the middle of the view. The libraries are also in Excalidraw's own library (\u{1F4DA}, top right).</p><div class="sketch-results"></div><details class="sketch-add"><summary>Add a library</summary><p class="sketch-hint">From <a href="https://libraries.excalidraw.com/" target="_blank" rel="noopener">libraries.excalidraw.com</a>: the link of its "Add to Excalidraw" button, or of the .excalidrawlib file.</p><form class="sketch-add-form"><input type="url" required placeholder="https://\u2026" aria-label="Library link"><button type="submit" class="btn">Add</button></form><p class="sketch-libs"></p></details></aside></div>`;
    document.body.append(dlg);
    dlg.addEventListener("cancel", (e) => e.preventDefault());
    q('[data-act="cancel"]').addEventListener("click", cancel);
    q('[data-act="save"]').addEventListener("click", save);
    q('[data-act="icons"]').addEventListener("click", (e) => {
      const on = dlg.classList.toggle("no-icons");
      e.currentTarget.setAttribute("aria-pressed", String(!on));
    });
    let t2 = 0;
    q(".sketch-find").addEventListener("input", () => {
      clearTimeout(t2);
      t2 = window.setTimeout(search, 120);
    });
    q(".sketch-add-form").addEventListener("submit", (e) => {
      e.preventDefault();
      addLibrary(e.target.querySelector("input"));
    });
    return dlg;
  }
  var say = (text, kind = "") => setStatus(q(".sketch-status"), text, kind);
  async function edit(ed, origin) {
    if (ed) host = ed;
    const note = host?.current();
    if (!note) return;
    dialog();
    if (session) return;
    session = { origin, note, file: origin.spec?.file || null, spec: null, changes: 0, armed: 0 };
    q(".sketch-name").value = origin.spec?.title || "";
    q('[data-act="cancel"]').textContent = "Cancel";
    dlg.showModal();
    css();
    say("Loading Excalidraw and the icon libraries\u2026");
    try {
      const L = await lib();
      await libraries();
      let scene = { elements: [], files: {}, appState: {} };
      if (session.file) {
        const f = await loadFile(session.file);
        scene = f;
        session.spec = f.spec;
      } else if (origin.spec) {
        session.spec = origin.spec;
        const b = await build(origin.spec);
        scene.elements = b.elements;
        scene.files = b.files;
      }
      if (!session) return;
      const canvas = el("div", "sketch-canvas");
      q(".sketch-host").replaceChildren(canvas);
      root = L.createRoot(canvas);
      root.render(L.h(L.X.Excalidraw, {
        initialData: {
          elements: scene.elements,
          files: scene.files,
          // The page's theme; Excalidraw's menu can still switch it for this session.
          appState: { theme: resolvedTheme(), viewBackgroundColor: scene.appState.viewBackgroundColor || "#ffffff", currentItemFontFamily: scene.appState.currentItemFontFamily || 5 },
          libraryItems: allItems().map((x) => x.item),
          scrollToContent: true
        },
        excalidrawAPI: (a) => {
          api = a;
        },
        onChange: () => {
          if (session) session.changes++;
        },
        name: q(".sketch-name").value || "sketch",
        UIOptions: { canvasActions: { loadScene: false, saveToActiveFile: false } }
      }));
      setTimeout(() => {
        if (session) session.changes = 0;
      }, 800);
      showLibs();
      search();
      const failed2 = [...libs.values()].filter((l) => l.failed).map((l) => l.name);
      say(failed2.length ? "Some icon libraries did not load: " + failed2.join(", ") : "", failed2.length ? "warn" : "");
    } catch (e) {
      say("Could not open the sketch: " + message(e) + ". Is the internet there?", "error");
    }
  }
  function shut() {
    if (root) {
      try {
        root.unmount();
      } catch {
      }
    }
    root = null;
    api = null;
    session = null;
    if (dlg?.open) dlg.close();
  }
  function cancel() {
    if (!session) return shut();
    const b = q('[data-act="cancel"]');
    if (session.changes > 0 && !session.armed) {
      session.armed = window.setTimeout(() => {
        if (session) {
          session.armed = 0;
          b.textContent = "Cancel";
        }
      }, 4e3);
      b.textContent = "Drop the changes? Click again";
      return;
    }
    shut();
  }
  async function freeName(notePath, title) {
    const dir = pictureFolder(notePath), base = slug(title) || "sketch";
    for (let n = 1; n < 50; n++) {
      const file = dir + base + (n > 1 ? "-" + n : "") + ".excalidraw";
      if (!FILE.test(file)) throw new Error("This note's path cannot hold a drawing (" + dir + ").");
      if (!await host.storage.files.exists(file)) return file;
    }
    throw new Error("Too many drawings named " + base);
  }
  async function save() {
    if (!session || !api || !host) return;
    const s = session, note = host.current();
    if (!note || note.path !== s.note.path) return say("The note it belongs to is closed: copy what you need, then Cancel.", "error");
    const elements = api.getSceneElements();
    if (!elements.length) return say("Nothing drawn yet.", "warn");
    const L = await lib();
    const title = q(".sketch-name").value.trim();
    say("Saving\u2026");
    try {
      const scene = JSON.parse(L.X.serializeAsJSON(elements, api.getAppState(), api.getFiles(), "local"));
      if (s.spec) scene.spec = s.spec;
      const file = s.file || await freeName(note.path, title);
      await host.storage.files.write(file, JSON.stringify(scene), "application/json");
      s.file = file;
      versions.set(file, (versions.get(file) || 0) + 1);
      let summary = {};
      try {
        summary = contents(elements);
      } catch (e) {
        console.warn("Sketch: could not sum up the drawing", e);
      }
      const body2 = JSON.stringify({ ...title ? { title } : {}, file, ...Object.keys(summary).length ? { contents: summary } : {} }, null, 2);
      const fence = "```sketch\n" + body2 + "\n```";
      let placed = true;
      if (s.origin.insert) placed = host.insertBlock(fence);
      else if (s.origin.src.trim() !== body2) placed = host.replaceFence("sketch", s.origin.src, body2);
      redrawFile(file);
      shut();
      if (!placed) toast("The drawing is saved as " + file + ", but its sketch block was not found in the note. Copy the block and put it in the note.", { action: ["Copy the block", () => {
        navigator.clipboard?.writeText(fence).catch(() => {
        });
      }] });
    } catch (e) {
      say("Not saved: " + message(e), "error");
    }
  }
  var thumbs = /* @__PURE__ */ new Map();
  var searchNo = 0;
  async function search() {
    if (!dlg) return;
    const no = ++searchNo;
    const words2 = norm(q(".sketch-find").value).split(" ").filter(Boolean);
    const hits = allItems().filter(({ lib: l, item }) => {
      const hay = " " + norm(item.name) + " " + norm(l.name) + " " + l.id + " ";
      return words2.every((w) => hay.includes(w));
    });
    const out = q(".sketch-results");
    out.replaceChildren();
    const shown2 = hits.slice(0, 150);
    if (!hits.length) out.append(el("p", "sketch-hint", words2.length ? "No icon matches." : "No icon libraries loaded."));
    const cells = shown2.map(({ lib: l, item }) => {
      const b = el("button", "sketch-icon");
      b.type = "button";
      b.title = (item.name || "(no name)") + " \xB7 " + l.name;
      const pic = el("span", "sketch-thumb");
      b.append(pic, el("span", "sketch-icon-name", item.name || "(no name)"), el("span", "sketch-icon-lib", l.name));
      b.addEventListener("click", () => insertIcon(item));
      out.append(b);
      return { pic, item };
    });
    if (hits.length > shown2.length) out.append(el("p", "sketch-hint", hits.length - shown2.length + " more: type more of the name."));
    const L = await lib();
    for (const { pic, item } of cells) {
      if (no !== searchNo) return;
      if (!thumbs.has(item.id)) {
        try {
          const svg = await L.X.exportToSvg({
            elements: item.elements.filter((e) => !e.isDeleted),
            files: null,
            appState: { exportBackground: false, viewBackgroundColor: "transparent", exportWithDarkMode: resolvedTheme() === "dark" },
            exportPadding: 2,
            skipInliningFonts: true
          });
          thumbs.set(item.id, svgUrl(svg));
        } catch {
          thumbs.set(item.id, "");
        }
      }
      if (thumbs.get(item.id)) {
        const img = el("img");
        img.src = thumbs.get(item.id);
        img.alt = "";
        pic.append(img);
      }
    }
  }
  function insertIcon(item) {
    if (!api) return;
    const st = api.getAppState(), zoom = st.zoom?.value || 1;
    const size = 90, cx = -st.scrollX + st.width / 2 / zoom, cy = -st.scrollY + st.height / 2 / zoom;
    const els = placeItem(item, cx - size / 2, cy - size / 2, size, newId());
    api.updateScene({ elements: [...api.getSceneElementsIncludingDeleted(), ...els] });
  }
  function showLibs() {
    q(".sketch-libs").textContent = "Loaded: " + [...libs.values()].map((l) => l.name + " (" + (l.failed ? "failed" : l.items.length) + ")").join(" \xB7 ");
  }
  async function addLibrary(input) {
    let url = input.value.trim();
    const add = /[#&?]addLibrary=([^&]+)/.exec(url);
    if (add) url = decodeURIComponent(add[1]);
    if (!/^https:\/\/[^\s]+$/i.test(url)) return say("A library link starts with https://", "warn");
    const mine = extraLibs();
    if ([...ICON_LIBRARIES, ...mine].some((l) => l.url === url)) return say("That library is in already.", "warn");
    const def = { id: "lib" + (mine.length + 1) + "-" + Date.now().toString(36), name: decodeURIComponent(url.split("/").pop().replace(/\.excalidrawlib$/, "")).replace(/[-_]+/g, " "), url };
    say("Loading " + def.name + "\u2026");
    await fetchLib(def);
    if (libs.get(def.id).failed) {
      libs.delete(def.id);
      return say("Could not load that library.", "error");
    }
    host.store.setJson("sketch-libs", [...mine, def]);
    api?.updateLibrary({ libraryItems: libs.get(def.id).items, merge: true });
    input.value = "";
    showLibs();
    search();
    say("Added " + def.name + " (" + libs.get(def.id).items.length + " items).", "ok");
  }
  var sketch = {
    draw,
    edit,
    build,
    contents,
    attach: (ed) => {
      host = ed;
    },
    kinds: () => Object.keys(KINDS).sort(),
    aliases: () => ({ ...KIND_ALIASES })
  };

  // src/browser/render.ts
  var ALIASES = {
    node: "javascript",
    nodejs: "javascript",
    "node.js": "javascript",
    py: "python",
    ts: "typescript",
    js: "javascript",
    kt: "kotlin",
    sh: "bash",
    shell: "bash",
    zsh: "bash",
    yml: "yaml",
    html: "markup",
    xml: "markup"
  };
  var config = { mermaidTheme: "dark", resolve: (src) => src };
  function configure(next) {
    config = { ...config, ...next };
    drawn.clear();
    mermaidReady = false;
  }
  function langOf(tag) {
    const t2 = String(tag || "").trim().toLowerCase().split(/\s/)[0];
    const id = ALIASES[t2] || t2;
    return id && typeof Prism !== "undefined" && Prism.languages[id] && typeof Prism.languages[id] === "object" ? id : null;
  }
  var colour = (code, id) => id ? Prism.highlight(code, Prism.languages[id], id) : esc(code);
  var failed = (src, why, block = true) => block ? '<pre class="math-error" title="' + esc(why) + '"><code>' + esc(src) + "</code></pre>" : '<span class="math-error" title="' + esc(why) + '"><code>' + esc(src) + "</code></span>";
  function math(tex, display) {
    try {
      return katex.renderToString(tex, { displayMode: display, throwOnError: true, output: "htmlAndMathml" });
    } catch (e) {
      return failed(tex, e?.message || "KaTeX could not draw this", display);
    }
  }
  var schemeOf = (u) => {
    const m2 = /^([a-z][\w+.-]*):/i.exec(String(u).replace(/[\u0000-\u0020\u007f]/g, ""));
    return m2 ? m2[1].toLowerCase() : "";
  };
  function safeLink(href) {
    const h = String(href || "").trim(), s = schemeOf(h);
    return h && (!s || s === "http" || s === "https" || s === "mailto") ? h : "#blocked";
  }
  function safePicture(src) {
    const s = String(src || "").trim();
    if (/^data:image\/(png|jpeg|gif|webp|svg\+xml);base64,[a-z0-9+/=\s]+$/i.test(s)) return s;
    const scheme = schemeOf(s);
    if (!s || scheme && scheme !== "http" && scheme !== "https" || /^[\\/]{2}/.test(s)) return null;
    return config.resolve(s);
  }
  var ALLOWED = {
    details: ["open"],
    summary: [],
    kbd: [],
    sub: [],
    sup: [],
    mark: [],
    br: [],
    abbr: ["title"],
    ins: [],
    del: [],
    img: ["src", "alt", "title", "width", "height"]
  };
  function sanitizeHtml(html) {
    return String(html).replace(/<!--[\s\S]*?(?:-->|$)/g, "").replace(/<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|<|>/g, (all, close, name, attrs) => {
      if (!name) return all === "<" ? "&lt;" : "&gt;";
      const tag = name.toLowerCase();
      if (!ALLOWED[tag]) return esc(all);
      if (close) return "</" + tag + ">";
      let out = "<" + tag;
      for (const m2 of (attrs || "").matchAll(/([a-zA-Z_:][\w:.-]*)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'=<>`]+))?/g)) {
        const key = m2[1].toLowerCase();
        if (!ALLOWED[tag].includes(key)) continue;
        let value = m2[2] == null ? "" : m2[2].replace(/^["']|["']$/g, "");
        if (key === "src" && (value = safePicture(value)) == null) continue;
        if ((key === "width" || key === "height") && !/^\d{1,4}%?$/.test(value)) continue;
        out += m2[2] == null ? " " + key : " " + key + '="' + esc(value) + '"';
      }
      return out + (/\/\s*$/.test(attrs || "") ? " />" : ">");
    });
  }
  var DEFAULTS = { inlineLang: null, math: true };
  var opts = { ...DEFAULTS };
  var INLINE_MATH = /^\$(?![\s\d$])((?:\\.|[^\\$\n])+?)(?<!\s)\$(?![\w${])/;
  var TICK_MATH = /^\$`([^`\n]+)`\$/;
  var placeholder = (cls, text) => '<div class="' + cls + '" data-src="' + esc(text.replace(/\n$/, "")) + '"></div>\n';
  var parser = null;
  function md() {
    if (parser) return parser;
    parser = new marked.Marked({ gfm: true });
    parser.use({
      extensions: [
        {
          name: "mathBlock",
          level: "block",
          start: (src) => opts.math ? src.match(/^\$\$/m)?.index : void 0,
          tokenizer(src) {
            if (!opts.math) return;
            const m2 = /^ {0,3}\$\$[ \t]*\n([\s\S]+?)\n {0,3}\$\$[ \t]*(?:\n+|$)/.exec(src);
            if (m2) return { type: "mathBlock", raw: m2[0], text: m2[1] };
          },
          renderer: (t2) => math(t2.text, true) + "\n"
        },
        {
          name: "mathInline",
          level: "inline",
          // An opening "$" right after a letter or digit ("x$y$") is not math.
          start: (src) => {
            if (!opts.math) return;
            const m2 = /(^|[^\w$])\$/.exec(src);
            return m2 ? m2.index + m2[1].length : void 0;
          },
          tokenizer(src, tokens) {
            if (!opts.math) return;
            const before = tokens && tokens.length ? tokens[tokens.length - 1].raw || "" : "";
            if (/[\w$]$/.test(before) && !TICK_MATH.test(src)) return;
            const m2 = TICK_MATH.exec(src) || INLINE_MATH.exec(src);
            if (m2) return { type: "mathInline", raw: m2[0], text: m2[1] };
          },
          renderer: (t2) => math(t2.text, false)
        }
      ],
      renderer: {
        code({ text, lang }) {
          const tag = String(lang || "").trim().split(/\s/)[0], low = tag.toLowerCase();
          if (opts.math && low === "math") return math(text, true) + "\n";
          if (low === "slides") return slides(text);
          if (low === "mermaid") return placeholder("mermaid-diagram", text);
          if (low === "sketch") return placeholder("sketch-diagram", text);
          const id = langOf(tag);
          const cls = tag ? ' class="language-' + esc(id || low) + '"' : "";
          return "<pre" + cls + "><code" + cls + ">" + colour(text.replace(/\n$/, ""), id) + "</code></pre>\n";
        },
        html({ text }) {
          return sanitizeHtml(text);
        },
        // A web link opens in a new tab (the page, or a note being written, stays where it is).
        link({ href, title, tokens }) {
          const h = safeLink(href);
          const out = /^https?:/i.test(h) ? ' target="_blank" rel="noopener"' : "";
          return '<a href="' + esc(h) + '"' + (title ? ' title="' + esc(title) + '"' : "") + out + ">" + this.parser.parseInline(tokens) + "</a>";
        },
        image({ href, title, text }) {
          const src = safePicture(href);
          if (src == null) return esc(text || "");
          return '<img src="' + esc(src) + '" alt="' + esc(text || "") + '"' + (title ? ' title="' + esc(title) + '"' : "") + ">";
        },
        codespan({ text }) {
          const id = opts.inlineLang ? langOf(opts.inlineLang) : null;
          return "<code" + (id ? ' class="language-' + id + '"' : "") + ">" + colour(text, id) + "</code>";
        }
      }
    });
    return parser;
  }
  var SLIDE = /^!\[([^\]\n]*)\]\(\s*<?([^\s<>()]+)>?(?:\s+"[^"\n]*")?\s*\)$/;
  var parseSlides = (text) => String(text || "").split("\n").map((l) => l.trim()).filter(Boolean).map((line) => {
    const m2 = SLIDE.exec(line);
    return m2 ? { caption: m2[1], src: m2[2] } : { caption: line };
  });
  function slides(text) {
    const items = parseSlides(text);
    if (!items.length) return "";
    const caption = (c) => esc(c).replace(/`([^`]+)`/g, "<code>$1</code>");
    const figs = items.map((it, i) => {
      const src = it.src ? safePicture(it.src) : null;
      return '<figure class="slide"' + (i ? " hidden" : "") + ">" + (src ? '<img src="' + esc(src) + '" alt="' + esc(it.caption) + '">' : "") + (it.caption ? "<figcaption>" + caption(it.caption) + "</figcaption>" : "") + "</figure>";
    }).join("");
    const go = (to, label2, title, text2, off) => '<button type="button" class="slide-go" data-go="' + to + '" aria-label="' + label2 + '" title="' + title + '"' + (off ? " disabled" : "") + ">" + text2 + "</button>";
    return '<div class="slideshow" tabindex="0" data-at="1" data-n="' + items.length + '"><div class="slides">' + figs + '</div><div class="slide-bar">' + go("first", "First slide", "First slide", "\u23EE", true) + go("prev", "Previous slide", "Previous (\u2190)", "\u2039", true) + '<span class="slide-count"><b>1</b> / ' + items.length + "</span>" + go("next", "Next slide", "Next (\u2192)", "\u203A", items.length < 2) + "</div></div>\n";
  }
  function slideGo(show2, go) {
    const n = +show2.dataset.n, at = +show2.dataset.at || 1;
    const to = go === "first" ? 1 : go === "prev" ? Math.max(1, at - 1) : go === "next" ? Math.min(n, at + 1) : at;
    show2.dataset.at = String(to);
    show2.querySelectorAll(".slides > .slide").forEach((f, i) => {
      f.hidden = i + 1 !== to;
    });
    show2.querySelector(".slide-count b").textContent = String(to);
    const b = (g) => show2.querySelector('[data-go="' + g + '"]');
    b("first").disabled = b("prev").disabled = to === 1;
    b("next").disabled = to === n;
  }
  if (typeof document !== "undefined" && document.addEventListener) {
    document.addEventListener("click", (e) => {
      const b = e.target.closest?.(".slideshow .slide-go");
      if (b) slideGo(b.closest(".slideshow"), b.dataset.go);
    });
    document.addEventListener("keydown", (e) => {
      const show2 = e.target;
      if (!show2.classList?.contains("slideshow") || e.altKey || e.ctrlKey || e.metaKey) return;
      const go = { ArrowLeft: "prev", ArrowRight: "next", Home: "first" }[e.key];
      if (go) {
        e.preventDefault();
        slideGo(show2, go);
      }
    });
  }
  function render(text, options) {
    opts = { ...DEFAULTS, ...options };
    try {
      return md().parse(shown(String(text || "").replace(/\r/g, "")));
    } finally {
      opts = { ...DEFAULTS };
    }
  }
  var drawn = /* @__PURE__ */ new Map();
  var mermaidReady = false;
  var diagramNo = 0;
  function mermaidSettings() {
    const dark = config.mermaidTheme === "dark", vars = {};
    (dark ? MERMAID_SERIES.dark : MERMAID_SERIES.light).forEach((c, i) => {
      vars["cScale" + i] = c;
      vars["cScaleLabel" + i] = dark ? "#ffffff" : "#1c2033";
      vars["pie" + (i + 1)] = c;
    });
    return { ...MERMAID_BASE, theme: config.mermaidTheme, themeVariables: vars };
  }
  var asCode = (src) => "<pre><code>" + esc(src) + "</code></pre>";
  async function draw2(root3) {
    const within2 = root3 || document;
    for (const box of within2.querySelectorAll(".sketch-diagram:not([data-drawn])")) {
      box.dataset.drawn = "1";
      sketch.draw(box);
    }
    const boxes = [...within2.querySelectorAll(".mermaid-diagram:not([data-drawn])")];
    if (!boxes.length) return;
    const can = typeof mermaid !== "undefined";
    if (can && !mermaidReady) {
      mermaid.initialize(mermaidSettings());
      mermaidReady = true;
    }
    for (const box of boxes) {
      const src = box.dataset.src || "";
      box.dataset.drawn = "1";
      if (!can) {
        box.innerHTML = asCode(src);
        continue;
      }
      if (drawn.has(src)) {
        box.innerHTML = drawn.get(src);
        continue;
      }
      try {
        const { svg } = await mermaid.render("mmd-" + ++diagramNo, src);
        if (drawn.size > 200) drawn.clear();
        drawn.set(src, svg);
        box.innerHTML = svg;
      } catch (e) {
        const why = String(e?.message || e);
        box.innerHTML = failed(src, why || "Mermaid could not draw this") + '<p class="mermaid-error">' + esc(why.split("\n")[0]) + "</p>";
        document.getElementById("dmmd-" + diagramNo)?.remove();
      }
    }
  }
  function redraw() {
    for (const box of document.querySelectorAll(".mermaid-diagram[data-drawn], .sketch-diagram[data-drawn]")) delete box.dataset.drawn;
    draw2(document);
  }
  function show(box, text, options) {
    box.innerHTML = render(text, options);
    draw2(box);
  }
  var BAD_TAG = /<(\/?)(script|iframe|frame|object|embed|style|link|meta|base|form|svg|math|template)\b/gi;
  var defangText = (t2) => t2.replace(BAD_TAG, "&lt;$1$2").replace(/<[a-z][^>]*>/gi, (tag) => tag.replace(/\s(on[a-z]+)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "").replace(/(href|src|xlink:href|action|formaction)\s*=\s*(["']?)\s*(javascript|vbscript|data):/gi, "$1=$2#blocked:")).replace(/\]\(\s*<?\s*(javascript|vbscript|data):/gi, "](#blocked:");
  var defang = (text) => splitFences(String(text)).map((p) => p.code ? p.text : p.text.split(/(`+[^`]*?`+)/).map((s, j) => j % 2 ? s : defangText(s)).join("")).join("\n");
  var md_ = { render, draw: draw2, show, langOf, defang, sanitizeHtml, safeLink, safePicture, configure, mermaidSettings, redraw };

  // src/browser/storage-http.ts
  function httpStorage(base, options = {}) {
    const o = { pageHeader: PAGE_HEADER, versionHeader: VERSION_HEADER, picturesBase: "/pictures/", draftsBase: "/drafts/", events: null, ...options };
    base = base.replace(/\/?$/, "/");
    const page = pageHeaders(o.pageHeader);
    const url = (path) => base + encodePath(path);
    const draftUrl = (path, id) => o.draftsBase + encodePath(path) + "/" + encodeURIComponent(id);
    const version2 = (res) => res.headers.get(o.versionHeader) || "0";
    const why = async (res) => "the server said " + res.status + (res.status >= 400 ? " " + (await res.text().catch(() => "")).slice(0, 200) : "");
    const get = (address) => fetch(address, { cache: "no-store", headers: page });
    async function checked(res, { gone = false, move = false } = {}) {
      if (res.status === 409 && (!move || res.headers.get(o.versionHeader) != null)) throw new Conflict(await res.text(), version2(res));
      if (!res.ok && !(gone && res.status === 404)) throw new Error(await why(res));
      return res;
    }
    const versioned = (ver, type) => ({ ...page, [o.versionHeader]: String(ver), ...type ? { "Content-Type": type } : {} });
    const write = async (path, text, ver, extra) => ({ version: version2(await checked(await fetch(url(path), { method: "PUT", ...extra, headers: versioned(ver, "text/markdown; charset=utf-8"), body: text }))) });
    const at = (address) => address.startsWith("/pictures/") ? o.picturesBase + address.slice("/pictures/".length) : address;
    const files = {
      served: true,
      url: at,
      async read(address) {
        const res = await get(at(address));
        if (res.status === 404) return null;
        if (!res.ok) throw new Error("Could not read " + address + " (" + res.status + ").");
        return res.text();
      },
      exists: async (address) => (await get(at(address))).status !== 404,
      /** A new picture: refused (409) when the address is taken, so a picture a note shows is never replaced. */
      async upload(address, blob) {
        const type = blob.type || "application/octet-stream";
        const res = await fetch(at(address), { method: "PUT", headers: { ...page, "Content-Type": type, "If-None-Match": "*" }, body: blob });
        if (res.status === 409 || res.status === 412) throw taken(address + " is taken");
        if (!res.ok) throw new Error(await why(res));
      },
      async write(address, body2, type) {
        const res = await fetch(at(address), { method: "PUT", headers: { ...page, "Content-Type": type || "application/octet-stream" }, body: body2 });
        if (!res.ok) throw new Error(await why(res));
      }
    };
    return {
      /** A server that answers a plain array gives notes only. */
      async list(query) {
        const q3 = query ? "?" + new URLSearchParams(Object.entries(query).filter(([, v]) => v != null && v !== "").map(([k, v]) => [k, String(v)])) : "";
        const data = await (await checked(await fetch(base + q3, { cache: "no-store", headers: page }))).json();
        const notes = (Array.isArray(data) ? data : data.notes || []).map((n) => ({ ...n, version: String(n.version ?? n.mtime ?? "0") }));
        return Array.isArray(data) ? { notes, groups: null, tags: null } : { ...data, notes };
      },
      async read(path) {
        const res = await get(url(path));
        if (res.status === 404) return null;
        if (!res.ok) throw new Error("could not read the note (" + res.status + ")");
        return { text: await res.text(), version: version2(res) };
      },
      write: (path, text, ver) => write(path, text, ver),
      /** The same, sent as the page goes away: the browser finishes it after the page is gone. */
      writeLater: (path, text, ver) => write(path, text, ver, { keepalive: true }),
      async remove(path, ver) {
        await checked(await fetch(url(path), { method: "DELETE", headers: versioned(ver) }), { gone: true });
      },
      // The rest of PROTOCOL.md, for servers that have it: move, pins, drafts, live changes.
      async move(from, to, ver) {
        await checked(await fetch(base + "move", { method: "POST", headers: { ...page, "Content-Type": "application/json" }, body: JSON.stringify({ from, to, version: ver }) }), { move: true });
      },
      pins: {
        async read() {
          const res = await get(base + ".pins");
          return res.ok ? { ...await res.json(), version: version2(res) } : { pins: [], version: "0" };
        },
        write: async (pins, ver) => ({ version: version2(await checked(await fetch(base + ".pins", { method: "PUT", headers: versioned(ver, "application/json"), body: JSON.stringify({ pins }) }))) })
      },
      drafts: async (path) => {
        const res = await get(url(path) + "?drafts");
        return res.ok ? res.json() : [];
      },
      allDrafts: async () => {
        const res = await get(o.draftsBase);
        return res.ok ? res.json() : [];
      },
      readDraft: async (path, id) => {
        const res = await get(draftUrl(path, id));
        return res.ok ? res.text() : null;
      },
      async dropDraft(path, id) {
        await checked(await fetch(draftUrl(path, id), { method: "DELETE", headers: page }), { gone: true });
      },
      /** Calls back when notes, pins or drafts change on the server (Server-Sent Events, reconnecting by itself). */
      watch(fn) {
        if (typeof EventSource === "undefined" || !o.events) return () => {
        };
        const es = new EventSource(o.events);
        es.onmessage = (e) => {
          try {
            fn(JSON.parse(e.data));
          } catch {
          }
        };
        return () => es.close();
      },
      files
    };
  }
  async function* lines2(res) {
    const reader2 = res.body.getReader(), dec = new TextDecoder();
    let buf = "";
    for (; ; ) {
      const { value, done: done3 } = await reader2.read();
      if (done3) break;
      buf += dec.decode(value, { stream: true });
      for (let nl; (nl = buf.indexOf("\n")) >= 0; ) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (line) {
          try {
            yield JSON.parse(line);
          } catch {
          }
        }
      }
    }
  }
  function httpAssistant(base, options = {}) {
    const page = pageHeaders(options.pageHeader);
    base = base.replace(/\/$/, "");
    return {
      async available() {
        try {
          const r = await fetch(base, { headers: page, cache: "no-store" });
          return r.ok ? await r.json() : { available: false };
        } catch {
          return { available: false };
        }
      },
      /** The events of a new question. Throws with the reason when it could not start. */
      async *ask(body2) {
        let res;
        try {
          res = await fetch(base, { method: "POST", headers: { ...page, "Content-Type": "application/json" }, body: JSON.stringify(body2) });
        } catch {
          throw new Error("No answer from the server. Is it running?");
        }
        if (!res.ok || !(res.headers.get("Content-Type") || "").includes("ndjson")) {
          let why = "The server said " + res.status + ".";
          try {
            why = (await res.json()).error || why;
          } catch {
          }
          throw new Error(why);
        }
        yield* lines2(res);
      },
      /** The events of a question again, from the first. Throws { lost: true } when the host no longer has it. */
      async *resume(job) {
        const res = await fetch(base + "/" + job, { headers: page, cache: "no-store" });
        if (res.status === 404) throw Object.assign(new Error("lost"), { lost: true });
        if (!res.ok || !res.body) throw new Error("status " + res.status);
        yield* lines2(res);
      }
    };
  }

  // src/core/import.ts
  var isOrder = (p) => p === FILES.order || p.endsWith("/" + FILES.order);
  async function importFiles(storage, files, backend) {
    const r = { notes: 0, pictures: 0, skipped: 0 };
    for (const [p, data] of Object.entries(files)) {
      try {
        if (isNote(p)) {
          if (await storage.read(p)) {
            r.skipped++;
            continue;
          }
          await storage.write(p, asText(data), "0");
          r.notes++;
        } else if (p.startsWith("pictures/")) {
          const address = "/" + p, f = storage.files;
          if (!f) {
            r.skipped++;
            continue;
          }
          if (/\.excalidraw$/i.test(p)) {
            if (await f.exists(address)) {
              r.skipped++;
              continue;
            }
            await f.write(address, asText(data), "application/json");
          } else {
            try {
              await f.upload(address, new Blob([asBytes(data)]));
            } catch (e) {
              if (isTaken(e)) {
                r.skipped++;
                continue;
              }
              throw e;
            }
          }
          r.pictures++;
        } else if (p === FILES.pins && storage.pins) {
          const now = await storage.pins.read();
          const pins = JSON.parse(asText(data)).pins;
          if (!now.pins.length && Array.isArray(pins)) await storage.pins.write(pins.map(String), now.version);
        } else if (isOrder(p) && backend) {
          if (!(await backend.files()).some((f) => f.path === p)) await backend.create(p, asText(data));
        }
      } catch {
        r.skipped++;
      }
    }
    await storage.refresh?.();
    return r;
  }
  var importReport = (r) => "Imported " + r.notes + (r.notes === 1 ? " note, " : " notes, ") + r.pictures + (r.pictures === 1 ? " picture" : " pictures") + (r.skipped ? "; " + r.skipped + " skipped (already here, or not valid)." : ".");

  // src/core/zip.ts
  async function stream(data, s) {
    const out = new Response(s.readable).arrayBuffer();
    const w = s.writable.getWriter();
    w.write(data).catch(() => {
    });
    w.close().catch(() => {
    });
    return new Uint8Array(await out);
  }
  var codec = {
    deflate: (data) => stream(data, new CompressionStream("deflate-raw")),
    inflate: (data) => stream(data, new DecompressionStream("deflate-raw"))
  };
  var CRC = new Uint32Array(256).map((_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    return c >>> 0;
  });
  function crc32(data) {
    let c = 4294967295;
    for (const b of data) c = CRC[(c ^ b) & 255] ^ c >>> 8;
    return (c ^ 4294967295) >>> 0;
  }
  function dosTime(d) {
    const y = Math.max(1980, d.getFullYear());
    return { time: d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, date: y - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate() };
  }
  var MARK_TEXT = "markdrawdown notes";
  async function zipFiles(files, when2 = /* @__PURE__ */ new Date()) {
    const enc = new TextEncoder(), MARK = enc.encode(MARK_TEXT);
    const { time, date } = dosTime(when2);
    const local2 = [], central = [];
    let offset = 0;
    for (const [name, content] of Object.entries(files)) {
      const data = typeof content === "string" ? enc.encode(content) : content;
      const packed = data.length ? await codec.deflate(data) : data;
      const deflated = packed.length < data.length;
      const body2 = deflated ? packed : data, nameBytes = enc.encode(name), crc = crc32(data);
      const head = (size2, sig) => {
        const h = new DataView(new ArrayBuffer(size2));
        h.setUint32(0, sig, true);
        return h;
      };
      const l = head(30, 67324752);
      l.setUint16(4, 20, true);
      l.setUint16(6, 2048, true);
      l.setUint16(8, deflated ? 8 : 0, true);
      l.setUint16(10, time, true);
      l.setUint16(12, date, true);
      l.setUint32(14, crc, true);
      l.setUint32(18, body2.length, true);
      l.setUint32(22, data.length, true);
      l.setUint16(26, nameBytes.length, true);
      const c = head(46, 33639248);
      c.setUint16(4, 20, true);
      c.setUint16(6, 20, true);
      c.setUint16(8, 2048, true);
      c.setUint16(10, deflated ? 8 : 0, true);
      c.setUint16(12, time, true);
      c.setUint16(14, date, true);
      c.setUint32(16, crc, true);
      c.setUint32(20, body2.length, true);
      c.setUint32(24, data.length, true);
      c.setUint16(28, nameBytes.length, true);
      c.setUint32(38, 33188 << 16, true);
      c.setUint32(42, offset, true);
      local2.push(new Uint8Array(l.buffer), nameBytes, body2);
      central.push(new Uint8Array(c.buffer), nameBytes);
      offset += 30 + nameBytes.length + body2.length;
    }
    const size = central.reduce((n, p) => n + p.length, 0), count = Object.keys(files).length;
    const end = new DataView(new ArrayBuffer(22 + MARK.length));
    end.setUint32(0, 101010256, true);
    end.setUint16(8, count, true);
    end.setUint16(10, count, true);
    end.setUint32(12, size, true);
    end.setUint32(16, offset, true);
    end.setUint16(20, MARK.length, true);
    MARK.forEach((b, i) => end.setUint8(22 + i, b));
    const parts = [...local2, ...central, new Uint8Array(end.buffer)];
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) {
      out.set(p, at);
      at += p.length;
    }
    return out;
  }
  async function unzipFiles(bytes, limits = {}) {
    const { maxEntries = LIMITS.maxNotes * 4, maxEntryBytes = LIMITS.pictureBytes, maxTotalBytes = 512 * 1048576 } = limits;
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let end = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) if (v.getUint32(i, true) === 101010256) {
      end = i;
      break;
    }
    if (end < 0) throw new Refused("Not a zip file.");
    const count = v.getUint16(end + 10, true), commentLen = v.getUint16(end + 20, true);
    const ours = new TextDecoder().decode(bytes.subarray(end + 22, end + 22 + commentLen)) === MARK_TEXT;
    let at = v.getUint32(end + 16, true), total = 0;
    if (count > maxEntries) throw new Refused("The zip holds too many files (" + count + ").");
    const dec = new TextDecoder();
    const out = {};
    for (let i = 0; i < count; i++) {
      if (at + 46 > bytes.length || v.getUint32(at, true) !== 33639248) throw new Refused("A broken zip file.");
      const method = v.getUint16(at + 10, true), packed = v.getUint32(at + 20, true), size = v.getUint32(at + 24, true);
      const nameLen = v.getUint16(at + 28, true), extra = v.getUint16(at + 30, true), comment = v.getUint16(at + 32, true);
      const offset = v.getUint32(at + 42, true);
      const name = dec.decode(bytes.subarray(at + 46, at + 46 + nameLen)).replace(/\\/g, "/");
      at += 46 + nameLen + extra + comment;
      if (name.endsWith("/") || /(^|\/)(__MACOSX\/|\.DS_Store$)/.test(name)) continue;
      if (/^\//.test(name) || /^[a-z]:/i.test(name) || name.split("/").some((s) => s === ".." || s === "." || s === "")) throw new Refused("A path in the zip is not allowed: " + name);
      if (size > maxEntryBytes) throw new Refused(name + " is too large (" + Math.ceil(size / 1048576) + " MB).");
      if ((total += size) > maxTotalBytes) throw new Refused("The zip is too large once unpacked.");
      if (v.getUint32(offset, true) !== 67324752) throw new Refused("A broken zip file.");
      const start = offset + 30 + v.getUint16(offset + 26, true) + v.getUint16(offset + 28, true);
      const body2 = bytes.subarray(start, start + packed);
      let data;
      if (method === 0) data = body2.slice();
      else if (method === 8) data = await codec.inflate(body2);
      else throw new Refused(name + ": a compression this reader does not know (" + method + ").");
      if (data.length !== size) throw new Refused(name + " did not unpack to its size.");
      out[name] = data;
    }
    const names = Object.keys(out), top = names[0]?.split("/")[0];
    if (!ours && names.length && names.every((n) => n.includes("/") && n.split("/")[0] === top) && !/^(pictures|\.mdd)$/.test(top)) {
      return Object.fromEntries(names.map((n) => [n.slice(top.length + 1), out[n]]));
    }
    return out;
  }

  // src/browser/images.ts
  async function scaled(file, maxSide, choose) {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const how = choose(scale);
    if (how.keep) return file;
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise((r) => c.toBlob(r, how.type, how.quality)) || file;
  }
  var dataOf = (blob) => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] || "");
    r.onerror = reject;
    r.readAsDataURL(blob);
  });

  // src/browser/chat.ts
  function attach(ed, options = {}) {
    const o = options;
    if (!o.assistant) return null;
    const assistant = o.assistant, labels = o.labels || {}, store2 = o.store || ed.store;
    const L = (name, fallback, arg) => label(labels, name, fallback, arg);
    const editor = ed.element;
    const CHAT = "ask-chat/";
    const toggle = ed.addBarButton(button(L("toggle", "\u2728 Ask"), "btn ask-toggle"));
    toggle.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    toggle.title = L("toggleTitle", "Chat with your assistant about this note: paste text, code, links or pictures and it drafts the note");
    const panel = el("aside", "note-ask");
    panel.hidden = true;
    panel.setAttribute("aria-label", L("panelTitle", "\u2728 Ask").replace(/^\W+\s*/, ""));
    panel.innerHTML = '<div class="ask-head"><strong></strong><button type="button" class="btn" data-ask="new" title="Forget this chat and start again (the note is not touched)">New chat</button><button type="button" class="btn" data-ask="hide" aria-label="Hide the chat">\u2715</button></div><div class="ask-log" aria-live="polite"></div><form class="ask-form"><div class="ask-shots"></div><textarea rows="4"></textarea><div class="ask-acts"><label class="btn ask-file-btn" title="Add screenshots or pictures">\u{1F5BC} Image<input type="file" accept="' + PICTURE_ACCEPT + '" multiple hidden></label><span class="ask-status" role="status"></span><button type="submit" class="btn primary">Send</button></div></form>';
    panel.querySelector(".ask-head strong").textContent = L("panelTitle", "\u2728 Ask");
    ed.panes.append(panel);
    const q3 = (s) => panel.querySelector(s);
    const log = q3(".ask-log"), form = q3(".ask-form"), input = q3("textarea"), shotsBox = q3(".ask-shots"), statusEl = q3(".ask-status"), sendBtn = q3('button[type="submit"]');
    input.placeholder = L("placeholder", "What should the note cover? Paste text, code, links, or screenshots (Ctrl+V). Ctrl+Enter sends.");
    let pics = [];
    let info = {};
    const live = /* @__PURE__ */ new Map();
    const liveBody = (t2) => t2.replace(/^\s*```(?:markdown|md)?\s*\n/, "").replace(/^\s*<!-- note:[^\n]*\n?/, "");
    function chatOf(path) {
      const c = store2.json(CHAT + path, null);
      return c && Array.isArray(c.items) ? c : { session: "", pending: "", items: [] };
    }
    function saveChat(path, chat2) {
      chat2.items = chat2.items.slice(-LIMITS.chatMessages);
      if (!chat2.items.length && !chat2.session && !chat2.pending) {
        store2.remove(CHAT + path);
        return;
      }
      store2.setJson(CHAT + path, chat2);
    }
    function updateChat(path, change) {
      const c = chatOf(path);
      change(c);
      saveChat(path, c);
      return c;
    }
    const shown2 = () => ed.current()?.path || "";
    function draw3() {
      const path = shown2();
      log.textContent = "";
      const chat2 = path ? chatOf(path) : { session: "", pending: "", items: [] };
      if (path && chat2.pending && !live.has(path)) {
        follow(path, chat2.pending, null);
        return;
      }
      if (!chat2.items.length && !live.has(path)) {
        log.append(el("p", "ask-empty", L(
          "empty",
          'Tell the assistant what this note should cover, and paste what you have: text, code, error messages, links, screenshots (Ctrl+V or \u{1F5BC} Image). It answers with a draft of the whole note: Markdown, math, diagrams. You see what it is doing and the draft as it is written. Nothing is saved until you use the draft. Then ask for changes ("shorter", "add an example") in the same chat.',
          info
        )));
      }
      for (const item of chat2.items) log.append(messageOf(item, path));
      const run = live.get(path);
      if (run) {
        run.view = progressView(path);
        log.append(run.view.box);
        paintProgress(path, true);
      }
      log.scrollTop = log.scrollHeight;
      sendBtn.disabled = !!run;
    }
    function messageOf(item, path) {
      if (item.who === "me") {
        const box2 = el("div", "ask-msg me");
        box2.append(el("span", "ask-who", "You"), document.createTextNode(item.text || ""));
        if (item.pics) box2.append(el("span", "ask-who", "\u{1F5BC} " + item.pics + (item.pics > 1 ? " pictures" : " picture")));
        return box2;
      }
      if (item.who === "error") {
        const box2 = el("div", "ask-msg error");
        box2.append(el("span", "ask-who", "Not answered"), document.createTextNode(item.text || ""));
        return box2;
      }
      const box = el("div", "ask-msg assistant");
      box.append(el("span", "ask-who", L("draftWho", "A draft of the note")));
      const text = item.text || "";
      const view = el("div", "ask-draft note-view md");
      try {
        show(view, defang(text));
      } catch {
        view.textContent = text;
      }
      const acts = el("div", "ask-draft-acts");
      const act = (label2, cls, title, fn) => acts.append(button(label2, cls, fn, title || void 0));
      act("Use as the note", "btn primary", "Replace the text in the editor with this draft (Ctrl+Z in the editor takes it back)", () => {
        if (shown2() !== path) return say3("Open this note's editor first.");
        if (ed.replace(defang(text))) say3("Put in the note. It saves itself; Ctrl+Z in the editor takes it back.");
      });
      act("Insert at cursor", "btn", "Put the draft where the cursor is in the editor", () => {
        if (shown2() !== path) return say3("Open this note's editor first.");
        if (ed.insert(defang(text))) say3("Inserted. Ctrl+Z in the editor takes it back.");
      });
      act("Copy", "btn", "", async () => {
        try {
          await navigator.clipboard.writeText(defang(text));
          say3("Copied the Markdown.");
        } catch {
          say3("Copy failed.");
        }
      });
      act("\u2922 Full view", "btn", "Read the draft in the whole window (Esc closes)", () => openFull(text));
      box.append(view, acts);
      return box;
    }
    let full = null;
    function openFull(text) {
      if (!full) {
        const d = full = Object.assign(el("dialog", "ask-full markdrawdown"), { view: el("div", "ask-full-view note-view md") });
        d.setAttribute("aria-label", L("fullTitle", "The draft"));
        const bar = el("div", "ask-full-bar");
        bar.append(el("strong", "", L("fullTitle", "The draft")), button("Close", "btn primary", () => d.close()));
        d.append(bar, d.view);
        d.addEventListener("click", (e) => {
          if (e.target === d) d.close();
        });
        document.body.append(d);
      }
      try {
        show(full.view, defang(text));
      } catch {
        full.view.textContent = text;
      }
      full.showModal();
      full.view.scrollTop = 0;
    }
    function progressView(path) {
      const box = el("div", "ask-msg assistant ask-live");
      const head = el("span", "ask-who");
      const steps = el("ol", "ask-steps");
      const draft = el("div", "ask-draft note-view md");
      draft.hidden = true;
      box.append(head, steps, draft);
      const timer = window.setInterval(() => {
        if (!box.isConnected || !live.has(path)) return clearInterval(timer);
        paintTime(path);
      }, 1e3);
      return { box, head, steps, draft, drawn: 0, rendered: "", renderAt: 0, later: 0 };
    }
    function paintTime(path) {
      const run = live.get(path);
      if (!run || !run.view) return;
      const s = Math.round((Date.now() - run.start) / 1e3);
      run.view.head.textContent = (run.text ? L("writing", "Writing the draft\u2026 ") : L("working", "Working\u2026 ")) + (s >= 60 ? Math.floor(s / 60) + " min " : "") + s % 60 + " s";
    }
    function paintProgress(path, now = false) {
      const run = live.get(path);
      if (!run || !run.view || !run.view.box.isConnected) return;
      const v = run.view;
      paintTime(path);
      for (; v.drawn < run.steps.length; v.drawn++) v.steps.append(el("li", "", run.steps[v.drawn]));
      [...v.steps.children].forEach((li, i) => li.classList.toggle("now", i === run.steps.length - 1 && !run.text));
      const body2 = liveBody(run.text);
      v.draft.hidden = !body2;
      if (body2 && body2 !== v.rendered && (now || Date.now() - v.renderAt > 400)) {
        const stick = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
        try {
          v.draft.innerHTML = render(defang(body2));
        } catch {
          v.draft.textContent = body2;
        }
        v.rendered = body2;
        v.renderAt = Date.now();
        v.draft.scrollTop = v.draft.scrollHeight;
        if (stick) log.scrollTop = log.scrollHeight;
      } else if (body2 !== v.rendered) {
        clearTimeout(v.later);
        v.later = window.setTimeout(() => paintProgress(path, true), 450);
      }
    }
    async function follow(path, job, events) {
      const run = live.get(path) || { job, start: Date.now(), steps: [], text: "", view: null };
      live.set(path, run);
      if (shown2() === path && !run.view) draw3();
      let final = null;
      for (let attempt = 0; !final && attempt < 30; attempt++) {
        let stream2 = events;
        events = null;
        try {
          if (!stream2) stream2 = assistant.resume(run.job);
          run.steps = [];
          run.text = "";
          if (run.view) {
            run.view.steps.textContent = "";
            run.view.drawn = 0;
          }
          for await (const ev of stream2) {
            if (ev.type === "job") {
              const id = ev.id;
              run.job = id;
              updateChat(path, (c) => {
                c.pending = id;
              });
            } else if (ev.type === "status") run.steps.push(ev.text);
            else if (ev.type === "turn") run.text = "";
            else if (ev.type === "delta") run.text += ev.text;
            else if (ev.type === "done" || ev.type === "error") final = ev;
            if (shown2() === path) paintProgress(path);
          }
        } catch (e) {
          if (e?.lost) {
            final = { type: "error", error: "The answer was lost: the server restarted, or it was too long ago." };
            break;
          }
          if (e?.message && attempt === 0 && !run.job) {
            final = { type: "error", error: e.message };
            break;
          }
        }
        if (!final && !run.job) break;
        if (!final) await sleep(document.hidden ? 5e3 : 2e3);
      }
      const end = final || { type: "error", error: "Lost touch with the server. Reopen the note to try again." };
      live.delete(path);
      updateChat(path, (c) => {
        if (end.session) c.session = end.session;
        c.pending = "";
        c.items.push(end.type === "done" ? { who: "assistant", text: end.text } : { who: "error", text: end.error });
      });
      if (shown2() === path) draw3();
    }
    async function addPicture(file) {
      if (!extOf(file.type)) return say3("Only " + PICTURE_NAMES + " pictures.");
      if (pics.length >= LIMITS.chatPictures) return say3("At most " + LIMITS.chatPictures + " pictures per message.");
      const big = file.size > LIMITS.chatBytes;
      let blob = file;
      try {
        blob = await scaled(file, LIMITS.chatSide, (s) => ({ keep: s === 1 && !big, type: big ? "image/jpeg" : "image/png", quality: 0.9 }));
      } catch {
      }
      pics.push({ type: blob.type || file.type, data: await dataOf(blob), url: URL.createObjectURL(blob) });
      drawPics();
    }
    function drawPics() {
      shotsBox.textContent = "";
      pics.forEach((p, i) => {
        const wrap = el("span", "ask-shot"), img = el("img");
        img.src = p.url;
        img.alt = "Picture " + (i + 1);
        wrap.append(img, button("\u2715", "", () => {
          URL.revokeObjectURL(p.url);
          pics.splice(i, 1);
          drawPics();
        }, "Remove this picture"));
        shotsBox.append(wrap);
      });
    }
    function clearPics() {
      for (const p of pics) URL.revokeObjectURL(p.url);
      pics = [];
      drawPics();
    }
    function say3(text) {
      statusEl.textContent = text;
    }
    onImages(panel, (files) => files.forEach(addPicture));
    const picker = q3('input[type="file"]');
    picker.addEventListener("change", () => {
      [...picker.files || []].forEach(addPicture);
      picker.value = "";
    });
    async function send() {
      const note = ed.current();
      if (!note) return;
      const path = note.path;
      const text = input.value.trim();
      if (live.has(path) || chatOf(path).pending) return say3(L("busy", "The assistant is still on the last question."));
      if (!text && !pics.length) return say3("Write something or paste a picture first.");
      const chat2 = chatOf(path);
      const body2 = {
        path,
        title: note.title,
        url: note.url,
        note: ed.text(),
        message: text,
        session: chat2.session || "",
        images: pics.map((p) => ({ type: p.type, data: p.data }))
      };
      updateChat(path, (c) => {
        c.items.push({ who: "me", text, pics: pics.length });
      });
      input.value = "";
      clearPics();
      say3("");
      live.set(path, { job: "", start: Date.now(), steps: ["Sending your message"], text: "", view: null });
      draw3();
      follow(path, "", assistant.ask(body2));
    }
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      send();
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        send();
      }
    });
    q3('[data-ask="new"]').addEventListener("click", () => {
      const path = shown2();
      if (!path || live.has(path)) return say3(L("wait", "Wait for the answer first."));
      store2.remove(CHAT + path);
      clearPics();
      say3("A new chat. The note itself is unchanged.");
      draw3();
    });
    function setOpen(on) {
      store2.set("ask-open", on ? "1" : "0");
      panel.hidden = !on;
      editor.dataset.ask = on ? "on" : "off";
      toggle.setAttribute("aria-expanded", String(on));
      if (on) {
        draw3();
        setTimeout(() => input.focus(), 0);
      }
    }
    toggle.addEventListener("click", () => setOpen(panel.hidden));
    q3('[data-ask="hide"]').addEventListener("click", () => setOpen(false));
    ed.on("open", () => {
      say3("");
      clearPics();
      const path = shown2();
      if (path && chatOf(path).pending && panel.hidden && !toggle.hidden) setOpen(true);
      else if (!panel.hidden) draw3();
    });
    Promise.resolve(assistant.available()).then((a) => {
      if (!a?.available) return;
      info = a;
      toggle.hidden = false;
      if (store2.get("ask-open", "0") === "1") setOpen(true);
    }, () => {
    });
    return { open: () => setOpen(true), close: () => setOpen(false) };
  }
  var chat = { attach };

  // src/browser/dialogs.ts
  var lists = 0;
  function suggest(input, values, into) {
    const dl = el("datalist");
    dl.id = "mdd-dl-" + ++lists;
    for (const v of values) {
      const op = el("option");
      op.value = v;
      dl.append(op);
    }
    into.append(dl);
    input.setAttribute("list", dl.id);
  }
  function ask(title, fields, okLabel, cls = "") {
    return new Promise((resolve) => {
      const dlg3 = el("dialog", "markdrawdown mdd-dialog mdd-form " + cls), form = el("form");
      form.method = "dialog";
      form.innerHTML = "<h2>" + esc(title) + "</h2>";
      const inputs = {};
      for (const f of fields) {
        const lab = el("label", "", f.label);
        let input = f.element;
        if (!input) {
          const i = el("input");
          i.value = f.value || "";
          i.placeholder = f.placeholder || "";
          if (f.list) suggest(i, f.list, form);
          input = i;
        }
        inputs[f.name] = input;
        lab.append(input);
        form.append(lab);
      }
      const out = el("p", "mdd-form-out"), err = el("p", "mdd-form-err"), acts = el("div", "mdd-form-acts");
      const values = () => Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, String(v.value ?? "").trim()]));
      let answered = false;
      const answer = (v) => {
        if (!answered) {
          answered = true;
          resolve(v);
        }
        dlg3.close();
      };
      const ok = el("button", "btn primary", okLabel);
      ok.type = "submit";
      acts.append(button("Cancel", "btn", () => answer(null)), ok);
      form.append(out, err, acts);
      dlg3.append(form);
      document.body.append(dlg3);
      const preview = () => {
        const f = fields.find((x) => x.preview);
        if (f) out.textContent = f.preview(values());
      };
      form.addEventListener("input", () => {
        err.textContent = "";
        preview();
      });
      preview();
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const v = values(), f = fields.find((x) => x.check);
        const problem = f ? await f.check(v) : "";
        if (problem) {
          err.textContent = problem;
          return;
        }
        answer(v);
      });
      dlg3.addEventListener("cancel", (e) => {
        if (e.target === dlg3) answer(null);
      });
      dlg3.addEventListener("close", () => {
        if (!answered) {
          answered = true;
          resolve(null);
        }
        setTimeout(() => dlg3.remove(), 0);
      });
      dlg3.showModal();
      const first = Object.values(inputs)[0];
      (first.querySelector?.("input") || first).select?.();
    });
  }
  function chipInput(tags, suggestions = [], onChange) {
    let list = tagList(tags);
    const box = el("span", "mdd-chips");
    const input = el("input", "mdd-chips-input");
    input.placeholder = "Add a tag";
    input.setAttribute("aria-label", "Add a tag");
    suggest(input, suggestions, box);
    const changed2 = () => {
      paint2();
      onChange?.(list);
    };
    function add(text) {
      const next = tagList([...list, ...text.split(",")]);
      input.value = "";
      if (next.length !== list.length) {
        list = next;
        changed2();
      }
    }
    function paint2() {
      for (const c of box.querySelectorAll(".mdd-chip")) c.remove();
      for (const t2 of list) {
        const chip = el("span", "mdd-chip", "#" + t2);
        chip.append(button("\xD7", "mdd-chip-x", () => {
          list = list.filter((x) => x !== t2);
          changed2();
          input.focus();
        }, "Remove " + t2));
        input.before(chip);
      }
    }
    input.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === ",") && input.value.trim()) {
        e.preventDefault();
        add(input.value);
      } else if (e.key === "Enter") e.preventDefault();
      else if (e.key === "Backspace" && !input.value && list.length) {
        list = list.slice(0, -1);
        changed2();
      }
    });
    input.addEventListener("input", (e) => {
      if (e.inputType === "insertReplacementText" || !e.inputType) add(input.value);
      else if (input.value.includes(",")) add(input.value);
    });
    input.addEventListener("blur", () => {
      if (input.value.trim()) add(input.value);
    });
    box.append(input);
    box.addEventListener("click", (e) => {
      if (e.target === box) input.focus();
    });
    paint2();
    const current = () => input.value.trim() ? tagList([...list, input.value]) : list;
    Object.defineProperty(box, "value", { get: () => current().join(", ") });
    return Object.assign(box, { input, tags: current });
  }
  async function metaDialog(meta, suggestions = []) {
    const chips = chipInput(meta.tags, suggestions);
    const v = await ask("Title and tags", [
      { name: "title", label: "Title", value: meta.title, check: (v2) => v2.title ? "" : "Give it a title." },
      { name: "tags", label: "Tags (Enter or comma adds one; a new tag is made by adding it)", element: chips }
    ], "Save", "mdd-meta");
    return v ? { title: v.title, tags: tagList(v.tags.split(",")) } : null;
  }
  function exportDialog(o) {
    return new Promise((resolve) => {
      const dlg3 = el("dialog", "markdrawdown mdd-dialog mdd-form mdd-export"), form = el("form");
      form.innerHTML = "<h2>Export</h2>";
      const radios = (name, title, items, value) => {
        const set = el("fieldset", "mdd-choices");
        set.append(el("legend", "", title));
        for (const [v, text, hint, off] of items) {
          const lab = el("label", "mdd-radio"), r = el("input");
          r.type = "radio";
          r.name = name;
          r.value = v;
          r.disabled = off;
          r.checked = v === value && !off;
          r.dataset.a = "export-" + v;
          lab.append(r, el("b", "", text), el("span", "", hint));
          set.append(lab);
        }
        return set;
      };
      const what = o.what || (o.note ? "note" : o.group ? "group" : "all");
      form.append(
        radios("what", "What", [
          ["note", "This note", o.note || "Open a note first", !o.note],
          ["group", "This group", o.group ? o.group + " and its subgroups" : "Pick a group or open a note in one", !o.group],
          ["all", "All notes", "Every note, with the pins and group orders", false]
        ], what),
        radios("as", "As", [
          ["html", "Shareable page (.mdd.html)", "One file with the pictures inside: opens in any browser, to read or edit", false],
          ["zip", "Folder (.zip)", "The files as they are, with their paths: for a backup, or to move notes", false]
        ], "html")
      );
      const acts = el("div", "mdd-form-acts"), ok = el("button", "btn primary", "Export");
      ok.type = "submit";
      ok.dataset.a = "export-go";
      let answered = false;
      const answer = (v) => {
        if (!answered) {
          answered = true;
          resolve(v);
        }
        dlg3.close();
      };
      acts.append(button("Cancel", "btn", () => answer(null)), ok);
      form.append(acts);
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const f = new FormData(form);
        answer({ what: f.get("what"), as: f.get("as") });
      });
      dlg3.append(form);
      document.body.append(dlg3);
      dlg3.addEventListener("close", () => {
        if (!answered) {
          answered = true;
          resolve(null);
        }
        setTimeout(() => dlg3.remove(), 0);
      });
      dlg3.showModal();
    });
  }

  // src/browser/commit-dialog.ts
  function commitDialog(o) {
    return new Promise((resolve) => {
      const rows = [];
      const dlg3 = el("dialog", "markdrawdown mdd-dialog mdd-form mdd-commit");
      const form = el("form");
      form.method = "dialog";
      form.innerHTML = "<h2>Commit to " + esc(o.repo) + "</h2>";
      const list = el("ul", "mdd-commit-list");
      const all = el("input");
      all.type = "checkbox";
      const head = el("label", "mdd-commit-all");
      head.append(all, el("span", "", "All changes"));
      const msgLabel = el("label", "", "What changed");
      const msg = el("input");
      msgLabel.append(msg);
      const ok = el("button", "btn primary");
      ok.type = "submit";
      const acts = el("div", "mdd-form-acts");
      let answered = false, typed = false;
      const answer = (v) => {
        if (!answered) {
          answered = true;
          resolve(v);
        }
        dlg3.close();
      };
      acts.append(button("Cancel", "btn", () => answer(null)), ok);
      form.append(head, list, msgLabel, acts);
      dlg3.append(form);
      const picked = () => rows.filter((r) => r.box.checked);
      function update() {
        const p = picked(), s = { added: [], changed: [], removed: [] };
        for (const r of p) s[r.kind].push(r.path);
        ok.textContent = p.length ? "\u21E1 Commit " + p.length : "Pick a change";
        ok.disabled = !p.length;
        all.checked = p.length === rows.length;
        all.indeterminate = !!p.length && p.length < rows.length;
        if (!typed) msg.value = p.length ? o.defaultMessage(s) : "";
      }
      const sign = { added: "+", changed: "~", removed: "\u2212" }, what = { added: "new", changed: "edited", removed: "deleted" };
      for (const kind of ["added", "changed", "removed"]) for (const path of o.status[kind]) {
        const row = el("li", "mdd-commit-row " + kind), box = el("input"), lab = el("label");
        box.type = "checkbox";
        box.checked = !o.unused.includes(path);
        box.dataset.path = path;
        lab.append(box, el("span", "mdd-commit-sign", sign[kind]), el("code", "", path), el("span", "mdd-commit-what", what[kind]));
        if (o.unused.includes(path)) lab.append(el("span", "mdd-commit-unused", "not in any note"));
        let armed = 0;
        const drop = button("Discard", "btn mdd-commit-drop", async () => {
          if (!armed) {
            drop.textContent = "Discard? Click again";
            armed = window.setTimeout(() => {
              armed = 0;
              drop.textContent = "Discard";
            }, 3e3);
            return;
          }
          clearTimeout(armed);
          drop.disabled = true;
          await o.discard([path]);
          row.remove();
          rows.splice(rows.findIndex((r) => r.path === path), 1);
          if (!rows.length) return answer(null);
          update();
        }, kind === "added" ? "Delete it here" : "Put back GitHub's version");
        row.append(lab, drop);
        list.append(row);
        rows.push({ path, kind, box, row });
      }
      list.addEventListener("change", update);
      all.addEventListener("change", () => {
        for (const r of rows) r.box.checked = all.checked;
        update();
      });
      msg.addEventListener("input", () => {
        typed = true;
      });
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const p = picked();
        if (!p.length) return;
        answer({ message: msg.value.trim() || msg.placeholder, paths: p.map((r) => r.path) });
      });
      dlg3.addEventListener("cancel", (e) => {
        if (e.target === dlg3) answer(null);
      });
      dlg3.addEventListener("close", () => {
        if (!answered) {
          answered = true;
          resolve(null);
        }
        setTimeout(() => dlg3.remove(), 0);
      });
      document.body.append(dlg3);
      update();
      dlg3.showModal();
      msg.select();
    });
  }

  // src/browser/pictures.ts
  var MB = LIMITS.uploadBytes / 1048576;
  var nameOf = (file) => slug(String(file.name || "").replace(/\.[a-z0-9]+$/i, "")) || "picture";
  var captionOf = (file) => {
    const n = String(file.name || "").replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").trim();
    return !n || /^(img|image|dsc|pxl|screenshot|screen shot|capture|photo|pasted)\b/i.test(n) || /^\d[\d ]*$/.test(n) ? "" : n;
  };
  var notPicture = (file) => (file.name || "That file") + " is not a " + PICTURE_NAMES + " picture.";
  async function prepare(file) {
    if (!extOf(file.type)) throw new Error(notPicture(file));
    if (file.type === "image/gif") {
      if (file.size > LIMITS.uploadBytes) throw new Error((file.name || "A GIF") + " is larger than " + MB + " MB.");
      return file;
    }
    try {
      return await scaled(file, LIMITS.uploadSide, (s) => ({
        keep: s === 1 && file.size <= LIMITS.uploadBytes,
        quality: 0.88,
        type: file.type === "image/png" && file.size * s * s <= LIMITS.uploadBytes ? "image/png" : "image/jpeg"
      }));
    } catch {
      if (file.size > LIMITS.uploadBytes) throw new Error((file.name || "A picture") + " is larger than " + MB + " MB and could not be scaled down.");
      return file;
    }
  }
  async function upload(ed, blob, base) {
    const note = ed.current();
    if (!note) throw new Error("Open a note first.");
    const ext = extOf(blob.type) || "png", dir = pictureFolder(note.path);
    for (let n = 1; n < 100; n++) {
      const address = dir + base + (n > 1 ? "-" + n : "") + "." + ext;
      try {
        await ed.storage.files.upload(address, blob);
        return address;
      } catch (e) {
        if (!isTaken(e)) throw e;
      }
    }
    throw new Error("Too many pictures named " + base + ".");
  }
  var pictureLine = (caption, address) => "![" + String(caption || "").replace(/[[\]\n]/g, " ").trim() + "](" + address + ")";
  var slidesBlock = (lines3) => "```slides\n" + lines3.join("\n") + "\n```";
  async function addFiles(ed, list) {
    const files = imageFiles(list);
    if (!files.length) return;
    ed.status("Adding " + (files.length > 1 ? files.length + " pictures" : "the picture") + "\u2026", "dirty");
    try {
      const lines3 = [];
      let first = "";
      for (const f of files) {
        const caption = captionOf(f) || "What it shows";
        first || (first = caption.replace(/[[\]\n]/g, " ").trim());
        lines3.push(pictureLine(caption, await upload(ed, await prepare(f), nameOf(f))));
      }
      ed.place(lines3.length > 1 ? slidesBlock(lines3) : lines3[0], first, true);
      ed.status(lines3.length > 1 ? "Added a slideshow of " + lines3.length + " pictures. Write each caption." : "Added the picture. Write what it shows.", "ok");
    } catch (e) {
      ed.status("Not added: " + message(e), "error");
    }
  }
  var dlg2 = null;
  var state = null;
  var q2 = (s) => dlg2.querySelector(s);
  var say2 = (text, kind = "") => setStatus(q2(".slides-status"), text, kind);
  function dialog2() {
    if (dlg2) return dlg2;
    dlg2 = el("dialog", "slides-editor markdrawdown");
    dlg2.setAttribute("aria-label", "Slideshow");
    dlg2.innerHTML = '<div class="slides-bar"><strong>\u{1F39E} Slideshow</strong><label class="slides-name-label">Name <input type="text" class="slides-name" placeholder="e.g. swap-steps" aria-label="Name of the slideshow (its pictures are named after it)"></label><span class="slides-status" role="status"></span><button type="button" class="btn" data-act="cancel">Cancel</button><button type="button" class="btn primary" data-act="done">Put in the note</button></div><p class="slides-hint">One slide at a time, in this order. The caption says what changes in that step. Add pictures with the button, or drop or paste them here. A slide without a picture is a slide of text.</p><ol class="slides-list"></ol><div class="slides-add"><label class="btn">\u{1F5BC} Add pictures<input type="file" accept="' + PICTURE_ACCEPT + '" multiple hidden></label><button type="button" class="btn" data-act="text">\uFF0B Text slide</button></div>';
    document.body.append(dlg2);
    onEscape(dlg2, shut2);
    q2('[data-act="cancel"]').addEventListener("click", shut2);
    q2('[data-act="done"]').addEventListener("click", done2);
    q2('[data-act="text"]').addEventListener("click", () => {
      state.slides.push({ caption: "" });
      paint(state.slides.length - 1);
    });
    const input = q2('input[type="file"]');
    input.addEventListener("change", () => {
      addToShow([...input.files || []]);
      input.value = "";
    });
    onImages(dlg2, (files) => addToShow(files));
    return dlg2;
  }
  function addToShow(list) {
    for (const file of imageFiles(list)) {
      if (!extOf(file.type)) {
        say2(notPicture(file), "warn");
        continue;
      }
      state.slides.push({ caption: captionOf(file), file, url: URL.createObjectURL(file) });
    }
    paint(state.slides.length - 1);
  }
  function paint(focusAt) {
    const s = state, list = q2(".slides-list");
    list.replaceChildren();
    const swap = (i, j) => {
      [s.slides[i], s.slides[j]] = [s.slides[j], s.slides[i]];
      paint(j);
    };
    s.slides.forEach((slide, i) => {
      const li = el("li", "slides-item"), pic = el("span", "slides-thumb");
      const src = slide.url || (slide.src ? safePicture(slide.src) : null);
      if (src) {
        const img = el("img");
        img.src = src;
        img.alt = "";
        pic.append(img);
      } else pic.append(el("span", "slides-text-mark", "Aa"));
      const cap = el("input", "slides-caption");
      cap.type = "text";
      cap.value = slide.caption || "";
      cap.placeholder = slide.file || slide.src ? "What this step shows" : "The text of this slide";
      cap.setAttribute("aria-label", "Caption of slide " + (i + 1));
      cap.addEventListener("input", () => {
        slide.caption = cap.value;
      });
      const acts = el("span", "slides-acts");
      const act = (text, title, fn, off = false) => {
        const b = button(text, "btn", fn, title);
        b.disabled = off;
        acts.append(b);
      };
      act("\u2191", "Earlier", () => swap(i, i - 1), i === 0);
      act("\u2193", "Later", () => swap(i, i + 1), i === s.slides.length - 1);
      act("\u2715", "Remove this slide (a picture already saved stays in the note's folder)", () => {
        if (slide.url) URL.revokeObjectURL(slide.url);
        s.slides.splice(i, 1);
        paint(Math.min(i, s.slides.length - 1));
      });
      li.append(el("span", "slides-no", String(i + 1)), pic, cap, acts);
      list.append(li);
      if (i === focusAt) setTimeout(() => cap.focus(), 0);
    });
    if (!s.slides.length) list.append(el("li", "slides-empty", "No slides yet."));
  }
  function open(ed) {
    if (!ed.current()) return;
    const d = dialog2();
    const fence = ed.fenceHere();
    const editing = fence && fence.lang === "slides" ? fence : null;
    state = { ed, fence: editing, slides: editing ? parseSlides(editing.body) : [], busy: false };
    const first = state.slides.find((s) => s.src);
    q2(".slides-name").value = first ? (/([^/]+?)(?:-\d+)?\.[a-z0-9]+$/i.exec(first.src) || [])[1] || "" : "";
    q2('[data-act="done"]').textContent = editing ? "Update the slideshow" : "Put in the note";
    say2(editing ? "Editing the slideshow the cursor is in." : "");
    paint(-1);
    d.showModal();
  }
  function shut2() {
    if (state?.busy) return;
    for (const s of state?.slides || []) if (s.url) URL.revokeObjectURL(s.url);
    state = null;
    if (dlg2?.open) dlg2.close();
  }
  async function done2() {
    if (!state || state.busy) return;
    const s = state, { ed } = s;
    if (!ed.current()) return say2("The note it belongs to is closed.", "error");
    if (!s.slides.length) return say2("Add a slide first.", "warn");
    s.busy = true;
    say2("Saving the pictures\u2026");
    try {
      const base = slug(q2(".slides-name").value) || "slides";
      const lines3 = [];
      let n = 0;
      for (const slide of s.slides) {
        if (slide.file) {
          slide.src = await upload(ed, await prepare(slide.file), base + "-" + ++n);
          URL.revokeObjectURL(slide.url);
          slide.file = null;
          slide.url = null;
        } else if (slide.src) n++;
        lines3.push(slide.src ? pictureLine(slide.caption, slide.src) : String(slide.caption || "").replace(/\n/g, " ").trim() || "\u2026");
      }
      const block = slidesBlock(lines3);
      const now = s.fence && ed.fenceHere();
      const same = now && now.lang === "slides" && now.from === s.fence.from && now.body === s.fence.body;
      const placed = same ? ed.replaceLines(s.fence.from, s.fence.to, block) : ed.place(block, null, true);
      s.busy = false;
      shut2();
      ed.status(placed ? "Slideshow saved in the note." : "The pictures are saved, but the note could not take the slideshow.", placed ? "ok" : "error");
    } catch (e) {
      s.busy = false;
      say2("Not saved: " + message(e), "error");
    }
  }
  var pictures = {
    attach(ed, buttons) {
      ed.on("codemirror", (cm) => {
        cm.on("paste", (_c, e) => {
          const files = imageFiles(e.clipboardData?.files);
          if (files.length) {
            e.preventDefault();
            addFiles(ed, files);
          }
        });
        cm.on("drop", (c, e) => {
          const files = imageFiles(e.dataTransfer?.files);
          if (!files.length) return;
          e.preventDefault();
          c.setCursor(c.coordsChar({ left: e.clientX, top: e.clientY }));
          addFiles(ed, files);
        });
      });
      if (buttons.picture) {
        const input = filePicker(PICTURE_ACCEPT, (files) => addFiles(ed, files));
        buttons.picture.after(input);
        buttons.picture.hidden = false;
        buttons.picture.addEventListener("click", () => {
          if (ed.current()) input.pick();
        });
      }
      if (buttons.slides) {
        buttons.slides.hidden = false;
        buttons.slides.addEventListener("click", () => open(ed));
      }
    },
    parseSlides
  };

  // src/browser/snippets.ts
  var m = (tex, pick, block) => ({ tex, pick: pick || void 0, block });
  var t = (label2, text, pick, extra) => ({ label: label2, text, pick: pick || void 0, ...extra });
  var math2 = [
    { name: "Problem statements", items: [
      m("F(0) = 0"),
      m("F(1) = 1"),
      m("F(n) = F(n - 1) + F(n - 2)", "F(n - 1) + F(n - 2)"),
      m("n > 1"),
      m("n \\ge 0"),
      m("1 \\le n \\le 10^{5}", "10^{5}"),
      m("0 \\le i < n", "i < n"),
      m("-10^{9} \\le nums[i] \\le 10^{9}", "10^{9}"),
      m("nums[i]", "[i]"),
      m("s[i..j]", "i..j"),
      m("grid[r][c]", "[r][c]"),
      m("i < j"),
      m("i \\ne j"),
      m("a_1, a_2, \\ldots, a_n", "a_1"),
      m("x \\in [0, n)", "[0, n)"),
      m("\\text{answer} \\bmod (10^{9} + 7)", "10^{9} + 7"),
      m("\\text{text}", "text")
    ] },
    { name: "Complexity", items: [
      m("O(1)"),
      m("O(\\log n)"),
      m("O(\\sqrt{n})"),
      m("O(n)"),
      m("O(n \\log n)"),
      m("O(n^2)"),
      m("O(n^3)"),
      m("O(2^n)"),
      m("O(n!)"),
      m("O(n \\cdot 2^n)"),
      m("O(V + E)"),
      m("O(E \\log V)"),
      m("O(m \\cdot n)"),
      m("O(k \\log n)"),
      m("O(\\alpha(n))"),
      m("O(1) \\text{ amortized}"),
      m("\\Theta(n)", "n"),
      m("\\Omega(n)", "n"),
      m("o(n)", "n"),
      m("1 < \\log n < n < n \\log n < n^2 < 2^n < n!")
    ] },
    { name: "Recurrences", items: [
      m("T(n) = 2T(n/2) + O(n)", "2T(n/2) + O(n)"),
      m("T(n) = T(n/2) + O(1)", "T(n/2) + O(1)"),
      m("T(n) = T(n - 1) + O(1)", "T(n - 1) + O(1)"),
      m("T(n) = aT(n/b) + f(n)", "a"),
      m("n^{\\log_b a}"),
      m("dp[i] = \\max(dp[i - 1], dp[i - 2] + nums[i])", "dp[i - 1], dp[i - 2] + nums[i]"),
      m("dp[i][j] = dp[i - 1][j] + dp[i][j - 1]", "dp[i - 1][j] + dp[i][j - 1]"),
      m("dp[i][j] = \\min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]) + 1", "dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]"),
      m("\\max_{0 \\le j < i} dp[j]", "dp[j]"),
      m("\\operatorname{argmin}_{i} f(i)", "f(i)"),
      m("\\operatorname{argmax}_{i} f(i)", "f(i)"),
      m("F(n) = \\begin{cases} 0 & n = 0 \\\\ 1 & n = 1 \\\\ F(n - 1) + F(n - 2) & n > 1 \\end{cases}", "F(n - 1) + F(n - 2)", true),
      m("T(n) = \\begin{cases} \\Theta(n^{\\log_b a}) & f(n) = O(n^{\\log_b a - \\epsilon}) \\\\ \\Theta(n^{\\log_b a} \\log n) & f(n) = \\Theta(n^{\\log_b a}) \\\\ \\Theta(f(n)) & f(n) = \\Omega(n^{\\log_b a + \\epsilon}) \\end{cases}", null, true)
    ] },
    { name: "Logs and powers", items: [
      m("\\log_2 n", "n"),
      m("\\lg n", "n"),
      m("\\ln n", "n"),
      m("\\log_b a", "b"),
      m("x^{n}", "n"),
      m("x_{i}", "i"),
      m("\\sqrt{x}", "x"),
      m("\\frac{a}{b}", "a"),
      m("\\log(ab) = \\log a + \\log b"),
      m("\\log a^{k} = k \\log a"),
      m("\\log_b n = \\frac{\\log n}{\\log b}"),
      m("a^{\\log_b n} = n^{\\log_b a}"),
      m("2^{\\log_2 n} = n"),
      m("x^{a} x^{b} = x^{a + b}"),
      m("(x^{a})^{b} = x^{ab}"),
      m("2^{10} \\approx 10^{3}"),
      m("2^{31} - 1")
    ] },
    { name: "Sums and series", items: [
      m("\\sum_{i=1}^{n} i", "i=1"),
      m("\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}"),
      m("\\sum_{i=0}^{n} 2^{i} = 2^{n+1} - 1"),
      m("\\sum_{i=0}^{n} r^{i} = \\frac{r^{n+1} - 1}{r - 1}"),
      m("\\sum_{i=1}^{n} i^{2} = \\frac{n(n+1)(2n+1)}{6}"),
      m("H_n = \\sum_{i=1}^{n} \\frac{1}{i} \\approx \\ln n"),
      m("n + \\frac{n}{2} + \\frac{n}{4} + \\cdots \\le 2n"),
      m("\\prod_{i=1}^{n} i", "i=1"),
      m("\\sum_{i=0}^{n-1} \\sum_{j=i+1}^{n-1} 1 = \\binom{n}{2}"),
      m("\\underbrace{1 + 2 + \\cdots + n}_{n \\text{ terms}}", "1 + 2 + \\cdots + n", true)
    ] },
    { name: "Counting and probability", items: [
      m("n!", "n"),
      m("\\binom{n}{k}", "n"),
      m("\\binom{n}{k} = \\frac{n!}{k!(n-k)!}"),
      m("\\binom{n}{2} = \\frac{n(n-1)}{2}"),
      m("P(n, k) = \\frac{n!}{(n-k)!}"),
      m("2^{n} \\text{ subsets}"),
      m("C_n = \\frac{1}{n+1}\\binom{2n}{n}"),
      m("\\Pr[A]", "A"),
      m("\\Pr[A \\mid B] = \\frac{\\Pr[A \\cap B]}{\\Pr[B]}"),
      m("\\mathbb{E}[X] = \\sum_{x} x \\Pr[X = x]"),
      m("\\mathbb{E}[X + Y] = \\mathbb{E}[X] + \\mathbb{E}[Y]")
    ] },
    { name: "Integers and bits", items: [
      m("\\lfloor x \\rfloor", "x"),
      m("\\lceil x \\rceil", "x"),
      m("\\lfloor \\frac{lo + hi}{2} \\rfloor", "lo + hi"),
      m("a \\bmod m", "a"),
      m("a \\equiv b \\pmod{m}"),
      m("\\gcd(a, b)", "a, b"),
      m("\\operatorname{lcm}(a, b)", "a, b"),
      m("\\gcd(a, b) = \\gcd(b, a \\bmod b)"),
      m("a \\mid b"),
      m("|x|", "x"),
      m("\\max(a, b)", "a, b"),
      m("\\min(a, b)", "a, b"),
      m("x \\oplus y"),
      m("x \\ll k"),
      m("x \\gg k"),
      m("x \\,\\&\\, y"),
      m("x \\,|\\, y"),
      m("x \\,\\&\\, (x - 1)"),
      m("x \\,\\&\\, (-x)")
    ] },
    { name: "Sets, logic and graphs", items: [
      m("\\in"),
      m("\\notin"),
      m("\\subseteq"),
      m("\\cup"),
      m("\\cap"),
      m("\\setminus"),
      m("\\emptyset"),
      m("|S|", "S"),
      m("\\{x \\mid x > 0\\}", "x > 0"),
      m("\\forall"),
      m("\\exists"),
      m("\\neg"),
      m("\\land"),
      m("\\lor"),
      m("\\Rightarrow"),
      m("\\Leftrightarrow"),
      m("\\mathbb{N}"),
      m("\\mathbb{Z}"),
      m("\\mathbb{R}"),
      m("G = (V, E)"),
      m("(u, v) \\in E"),
      m("\\deg(v)", "v"),
      m("u \\to v"),
      m("u \\rightsquigarrow v"),
      m("|E| \\le \\frac{|V|(|V| - 1)}{2}"),
      m("d[v] = \\min(d[v], d[u] + w(u, v))")
    ] },
    { name: "Relations and arrows", items: [
      m("\\le"),
      m("\\ge"),
      m("\\ne"),
      m("\\approx"),
      m("\\equiv"),
      m("\\times"),
      m("\\cdot"),
      m("\\div"),
      m("\\pm"),
      m("\\infty"),
      m("\\to"),
      m("\\gets"),
      m("\\mapsto"),
      m("\\ldots"),
      m("\\cdots")
    ] },
    { name: "Greek", items: [
      m("\\alpha"),
      m("\\beta"),
      m("\\delta"),
      m("\\epsilon"),
      m("\\theta"),
      m("\\lambda"),
      m("\\mu"),
      m("\\pi"),
      m("\\sigma"),
      m("\\phi"),
      m("\\varphi"),
      m("\\Delta"),
      m("\\Sigma"),
      m("\\Theta"),
      m("\\Omega")
    ] },
    { name: "Layouts (a formula of their own)", items: [
      m("\\begin{aligned} T(n) &= 2T(n/2) + n \\\\ &= O(n \\log n) \\end{aligned}", "2T(n/2) + n", true),
      m("\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}", "a", true),
      m("\\begin{bmatrix} F_{n+1} & F_n \\\\ F_n & F_{n-1} \\end{bmatrix} = \\begin{bmatrix} 1 & 1 \\\\ 1 & 0 \\end{bmatrix}^{n}", null, true),
      m("\\begin{array}{c|ccc} & a & b & c \\\\ \\hline a & 0 & 1 & 2 \\\\ b & 1 & 0 & 1 \\end{array}", null, true)
    ] }
  ];
  var diagram = [
    { name: "Start a diagram", items: [
      t("Flowchart", "```mermaid\nflowchart TD\n    A[Start] --> B{Condition?}\n    B -->|yes| C[Do this]\n    B -->|no| D[Do that]\n    C --> E[End]\n    D --> E\n```", "Start", { whole: true }),
      t("Sequence", "```mermaid\nsequenceDiagram\n    participant C as Client\n    participant S as Server\n    C->>S: Request\n    S-->>C: Response\n```", "Request", { whole: true }),
      t("Class", "```mermaid\nclassDiagram\n    class Animal {\n        +String name\n        +speak() String\n    }\n    class Dog\n    Animal <|-- Dog\n```", "Animal", { whole: true }),
      t("State", "```mermaid\nstateDiagram-v2\n    [*] --> Idle\n    Idle --> Running: start\n    Running --> Idle: stop\n    Running --> [*]\n```", "Idle", { whole: true }),
      t("Entities", "```mermaid\nerDiagram\n    USER ||--o{ ORDER : places\n    ORDER ||--|{ ITEM : contains\n```", "USER", { whole: true }),
      t("Binary tree", "```mermaid\nflowchart TD\n    n8((8)) --> n3((3))\n    n8 --> n10((10))\n    n3 --> n1((1))\n    n3 --> n6((6))\n```", "8", { whole: true }),
      t("Graph", "```mermaid\nflowchart LR\n    A((A)) ---|4| B((B))\n    A ---|1| C((C))\n    C ---|2| B\n    B ---|5| D((D))\n```", "4", { whole: true }),
      t("Linked list", '```mermaid\nflowchart LR\n    a["1"] --> b["2"] --> c["3"] --> nil((null))\n```', "1", { whole: true }),
      t("Recursion tree", '```mermaid\nflowchart TD\n    f4["fib(4)"] --> f3["fib(3)"]\n    f4 --> f2["fib(2)"]\n    f3 --> f2b["fib(2)"]\n    f3 --> f1["fib(1)"]\n```', "fib(4)", { whole: true }),
      t("Pie", '```mermaid\npie title Time spent\n    "Arrays" : 40\n    "Graphs" : 35\n    "DP" : 25\n```', "Time spent", { whole: true })
    ] },
    { name: "Flowchart pieces", head: "flowchart TD", items: [
      t("Box", "A[Text]", "Text"),
      t("Rounded", "A(Text)", "Text"),
      t("Circle", "A((Text))", "Text"),
      t("Decision", "A{Question?}", "Question?"),
      t("Database", "A[(Database)]", "Database"),
      t("Arrow", "A --> B", "B"),
      t("Labelled arrow", "A -->|label| B", "label"),
      t("Dotted", "A -.-> B", "B"),
      t("Thick", "A ==> B", "B"),
      t("Line", "A --- B", "B"),
      t("Group", "subgraph Name\n    A --> B\nend", "Name")
    ] },
    { name: "Sequence pieces", head: "sequenceDiagram", items: [
      t("Call", "A->>B: message", "message"),
      t("Reply", "B-->>A: reply", "reply"),
      t("Note", "Note over A,B: text", "text"),
      t("Loop", "loop Every minute\n    A->>B: ping\nend", "Every minute"),
      t("If / else", "alt ok\n    B-->>A: 200\nelse error\n    B-->>A: 500\nend", "ok")
    ] },
    { name: "Class pieces", head: "classDiagram", items: [
      t("Inherits", "Parent <|-- Child", "Child"),
      t("Implements", "Interface <|.. Impl", "Impl"),
      t("Has (owns)", "Car *-- Engine", "Engine"),
      t("Has (shared)", "Team o-- Player", "Player"),
      t("Uses", "Client --> Service", "Service"),
      t("Field and method", "+Type field\n+method(arg) Return", "field")
    ] }
  ];
  var markdown = [
    { name: "Blocks", items: [
      t("Checklist", "- [ ] To do\n- [x] Done", "To do"),
      t("Key insight", "> **Key insight:** the idea that makes it work.", "the idea that makes it work."),
      t("Pitfall", "> **Pitfall:** what went wrong the first time.", "what went wrong the first time."),
      t("Slideshow", "```slides\n![What step 1 shows](/pictures/folder/step-1.png)\n![What step 2 shows](/pictures/folder/step-2.png)\nA slide of text only\n```", "What step 1 shows"),
      t("Picture", "![What it shows](/pictures/folder/name.png)", "What it shows"),
      t("Fold (click to open)", "<details>\n<summary>Show the answer</summary>\n\nHidden until opened.\n\n</details>", "Show the answer"),
      t("Divider", "---", null),
      t("Link", "[text](https://)", "text")
    ] },
    { name: "Tables", items: [
      t("Complexity table", "| Approach | Time | Space |\n|---|---|---|\n| Brute force | $O(n^2)$ | $O(1)$ |\n| Hash map | $O(n)$ | $O(n)$ |", "Brute force"),
      t("Java vs Python", "| | Java | Python |\n|---|---|---|\n| Map | `new HashMap<>()` | `{}` |\n| Sort | `Collections.sort(list)` | `list.sort()` |", "Map"),
      t("Pros and cons", "| Pros | Cons |\n|---|---|\n| Simple | Slow on big input |", "Simple")
    ] }
  ];
  var fenceAt = (above) => openFence(above);
  function insideMath(before, above) {
    const lines3 = String(above || "").split("\n"), inFence = fenceOfLine(lines3);
    const fence = openFence(above);
    if (fence !== null) return fence === "math";
    if (lines3.filter((l, i) => !inFence[i] && /^\s*\$\$\s*$/.test(l)).length % 2) return true;
    const line = String(before || "");
    if ((line.match(/`/g) || []).length % 2) return false;
    const bare = line.replace(/`[^`]*`/g, "").replace(/\\\$/g, "").replace(/\$\$/g, "");
    return (bare.match(/\$/g) || []).length % 2 === 1;
  }
  function tableText(rows, cols) {
    const line = (cells) => "| " + cells.join(" | ") + " |";
    const head = Array.from({ length: cols }, (_, i) => "Column " + (i + 1));
    return [line(head), "|" + head.map(() => "---").join("|") + "|", ...Array.from({ length: rows }, () => line(head.map(() => "")))].join("\n");
  }
  var RESERVED = /* @__PURE__ */ new Set(["end", "graph", "subgraph", "flowchart", "style", "class", "classdef", "click", "default", "linkstyle", "direction"]);
  function nodeId(text) {
    const id = String(text).replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "n";
    return (/^\d/.test(id) ? "n" + id : id) + (RESERVED.has(id.toLowerCase()) ? "_" : "");
  }
  var quote = (text) => '"' + String(text).replace(/"/g, "#quot;") + '"';
  var SHAPES = { box: ["[", "]"], round: ["(", ")"], circle: ["((", "))"], decision: ["{", "}"], database: ["[(", ")]"] };
  var ARROWS = { arrow: "-->", dotted: "-.->", thick: "==>", line: "---" };
  function edgeText({ from, to, label: label2, arrow, shape, known }) {
    if (!String(from || "").trim() || !String(to || "").trim()) return null;
    const [open2, close] = SHAPES[shape || "box"] || SHAPES.box;
    const has = (id) => new RegExp("(^|[^\\w])" + id + "(?![\\w])").test(String(known || "").replace(/"[^"]*"/g, '""'));
    const node = (t2) => {
      const id = nodeId(t2.trim());
      return has(id) ? id : id + open2 + quote(t2.trim()) + close;
    };
    const link = (ARROWS[arrow || "arrow"] || ARROWS.arrow) + (String(label2 || "").trim() ? "|" + quote(label2.trim()) + "|" : "");
    return node(from) + " " + link + " " + node(to);
  }
  function messageText({ from, to, text, reply }) {
    if (!String(from || "").trim() || !String(to || "").trim()) return null;
    return nodeId(from.trim()) + (reply ? "-->>" : "->>") + nodeId(to.trim()) + ": " + String(text || "").trim();
  }
  function pickAt(text, pick) {
    for (let i = text.indexOf(pick); i >= 0; i = text.indexOf(pick, i + 1)) {
      if (!/\\[A-Za-z]*$/.test(text.slice(0, i))) return i;
    }
    return -1;
  }
  var snippets = { groups: { math: math2, diagram, markdown }, insideMath, fenceAt, tableText, pickAt, edgeText, messageText };

  // src/browser/editor/markup.ts
  function markup(id, labels) {
    const L = (name, fallback) => esc(label(labels, name, fallback));
    return `
    <div class="note-bar">
      <h2 id="${id}-title" data-mdd="title">Note</h2>
      <a class="btn" data-mdd="link" target="_blank" rel="noopener">${L("openLink", "Open the source \u2197")}</a>
      <button type="button" class="btn note-meta" data-mdd="meta" title="Change the note's title and tags">\u{1F3F7} Title and tags</button>
      <code class="note-path" data-mdd="path"></code>
      <span class="note-status" data-mdd="status" role="status"></span>
      <span class="note-panes-switch" role="group" aria-label="Show">
        <button type="button" class="btn" data-pane-btn="write" title="Only the text you write">\u270E Write</button>
        <button type="button" class="btn" data-pane-btn="both" title="Writing and the rendered note side by side">\u25EB Side by side</button>
        <button type="button" class="btn" data-pane-btn="preview" title="Only the rendered note">\u{1F441} Preview</button>
      </span>
      <span data-mdd="bar-extra" hidden></span>
      <button type="button" class="btn note-delete" data-mdd="delete">Delete</button>
      <button type="button" class="btn" data-mdd="save" title="Save (Ctrl+S). It also saves itself 2 seconds after you stop typing.">Save</button>
      <button type="button" class="btn primary" data-mdd="close">Close</button>
    </div>
    <div class="note-tools" role="toolbar" aria-label="Format and insert">
      <span class="note-tool-group">
        <button type="button" class="btn" data-tool="bold" title="Bold"><strong>B</strong></button>
        <button type="button" class="btn" data-tool="italic" title="Italic"><em>I</em></button>
        <button type="button" class="btn" data-tool="h2" title="Heading">H2</button>
        <button type="button" class="btn" data-tool="h3" title="Subheading">H3</button>
      </span>
      <span class="note-tool-group">
        <button type="button" class="btn" data-tool="bullet" title="Bullet list">\u2022 List</button>
        <button type="button" class="btn" data-tool="number" title="Numbered list">1. List</button>
        <button type="button" class="btn" data-tool="check" title="Checklist">\u2611 To do</button>
        <button type="button" class="btn" data-tool="quote" title="Quote">\u275D Quote</button>
        <button type="button" class="btn" data-tool="link" title="Link">\u{1F517} Link</button>
      </span>
      <span class="note-tool-group">
        <select data-mdd="lang" aria-label="Language of the code block"></select>
        <button type="button" class="btn" data-tool="code" title="A code block in the language picked">{ } Code</button>
        <button type="button" class="btn" data-tool="inlinecode" title="Code inside a sentence: \`x\`">Inline code</button>
      </span>
      <span class="note-tool-group">
        <span class="note-table-wrap">
          <button type="button" class="btn" data-mdd="table-open" aria-expanded="false" aria-controls="${id}-table" title="Insert a table: pick its size">\u25A6 Table \u25BE</button>
          <div class="note-table-grid" id="${id}-table" data-mdd="table-grid" hidden>
            <div class="tg-cells" data-mdd="table-cells"></div>
            <p class="tg-size" data-mdd="table-size"></p>
            <div class="tg-exact">
              <label>Rows <input type="number" data-mdd="table-rows" min="1" max="50" value="2"></label>
              <label>Columns <input type="number" data-mdd="table-cols" min="1" max="12" value="3"></label>
              <button type="button" class="btn primary" data-mdd="table-insert">Insert</button>
            </div>
          </div>
        </span>
        <button type="button" class="btn" data-palette="math" aria-expanded="false" title="Formulas: pick one by how it looks">\u2211 Formula \u25BE</button>
        <button type="button" class="btn" data-palette="diagram" aria-expanded="false" title="Diagrams: start one, or add pieces to it">\u25C7 Diagram \u25BE</button>
        <button type="button" class="btn" data-mdd="picture" title="Add pictures from this device (or paste or drop them into the text). Several make a slideshow." hidden>\u{1F5BC} Picture</button>
        <button type="button" class="btn" data-mdd="slides" title="A slideshow: pictures one at a time, each with its caption. Inside a slideshow, edits that one." hidden>\u{1F39E} Slideshow</button>
        <button type="button" class="btn" data-mdd="sketch" title="Draw a sketch in Excalidraw, with icons for AWS, Kafka, Kubernetes, databases\u2026 (needs the internet)" hidden>\u270F Sketch</button>
        <button type="button" class="btn" data-palette="markdown" aria-expanded="false" title="More: key insight, pitfall, fold, ready-made tables">\uFF0B More \u25BE</button>
      </span>
    </div>
    <div class="note-palette" data-mdd="palette" hidden>
      <div class="pal-tabs">
        <button type="button" class="btn" data-palette="math" data-tab="math">\u2211 Formula</button>
        <button type="button" class="btn" data-palette="diagram" data-tab="diagram">\u25C7 Diagram</button>
        <button type="button" class="btn" data-palette="markdown" data-tab="markdown">\uFF0B More</button>
        <button type="button" class="btn pal-close" data-mdd="palette-close" aria-label="Close the palette">\u2715</button>
      </div>
      <div class="pal-body" data-mdd="palette-body"></div>
    </div>
    <div class="note-conflict" data-mdd="conflict" hidden>
      <p><strong>This note was changed outside the editor</strong> (in another editor, or another tab) since you opened it. Below is the file as it is now; your text is still in the editor.</p>
      <div class="note-conflict-acts">
        <button type="button" class="btn primary" data-act="mine">Keep mine (overwrite the file)</button>
        <button type="button" class="btn" data-act="theirs">Take the file's (drop mine)</button>
        <button type="button" class="btn" data-act="copy">Copy mine</button>
      </div>
      <div class="note-conflict-file note-view md"></div>
    </div>
    <div class="note-panes" data-mdd="panes">
      <div class="note-src" data-mdd="src"></div>
      <div class="note-preview note-view md" data-mdd="preview" aria-label="Preview"></div>
    </div>`;
  }

  // src/browser/editor/palette.ts
  function palette(h) {
    const { editor, $, store: store2 } = h;
    const cm = () => h.cm();
    const refresh = () => setTimeout(() => h.cm()?.refresh(), 0);
    const above = () => {
      const c = cm().getCursor("from");
      return { before: cm().getLine(c.line).slice(0, c.ch), lines: cm().getRange({ line: 0, ch: 0 }, { line: c.line, ch: 0 }) };
    };
    const fenceLine = (l) => /^\s*```/.test(cm().getLine(l));
    function insertItem(tab2, group, item) {
      if (!h.writable()) return;
      const { before, lines: lines3 } = above();
      if (tab2 === "math") {
        if (snippets.insideMath(before, lines3)) return h.place(item.tex, item.pick);
        if (item.block || store2.get("note-math-as", "inline") === "block") return h.place("$$\n" + item.tex + "\n$$", item.pick, true);
        return h.place("$" + item.tex + "$", item.pick);
      }
      if (tab2 !== "diagram" || item.whole) return h.place(item.text, item.pick, true);
      const piece = "    " + item.text.replace(/\n/g, "\n    ");
      const stayInside = () => {
        if (!item.pick) cm().setCursor({ line: cm().getCursor().line - 1, ch: Infinity });
      };
      if (openFence(lines3) !== "mermaid") {
        return h.place("```mermaid\n" + group.head + "\n" + piece + "\n```", item.pick, true);
      }
      const c = cm().getCursor("from"), line = cm().getLine(c.line);
      if (fenceLine(c.line)) {
        cm().setCursor({ line: c.line, ch: 0 });
        h.place(piece + "\n", item.pick);
        return stayInside();
      }
      if (line.trim()) {
        cm().setCursor({ line: c.line, ch: line.length });
        return h.place("\n" + piece, item.pick);
      }
      cm().setCursor({ line: c.line, ch: 0 });
      h.place(piece, item.pick);
    }
    function face(tab2, item) {
      const b = el("button", "pal-item");
      b.type = "button";
      if (tab2 === "math") {
        b.innerHTML = katex.renderToString(item.tex, { throwOnError: false, displayMode: false });
        b.title = item.tex + (item.block ? "  (a formula on its own line)" : "");
        if (item.block) b.classList.add("wide");
        return b;
      }
      b.title = item.text;
      if (item.whole) {
        b.classList.add("pal-diagram");
        const pic = el("div", "mermaid-diagram");
        pic.dataset.src = item.text.replace(/^```mermaid\n|\n```$/g, "");
        b.append(el("span", "pal-name", item.label), pic);
      } else {
        b.classList.add("pal-text");
        b.append(el("span", "pal-name", item.label), el("code", "", item.text.split("\n")[0]));
      }
      return b;
    }
    const field2 = (ph, width) => {
      const i = el("input", "pal-field");
      i.type = "text";
      i.placeholder = ph;
      i.style.width = width;
      return i;
    };
    function choice(opts2) {
      const sel = el("select", "pal-field");
      for (const [v, text] of opts2) sel.append(Object.assign(el("option", "", text), { value: v }));
      return sel;
    }
    function helperRow(title, parts, add) {
      const row = el("form", "pal-helper"), go = el("button", "btn primary", "Add");
      go.type = "submit";
      row.append(el("span", "pal-name", title), ...parts, go);
      row.addEventListener("submit", (e) => {
        e.preventDefault();
        add();
      });
      return row;
    }
    function diagramHere() {
      if (openFence(above().lines) !== "mermaid") return "";
      let a = cm().getCursor().line, b = a;
      while (a > 0 && !fenceLine(a)) a--;
      while (b < cm().lineCount() - 1 && !fenceLine(b)) b++;
      return cm().getRange({ line: a, ch: 0 }, { line: b, ch: 0 });
    }
    function connectForm() {
      const from = field2("From, e.g. Start", "9rem"), to = field2("To, e.g. Check input", "9rem"), lbl = field2("label (optional)", "8rem");
      const arrow = choice([["arrow", "\u2192 arrow"], ["dotted", "\u21E2 dotted"], ["thick", "\u21D2 thick"], ["line", "\u2014 line"]]);
      const shape = choice([["box", "\u25AD box"], ["round", "\u25A2 rounded"], ["circle", "\u25EF circle"], ["decision", "\u25C7 decision"], ["database", "\u26C1 database"]]);
      return helperRow("Connect", [from, arrow, lbl, to, el("span", "pal-hint-inline", "new boxes as"), shape], () => {
        const text = snippets.edgeText({ from: from.value, to: to.value, label: lbl.value, arrow: arrow.value, shape: shape.value, known: diagramHere() });
        if (!text) return (from.value.trim() ? to : from).focus();
        insertItem("diagram", { head: "flowchart TD" }, { text });
        from.value = to.value;
        to.value = "";
        lbl.value = "";
        to.focus();
      });
    }
    function messageForm() {
      const from = field2("From, e.g. Client", "8rem"), to = field2("To, e.g. Server", "8rem"), text = field2("message, e.g. GET /users", "12rem");
      const kind = choice([["call", "\u2192 calls"], ["reply", "\u21E0 replies to"]]);
      return helperRow("Message", [from, kind, to, text], () => {
        const line = snippets.messageText({ from: from.value, to: to.value, text: text.value, reply: kind.value === "reply" });
        if (!line) return (from.value.trim() ? to : from).focus();
        insertItem("diagram", { head: "sequenceDiagram" }, { text: line });
        [from.value, to.value] = [to.value, from.value];
        text.value = "";
        text.focus();
      });
    }
    const pal = $("palette"), body2 = $("palette-body");
    let tab = null;
    function close() {
      pal.hidden = true;
      tab = null;
      for (const t2 of editor.querySelectorAll("[data-palette]")) t2.setAttribute("aria-expanded", "false");
      refresh();
    }
    function show2(next) {
      if (tab === next && !pal.hidden) return close();
      tab = next;
      pal.hidden = false;
      grid.hidden = true;
      for (const t2 of editor.querySelectorAll("[data-palette]")) t2.setAttribute("aria-expanded", String(t2.dataset.palette === next && t2.matches(".note-tools *")));
      for (const t2 of pal.querySelectorAll("[data-tab]")) t2.setAttribute("aria-pressed", String(t2.dataset.tab === next));
      body2.replaceChildren();
      if (next === "math") {
        const as2 = el("div", "pal-as");
        as2.append(el("span", "", "Put a formula"));
        for (const [v, text] of [["inline", "in the sentence  $\u2026$"], ["block", "on its own line  $$\u2026$$"]]) {
          const lab = el("label"), r = el("input");
          r.type = "radio";
          r.name = h.id + "-pal-as";
          r.value = v;
          r.checked = store2.get("note-math-as", "inline") === v;
          r.addEventListener("change", () => store2.set("note-math-as", v));
          lab.append(r, " " + text);
          as2.append(lab);
        }
        as2.append(el("span", "pal-hint", "Inside a formula already? The symbol goes in as is. Hover a button to see what it types."));
        body2.append(as2);
      } else if (next === "diagram") {
        body2.append(
          el("p", "pal-hint", "Start a diagram, or just connect two things below: it starts one for you, or adds to the one the cursor is in. The preview redraws as you type."),
          connectForm(),
          messageForm()
        );
      }
      for (const g of snippets.groups[next]) {
        const sec = el("section", "pal-group"), items = el("div", "pal-grid");
        sec.append(el("h4", "", g.name), items);
        for (const item of g.items) {
          const b = face(next, item);
          b.addEventListener("click", () => insertItem(next, g, item));
          items.append(b);
        }
        body2.append(sec);
      }
      if (next === "diagram") draw2(body2);
      refresh();
    }
    for (const b of editor.querySelectorAll("[data-palette]")) b.addEventListener("click", () => show2(b.dataset.palette));
    $("palette-close").addEventListener("click", close);
    const grid = $("table-grid"), cells = $("table-cells"), size = $("table-size"), opener = $("table-open");
    const rows = $("table-rows"), cols = $("table-cols");
    let pickR = 2, pickC = 3;
    function mark(r, c) {
      pickR = r;
      pickC = c;
      for (const cell of cells.children) cell.classList.toggle("on", +cell.dataset.r <= r && +cell.dataset.c <= c);
      size.textContent = r + " row" + (r > 1 ? "s" : "") + " \xD7 " + c + " column" + (c > 1 ? "s" : "") + " (plus the header row)";
      rows.value = String(r);
      cols.value = String(c);
    }
    function insertTable(r, c) {
      grid.hidden = true;
      opener.setAttribute("aria-expanded", "false");
      if (h.writable()) h.place(snippets.tableText(Math.max(1, Math.min(50, r | 0)), Math.max(1, Math.min(12, c | 0))), "Column 1", true);
    }
    for (let r = 1; r <= 8; r++) for (let c = 1; c <= 8; c++) {
      const cell = el("button", "tg-cell");
      cell.type = "button";
      cell.dataset.r = String(r);
      cell.dataset.c = String(c);
      cell.setAttribute("aria-label", r + " by " + c);
      cell.addEventListener("mouseenter", () => mark(r, c));
      cell.addEventListener("focus", () => mark(r, c));
      cell.addEventListener("click", () => insertTable(r, c));
      cells.append(cell);
    }
    opener.addEventListener("click", () => {
      grid.hidden = !grid.hidden;
      opener.setAttribute("aria-expanded", String(!grid.hidden));
      if (!grid.hidden) mark(pickR, pickC);
    });
    $("table-insert").addEventListener("click", () => insertTable(+rows.value, +cols.value));
    editor.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (!grid.hidden) {
        grid.hidden = true;
        opener.setAttribute("aria-expanded", "false");
        opener.focus();
      } else if (!pal.hidden) close();
      else return;
      e.preventDefault();
      e.stopPropagation();
    });
  }

  // src/browser/editor/index.ts
  var FENCES = [
    ["python", "Python"],
    ["java", "Java"],
    ["kotlin", "Kotlin"],
    ["typescript", "TypeScript"],
    ["javascript", "JavaScript (Node.js)"],
    ["sql", "SQL"],
    ["bash", "Shell"],
    ["mermaid", "Mermaid"]
  ];
  var DRAFT = "note-draft/";
  var instances = 0;
  function createEditor(options) {
    const o = { header: true, fences: FENCES, labels: {}, showLink: (url) => /^https?:/.test(url || ""), ...options };
    const storage = o.storage, store2 = o.store || store("markdrawdown/"), labels = o.labels;
    const id = "mdd" + ++instances;
    const listeners2 = {};
    const emit = (name, arg) => {
      for (const f of listeners2[name] || []) {
        try {
          f(arg);
        } catch (e) {
          console.error(e);
        }
      }
    };
    const editor = el("dialog", "note-editor markdrawdown");
    editor.setAttribute("aria-labelledby", id + "-title");
    editor.dataset.pane = "write";
    editor.innerHTML = markup(id, labels);
    (o.mount || document.body).append(editor);
    const $ = (name) => editor.querySelector('[data-mdd="' + name + '"]');
    const srcBox = $("src"), preview = $("preview"), statusEl = $("status"), conflictEl = $("conflict"), delBtn = $("delete");
    let cm = null, cur = null, inflight = null;
    let autoTimer = 0, previewTimer = 0, delArmed = 0, resolve = null;
    let pageAt = null;
    const draftOf = (path) => store2.json(DRAFT + path, null);
    const dropDraft = (path, text) => {
      const d = draftOf(path);
      if (d && (text == null || d.text === text)) store2.remove(DRAFT + path);
    };
    const keepDraft = (target, text) => store2.setJson(DRAFT + target.path, { text, mtime: target.mtime, at: (/* @__PURE__ */ new Date()).toISOString() });
    const fileText = (t2, text) => o.header ? header(t2.path, t2.title || "", t2.source ?? t2.url ?? "") + "\n" + text : text;
    const status2 = (text, kind) => setStatus(statusEl, text, kind);
    const ready = () => !!(cur && cm && !cm.getOption("readOnly"));
    const unwritten = (t2, text) => t2.isNew && (!text.trim() || text === t2.template);
    function makeEditor() {
      const c = cm = CodeMirror(srcBox, {
        mode: { name: "gfm", highlightFormatting: true, fencedCodeBlockHighlighting: true },
        lineNumbers: true,
        lineWrapping: true,
        indentUnit: 4,
        tabSize: 4,
        indentWithTabs: false,
        viewportMargin: 50,
        extraKeys: {
          Tab: (e) => e.somethingSelected() ? e.indentSelection("add") : e.replaceSelection(" ".repeat(e.getOption("indentUnit") || 4), "end"),
          "Shift-Tab": (e) => e.indentSelection("subtract"),
          Enter: "newlineAndIndentContinueMarkdownList",
          "Ctrl-S": () => {
            save2();
          },
          "Cmd-S": () => {
            save2();
          }
        },
        ...{ matchBrackets: true, autoCloseBrackets: true }
      });
      c.on("scrollCursorIntoView", (_e, ev) => ev.preventDefault());
      emit("codemirror", c);
      c.on("changes", () => {
        clearTimeout(previewTimer);
        previewTimer = window.setTimeout(renderPreview, 250);
        if (!cur) return;
        const text = c.getValue();
        clearTimeout(autoTimer);
        if (text === cur.saved && !cur.metaDirty) return dropDraft(cur.path);
        status2(cur.isNew ? "Not saved yet" : "Unsaved changes", "dirty");
        keepDraft(cur, text);
        autoTimer = window.setTimeout(() => save2(true), 2e3);
      });
    }
    async function renderPreview() {
      const text = cm.getValue();
      if (storage.files?.prefetch) await storage.files.prefetch(text).catch(() => {
      });
      if (text !== cm.getValue()) return;
      const top = preview.scrollTop;
      show(preview, text);
      preview.scrollTop = top;
    }
    const dirtyNow = () => !!(cur && cm && (cm.getValue() !== cur.saved || cur.metaDirty));
    async function settle() {
      while (inflight) {
        try {
          await inflight;
        } catch {
        }
      }
    }
    async function open2(note) {
      if (!note || !note.path) return;
      const key = note.key ?? note.path;
      if (cur && editor.open && cur.key === key) return;
      if (cur && editor.open && !await leave()) return;
      if (!cm) makeEditor();
      const c = cm;
      cur = null;
      c.setOption("readOnly", true);
      c.setValue("");
      $("title").textContent = note.title || note.path;
      const link = $("link");
      link.hidden = !o.showLink(note.url);
      link.href = note.url || "#";
      if (labels.linkTitle) link.title = label(labels, "linkTitle", "", note);
      $("path").textContent = label(labels, "pathPrefix", "") + note.path;
      conflictEl.hidden = true;
      disarmDelete();
      delBtn.hidden = true;
      if (!editor.open) {
        pageAt = { x: scrollX, y: scrollY };
        editor.showModal();
      }
      status2("Opening\u2026");
      let got = null;
      try {
        got = await storage.read(note.path);
      } catch (e) {
        return status2(message(e) + ". Close and try again.", "error");
      }
      const next = { ...note, key, mtime: "0", saved: "", isNew: true, template: "" };
      if (got) {
        next.mtime = got.version;
        next.isNew = false;
        next.saved = body(got.text);
      } else next.saved = next.template = note.template ?? "# " + clean(note.title || "") + "\n\n";
      c.setValue(next.saved);
      cur = next;
      c.setOption("readOnly", false);
      c.clearHistory();
      delBtn.hidden = cur.isNew;
      const draft = draftOf(note.path);
      if (draft && draft.text !== cur.saved) {
        cur.mtime = draft.mtime;
        c.setValue(draft.text);
        status2("Brought back what you had not saved (" + new Date(draft.at).toLocaleString() + "). Saving it now.", "dirty");
      } else {
        if (draft) dropDraft(note.path);
        status2(got ? "Saved" : "A new note. It is saved as " + label(labels, "pathPrefix", "") + note.path + " once you write in it.", got ? "ok" : "");
      }
      setTimeout(() => {
        c.refresh();
        c.focus();
        c.setCursor(c.lineCount(), 0);
      }, 0);
      renderPreview();
      setPane(store2.get("note-view", "both"));
      o.onOpen?.(note);
      emit("open", note);
      editor.dispatchEvent(new CustomEvent("note-opened"));
    }
    async function save2(auto = false) {
      await settle();
      if (!cur) return true;
      clearTimeout(autoTimer);
      const text = cm.getValue();
      if (text === cur.saved && !cur.metaDirty) {
        if (!auto) status2(cur.isNew ? "Nothing written yet" : "Saved", cur.isNew ? "" : "ok");
        return true;
      }
      if (unwritten(cur, text)) {
        status2("Nothing written yet");
        return true;
      }
      return put(text, cur.mtime);
    }
    async function put(text, mtime) {
      await settle();
      if (!cur) return false;
      inflight = doPut(cur, text, mtime);
      try {
        return await inflight;
      } finally {
        inflight = null;
      }
    }
    function saved(target, text, version2) {
      target.mtime = version2;
      target.saved = text;
      target.isNew = false;
      target.metaDirty = false;
      dropDraft(target.path, text);
      const info = { path: target.path, title: target.title, url: target.url, version: version2 };
      o.onSaved?.(info);
      emit("save", info);
    }
    async function doPut(target, text, mtime) {
      const mine = () => cur === target;
      if (mine()) status2("Saving\u2026");
      try {
        const r = await storage.write(target.path, fileText(target, text), mtime);
        saved(target, text, r.version);
        if (mine()) {
          delBtn.hidden = false;
          const same = cm.getValue() === text;
          status2(same ? "Saved " + (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Unsaved changes", same ? "ok" : "dirty");
        }
        return true;
      } catch (e) {
        if (e?.conflict) {
          if (mine()) conflict(e.text, e.version);
          return false;
        }
        if (mine()) status2("Not saved: " + message(e) + ". Your text is kept in this browser.", "error");
        return false;
      }
    }
    function conflict(theirs, theirMtime) {
      clearTimeout(autoTimer);
      status2("The file changed since you opened it. Nothing was written.", "error");
      conflictEl.hidden = false;
      show(conflictEl.querySelector(".note-conflict-file"), theirs);
      resolve = { key: cur.key, theirs, theirMtime };
    }
    const resolving = () => cur && resolve && resolve.key === cur.key ? resolve : null;
    const act = (name, fn) => conflictEl.querySelector("[data-act=" + name + "]").addEventListener("click", fn);
    act("mine", async () => {
      const r = resolving();
      if (r && await put(cm.getValue(), r.theirMtime)) conflictEl.hidden = true;
    });
    act("theirs", () => {
      const r = resolving();
      if (!r || !cur) return;
      cur.mtime = r.theirMtime;
      cur.isNew = false;
      cur.saved = body(r.theirs);
      cm.setValue(cur.saved);
      dropDraft(cur.path);
      conflictEl.hidden = true;
      status2("Showing the file as it is now", "ok");
    });
    act("copy", async (e) => {
      const b = e.target;
      try {
        await navigator.clipboard.writeText(cm.getValue());
        b.textContent = "Copied";
      } catch {
        b.textContent = "Copy failed";
      }
      setTimeout(() => {
        b.textContent = "Copy mine";
      }, 2e3);
    });
    function disarmDelete() {
      clearTimeout(delArmed);
      delArmed = 0;
      delBtn.textContent = "Delete";
      delBtn.classList.remove("armed");
    }
    delBtn.addEventListener("click", async () => {
      if (!cur || cur.isNew) return;
      if (!delArmed) {
        delArmed = window.setTimeout(disarmDelete, 4e3);
        delBtn.textContent = "Delete the file? Click again";
        delBtn.classList.add("armed");
        return;
      }
      disarmDelete();
      clearTimeout(autoTimer);
      await settle();
      if (!cur) return;
      const target = cur;
      try {
        await storage.remove(target.path, target.mtime);
      } catch (e) {
        if (e?.conflict) {
          if (cur === target) conflict(e.text, e.version);
          return;
        }
        return status2("Not deleted: " + message(e), "error");
      }
      dropDraft(target.path);
      if (cur === target) {
        cur.saved = cm.getValue();
        cur.metaDirty = false;
      }
      o.onDeleted?.({ path: target.path });
      emit("delete", { path: target.path });
      close(true);
    });
    async function leave() {
      if (!dirtyNow()) {
        await settle();
        return true;
      }
      return save2();
    }
    async function close(force = false) {
      if (!force && !await leave()) return;
      clearTimeout(autoTimer);
      editor.close();
    }
    function flush() {
      if (!dirtyNow()) return;
      const target = cur, text = cm.getValue();
      if (unwritten(target, text)) return;
      keepDraft(target, text);
      try {
        (storage.writeLater || storage.write)(target.path, fileText(target, text), target.mtime).then((r) => saved(target, text, r.version), () => {
        });
      } catch {
      }
    }
    onEscape(editor, () => close());
    editor.addEventListener("close", (e) => {
      if (e.target !== editor) return;
      clearTimeout(autoTimer);
      flush();
      cur = null;
      o.onClose?.();
      emit("close");
      if (pageAt) {
        const at = pageAt;
        pageAt = null;
        scrollTo(at.x, at.y);
        requestAnimationFrame(() => scrollTo(at.x, at.y));
      }
    });
    addEventListener("pagehide", flush);
    $("close").addEventListener("click", () => close());
    $("save").addEventListener("click", () => save2());
    function setPane(which) {
      store2.set("note-view", which);
      editor.dataset.pane = which;
      for (const b of editor.querySelectorAll("[data-pane-btn]")) b.setAttribute("aria-pressed", String(b.dataset.paneBtn === which));
      if (which === "write" && cm) setTimeout(() => cm.refresh(), 0);
    }
    for (const b of editor.querySelectorAll("[data-pane-btn]")) b.addEventListener("click", () => setPane(b.dataset.paneBtn));
    function wrap(before, after, placeholder2) {
      const c = cm, sel = c.getSelection() || placeholder2;
      c.replaceSelection(before + sel + after);
      if (!c.getSelection() && placeholder2) {
        const at = c.getCursor();
        c.setSelection({ line: at.line, ch: at.ch - after.length - sel.length }, { line: at.line, ch: at.ch - after.length });
      }
      c.focus();
    }
    function place(text, pick, asBlock) {
      const c = cm;
      const fenced = !!asBlock && /^(```|~~~|\$\$)/.test(text);
      if (asBlock && c.somethingSelected() && !text.includes(c.getSelection())) c.setCursor(c.getCursor("to"));
      if (fenced && !c.somethingSelected()) {
        let line = c.getCursor().line;
        const around = fences(c.getValue().split("\n")).find((f) => line >= f.from && line <= f.to);
        if (around) line = around.to;
        else while (c.getLine(line).trim() && line < c.lastLine() && c.getLine(line + 1).trim() && !/^(```|~~~)/.test(c.getLine(line + 1))) line++;
        c.setCursor({ line, ch: c.getLine(line).length });
      }
      if (asBlock && !c.somethingSelected()) {
        let line = c.getCursor().line;
        if (/^\s*\|/.test(c.getLine(line))) while (line < c.lastLine() && /^\s*\|/.test(c.getLine(line + 1))) line++;
        c.setCursor({ line, ch: c.getLine(line).length });
      }
      const from = c.getCursor("from"), to = c.getCursor("to");
      let pre = "", post = "";
      if (asBlock) {
        const before = c.getLine(from.line).slice(0, from.ch), after = c.getLine(to.line).slice(to.ch);
        pre = before.trim() ? "\n\n" : from.line > 0 && c.getLine(from.line - 1).trim() ? "\n" : "";
        post = after.trim() ? "\n\n" : "\n";
      }
      const start = c.indexFromPos(from) + pre.length;
      c.replaceSelection(pre + text + post);
      if (fenced) {
        const end = c.posFromIndex(start + text.length).line, next = end + 1;
        if (next > c.lastLine() || c.getLine(next).trim()) c.replaceRange("\n", { line: end, ch: c.getLine(end).length });
        c.setCursor({ line: next, ch: 0 });
        c.focus();
        return;
      }
      const i = pick ? snippets.pickAt(text, pick) : -1;
      if (i >= 0) c.setSelection(c.posFromIndex(start + i), c.posFromIndex(start + i + pick.length));
      else c.setCursor(c.posFromIndex(start + text.length));
      c.focus();
    }
    function prefixLines(make) {
      const c = cm, from = c.getCursor("from").line, to = c.getCursor("to").line;
      c.operation(() => {
        for (let l = from, n = 1; l <= to; l++, n++) c.replaceRange(make(n), { line: l, ch: 0 });
      });
      c.focus();
    }
    const langSel = $("lang");
    for (const [v, text] of o.fences) langSel.append(Object.assign(el("option", "", text), { value: v }));
    langSel.value = store2.get("note-lang", o.fences[0][0]);
    langSel.addEventListener("change", () => store2.set("note-lang", langSel.value));
    const TOOLS = {
      code: () => {
        const sel = cm.getSelection();
        place("```" + langSel.value + "\n" + (sel ? sel.replace(/\n?$/, "\n") : "\n") + "```", null, true);
        if (!sel) cm.setCursor({ line: cm.getCursor().line - 1, ch: 0 });
      },
      inlinecode: () => wrap("`", "`", "code"),
      h2: () => prefixLines(() => "## "),
      h3: () => prefixLines(() => "### "),
      bullet: () => prefixLines(() => "- "),
      number: () => prefixLines((n) => n + ". "),
      check: () => prefixLines(() => "- [ ] "),
      bold: () => wrap("**", "**", "bold"),
      italic: () => wrap("*", "*", "italic"),
      link: () => wrap("[", "](https://)", "text"),
      quote: () => prefixLines(() => "> ")
    };
    for (const b of editor.querySelectorAll("[data-tool]")) b.addEventListener("click", () => {
      if (ready()) TOOLS[b.dataset.tool]();
    });
    palette({ editor, id, store: store2, $, cm: () => cm, writable: ready, place });
    const metaOf = () => ({ title: cur?.title || titleOf(cm?.getValue() || "", cur?.path), tags: parse(cm?.getValue() || "").tags });
    function setMeta(meta) {
      if (!ready()) return false;
      const c = cm, t2 = cur;
      if (meta.title != null && clean(meta.title) && clean(meta.title) !== t2.title) {
        t2.title = clean(meta.title);
        t2.metaDirty = true;
        $("title").textContent = t2.title;
      }
      if (meta.tags) {
        const line = tagsLine(meta.tags), had = /^<!-- tags:/.test(c.getLine(0));
        if (had && line !== c.getLine(0)) c.replaceRange(line, { line: 0, ch: 0 }, line ? { line: 0, ch: c.getLine(0).length } : { line: 1, ch: 0 });
        else if (!had && line) c.replaceRange(line + "\n", { line: 0, ch: 0 });
      }
      if (t2.metaDirty) {
        status2("Unsaved changes", "dirty");
        clearTimeout(autoTimer);
        autoTimer = window.setTimeout(() => save2(true), 300);
      }
      return true;
    }
    $("meta").addEventListener("click", async () => {
      if (!ready()) return;
      const m2 = await metaDialog(metaOf(), o.tags ? o.tags() : []);
      if (m2) setMeta(m2);
    });
    const api3 = {
      element: editor,
      storage,
      store: store2,
      open: open2,
      close: () => close(),
      save: () => save2(),
      on(name, fn) {
        (listeners2[name] || (listeners2[name] = [])).push(fn);
        return () => {
          listeners2[name] = listeners2[name].filter((f) => f !== fn);
        };
      },
      isOpen: () => editor.open,
      /** The open note: what it is, and its text as it is in the editor. */
      current: () => cur && cm && editor.open ? { key: cur.key, path: cur.path, title: cur.title, url: cur.source ?? cur.url } : null,
      text: () => cm ? cm.getValue() : "",
      /** The note's title and tags as they are in the editor; setMeta changes them like typing does. */
      meta: () => ready() ? metaOf() : null,
      setMeta,
      /** The file was seen at `version` elsewhere (the host's list): the editor warns when that is not its own. */
      noticeVersion(path, version2) {
        if (cur && editor.open && cur.path === path && cur.mtime !== "0" && String(version2) !== String(cur.mtime) && !inflight) {
          status2("The file changed since it was opened. Saving will ask what to keep.", "warn");
        }
      },
      // Putting text in goes through CodeMirror like typing does, so Ctrl+Z takes it back and autosave writes it.
      replace(text) {
        if (!ready()) return false;
        const c = cm, last2 = c.lastLine();
        c.replaceRange(text, { line: 0, ch: 0 }, { line: last2, ch: c.getLine(last2).length });
        c.focus();
        return true;
      },
      insert(text) {
        if (!ready()) return false;
        cm.replaceSelection(text);
        cm.focus();
        return true;
      },
      /** A block (a ```sketch fence) on lines of its own after the cursor's line. */
      insertBlock(text) {
        if (!ready()) return false;
        place(text, null, true);
        return true;
      },
      /** The text inside the first ```<lang> fence whose text is `body`, replaced by `next`. */
      replaceFence(lang, body2, next) {
        if (!ready()) return false;
        const c = cm, f = fences(c.getValue().split("\n")).find((x) => x.lang === lang && x.body.trim() === String(body2).trim());
        if (!f) return false;
        if (f.close > f.from + 1) c.replaceRange(next, { line: f.from + 1, ch: 0 }, { line: f.close - 1, ch: c.getLine(f.close - 1).length });
        else c.replaceRange(next + "\n", { line: f.close, ch: 0 });
        return true;
      },
      /** The fenced block the cursor is in: { lang, from, to (its fence lines), body }, or null. */
      fenceHere() {
        if (!ready()) return null;
        const at = cm.getCursor().line, f = fences(cm.getValue().split("\n")).find((x) => at >= x.from && at <= x.to);
        return f ? { lang: f.lang, from: f.from, to: f.to, body: f.body } : null;
      },
      /** Lines `from` to `to` (both included) replaced by `text`, as one edit. */
      replaceLines(from, to, text) {
        if (!ready()) return false;
        cm.replaceRange(text, { line: from, ch: 0 }, { line: to, ch: cm.getLine(to).length });
        cm.focus();
        return true;
      },
      /** Text at the cursor, the way the toolbar puts it: `asBlock` on lines of its own; `pick` selected to type over. */
      place(text, pick, asBlock) {
        if (!ready()) return false;
        place(text, pick, asBlock);
        return true;
      },
      status: status2,
      /** For add-ons: a button in the bar (before Delete), and the panes, to put a panel beside them. */
      addBarButton(b) {
        $("bar-extra").before(b);
        return b;
      },
      panes: $("panes"),
      preview
    };
    const files = storage.files;
    if (files && files.served && o.pictures !== false) pictures.attach(api3, { picture: $("picture"), slides: $("slides") });
    if (files && files.served && o.sketch !== false) {
      sketch.attach(api3);
      const b = $("sketch");
      b.hidden = false;
      b.addEventListener("click", () => sketch.edit(api3, { insert: true }));
    }
    return api3;
  }

  // src/browser/app/library.ts
  var HAS = { mermaid: ["\u25C7", "Diagram or chart"], sketch: ["\u270F", "Sketch"], math: ["\u2211", "Math"], slides: ["\u{1F39E}", "Slideshow"], pictures: ["\u{1F5BC}", "Pictures"] };
  var when = (iso) => {
    const d = new Date(iso), s = (Date.now() - +d) / 1e3;
    if (s < 60) return "just now";
    if (s < 3600) return Math.floor(s / 60) + " min ago";
    if (s < 86400) return Math.floor(s / 3600) + " h ago";
    if (s < 7 * 86400) return Math.floor(s / 86400) + " d ago";
    return d.toLocaleDateString(void 0, { year: "numeric", month: "short", day: "numeric" });
  };
  var slug2 = (t2) => slug(clean(t2), { unicode: true, max: 70 }) || "note";
  var plural = (n, one) => n + " " + one + (n === 1 ? "" : "s");
  var hook = (e, name) => {
    e.dataset.a = name;
    return e;
  };
  function library(root3, storage, _options = {}) {
    const state2 = { q: "", group: "", tag: "", view: "all", sort: "", current: null, result: null, dirty: false, tags: [] };
    const can = {
      write: !storage.readOnlyFile && !storage.readOnly,
      move: typeof storage.move === "function",
      pins: !!storage.pins,
      drafts: typeof storage.drafts === "function"
    };
    const where = storage.kind === "server" ? "" : storage.label || "";
    root3.innerHTML = `
    <div class="mdd-app" data-kind="${storage.kind}">
      <header class="mdd-top">
        <button type="button" class="mdd-menu-btn mdd-only-narrow" data-a="side" aria-label="Groups and tags">\u2630</button>
        <a class="mdd-brand" href="#" data-a="home">${LOGO}<span>MarkDrawDown</span></a>
        ${storage.sync ? '<a class="mdd-where" href="' + esc(storage.sync.url) + '" target="_blank" rel="noopener" title="Open the repository on GitHub">\u{1F419} ' + esc(where) + "</a>" : where ? '<span class="mdd-where" title="Where these notes are">' + esc(where) + "</span>" : ""}
        <label class="mdd-search"><span aria-hidden="true">\u2315</span><input type="search" data-a="q" placeholder="Search notes   Ctrl+K" aria-label="Search notes" autocomplete="off"></label>
        <span class="mdd-top-acts">
          <button type="button" class="btn mdd-download" data-a="download" hidden title="Your edits are only in this page until you download the file again">\u2B07 Download with your edits</button>
          ${storage.sync ? `<button type="button" class="btn" data-a="pull" title="Bring in commits made elsewhere">\u21E3 Pull</button>
          <button type="button" class="btn" data-a="commit" title="Commit your changes to GitHub">\u21E1 Commit <span class="mdd-badge" data-changes hidden></span></button>` : ""}
          <button type="button" class="btn primary" data-a="new">\uFF0B New note</button>
          <span data-theme></span>
          <span class="mdd-more">
            <button type="button" class="btn" data-a="more" aria-haspopup="true" aria-expanded="false" title="More">\u22EF</button>
            <div class="mdd-pop" data-pop hidden>
              <button type="button" data-a="export">\u2B07 Export\u2026</button>
              <button type="button" data-a="import">\u2B06 Import notes</button>
              <button type="button" data-a="switch" ${storage.kind === "folder" || storage.kind === "browser" || storage.kind === "github" ? "" : "hidden"}>\u21C4 Use other notes</button>
              <a href="${REPO_URL}#readme" target="_blank" rel="noopener">? Help and the note format</a>
            </div>
          </span>
        </span>
      </header>
      <aside class="mdd-side">
        <nav class="mdd-views">
          <button type="button" data-view="all">All notes <span data-count="all"></span></button>
          <button type="button" data-view="pinned">\u{1F4CC} Pinned <span data-count="pinned"></span></button>
          <button type="button" data-view="drafts" hidden>\u2728 Drafts waiting <span data-count="drafts"></span></button>
        </nav>
        <h3>Groups</h3>
        <ul class="mdd-tree" data-tree></ul>
        <h3 data-tags-title>Tags</h3>
        <div class="mdd-tags" data-tags></div>
      </aside>
      <section class="mdd-list">
        <div class="mdd-list-head">
          <span data-list-title>All notes</span>
          <select data-a="sort" aria-label="Sort">
            <option value="">Recently updated</option><option value="title">Title</option><option value="manual">Group order</option><option value="relevance">Best match</option>
          </select>
        </div>
        <ul class="mdd-notes" data-notes></ul>
      </section>
      <main class="mdd-reader">
        <div class="mdd-empty" data-empty>
          ${LOGO}
          <h2>Pick a note, or write a new one</h2>
          <p>Notes are Markdown files with code, math, Mermaid diagrams and charts, slideshows and sketches.
            <kbd>Ctrl</kbd>+<kbd>K</kbd> searches everything, diagram labels included.</p>
          ${storage.kind === "bundle" ? "" : '<figure class="mdd-demo" data-demo><figcaption>What a note can hold: writing, sketches, diagrams and formulas.</figcaption></figure>'}
        </div>
        <article class="mdd-note" data-note hidden>
          <div class="mdd-note-bar">
            <button type="button" class="btn mdd-only-narrow" data-a="back">\u2039 Notes</button>
            <div class="mdd-note-where"><span data-crumbs></span><span class="mdd-note-meta" data-meta></span></div>
            <span class="mdd-note-acts">
              <button type="button" class="btn" data-a="pin" title="Pin to the top">\u{1F4CC}</button>
              <button type="button" class="btn" data-a="export-note" title="Export this note, its group or all notes">\u2B07</button>
              <button type="button" class="btn" data-a="move" title="Move or rename the file">Move</button>
              <button type="button" class="btn primary" data-a="edit">\u270E Edit</button>
            </span>
          </div>
          <div class="mdd-note-head"><span class="mdd-note-title" data-title></span><button type="button" class="mdd-title-edit" data-a="meta" title="Change the title and tags">\u270E</button></div>
          <div class="mdd-drafts" data-drafts hidden></div>
          <div class="mdd-note-tags" data-note-tags></div>
          <div class="note-view md mdd-note-body" data-body></div>
        </article>
      </main>
    </div>`;
    const $ = (sel) => root3.querySelector(sel);
    const A = (name) => root3.querySelector('[data-a="' + name + '"]');
    let countChanges = () => {
    };
    const app2 = $(".mdd-app");
    $("[data-theme]").replaceWith(themeSwitch());
    const store2 = store("markdrawdown/" + (storage.kind === "server" ? location.host : storage.kind + ":" + (storage.label || "")) + "/");
    const changed2 = () => {
      if (storage.kind === "bundle") markDirty();
    };
    const ed = createEditor({
      storage,
      store: store2,
      labels: { openLink: "Open the link \u2197" },
      tags: () => state2.tags.map((t2) => t2.tag),
      onSaved: () => {
        refreshList();
        changed2();
      },
      onDeleted: ({ path }) => {
        if (state2.current === path) closeNote();
        refreshList();
        changed2();
      },
      onClose: () => {
        if (state2.current) openNote(state2.current, { keep: true });
      }
    });
    if (storage.kind === "server") chat.attach(ed, { assistant: httpAssistant(new URL("ask", location.href).pathname), store: store2 });
    function applyCan() {
      app2.classList.toggle("mdd-read-only", !can.write);
      for (const name of ["new", "edit", "import", "meta"]) A(name).hidden = !can.write;
      if (!can.write) A("move").hidden = true;
    }
    applyCan();
    async function refreshList() {
      if (storage.sync) setTimeout(() => countChanges(), 0);
      const query = { q: state2.q, group: state2.group, tag: state2.tag, sort: state2.sort };
      let r;
      try {
        r = await storage.list(query);
      } catch (e) {
        $("[data-notes]").innerHTML = '<li class="mdd-msg">Could not load the notes: ' + esc(message(e)) + "</li>";
        return;
      }
      if (r.readOnly && can.write) {
        can.write = false;
        applyCan();
      }
      let notes = r.notes;
      const drafts = can.drafts && storage.allDrafts ? await storage.allDrafts().catch(() => []) : [];
      const draftPaths = [...new Set(drafts.map((d) => d.path))];
      if (state2.view === "pinned") notes = notes.filter((n) => n.pinned);
      if (state2.view === "drafts") {
        const known = new Set(notes.map((n) => n.path));
        notes = notes.filter((n) => draftPaths.includes(n.path)).concat(draftPaths.filter((p) => !known.has(p)).map((p) => ({ path: p, title: stem(fileName(p)), tags: [], has: [], url: "", version: "0", size: 0, updated: (/* @__PURE__ */ new Date()).toISOString(), draftOnly: true })));
      }
      state2.result = r;
      const all = await storage.list({}).catch(() => r);
      state2.tags = all.tags || [];
      $('[data-count="all"]').textContent = String(all.notes.length);
      $('[data-count="pinned"]').textContent = String(all.notes.filter((n) => n.pinned).length || "");
      $('[data-view="drafts"]').hidden = !draftPaths.length;
      $('[data-count="drafts"]').textContent = String(draftPaths.length);
      paintTree(all.groups || []);
      paintTags(state2.tags);
      paintNotes(notes, new Set(draftPaths));
      for (const b of root3.querySelectorAll("[data-view]")) b.classList.toggle("on", b.dataset.view === state2.view && !state2.group && !state2.tag);
      $("[data-list-title]").textContent = state2.q ? plural(notes.length, "match").replace(/hs$/, "hes") : state2.tag ? "#" + state2.tag : state2.group ? state2.group.slice(0, -1) : { all: "All notes", pinned: "Pinned", drafts: "Drafts waiting" }[state2.view];
    }
    const show_ = (fn) => () => {
      fn();
      refreshList();
      app2.classList.remove("side-open");
    };
    function paintTree(groups) {
      const ul = $("[data-tree]");
      ul.innerHTML = "";
      const closed = new Set(store2.json("closed-groups", []));
      for (const g of groups) {
        if ([...closed].some((c) => g.path !== c && g.path.startsWith(c))) continue;
        const li = el("li");
        li.style.setProperty("--d", String(g.path.split("/").length - 2));
        const hasKids = groups.some((x) => x.path !== g.path && x.path.startsWith(g.path));
        const tw = button(hasKids ? closed.has(g.path) ? "\u25B8" : "\u25BE" : "", "mdd-twist", () => {
          if (closed.has(g.path)) closed.delete(g.path);
          else closed.add(g.path);
          store2.setJson("closed-groups", [...closed]);
          paintTree(groups);
        });
        tw.tabIndex = hasKids ? 0 : -1;
        const b = button("", "mdd-group" + (state2.group === g.path ? " on" : ""), show_(() => {
          state2.group = state2.group === g.path ? "" : g.path;
          state2.tag = "";
          state2.view = "all";
        }));
        b.append(el("span", "mdd-group-name", g.name), el("span", "mdd-count", String(g.count)));
        b.addEventListener("dragover", (e) => {
          if (can.move && can.write) {
            e.preventDefault();
            b.classList.add("drop");
          }
        });
        b.addEventListener("dragleave", () => b.classList.remove("drop"));
        b.addEventListener("drop", (e) => {
          e.preventDefault();
          b.classList.remove("drop");
          const p = e.dataTransfer.getData("text/x-markdrawdown-note");
          if (p) moveNote(p, g.path + fileName(p));
        });
        li.append(tw, b);
        ul.append(li);
      }
      if (!groups.length) ul.innerHTML = '<li class="mdd-hint">Folders become groups. Put a note in one with \u201CMove\u201D.</li>';
    }
    function paintTags(tags) {
      const box = $("[data-tags]");
      box.innerHTML = "";
      $("[data-tags-title]").hidden = !tags.length;
      for (const t2 of tags.slice(0, 60)) {
        const wrap = el("span", "mdd-tag-wrap");
        const b = button("#" + t2.tag, "mdd-tag" + (state2.tag === t2.tag ? " on" : ""), show_(() => {
          state2.tag = state2.tag === t2.tag ? "" : t2.tag;
          state2.group = "";
          state2.view = "all";
        }), plural(t2.count, "note"));
        wrap.append(b);
        if (can.write) {
          const menu = hook(button("\u22EF", "mdd-tag-menu", (e) => {
            e.stopPropagation();
            tagMenu(t2, menu);
          }, "Rename or remove #" + t2.tag), "tag-menu");
          b.addEventListener("contextmenu", (e) => {
            e.preventDefault();
            tagMenu(t2, menu);
          });
          wrap.append(menu);
        }
        box.append(wrap);
      }
    }
    function highlight(s) {
      const out = el("p", "mdd-snip");
      let at = 0;
      for (const [a, b] of s.ranges) {
        if (a < at) continue;
        out.append(document.createTextNode(s.text.slice(at, a)), el("mark", "", s.text.slice(a, b)));
        at = b;
      }
      out.append(document.createTextNode(s.text.slice(at)));
      return out;
    }
    function paintNotes(notes, withDrafts) {
      const ul = $("[data-notes]");
      ul.innerHTML = "";
      if (!notes.length) {
        ul.innerHTML = '<li class="mdd-msg">' + (state2.q ? "Nothing matches. Try fewer words, or <code>has:mermaid</code>, <code>tag:</code>, <code>group:</code>." : "No notes here yet.") + "</li>";
        return;
      }
      for (const n of notes.slice(0, 500)) {
        const li = el("li");
        const b = button("", "mdd-item" + (n.path === state2.current ? " on" : ""), () => openNote(n.path, { line: n.snippets?.[0]?.line || 0 }));
        b.draggable = can.move && can.write && !n.draftOnly;
        b.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/x-markdrawdown-note", n.path));
        const top = el("div", "mdd-item-top"), icons = el("span", "mdd-has");
        top.append(el("span", "mdd-item-title", (n.pinned ? "\u{1F4CC} " : "") + n.title));
        for (const h of n.has || []) if (HAS[h]) {
          const i = el("span", "", HAS[h][0]);
          i.title = HAS[h][1];
          icons.append(i);
        }
        if (withDrafts.has(n.path)) {
          const i = el("span", "mdd-has-draft", "\u2728");
          i.title = "A draft is waiting";
          icons.append(i);
        }
        top.append(icons);
        const meta = el("div", "mdd-item-meta");
        const g = folderOf(n.path).slice(0, -1);
        if (g) meta.append(el("span", "mdd-item-group", g));
        meta.append(el("span", "", n.draftOnly ? "new note, drafted" : when(n.updated)));
        for (const t2 of (n.tags || []).slice(0, 3)) meta.append(el("span", "mdd-chip", "#" + t2));
        b.append(top, meta, ...(n.snippets || []).slice(0, 2).map(highlight));
        li.append(b);
        ul.append(li);
      }
    }
    let shownNote = null;
    async function openNote(path, opts2 = {}) {
      state2.current = path;
      if (!opts2.keep && location.hash !== "#" + encodeURI(path)) history.replaceState(null, "", "#" + encodeURI(path));
      for (const b of root3.querySelectorAll(".mdd-item")) b.classList.remove("on");
      $("[data-empty]").hidden = true;
      $("[data-note]").hidden = false;
      app2.classList.add("reading");
      let n = null;
      try {
        n = await storage.read(path);
      } catch {
      }
      if (state2.current !== path) return;
      shownNote = n;
      const body2 = $("[data-body]"), crumbs = $("[data-crumbs]");
      crumbs.innerHTML = "";
      const parts = path.split("/");
      parts.slice(0, -1).forEach((p, i) => {
        crumbs.append(button(p, "mdd-crumb", () => {
          state2.group = parts.slice(0, i + 1).join("/") + "/";
          state2.view = "all";
          state2.tag = "";
          refreshList();
        }), el("span", "mdd-sep", "/"));
      });
      crumbs.append(el("span", "mdd-crumb-file", parts[parts.length - 1]));
      const info = state2.result?.notes.find((x) => x.path === path);
      $("[data-meta]").textContent = n ? info ? "Updated " + when(info.updated) : "" : "Not written yet";
      $("[data-title]").textContent = n ? titleOf(n.text, path) : stem(fileName(path));
      A("meta").hidden = !can.write || !n;
      paintNoteTags(path, n);
      if (n) {
        if (storage.files?.prefetch) await storage.files.prefetch(n.text);
        show(body2, n.text);
        if (opts2.line) scrollToLine(n.text, opts2.line);
        else if (!opts2.keep) $(".mdd-reader").scrollTop = 0;
      } else body2.innerHTML = '<p class="mdd-hint">This note has no text yet. Its draft is below.</p>';
      A("pin").hidden = !can.pins || !n;
      A("move").hidden = !can.move || !can.write || !n;
      A("pin").classList.toggle("on", !!info?.pinned);
      paintDrafts(path, n);
    }
    function paintNoteTags(path, n) {
      const box = $("[data-note-tags]");
      box.innerHTML = "";
      if (!n) return;
      const tags = parse(n.text).tags;
      for (const t2 of tags) {
        const chip = el("span", "mdd-chip mdd-note-tag");
        chip.append(button("#" + t2, "mdd-chip-text", () => {
          state2.tag = t2;
          state2.group = "";
          refreshList();
        }));
        if (can.write) chip.append(hook(button("\xD7", "mdd-chip-x", () => setMeta(path, { tags: tags.filter((x) => x !== t2) }), "Remove " + t2), "remove-tag"));
        box.append(chip);
      }
      if (!can.write) return;
      const add = hook(button("+ tag", "mdd-chip mdd-add-tag", () => {
        const input = chipInput([], state2.tags.map((x) => x.tag).filter((x) => !tags.includes(x)));
        add.replaceWith(input);
        input.input.focus();
        let done3 = false;
        const commit2 = () => {
          if (done3) return;
          done3 = true;
          const next = tagList([...tags, ...input.tags()]);
          if (next.length !== tags.length) setMeta(path, { tags: next });
          else paintNoteTags(path, n);
        };
        input.input.addEventListener("keydown", (e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            done3 = true;
            paintNoteTags(path, n);
          } else if (e.key === "Enter" && !input.input.value.trim()) commit2();
        });
        input.addEventListener("focusout", () => setTimeout(() => {
          if (!input.contains(document.activeElement)) commit2();
        }, 0));
      }, "Add a tag"), "add-tag");
      box.append(add);
    }
    async function writeMeta(path, change) {
      if (ed.isOpen() && ed.current()?.path === path) {
        const m2 = ed.meta();
        if (!m2) return false;
        const next = parse(change(withMeta(ed.text(), path, m2)));
        return ed.setMeta({ title: next.header?.title, tags: next.tags });
      }
      const n = await storage.read(path);
      if (!n) return false;
      const text = change(n.text);
      if (text === n.text) return true;
      await storage.write(path, text, n.version);
      return true;
    }
    async function setMeta(path, meta) {
      try {
        await writeMeta(path, (text) => {
          const p = parse(text);
          return withMeta(text, path, { title: meta.title ?? titleOf(text, path), tags: meta.tags ?? p.tags });
        });
      } catch (e) {
        toast(e?.conflict ? "The note changed meanwhile (" + path + "). Nothing was written: look at it again and retry." : "Not saved: " + message(e), { kind: "error" });
      }
      changed2();
      await refreshList();
      if (state2.current === path) openNote(path, { keep: true });
    }
    async function editMeta() {
      if (!state2.current || !shownNote) return;
      const path = state2.current, text = shownNote.text;
      const m2 = await metaDialog({ title: titleOf(text, path), tags: parse(text).tags }, state2.tags.map((t2) => t2.tag));
      if (m2) await setMeta(path, m2);
    }
    async function retag(from, to) {
      const notes = (await storage.list({ tag: from })).notes;
      const failed2 = [];
      for (const n of notes) {
        try {
          await writeMeta(n.path, (text) => {
            const tags = parse(text).tags;
            return withTags(text, to ? tags.map((t2) => t2 === from ? to : t2) : tags.filter((t2) => t2 !== from));
          });
        } catch (e) {
          failed2.push(n.path + (e?.conflict ? " (changed meanwhile)" : ": " + message(e)));
        }
      }
      if (state2.tag === from) state2.tag = to || "";
      changed2();
      await refreshList();
      if (state2.current) openNote(state2.current, { keep: true });
      if (failed2.length) toast("Done, except " + plural(failed2.length, "note") + ":", { kind: "error", detail: failed2 });
    }
    let menuBox = null;
    function tagMenu(t2, near) {
      menuBox?.remove();
      const box = menuBox = el("div", "mdd-pop mdd-tag-pop");
      box.append(
        hook(button("Rename tag\u2026", "", async () => {
          box.remove();
          const v = await ask("Rename #" + t2.tag, [{
            name: "to",
            label: "New name",
            value: t2.tag,
            preview: (v2) => {
              const to2 = tagList([v2.to])[0];
              return to2 && to2 !== t2.tag ? "#" + t2.tag + " becomes #" + to2 + " on " + plural(t2.count, "note") + "." : "";
            },
            check: (v2) => tagList([v2.to]).length ? "" : "Give it a name."
          }], "Rename");
          const to = v && tagList([v.to])[0];
          if (to && to !== t2.tag) retag(t2.tag, to);
        }), "tag-rename"),
        hook(button("Remove tag\u2026", "", async () => {
          box.remove();
          if (await ask2("Take #" + t2.tag + " off " + plural(t2.count, "note") + "? The notes stay.", "Take it off")) retag(t2.tag, null);
        }), "tag-remove")
      );
      near.after(box);
      box.hidden = false;
      setTimeout(() => document.addEventListener("click", () => box.remove(), { once: true }), 0);
    }
    function scrollToLine(text, line) {
      const near = text.split("\n").slice(0, line).reverse().find((l) => /^#{1,6}\s/.test(l));
      if (!near) return;
      const want = near.replace(/^#{1,6}\s+/, "").trim();
      [...$("[data-body]").querySelectorAll("h1,h2,h3,h4,h5,h6")].find((x) => x.textContent.trim() === want)?.scrollIntoView({ block: "start" });
    }
    function closeNote() {
      state2.current = null;
      shownNote = null;
      $("[data-note]").hidden = true;
      $("[data-empty]").hidden = false;
      app2.classList.remove("reading");
      history.replaceState(null, "", location.pathname + location.search);
    }
    async function paintDrafts(path, n) {
      const box = $("[data-drafts]");
      box.hidden = true;
      box.innerHTML = "";
      if (!can.drafts || !storage.drafts) return;
      const list = await storage.drafts(path).catch(() => []);
      if (state2.current !== path || !list.length) return;
      box.hidden = false;
      for (const d of list) {
        const row = el("div", "mdd-draft"), txt = el("div", "mdd-draft-text"), acts = el("div", "mdd-draft-acts");
        txt.append(el("b", "", "\u2728 A draft is waiting" + (d.by ? " from " + d.by : "")), el("span", "", (d.request ? "\u201C" + d.request + "\u201D \xB7 " : "") + when(d.created)));
        acts.append(
          button("View", "btn", async () => showDraft(d, await storage.readDraft(path, d.id))),
          ...can.write ? [button("Use as the note", "btn primary", () => useDraft(path, d, n))] : [],
          button("Drop", "btn", async () => {
            await storage.dropDraft(path, d.id);
            paintDrafts(path, n);
            refreshList();
          })
        );
        row.append(txt, acts);
        box.append(row);
      }
    }
    async function useDraft(path, d, n) {
      const text = await storage.readDraft(path, d.id);
      if (text == null) return;
      if (n && d.base !== "0" && d.base !== n.version && !await ask2("The note changed after this draft was written. Use the draft anyway? (Ctrl+Z in the editor takes it back.)", "Use the draft")) return;
      await ed.open({ path, title: titleOf(text, path) });
      ed.replace(body(text));
      ed.status("The draft is in the editor. Ctrl+Z takes it back; it saves itself like your own typing.", "dirty");
      await storage.dropDraft(path, d.id).catch(() => {
      });
    }
    function showDraft(d, text) {
      const dlg3 = el("dialog", "markdrawdown mdd-dialog mdd-draft-view");
      dlg3.innerHTML = '<div class="mdd-dialog-head"><b>Draft' + (d.by ? " from " + esc(d.by) : "") + '</b><span class="mdd-grow"></span></div><div class="note-view md"></div>';
      dlg3.querySelector(".mdd-dialog-head").append(button("Close", "btn", () => dlg3.close()));
      document.body.append(dlg3);
      show(dlg3.querySelector(".md"), defang(text || ""));
      draw2(dlg3);
      dlg3.addEventListener("close", () => dlg3.remove());
      dlg3.showModal();
    }
    const groupList = () => (state2.result?.groups || []).map((g) => g.path);
    const pathFor = (v) => (v.group ? groupPath(v.group) : "") + slug2(v.title) + ".md";
    async function newNote() {
      const v = await ask("New note", [
        { name: "title", label: "Title", placeholder: "What is it about?" },
        {
          name: "group",
          label: "Group (a folder; leave empty for none)",
          value: state2.group,
          list: groupList(),
          placeholder: "e.g. java/concurrency",
          preview: (v2) => v2.title ? "Saved as " + pathFor(v2) : "",
          check: async (v2) => {
            if (!v2.title) return "Give it a title.";
            const p = pathFor(v2);
            if (!validPath(p)) return "That group is not a valid folder path (up to 4 levels, no leading dots).";
            return await storage.read(p) ? "A note is already at " + p + "." : "";
          }
        }
      ], "Create");
      if (!v) return;
      const path = pathFor(v);
      state2.current = path;
      await ed.open({ path, title: v.title, template: "# " + clean(v.title) + "\n\n" });
    }
    async function moveNote(from, to) {
      if (!to) {
        const v = await ask("Move or rename", [{
          name: "to",
          label: "New path",
          value: from,
          list: groupList().map((g) => g + fileName(from)),
          check: async (v2) => {
            if (!validPath(v2.to)) return "Not a note path: folders up to 4 levels, ending in .md.";
            return v2.to !== from && await storage.read(v2.to) ? "A note is already at " + v2.to + "." : "";
          }
        }], "Move");
        if (!v || v.to === from) return;
        to = v.to;
      }
      if (to === from) return;
      try {
        const n = await storage.read(from);
        await storage.move(from, to, n ? n.version : null);
        if (state2.current === from) state2.current = to;
        await refreshList();
        if (state2.current === to) openNote(to);
        changed2();
      } catch (e) {
        toast("Could not move it: " + message(e), { kind: "error" });
      }
    }
    async function togglePin() {
      if (!state2.current || !storage.pins) return;
      const cur = state2.current, p = await storage.pins.read();
      const pins = p.pins.includes(cur) ? p.pins.filter((x) => x !== cur) : [cur, ...p.pins];
      try {
        await storage.pins.write(pins, p.version);
      } catch {
      }
      await refreshList();
      A("pin").classList.toggle("on", pins.includes(cur));
    }
    function markDirty() {
      state2.dirty = true;
      A("download").hidden = false;
    }
    function assets() {
      const link = document.querySelector('link[href*="markdrawdown.css"]');
      return storage.kind === "bundle" && link ? link.getAttribute("href").replace(/markdrawdown\.css(\?.*)?$/, "") : cdnUrl(VERSION);
    }
    async function exportNotes(choice) {
      const group = state2.group || (state2.current ? folderOf(state2.current) : "");
      const note = shownNote && state2.current ? state2.current : "";
      const c = choice || await exportDialog({ note, group });
      if (!c) return;
      const scope = c.what === "note" ? { note } : c.what === "group" ? { group } : {};
      const base = storage.kind === "bundle" ? storage.label || "Notes" : where || "Notes";
      const title = c.what === "note" ? titleOf(shownNote.text, note) : c.what === "group" ? group.slice(0, -1) + " \xB7 " + base : base;
      const name = exportName(c.as, { ...scope, title: base });
      if (storage.kind === "server") return download(name, storage.exportUrl({ ...scope, format: c.as, title }));
      const files = pickFiles(await storage.snapshot(), scope);
      if (c.as === "zip") return downloadText(name, await zipFiles(files), "application/zip");
      downloadText(name, exportBundle({ files, title, assets: assets() }));
      if (storage.kind === "bundle" && c.what === "all") {
        state2.dirty = false;
        A("download").hidden = true;
      }
    }
    const importer = filePicker(".zip,.html,.md,application/zip,text/html,text/markdown", async (list) => {
      const total = { notes: 0, pictures: 0, skipped: 0 };
      for (const f of list) {
        try {
          const files = /\.md$/i.test(f.name) ? { [f.name]: await f.text() } : /\.zip$/i.test(f.name) || f.type.includes("zip") ? await unzipFiles(new Uint8Array(await f.arrayBuffer())) : readBundle(await f.text()).files;
          const r = await importFiles(storage, files, storage.backend);
          total.notes += r.notes;
          total.pictures += r.pictures;
          total.skipped += r.skipped;
        } catch (e) {
          total.skipped++;
          console.warn("Import: " + f.name + ": " + message(e));
        }
      }
      await refreshList();
      toast(importReport(total), { kind: "ok", ms: 7e3 });
      if (total.notes || total.pictures) changed2();
    });
    root3.append(importer);
    const search2 = A("q");
    const runSearch = debounce(() => {
      state2.q = search2.value.trim();
      refreshList();
    }, 140);
    search2.addEventListener("input", runSearch);
    search2.addEventListener("keydown", (e) => {
      const first = $(".mdd-item");
      if (e.key === "Enter") first?.click();
      if (e.key === "ArrowDown" && first) {
        e.preventDefault();
        first.focus();
      }
      if (e.key === "Escape") {
        search2.value = "";
        runSearch();
      }
    });
    $("[data-notes]").addEventListener("keydown", (e) => {
      const items = [...root3.querySelectorAll(".mdd-item")], i = items.indexOf(document.activeElement);
      if (e.key === "ArrowDown" && i >= 0 && items[i + 1]) {
        e.preventDefault();
        items[i + 1].focus();
      }
      if (e.key === "ArrowUp" && i >= 0) {
        e.preventDefault();
        (items[i - 1] || search2).focus();
      }
    });
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !ed.isOpen()) {
        e.preventDefault();
        search2.focus();
        search2.select();
      }
    });
    A("sort").addEventListener("change", (e) => {
      state2.sort = e.target.value;
      refreshList();
    });
    A("new").addEventListener("click", newNote);
    A("edit").addEventListener("click", async () => {
      if (!state2.current) return;
      const n = await storage.read(state2.current);
      ed.open({ path: state2.current, title: n ? titleOf(n.text, state2.current) : stem(fileName(state2.current)), url: n && parseHeader(n.text)?.url || "" });
    });
    A("meta").addEventListener("click", editMeta);
    $("[data-title]").addEventListener("click", () => {
      if (can.write && shownNote) editMeta();
    });
    A("pin").addEventListener("click", togglePin);
    A("move").addEventListener("click", () => state2.current && moveNote(state2.current));
    A("back").addEventListener("click", closeNote);
    A("home").addEventListener("click", (e) => {
      e.preventDefault();
      state2.q = "";
      search2.value = "";
      state2.group = "";
      state2.tag = "";
      state2.view = "all";
      closeNote();
      refreshList();
    });
    A("side").addEventListener("click", () => app2.classList.toggle("side-open"));
    A("download").addEventListener("click", () => exportNotes({ what: "all", as: "html" }));
    const pop = $("[data-pop]");
    A("more").addEventListener("click", (e) => {
      e.stopPropagation();
      pop.hidden = !pop.hidden;
      A("more").setAttribute("aria-expanded", String(!pop.hidden));
    });
    document.addEventListener("click", () => {
      pop.hidden = true;
      A("more").setAttribute("aria-expanded", "false");
    });
    A("export").addEventListener("click", () => exportNotes());
    A("export-note").addEventListener("click", () => exportNotes());
    A("import").addEventListener("click", () => importer.pick());
    A("switch").addEventListener("click", () => location.reload());
    const demo = root3.querySelector("[data-demo]");
    if (demo) {
      const gif = () => {
        const img = el("img");
        img.src = demoGifUrl(VERSION);
        img.alt = "A note being written: text, a sketch with icons, a Mermaid diagram and a formula, shown side by side as they are typed.";
        img.loading = "lazy";
        img.decoding = "async";
        img.addEventListener("error", () => demo.remove());
        demo.prepend(img);
      };
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) demo.prepend(button("\u25B6 Watch the demo", "btn", (e) => {
        e.currentTarget.remove();
        gif();
      }));
      else gif();
    }
    const sync = storage.sync;
    function setChanges(n) {
      const badge = root3.querySelector("[data-changes]");
      badge.textContent = String(n);
      badge.hidden = !n;
      A("commit").title = n ? n + " change" + (n > 1 ? "s" : "") + " to commit to GitHub" : "Nothing to commit";
    }
    countChanges = debounce(async () => {
      if (!sync) return;
      setChanges(await sync.status().then((s) => s.added.length + s.changed.length + s.removed.length, () => 0));
    }, 800);
    async function gitError(e, what) {
      if (sync && e instanceof sync.NeedSignIn) {
        toast("Your GitHub sign-in ended. Your changes stay in this browser.", { action: ["Sign in again", () => sync.signIn()] });
        return;
      }
      if (sync && e instanceof sync.BehindError) {
        toast("GitHub has commits that are not here yet: pull them first, then commit.", { action: ["\u21E3 Pull now", () => A("pull").click()] });
        return;
      }
      toast(what + ": " + message(e), { kind: "error" });
    }
    async function afterChange() {
      await storage.refresh?.();
      await refreshList();
      if (state2.current) await openNote(state2.current, { keep: true }).catch(() => {
      });
    }
    if (sync) {
      countChanges();
      A("commit").addEventListener("click", async () => {
        const s = await sync.status();
        if (!(s.added.length + s.changed.length + s.removed.length)) {
          toast("Nothing to commit: GitHub has every change.", { kind: "ok" });
          return;
        }
        const v = await commitDialog({
          repo: sync.repo.owner + "/" + sync.repo.name,
          status: s,
          unused: await sync.unused(s),
          defaultMessage: sync.defaultMessage,
          discard: async (paths) => {
            await sync.discard(paths);
            await afterChange();
            countChanges();
          }
        });
        if (!v) {
          countChanges();
          return;
        }
        A("commit").setAttribute("disabled", "");
        try {
          const r = await sync.commit(v.message, v.paths);
          const left = await sync.status().then((x) => x.added.length + x.changed.length + x.removed.length, () => 0);
          setChanges(left);
          toast(
            "Committed " + v.paths.length + " change" + (v.paths.length > 1 ? "s" : "") + " to " + sync.repo.owner + "/" + sync.repo.name + (left ? "; " + left + " still waiting." : "."),
            { kind: "ok", action: r.commit ? ["View on GitHub", () => window.open(sync.url + "/commit/" + r.commit, "_blank", "noopener")] : void 0, ms: 6e3 }
          );
        } catch (e) {
          await gitError(e, "Not committed");
        } finally {
          A("commit").removeAttribute("disabled");
          countChanges();
        }
      });
      A("pull").addEventListener("click", async () => {
        A("pull").setAttribute("disabled", "");
        try {
          const r = await sync.pull();
          await afterChange();
          if (r.conflicts.length) toast("Changed both here and on GitHub, so your text was kept. GitHub's is next to each, as a note ending in \u201C.from-github\u201D: merge what you want, delete that note, then commit.", { detail: r.conflicts, ms: 0 });
          else if (r.taken.length) toast("Pulled " + r.taken.length + " change" + (r.taken.length > 1 ? "s" : "") + " from GitHub.", { kind: "ok", detail: r.taken });
          else toast("Nothing new on GitHub.", { kind: "ok" });
        } catch (e) {
          await gitError(e, "Could not pull");
        } finally {
          A("pull").removeAttribute("disabled");
          countChanges();
        }
      });
    }
    for (const b of root3.querySelectorAll("[data-view]")) b.addEventListener("click", show_(() => {
      state2.view = b.dataset.view;
      state2.group = "";
      state2.tag = "";
    }));
    $("[data-body]").addEventListener("click", (e) => {
      const a = e.target.closest("a[href]");
      if (!a || !state2.current) return;
      const href = a.getAttribute("href");
      if (/^[a-z]+:|^#|^\//i.test(href) || !/\.md(#.*)?$/i.test(href)) return;
      e.preventDefault();
      const base = state2.current.split("/").slice(0, -1);
      for (const part of href.replace(/#.*$/, "").split("/")) {
        if (part === "..") base.pop();
        else if (part !== ".") base.push(decodeURIComponent(part));
      }
      openNote(base.join("/"));
    });
    addEventListener("hashchange", () => {
      const p = decodeURI(location.hash.slice(1));
      if (p && p !== state2.current && /\.md$/.test(p)) openNote(p);
    });
    addEventListener("beforeunload", (e) => {
      if (state2.dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    });
    if (storage.watch) {
      const touched = /* @__PURE__ */ new Set();
      const refreshSoon = debounce(async () => {
        const paths = new Set(touched);
        touched.clear();
        await refreshList();
        if (state2.current && !ed.isOpen() && paths.has(state2.current)) openNote(state2.current, { keep: true });
      }, 250);
      storage.watch((what) => {
        for (const p of [...what?.changed || [], ...what?.drafts || []]) touched.add(p);
        refreshSoon();
      });
    }
    if (storage.kind === "folder") setInterval(() => {
      if (!document.hidden) storage.refresh?.();
    }, 4e3);
    refreshList().then(() => {
      const p = decodeURI(location.hash.slice(1));
      if (p && /\.md$/.test(p)) openNote(p);
    });
    return { storage, editor: ed, open: openNote, refresh: refreshList };
  }

  // src/browser/app/start.ts
  var LOGO = '<svg class="mdd-logo" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="ikg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c9cff"/><stop offset="1" stop-color="#c47cff"/></linearGradient></defs><path d="M16 3c4.5 6 9 10.6 9 16a9 9 0 0 1-18 0c0-5.4 4.5-10 9-16z" fill="url(#ikg)"/><path d="M10.5 17.5h11M9.8 21h12.4M11.5 24.5h9" stroke="#0f1226" stroke-width="1.6" stroke-linecap="round" opacity=".75"/><path d="M13 15.5v10M16 14v12M19 15.5v10" stroke="#0f1226" stroke-width="1.1" stroke-linecap="round" opacity=".35"/></svg>';
  async function findServer() {
    try {
      const res = await fetch(new URL("notes/", location.href), { headers: pageHeaders(PAGE_HEADER), cache: "no-store" });
      if (!res.ok) return null;
      const data = await res.json();
      return data && Array.isArray(data.notes) ? data : null;
    } catch {
      return null;
    }
  }
  function serverStorage() {
    const base = new URL(".", location.href).pathname;
    const s = httpStorage(base + "notes/", { draftsBase: base + "drafts/", picturesBase: base + "pictures/", events: base + "events" });
    configure({ resolve: (src) => s.files.url(src) });
    return Object.assign(s, {
      kind: "server",
      exportUrl: (o) => base + "export?" + new URLSearchParams(Object.entries({ format: o.format, path: o.note, group: o.group, title: o.title }).filter(([, v]) => v))
    });
  }
  async function local(backend, kind, label2) {
    const s = await notesStore(backend).ready();
    configure({ resolve: (src) => s.files.url(src) });
    return Object.assign(s, { kind, label: label2, snapshot: async () => await backend.snapshot?.() || {} });
  }
  var handles = {
    async get() {
      try {
        const db = await openDb("markdrawdown:handles", ["h"]);
        return await new Promise((r) => {
          const q3 = db.transaction("h").objectStore("h").get("folder");
          q3.onsuccess = () => r(q3.result || null);
          q3.onerror = () => r(null);
        });
      } catch {
        return null;
      }
    },
    async set(h) {
      try {
        (await openDb("markdrawdown:handles", ["h"])).transaction("h", "readwrite").objectStore("h").put(h, "folder");
      } catch {
      }
    }
  };
  async function app(root3, options = {}) {
    initTheme();
    root3.classList.add("mdd-root");
    document.body.classList.add("markdrawdown-page");
    const mode = root3.dataset.mode || "auto";
    if (/[?&]setup_action=/.test(location.search)) history.replaceState(null, "", location.pathname + location.hash);
    let storage;
    if (mode === "bundle") {
      const { title, files } = readBundle(document);
      storage = await local(memoryBackend(files), "bundle", root3.dataset.title || title || "Notes");
      storage.readOnlyFile = root3.dataset.readOnly === "1";
    } else if (await findServer()) {
      storage = serverStorage();
    } else {
      const gh = githubConfig(root3);
      let problem = "";
      if (gh) {
        try {
          if (await finishSignIn(gh)) storage = await fromGitHub(root3, gh);
        } catch (e) {
          problem = e.message;
        }
      }
      storage ?? (storage = await chooseLocal(root3, gh, problem));
    }
    return library(root3, storage, options);
  }
  async function fromGitHub(root3, gh, repo) {
    const chosen = repo || await pickRepo(root3, gh);
    if (!chosen) return chooseLocal(root3, gh, "");
    root3.innerHTML = '<div class="mdd-start"><div class="mdd-start-card"><p>Opening ' + chosen.owner + "/" + chosen.name + "\u2026</p></div></div>";
    const { backend, sync } = await openRepo(gh, chosen);
    const s = await local(backend, "github", chosen.owner + "/" + chosen.name);
    return Object.assign(s, { sync });
  }
  function chooseLocal(root3, gh = null, problem = "") {
    return new Promise((resolve) => {
      const picker = window.showDirectoryPicker;
      const canFolder = typeof picker === "function";
      root3.innerHTML = `
      <div class="mdd-start">
        <div class="mdd-start-card">
          <div class="mdd-start-brand">${LOGO}<h1>MarkDrawDown</h1><span class="mdd-grow"></span></div>
          <p class="mdd-tagline">Markdown notes that weave text, code, math, diagrams, charts, slideshows and sketches.
            This copy runs entirely in your browser: nothing is sent anywhere unless you connect GitHub.</p>
          <div class="mdd-start-choices">
            <button type="button" class="mdd-choice" data-c="reopen" hidden><b>\u{1F4C2} Reopen <span data-name></span></b><span>The folder you used last time.</span></button>
            <button type="button" class="mdd-choice" data-c="folder" ${canFolder ? "" : "disabled"}><b>\u{1F4C1} Open a folder</b><span>${canFolder ? "Your notes stay in it as Markdown files, next to your other tools." : "Needs Chrome or Edge."}</span></button>
            <button type="button" class="mdd-choice" data-c="browser"><b>\u{1F5C2} Keep notes in this browser</b><span>Stored on this device (IndexedDB). Export them any time.</span></button>
            <button type="button" class="mdd-choice" data-c="github" hidden><b>\u{1F419} A GitHub repository</b><span>Commit your notes to a repository you pick. Only the ones you choose, never deleted.</span></button>
            <button type="button" class="mdd-choice" data-c="github-last" hidden><b>\u{1F419} Reopen <span data-repo></span></b><span>The repository you used last time.</span></button>
            <button type="button" class="mdd-choice" data-c="sample" hidden><b>\u2728 Try the sample notes</b><span>A few notes that show what a note can hold.</span></button>
          </div>
          <p class="mdd-start-err" data-problem hidden></p>
          <p class="mdd-start-foot">Open an exported <code>.mdd.html</code> file by double-clicking it. <a href="${REPO_URL}" target="_blank" rel="noopener">About MarkDrawDown</a></p>
        </div>
      </div>`;
      root3.querySelector(".mdd-start-brand").append(themeSwitch());
      const pick = (c) => root3.querySelector('[data-c="' + c + '"]');
      let last2 = null;
      handles.get().then((h) => {
        if (h) {
          last2 = h;
          pick("reopen").hidden = false;
          pick("reopen").querySelector("[data-name]").textContent = h.name;
        }
      });
      fetch(new URL("samples.mdd.html", location.href), { method: "HEAD" }).then((r) => {
        if (r.ok) pick("sample").hidden = false;
      }, () => {
      });
      pick("reopen").addEventListener("click", async () => {
        if (!last2 || await last2.requestPermission({ mode: "readwrite" }) !== "granted") return;
        resolve(await local(folderBackend(last2), "folder", last2.name));
      });
      pick("folder").addEventListener("click", async () => {
        let h;
        try {
          h = await picker({ id: "markdrawdown-notes", mode: "readwrite" });
        } catch {
          return;
        }
        await handles.set(h);
        resolve(await local(folderBackend(h), "folder", h.name));
      });
      if (problem) {
        const p = root3.querySelector("[data-problem]");
        p.textContent = problem;
        p.hidden = false;
      }
      if (gh) {
        pick("github").hidden = false;
        pick("github").addEventListener("click", async () => {
          if (!signedIn()) return signIn(gh);
          try {
            resolve(await fromGitHub(root3, gh));
          } catch (e) {
            resolve(chooseLocal(root3, gh, e.message));
          }
        });
        const last3 = lastRepo();
        if (last3 && signedIn()) {
          pick("github-last").hidden = false;
          pick("github-last").querySelector("[data-repo]").textContent = last3.owner + "/" + last3.name;
          pick("github-last").addEventListener("click", async () => {
            try {
              resolve(await fromGitHub(root3, gh, last3));
            } catch (e) {
              resolve(chooseLocal(root3, gh, e.message));
            }
          });
        }
      }
      pick("browser").addEventListener("click", async () => resolve(await local(browserBackend("notes"), "browser", "This browser")));
      pick("sample").addEventListener("click", async () => {
        const b = browserBackend("samples");
        if (!(await b.files()).length) {
          const html = await (await fetch(new URL("samples.mdd.html", location.href))).text();
          for (const [p, data] of Object.entries(readBundle(html).files)) await b.write(p, data);
        }
        resolve(await local(b, "browser", "Sample notes"));
      });
    });
  }

  // src/browser/index.ts
  var api2 = {
    version: VERSION,
    el,
    esc,
    store,
    label,
    noteFile: note_file_exports,
    md: md_,
    snippets,
    httpStorage,
    httpAssistant,
    Conflict,
    Refused,
    createEditor,
    pictures,
    chat,
    sketch,
    searchIndex,
    analyse,
    parseQuery: (q3) => parseQuery(q3),
    notesStore,
    memoryBackend,
    browserBackend,
    folderBackend,
    exportBundle,
    readBundle,
    bundleWanted,
    app,
    setTheme,
    theme
  };
  var root2 = globalThis;
  root2.MarkDrawDown = Object.assign(root2.MarkDrawDown || {}, api2);
  if (typeof document !== "undefined") {
    let first = true;
    onTheme((t2) => {
      configure({ mermaidTheme: t2 === "light" ? "default" : "dark" });
      if (!first) redraw();
      first = false;
    });
  }
})();
