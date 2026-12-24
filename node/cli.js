/*! MarkDrawDown 0.2.0 | MIT | https://github.com/msorkhpar/mark-draw-down */
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/server/cli.ts
var import_node_path6 = __toESM(require("node:path"));

// src/core/config.ts
var VERSION = true ? "0.2.0" : "0.0.0";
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
var ENV = {
  notes: "MDD_NOTES",
  port: "PORT",
  host: "HOST",
  password: "MDD_PASSWORD",
  assistant: "MDD_ASSISTANT",
  readOnly: "MDD_READONLY",
  rescan: "MDD_RESCAN_SECONDS",
  assistantTimeout: "MDD_ASSISTANT_TIMEOUT",
  images: "MDD_IMAGES",
  mdns: "MDD_MDNS"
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
var MDNS = { name: "markdrawdown", port: 5353, group: "224.0.0.251", ttl: 120, announcements: 3 };
var MCP_PROTOCOL = "2025-06-18";

// src/server/mdns.ts
var import_node_dgram = __toESM(require("node:dgram"));
var import_node_os = __toESM(require("node:os"));
var TYPE_A = 1;
var TYPE_ANY = 255;
var CLASS_IN = 1;
var CACHE_FLUSH = 32768;
var QU = 32768;
var validName = (name) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(name);
function readName(buf, at) {
  const labels = [];
  let end = -1;
  for (let jumps = 0; jumps < 20; jumps++) {
    if (at >= buf.length) return null;
    const len = buf[at];
    if (len === 0) return { name: labels.join("."), end: end < 0 ? at + 1 : end };
    if ((len & 192) === 192) {
      if (at + 1 >= buf.length) return null;
      if (end < 0) end = at + 2;
      at = (len & 63) << 8 | buf[at + 1];
      continue;
    }
    if (len > 63 || at + 1 + len > buf.length) return null;
    labels.push(buf.toString("utf8", at + 1, at + 1 + len));
    at += 1 + len;
  }
  return null;
}
function decodeQuery(buf) {
  if (buf.length < 12) return null;
  const id = buf.readUInt16BE(0), flags = buf.readUInt16BE(2), count2 = buf.readUInt16BE(4);
  const questions = [];
  let at = 12;
  for (let i = 0; i < count2; i++) {
    const n = readName(buf, at);
    if (!n || n.end + 4 > buf.length) return null;
    const type = buf.readUInt16BE(n.end), klass = buf.readUInt16BE(n.end + 2);
    questions.push({ name: n.name, type, unicast: (klass & QU) !== 0 });
    at = n.end + 4;
  }
  return { id, response: (flags & 32768) !== 0, questions };
}
function encodeName(name) {
  return Buffer.concat([...name.split(".").map((l) => Buffer.concat([Buffer.from([Buffer.byteLength(l)]), Buffer.from(l)])), Buffer.from([0])]);
}
function encodeAnswer(host, addresses, ttl, o = {}) {
  const head = Buffer.alloc(12);
  head.writeUInt16BE(o.id || 0, 0);
  head.writeUInt16BE(33792, 2);
  head.writeUInt16BE(o.question ? 1 : 0, 4);
  head.writeUInt16BE(addresses.length, 6);
  const name = encodeName(host);
  const parts = [head];
  if (o.question) parts.push(name, Buffer.from([0, o.question.type, 0, CLASS_IN]));
  for (const a of addresses) {
    const rr = Buffer.alloc(10);
    rr.writeUInt16BE(TYPE_A, 0);
    rr.writeUInt16BE(CLASS_IN | (o.question ? 0 : CACHE_FLUSH), 2);
    rr.writeUInt32BE(ttl, 4);
    rr.writeUInt16BE(4, 8);
    parts.push(name, rr, Buffer.from(a.split(".").map(Number)));
  }
  return Buffer.concat(parts);
}
var asked = (q, host) => q.response ? [] : q.questions.filter((x) => x.name.toLowerCase() === host && (x.type === TYPE_A || x.type === TYPE_ANY));
function addressesFor(from) {
  const all = Object.values(import_node_os.default.networkInterfaces()).flat().filter((i) => i && i.family === "IPv4" && !i.internal);
  const num = (ip) => ip.split(".").reduce((n, x) => (n << 8) + Number(x), 0) >>> 0;
  const same = from ? all.filter((i) => ((num(i.address) ^ num(from)) & num(i.netmask)) === 0) : [];
  return (same.length ? same : all).map((i) => i.address);
}
function announcer(o) {
  const host = o.name + ".local", port = o.port ?? MDNS.port, group = o.group ?? MDNS.group, ttl = o.ttl ?? MDNS.ttl;
  const addresses = o.addresses || addressesFor, log = o.log || (() => {
  });
  const socket = import_node_dgram.default.createSocket({ type: "udp4", reuseAddr: true });
  const timers = [];
  let open = false;
  const multicast = (packet) => {
    if (open) socket.send(packet, port, group, () => {
    });
  };
  socket.on("message", (msg, from) => {
    try {
      const q = decodeQuery(msg);
      const mine = q ? asked(q, host) : [];
      if (!q || !mine.length) return;
      const list = addresses(from.address);
      if (!list.length) return;
      const legacy = from.port !== port;
      if (legacy) socket.send(encodeAnswer(host, list, Math.min(ttl, 10), { id: q.id, question: mine[0] }), from.port, from.address, () => {
      });
      else if (mine.some((x) => x.unicast)) socket.send(encodeAnswer(host, list, ttl), from.port, from.address, () => {
      });
      else multicast(encodeAnswer(host, list, ttl));
    } catch (e) {
      log("mDNS: ignored a packet:", e.message);
    }
  });
  return {
    host,
    start: () => new Promise((resolve) => {
      socket.once("error", (e) => {
        log("mDNS: could not use port " + port + " (" + e.message + "); " + host + " is not announced.");
        resolve(false);
      });
      socket.bind(port, () => {
        open = true;
        socket.on("error", (e) => log("mDNS:", e.message));
        for (const a of [void 0, ...addresses()]) {
          try {
            socket.addMembership(group, a);
          } catch {
          }
        }
        try {
          socket.setMulticastTTL(255);
        } catch {
        }
        for (let i = 0; i < MDNS.announcements; i++) {
          timers.push(setTimeout(() => multicast(encodeAnswer(host, addresses(), ttl)), i ? 1e3 * 2 ** (i - 1) : 0));
        }
        resolve(true);
      });
    }),
    /** A goodbye (TTL 0), then the socket closes. */
    close: () => new Promise((resolve) => {
      timers.forEach(clearTimeout);
      if (!open) {
        try {
          socket.close();
        } catch {
        }
        return resolve();
      }
      const list = addresses();
      const done = () => {
        open = false;
        socket.close(() => resolve());
      };
      if (list.length) socket.send(encodeAnswer(host, list, 0), port, group, done);
      else done();
    })
  };
}

// src/server/mcp.ts
var import_node_readline = __toESM(require("node:readline"));

// src/core/errors.ts
var Conflict = class extends Error {
  constructor(text, version2) {
    super("The note changed since it was opened.");
    this.text = text;
    this.version = version2;
  }
  text;
  version;
  conflict = true;
};
var Refused = class extends Error {
  constructor(message, status2 = 400) {
    super(message);
    this.status = status2;
  }
  status;
};
var taken = (message) => Object.assign(new Error(message), { taken: true });
var isTaken = (e) => !!e && e.taken === true;

// src/core/note-file.ts
function clean(s) {
  let t = String(s ?? "").replace(/\|/g, "/").replace(/[\r\n]+/g, " ").trim();
  while (t.includes("-->")) t = t.replace(/-->/g, "->");
  return t;
}
var stem = (path7) => String(path7).replace(/\.md$/i, "");
var groupPath = (g) => String(g).replace(/^\/+/, "").replace(/\/?$/, "/");
var fileName = (path7) => path7.split("/").pop() || "";
var folderOf = (path7) => path7.slice(0, path7.lastIndexOf("/") + 1);
var HEAD = /^\uFEFF?<!-- note: (.*?) \| (.*?) \| (.*?) ?-->[ \t]*(?:\r?\n|$)/;
var TAGS = /^<!-- tags:([^\n]*?)-->[ \t]*(?:\r?\n|$)/;
function parseHeader(text) {
  const m = HEAD.exec(String(text || ""));
  return m ? { path: m[1] + ".md", title: m[2], url: m[3] } : null;
}
var tagOf = (t) => String(t).toLowerCase().trim().replace(/\s+/g, "-").replace(/[^\p{L}\p{N}-]/gu, "").replace(/^-+|-+$/g, "");
var tagList = (list) => [...new Set((list || []).map(tagOf).filter(Boolean))];
function parse(text) {
  let s = String(text || "").replace(/^\uFEFF/, "");
  const head = parseHeader(s);
  if (head) s = s.replace(HEAD, "");
  let tags = [];
  const t = TAGS.exec(s);
  if (t) {
    tags = tagList(t[1].split(","));
    s = s.replace(TAGS, "");
  }
  return { header: head, tags, body: s.replace(/\r\n?/g, "\n") };
}
function titleOf(text, path7) {
  const p = parse(text);
  if (p.header && p.header.title) return p.header.title;
  const h = /^#[ \t]+(.+?)[ \t#]*$/m.exec(p.body);
  return h ? h[1].trim() : stem(fileName(String(path7 || "")));
}
var SEGMENT = /^(?![.\s])[\p{L}\p{N} ._-]{1,80}(?<![\s.])$/u;
function validPath(path7) {
  const parts = String(path7 || "").split("/");
  if (parts.length > 5 || !/\.md$/.test(parts[parts.length - 1])) return false;
  if (parts.length > 1 && parts[0] === "pictures") return false;
  return parts.every((p, i) => SEGMENT.test(i === parts.length - 1 ? stem(p) : p));
}
var isNote = (p) => /\.md$/i.test(p) && !p.split("/").some((s) => s.startsWith(".")) && !p.startsWith("pictures/");
var isTextFile = (p) => /\.(md|json|excalidraw)$/i.test(p);
var decodePath = (p) => p.split("/").map(decodeURIComponent).join("/");

// src/core/drafts.ts
var DRAFT_ID = /^\d{8}T\d{6}Z-[0-9a-f]{4}$/;
var DRAFT_FILE = /^\.mdd\/drafts\/(.+)\/([^/]+)\.md$/;
var HEAD2 = /^<!-- draft: by=(.*?) \| base=(.*?) \| request=(.*?) -->\r?\n?/;
var pad = (n) => String(n).padStart(2, "0");
function newDraftId(d = /* @__PURE__ */ new Date()) {
  return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + "T" + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + "Z-" + Math.floor(Math.random() * 65536).toString(16).padStart(4, "0");
}
var draftFolder = (path7) => FILES.drafts + stem(path7) + "/";
function draftFile(path7, id) {
  if (!DRAFT_ID.test(id)) throw new Refused("Not a draft id: " + id);
  return draftFolder(path7) + id + ".md";
}
var field = (s) => clean(s).slice(0, 200);
var draftText = (text, m) => "<!-- draft: by=" + field(m.by || "assistant") + " | base=" + m.base + " | request=" + field(m.request) + " -->\n" + String(text);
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
var kindOf = (ext) => PICTURE_KINDS[ext.toLowerCase() === "jpeg" ? "jpg" : ext.toLowerCase()];
var extOf = (mime) => Object.keys(PICTURE_KINDS).find((e) => PICTURE_KINDS[e].mime === mime);
var PICTURE_ACCEPT = Object.values(PICTURE_KINDS).map((k) => k.mime).join(",");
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
function fences(lines) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const m = FENCE.exec(lines[i]);
    if (!m) continue;
    const closing = new RegExp("^ {0,3}" + (m[1][0] === "`" ? "`" : "~") + "{" + m[1].length + ",}\\s*$");
    let j = i + 1;
    while (j < lines.length && !closing.test(lines[j])) j++;
    out.push({ lang: m[2].toLowerCase(), from: i, to: Math.min(j, lines.length - 1), close: j, body: lines.slice(i + 1, j).join("\n"), closed: j < lines.length });
    i = j;
  }
  return out;
}
function fenceOfLine(lines) {
  const out = lines.map(() => null);
  for (const f of fences(lines)) for (let i = f.from; i <= f.to; i++) out[i] = f;
  return out;
}
function unwrapAnswer(text) {
  const t = text.trim();
  const m = /^```(?:markdown|md)?\n([\s\S]*)\n```$/.exec(t);
  return m ? m[1] : t;
}

// src/core/text.ts
var esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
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
async function bytesOf(data) {
  if (data == null) return new Uint8Array(0);
  if (data instanceof Uint8Array) return data;
  if (typeof data.arrayBuffer === "function") return new Uint8Array(await data.arrayBuffer());
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (typeof data === "string") return new TextEncoder().encode(data);
  return new Uint8Array(data);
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
  for (const m of line.matchAll(/"((?:[^"\\]|\\.)*)"(\s*:)?/g)) {
    if (m[2]) {
      key = m[1];
      continue;
    }
    if (labels && !LABEL_KEYS.has(key)) continue;
    let v = m[1];
    try {
      v = JSON.parse('"' + m[1] + '"');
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
function analyse(text, path7) {
  const p = parse(text);
  const lines = p.body.split("\n");
  const inFence = fenceOfLine(lines);
  const has = /* @__PURE__ */ new Set(), headings = [], prose = [], code = [], kinds = [];
  lines.forEach((line, i) => {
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
    title: titleOf(text, path7),
    tags: p.tags,
    url: p.header ? p.header.url : "",
    headings: headings.join("\n"),
    text: prose.join("\n"),
    code: code.join("\n"),
    has: [...has],
    lines,
    kinds,
    shown: lines.map((l, i) => shownLine(l, kinds[i]))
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
function parseQuery(q) {
  const out = { terms: [], phrases: [], not: [], group: "", tags: [], has: [], updated: null };
  for (const m of String(q || "").matchAll(/(-?)"([^"]*)"|(\S+)/g)) {
    if (m[2] != null) {
      if (m[1]) out.not.push(...words(m[2]));
      else if (m[2].trim()) out.phrases.push(fold(m[2].trim()));
      continue;
    }
    const t = m[3];
    const f = /^(group|tag|has|lang|updated):(.+)$/i.exec(t);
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
    } else if (t[0] === "-" && t.length > 1) out.not.push(...words(t.slice(1)));
    else out.terms.push(...words(t));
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
    const last = out[out.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else out.push([...r]);
  }
  return out;
}
function searchIndex() {
  const docs = /* @__PURE__ */ new Map();
  const postings = /* @__PURE__ */ new Map();
  function remove(path7) {
    const d = docs.get(path7);
    if (!d) return;
    for (const w of d.words) {
      const p = postings.get(w);
      if (p) {
        p.delete(path7);
        if (!p.size) postings.delete(w);
      }
    }
    docs.delete(path7);
  }
  function set(path7, text, meta) {
    remove(path7);
    const a = analyse(text, path7);
    const value = { title: a.title, tags: a.tags.join(" "), headings: a.headings, text: a.text, code: a.code };
    const scores = /* @__PURE__ */ new Map();
    for (const field2 of FIELDS) {
      const counts = /* @__PURE__ */ new Map();
      for (const w of words(value[field2])) counts.set(w, (counts.get(w) || 0) + 1);
      for (const [w, n] of counts) scores.set(w, (scores.get(w) || 0) + WEIGHT[field2] * (1 + Math.log(n)));
    }
    for (const [w, s] of scores) {
      if (!postings.has(w)) postings.set(w, /* @__PURE__ */ new Map());
      postings.get(w).set(path7, s);
    }
    const m = meta || {};
    docs.set(path7, {
      path: path7,
      title: a.title,
      tags: a.tags,
      url: a.url,
      has: a.has,
      version: String(m.version ?? "0"),
      updated: m.updated || (/* @__PURE__ */ new Date(0)).toISOString(),
      size: m.size ?? text.length,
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
    const { path: path7, title, tags, url, has, version: version2, updated, size } = d;
    return { path: path7, title, tags, url, has, version: version2, updated, size, ...extra };
  };
  function groupsAndTags() {
    const groups = /* @__PURE__ */ new Map(), tags = /* @__PURE__ */ new Map();
    for (const d of docs.values()) {
      const parts = d.path.split("/");
      for (let i = 1; i < parts.length; i++) {
        const g = parts.slice(0, i).join("/") + "/";
        groups.set(g, (groups.get(g) || 0) + 1);
      }
      for (const t of d.tags) tags.set(t, (tags.get(t) || 0) + 1);
    }
    return {
      groups: [...groups].sort((a, b) => a[0].localeCompare(b[0])).map(([path7, count2]) => ({ path: path7, name: path7.slice(0, -1).split("/").pop(), count: count2 })),
      tags: [...tags].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([tag2, count2]) => ({ tag: tag2, count: count2 }))
    };
  }
  function query(o = {}) {
    const pq = parseQuery(o.q);
    if (o.group) pq.group = groupPath(o.group);
    if (o.tag) pq.tags.push(...tagList([].concat(o.tag)));
    const now = Date.now();
    let pool = [...docs.values()].filter((d) => (!pq.group || pq.group === "/" || d.path.startsWith(pq.group)) && pq.tags.every((t) => d.tags.includes(t)) && pq.has.every((h) => h === "code" ? d.has.some((x) => x.startsWith("code:")) : d.has.includes(h)) && (!pq.updated || now - Date.parse(d.updated) <= pq.updated.ms === pq.updated.newer) && pq.phrases.every((p) => d.folded.includes(p)));
    const scored = /* @__PURE__ */ new Map();
    const matched = new Set(pq.phrases.flatMap(words));
    pq.terms.forEach((term, n) => {
      const hits = /* @__PURE__ */ new Map();
      for (const [w, quality] of expand(term)) {
        matched.add(w);
        for (const [path7, s] of postings.get(w)) hits.set(path7, Math.max(hits.get(path7) || 0, s * quality));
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
      for (const t of pq.not) for (const [w, p] of postings) if (w.startsWith(t)) for (const path7 of p.keys()) bad.add(path7);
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
    has: (path7) => docs.has(path7),
    get: (path7) => {
      const d = docs.get(path7);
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
  const listeners = /* @__PURE__ */ new Set();
  const locks = /* @__PURE__ */ new Map();
  const pictureUrls = /* @__PURE__ */ new Map();
  let scanning = null;
  let draftsKnown = /* @__PURE__ */ new Map(), draftsSeen = false;
  const emit = (what) => {
    for (const f of listeners) {
      try {
        f(what);
      } catch {
      }
    }
  };
  const writable = () => {
    if (backend.readOnly) throw readOnly();
  };
  async function locked(path7, fn) {
    const before = locks.get(path7) || Promise.resolve();
    let release;
    const mine = new Promise((r) => {
      release = r;
    });
    locks.set(path7, before.then(() => mine));
    await before.catch(() => {
    });
    try {
      return await fn();
    } finally {
      release();
      if (locks.get(path7) === mine) locks.delete(path7);
    }
  }
  function checkPath(path7) {
    if (!validPath(path7)) throw new Refused("Not a note path: " + path7 + '. See FORMAT.md, "Paths and groups".');
  }
  async function current(path7) {
    const f = (await backend.files()).find((x) => x.path === path7);
    return f ? version(f.mtime) : "0";
  }
  async function conflict(path7, now) {
    return new Conflict(now === "0" ? "" : await backend.read(path7, "text") || "", now);
  }
  async function indexOne(path7, mtime, size) {
    const text = await backend.read(path7, "text");
    if (text == null) {
      index.remove(path7);
      known.delete(path7);
      return;
    }
    index.set(path7, text, { version: version(mtime), updated: new Date(mtime || 0).toISOString(), size });
    known.set(path7, mtime);
  }
  const readJson = async (path7) => {
    try {
      return JSON.parse(await backend.read(path7, "text") || "null");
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
      const changed = [], seen = /* @__PURE__ */ new Set(), nextOrders = {};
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
          const list = await readJson(f.path);
          if (Array.isArray(list)) nextOrders[f.path.slice(0, -FILES.order.length)] = list.map(String);
        }
        if (!isNote(f.path) || seen.size >= maxNotes) continue;
        seen.add(f.path);
        if (known.get(f.path) !== f.mtime) {
          await indexOne(f.path, f.mtime, f.size);
          changed.push(f.path);
        }
      }
      for (const p of [...known.keys()]) if (!seen.has(p)) {
        index.remove(p);
        known.delete(p);
        changed.push(p);
      }
      for (const p of draftsKnown.keys()) if (!nextDrafts.has(p)) draftNotes.add(DRAFT_FILE.exec(p)[1] + ".md");
      const firstScan = !draftsSeen;
      draftsKnown = nextDrafts;
      draftsSeen = true;
      orders = nextOrders;
      if (!pinsFile) pins = { pins: [], version: "0" };
      else if (version(pinsFile.mtime) !== pins.version) {
        const v = await readJson(pinsFile.path);
        if (v) pins = { pins: Array.isArray(v.pins) ? v.pins.map(String) : [], version: version(pinsFile.mtime) };
      }
      if (changed.length) emit({ changed });
      if (draftNotes.size && !firstScan) emit({ drafts: [...draftNotes] });
      return changed;
    })();
    try {
      return await scanning;
    } finally {
      scanning = null;
    }
  }
  async function read(path7) {
    checkPath(path7);
    const text = await backend.read(path7, "text");
    return text == null ? null : { text, version: await current(path7) };
  }
  async function write(path7, text, ver) {
    writable();
    checkPath(path7);
    return locked(path7, async () => {
      const now = await current(path7);
      if (String(ver) !== now) throw await conflict(path7, now);
      const r = await backend.write(path7, String(text));
      await indexOne(path7, r.mtime, r.size);
      emit({ changed: [path7] });
      return { version: version(r.mtime) };
    });
  }
  async function remove(path7, ver) {
    writable();
    checkPath(path7);
    return locked(path7, async () => {
      const now = await current(path7);
      if (now === "0") return;
      if (String(ver) !== now) throw await conflict(path7, now);
      await backend.remove(path7);
      index.remove(path7);
      known.delete(path7);
      await dropTree(draftFolder(path7));
      await prune(folderOf(path7), draftFolder(path7));
      emit({ changed: [path7] });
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
  async function drafts(path7) {
    const dir = draftFolder(path7), out = [];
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
      const m = DRAFT_FILE.exec(f.path);
      if (m) out.push({ path: m[1] + ".md", id: m[2] });
    }
    return out;
  }
  async function readDraft(path7, id) {
    checkPath(path7);
    const text = await backend.read(draftFile(path7, id), "text");
    return text == null ? null : parseDraft(text).body;
  }
  async function dropDraft(path7, id) {
    checkPath(path7);
    const p = draftFile(path7, id);
    if (await backend.read(p, "text") != null) await backend.remove(p);
    await prune(draftFolder(path7));
    emit({ drafts: [path7] });
  }
  async function proposeDraft(path7, text, meta = {}) {
    checkPath(path7);
    const id = newDraftId();
    await backend.write(draftFile(path7, id), draftText(text, { ...meta, base: await current(path7) }));
    emit({ drafts: [path7] });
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
    async write(address, body) {
      writable();
      const p = fileOf(address);
      if (!p.endsWith(".excalidraw")) throw new Refused("Only drawings are written over.");
      const text = typeof body === "string" ? body : new TextDecoder().decode(await bytesOf(body));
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
  const store = {
    Conflict,
    Refused,
    index,
    backend,
    get readOnly() {
      return !!backend.readOnly;
    },
    async ready() {
      await refresh();
      return store;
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
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    }
  };
  return store;
}

// src/server/fs-backend.ts
var import_node_fs = __toESM(require("node:fs"));
var import_node_path = __toESM(require("node:path"));

// src/core/memory-backend.ts
var exists = (path7) => taken(path7 + " exists");
var reader = (read) => read;

// src/server/fs-backend.ts
var fsp = import_node_fs.default.promises;
var SKIP = /* @__PURE__ */ new Set(["node_modules", ".git"]);
function fsBackend(dir) {
  const rootDir = import_node_path.default.resolve(dir);
  const full = (rel) => {
    const p = import_node_path.default.resolve(rootDir, rel);
    if (p !== rootDir && !p.startsWith(rootDir + import_node_path.default.sep)) throw new Error("Outside the notes folder: " + rel);
    return p;
  };
  const last = /* @__PURE__ */ new Map();
  async function stamp(rel, p) {
    let st = await fsp.stat(p);
    const prev = last.get(rel) || 0;
    if (Math.floor(st.mtimeMs) <= prev) {
      const t = new Date(prev + 1);
      await fsp.utimes(p, t, t);
      st = await fsp.stat(p);
    }
    last.set(rel, Math.floor(st.mtimeMs));
    return { mtime: Math.floor(st.mtimeMs), size: st.size };
  }
  const tmpOf = (p) => import_node_path.default.join(import_node_path.default.dirname(p), "." + import_node_path.default.basename(p) + "." + process.pid + "." + Date.now() + ".tmp");
  const backend = {
    root: rootDir,
    async files() {
      const out = [];
      async function walk(abs, prefix, depth) {
        const entries = await fsp.readdir(abs, { withFileTypes: true }).catch(() => []);
        for (const e of entries) {
          const rel = prefix + e.name;
          if (e.isDirectory()) {
            if (depth < 8 && !SKIP.has(e.name)) await walk(import_node_path.default.join(abs, e.name), rel + "/", depth + 1);
            continue;
          }
          if (!e.isFile()) continue;
          try {
            const st = await fsp.stat(import_node_path.default.join(abs, e.name));
            out.push({ path: rel, mtime: Math.floor(st.mtimeMs), size: st.size });
            last.set(rel, Math.max(last.get(rel) || 0, Math.floor(st.mtimeMs)));
          } catch {
          }
        }
      }
      await walk(rootDir, "", 0);
      return out;
    },
    read: reader(async (rel, as) => {
      try {
        return as === "bytes" ? new Uint8Array(await fsp.readFile(full(rel))) : await fsp.readFile(full(rel), "utf8");
      } catch (e) {
        if (e.code === "ENOENT" || e.code === "EISDIR") return null;
        throw e;
      }
    }),
    async write(rel, data) {
      const p = full(rel), tmp = tmpOf(p);
      await fsp.mkdir(import_node_path.default.dirname(p), { recursive: true });
      await fsp.writeFile(tmp, data);
      await fsp.rename(tmp, p);
      return stamp(rel, p);
    },
    async create(rel, data) {
      const p = full(rel), tmp = tmpOf(p);
      await fsp.mkdir(import_node_path.default.dirname(p), { recursive: true });
      await fsp.writeFile(tmp, data);
      try {
        await fsp.link(tmp, p);
      } catch (e) {
        throw e.code === "EEXIST" ? exists(rel) : e;
      } finally {
        await fsp.unlink(tmp).catch(() => {
        });
      }
      return stamp(rel, p);
    },
    async remove(rel) {
      await fsp.unlink(full(rel)).catch((e) => {
        if (e.code !== "ENOENT") throw e;
      });
      last.delete(rel);
    },
    async rename(from, to) {
      const a = full(from), b = full(to);
      if (import_node_fs.default.existsSync(b)) throw exists(to);
      await fsp.mkdir(import_node_path.default.dirname(b), { recursive: true });
      await fsp.rename(a, b);
      await stamp(to, b);
    },
    async prune(folder) {
      for (let d = full(folder.replace(/\/$/, "") || "."); d.startsWith(rootDir + import_node_path.default.sep); d = import_node_path.default.dirname(d)) {
        try {
          await fsp.rmdir(d);
        } catch {
          return;
        }
      }
    },
    /** Calls back soon after a change (inotify where it works; the server also rescans on a timer, as watching misses
     * changes on network and some bind mounts). */
    watch(fn) {
      try {
        const w = import_node_fs.default.watch(rootDir, { recursive: true }, () => fn());
        return () => w.close();
      } catch {
        return () => {
        };
      }
    }
  };
  return backend;
}

// src/server/root.ts
var import_node_fs2 = __toESM(require("node:fs"));
var import_node_path2 = __toESM(require("node:path"));
var ROOT = import_node_path2.default.resolve(__dirname, "..", "..");
var DIST = import_node_path2.default.join(ROOT, "dist");
var formatGuide = () => import_node_fs2.default.readFileSync(import_node_path2.default.join(ROOT, "FORMAT.md"), "utf8");

// src/server/mcp.ts
var RpcError = class extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
  code;
};
var str = (description) => ({ type: "string", description });
var int = (description) => ({ type: "integer", minimum: 1, description });
var schema = (properties, required = []) => ({ type: "object", properties, required, additionalProperties: false });
var need = (args, key) => {
  if (typeof args[key] !== "string" || !args[key]) throw new RpcError(-32602, '"' + key + '" is required.');
  return args[key];
};
var shape = (n) => ({ path: n.path, title: n.title, tags: n.tags, updated: n.updated, has: n.has });
var PROMPTS = {
  summarize: { description: "A note that summarises the content", ask: "Write a note that summarises the content below: the main points, in the reader's order." },
  explain: { description: "A note that explains the content step by step", ask: "Write a note that explains the content below step by step, with an example and, where it helps, a diagram." },
  outline: { description: "A note that outlines the content", ask: "Write a note that outlines the content below as headings and short bullet points." },
  flashcards: { description: "A note of questions and answers to review the content", ask: "Write a note of flashcards for the content below: each question as a heading, its answer in a fold (<details>)." }
};
function mcpServer(store, guide) {
  let client = "assistant";
  const tools = [
    {
      name: "list_notes",
      description: "List the notes, newest first, optionally filtered. Returns paths, titles, tags, and the folder's groups and tags.",
      inputSchema: schema({ query: str("Search query (same syntax as search_notes); optional"), group: str("Only notes in this group (folder), e.g. java/"), tag: str("Only notes with this tag"), limit: int("At most this many notes (default 100)") }),
      async run(a) {
        const r = await store.list({ q: a.query, group: a.group, tag: a.tag, limit: Number(a.limit) || 100 });
        return JSON.stringify({ total: r.total, notes: r.notes.map(shape), groups: r.groups, tags: r.tags }, null, 2);
      }
    },
    {
      name: "read_note",
      description: "Read a note's whole Markdown file.",
      inputSchema: schema({ path: str("The note's path, e.g. java/streams.md") }, ["path"]),
      async run(a) {
        const n = await store.read(need(a, "path"));
        if (!n) throw new RpcError(-32602, "No note at " + a.path + ".");
        return n.text;
      }
    },
    {
      name: "search_notes",
      description: 'Full-text search. Words match by prefix and with typos; "exact phrase", -word, and filters group:x/ tag:x has:mermaid|sketch|math|slides|pictures lang:java updated:<7d. Returns the best notes with the lines that match.',
      inputSchema: schema({ query: str("The query"), limit: int("At most this many notes (default 20)") }, ["query"]),
      async run(a) {
        const r = await store.list({ q: need(a, "query"), limit: Number(a.limit) || 20 });
        return JSON.stringify({ total: r.total, notes: r.notes.map((n) => ({ ...shape(n), score: n.score, snippets: (n.snippets || []).map((s) => ({ line: s.line, text: s.text })) })) }, null, 2);
      }
    },
    {
      name: "format_guide",
      description: "The note format (FORMAT.md): how to write a note MarkDrawDown draws well, then the folder's own instructions. Read it before proposing a note.",
      inputSchema: schema({}),
      async run() {
        const own = await store.instructions();
        return guide() + (own ? "\n\n# This folder's instructions\n\n" + own : "");
      }
    },
    {
      name: "propose_note",
      description: "Propose the whole text of a note, new or existing. It is saved as a draft beside the note; the user reviews it in MarkDrawDown and uses or drops it. The note itself is never written.",
      inputSchema: schema({ path: str("The note's path, e.g. java/streams.md"), text: str("The whole note, in Markdown, following format_guide"), request: str("What was asked, in one line") }, ["path", "text"]),
      async run(a) {
        const path7 = need(a, "path");
        const { id } = await store.proposeDraft(path7, need(a, "text"), { by: client, request: a.request });
        return "Proposed a draft (" + id + ") for " + path7 + '. The user sees "A draft is waiting" on the note in MarkDrawDown.';
      }
    },
    {
      name: "list_drafts",
      description: "Drafts waiting for the user: of one note, or of every note.",
      inputSchema: schema({ path: str("Only this note's drafts") }),
      async run(a) {
        return JSON.stringify(a.path ? await store.drafts(String(a.path)) : await store.allDrafts(), null, 2);
      }
    }
  ];
  async function call(method, p) {
    switch (method) {
      case "initialize":
        client = String(p.clientInfo?.name || client);
        return {
          protocolVersion: MCP_PROTOCOL,
          capabilities: { tools: {}, prompts: {} },
          serverInfo: { name: "markdrawdown", version: VERSION },
          instructions: "Notes in Markdown. Read format_guide before writing; propose notes with propose_note (the user reviews them as drafts)."
        };
      case "ping":
        return {};
      case "tools/list":
        return { tools: tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) };
      case "tools/call": {
        const tool = tools.find((t) => t.name === p.name);
        if (!tool) throw new RpcError(-32602, "No tool named " + p.name + ".");
        await store.refresh();
        try {
          return { content: [{ type: "text", text: await tool.run(p.arguments || {}) }] };
        } catch (e) {
          if (e instanceof RpcError) throw e;
          return { content: [{ type: "text", text: e.message }], isError: true };
        }
      }
      case "prompts/list":
        return { prompts: Object.entries(PROMPTS).map(([name, x]) => ({ name, description: x.description, arguments: [{ name: "content", description: "The text, code or notes to work from", required: true }] })) };
      case "prompts/get": {
        const x = PROMPTS[String(p.name)];
        if (!x) throw new RpcError(-32602, "No prompt named " + p.name + ".");
        const content = String(p.arguments?.content || "");
        const text = x.ask + " Read format_guide first and follow it. Pick a path that fits the folder's groups (list_notes), then propose the note with propose_note; do not write it anywhere else.\n\n<content>\n" + content + "\n</content>";
        return { description: x.description, messages: [{ role: "user", content: { type: "text", text } }] };
      }
    }
    throw new RpcError(-32601, "Unknown method: " + method);
  }
  async function handle(line) {
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      return { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } };
    }
    const id = msg.id;
    if (typeof msg.method !== "string") return id == null ? null : { jsonrpc: "2.0", id, error: { code: -32600, message: "Invalid request" } };
    try {
      const result = await call(msg.method, msg.params || {});
      return id == null ? null : { jsonrpc: "2.0", id, result };
    } catch (e) {
      if (id == null) return null;
      return { jsonrpc: "2.0", id, error: e instanceof RpcError ? { code: e.code, message: e.message } : { code: -32603, message: e.message } };
    }
  }
  return { handle, tools };
}
async function run({ notes }) {
  const store = await notesStore(fsBackend(notes)).ready();
  const server = mcpServer(store, formatGuide);
  const rl = import_node_readline.default.createInterface({ input: process.stdin });
  for await (const line of rl) {
    if (!line.trim()) continue;
    const out = await server.handle(line);
    if (out) process.stdout.write(JSON.stringify(out) + "\n");
  }
}

// src/server/publish.ts
var import_node_fs3 = __toESM(require("node:fs"));
var import_node_path3 = __toESM(require("node:path"));
var import_node_zlib = __toESM(require("node:zlib"));

// src/core/export.ts
var hide = (s) => s.replace(/<(\\*)(\/?script|!--)/gi, "<\\$1$2");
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
function exportName(format, o, when = /* @__PURE__ */ new Date()) {
  const base = slug(o.note ? stem(fileName(o.note)) : o.group ? o.group.replace(/\/$/, "").replace(/\//g, "-") : o.title || "notes", { unicode: true, max: 70 }) || "notes";
  const day = when.getFullYear() + "-" + String(when.getMonth() + 1).padStart(2, "0") + "-" + String(when.getDate()).padStart(2, "0");
  return format === "zip" ? base + "-" + day + ".zip" : base + ".mdd.html";
}
var THEME_BOOT = `<script>(function(d){var t="system";try{t=localStorage.getItem(${JSON.stringify(THEME_KEY)})||t}catch(e){}d.dataset.mddTheme=t;d.dataset.mddScheme=t==="system"?(window.matchMedia&&matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):t})(document.documentElement)</script>`;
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
<script type="importmap">${JSON.stringify(IMPORT_MAP)}</script>
${PAGE_STYLES.map((f) => `<link rel="stylesheet" href="${a}${f}${v}">`).join("\n")}
</head>
<body class="markdrawdown-page">
<div id="markdrawdown-app"${attrs}>${o.inside || ""}</div>
${o.after ? o.after + "\n" : ""}${PAGE_SCRIPTS.map((f) => `<script src="${a}${f}${v}"></script>`).join("\n")}
<script>${o.fallback ? `if(window.MarkDrawDown)MarkDrawDown.app(document.getElementById("markdrawdown-app"));else${FALLBACK(String(o.assets || ""))}` : 'MarkDrawDown.app(document.getElementById("markdrawdown-app"));'}</script>
</body>
</html>
`;
}
function exportBundle(o) {
  const title = o.title || "Notes";
  const notes = [], binary = {};
  for (const [p, data] of Object.entries(o.files || {}).sort((a, b) => a[0].localeCompare(b[0]))) {
    if (!bundleWanted(p)) continue;
    if (/\.(md|json|excalidraw)$/i.test(p) && typeof data === "string") notes.push('<script type="text/markdown" data-path="' + esc(p) + '">\n' + hide(data) + "\n</script>");
    else binary[p] = toBase64(typeof data === "string" ? new TextEncoder().encode(data) : data);
  }
  return pageHtml({
    assets: o.assets,
    title,
    version: o.version,
    fallback: true,
    attrs: { "data-mode": "bundle", "data-title": title, ...o.readOnly ? { "data-read-only": "1" } : {} },
    inside: "\n<noscript><p>These notes open in a browser with JavaScript. Their text is in this file as Markdown (view the page source).</p></noscript>\n",
    after: "<!-- The notes, as Markdown. -->\n" + notes.join("\n") + '\n<script type="application/json" id="markdrawdown-files">' + JSON.stringify(binary) + "</script>"
  });
}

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
var setCodec = (c) => {
  codec = c;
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
async function zipFiles(files, when = /* @__PURE__ */ new Date()) {
  const enc = new TextEncoder(), MARK = enc.encode(MARK_TEXT);
  const { time, date } = dosTime(when);
  const local = [], central = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const data = typeof content === "string" ? enc.encode(content) : content;
    const packed = data.length ? await codec.deflate(data) : data;
    const deflated = packed.length < data.length;
    const body = deflated ? packed : data, nameBytes = enc.encode(name), crc = crc32(data);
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
    l.setUint32(18, body.length, true);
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
    c.setUint32(20, body.length, true);
    c.setUint32(24, data.length, true);
    c.setUint16(28, nameBytes.length, true);
    c.setUint32(38, 33188 << 16, true);
    c.setUint32(42, offset, true);
    local.push(new Uint8Array(l.buffer), nameBytes, body);
    central.push(new Uint8Array(c.buffer), nameBytes);
    offset += 30 + nameBytes.length + body.length;
  }
  const size = central.reduce((n, p) => n + p.length, 0), count2 = Object.keys(files).length;
  const end = new DataView(new ArrayBuffer(22 + MARK.length));
  end.setUint32(0, 101010256, true);
  end.setUint16(8, count2, true);
  end.setUint16(10, count2, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  end.setUint16(20, MARK.length, true);
  MARK.forEach((b, i) => end.setUint8(22 + i, b));
  const parts = [...local, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

// src/server/publish.ts
setCodec({ deflate: async (d) => import_node_zlib.default.deflateRawSync(d), inflate: async (d) => import_node_zlib.default.inflateRawSync(d) });
async function collect(notes, scope = {}) {
  const b = fsBackend(notes), files = {};
  for (const f of await b.files()) {
    if (inScope(f.path, scope)) files[f.path] = await b.read(f.path, isTextFile(f.path) ? "text" : "bytes");
  }
  return files;
}
var count = (files) => Object.keys(files).filter((p) => p.endsWith(".md")).length;
var titleOf2 = (o) => o.title || import_node_path3.default.basename(import_node_path3.default.resolve(o.notes));
async function exportHtml(o) {
  const files = await collect(o.notes, o);
  return { html: exportBundle({ files, title: titleOf2(o), assets: o.assets || cdnUrl(), version: VERSION }), count: count(files) };
}
async function exportZip(o) {
  const files = await collect(o.notes, o);
  return { zip: await zipFiles(files), count: count(files) };
}
async function exportDownload(o) {
  const name = exportName(o.zip ? "zip" : "html", { ...o, title: titleOf2(o) });
  if (o.zip) return { name, type: "application/zip", body: (await exportZip(o)).zip };
  return { name, type: "text/html; charset=utf-8", body: (await exportHtml(o)).html };
}
async function exportFile(o) {
  const zip = o.zip || /\.zip$/i.test(o.out);
  const { body, n } = zip ? await exportZip(o).then((r) => ({ body: r.zip, n: r.count })) : await exportHtml(o).then((r) => ({ body: r.html, n: r.count }));
  import_node_fs3.default.mkdirSync(import_node_path3.default.dirname(o.out), { recursive: true });
  import_node_fs3.default.writeFileSync(o.out, body);
  return "Wrote " + n + " notes to " + o.out;
}
async function site(o) {
  if (!import_node_fs3.default.existsSync(import_node_path3.default.join(DIST, "markdrawdown.js"))) throw new Error("Build first: npm ci && npm run build");
  import_node_fs3.default.mkdirSync(o.out, { recursive: true });
  import_node_fs3.default.cpSync(DIST, import_node_path3.default.join(o.out, "markdrawdown"), { recursive: true, filter: (src) => !src.startsWith(import_node_path3.default.join(DIST, "node")) });
  const files = await collect(o.notes, o);
  import_node_fs3.default.writeFileSync(import_node_path3.default.join(o.out, "index.html"), exportBundle({ files, title: titleOf2(o), assets: "markdrawdown/", version: VERSION, readOnly: true }));
  import_node_fs3.default.writeFileSync(import_node_path3.default.join(o.out, ".nojekyll"), "");
  return "Wrote a site of " + count(files) + " notes to " + o.out;
}

// src/server/server.ts
var import_node_crypto2 = __toESM(require("node:crypto"));
var import_node_fs5 = __toESM(require("node:fs"));
var import_node_http = __toESM(require("node:http"));
var import_node_path5 = __toESM(require("node:path"));

// src/server/assistant.ts
var import_node_child_process = require("node:child_process");
var import_node_crypto = __toESM(require("node:crypto"));
var import_node_fs4 = __toESM(require("node:fs"));
var import_node_os2 = __toESM(require("node:os"));
var import_node_path4 = __toESM(require("node:path"));
var tag = (name, text, attrs = "") => ["", "<" + name + attrs + ">", text, "</" + name + ">"];
function promptOf(body, history, images, c) {
  const parts = [
    "You help write one note in MarkDrawDown, a Markdown note app. Answer with the whole note, in Markdown, and nothing else:",
    "no greeting, no explanation around it, no code fence around the whole answer. The user reviews your draft before it",
    "replaces anything. Follow the note format below exactly.",
    ...tag("note-format", c.guide)
  ];
  if (c.instructions) parts.push(...tag("folder-instructions", c.instructions));
  parts.push(...tag("note", body.note || "", ' path="' + (body.path || "") + '" title="' + String(body.title || "").replace(/"/g, "'") + '"'));
  if (body.selection) parts.push(...tag("selection", body.selection));
  for (const t of history) parts.push(...tag(t.who === "user" ? "earlier-request" : "earlier-draft", t.text));
  if (images.length) parts.push("", "Pictures the user attached (files you may open): " + images.join(", "));
  parts.push(...tag("request", body.message || ""));
  return parts.join("\n");
}
function assistant({ command, timeoutMs }) {
  const timeout = timeoutMs ?? Number(process.env[ENV.assistantTimeout] || SERVER.assistantTimeoutSeconds) * 1e3;
  const jobs = /* @__PURE__ */ new Map();
  const sessions = /* @__PURE__ */ new Map();
  const newId = () => import_node_crypto.default.randomBytes(8).toString("hex");
  const emit = (job, line) => {
    job.lines.push(line);
    for (const f of job.listeners) f(line);
  };
  function savePictures(list) {
    if (!Array.isArray(list) || !list.length) return { dir: "", files: [] };
    const dir = import_node_fs4.default.mkdtempSync(import_node_path4.default.join(import_node_os2.default.tmpdir(), "markdrawdown-ask-")), files = [];
    list.slice(0, SERVER.assistantPictures).forEach((img, i) => {
      const ext = extOf(img.type);
      if (!ext || typeof img.data !== "string") return;
      const f = import_node_path4.default.join(dir, "picture-" + (i + 1) + "." + ext);
      import_node_fs4.default.writeFileSync(f, Buffer.from(img.data, "base64"));
      files.push(f);
    });
    return { dir, files };
  }
  function start(body, context) {
    const id = newId();
    const session = body.session && sessions.has(body.session) ? body.session : newId();
    const history = sessions.get(session) || [];
    const job = { lines: [], done: false, listeners: /* @__PURE__ */ new Set() };
    jobs.set(id, job);
    emit(job, { type: "job", id });
    const pics = savePictures(body.images);
    emit(job, { type: "status", text: "Asking the assistant" });
    const child = (0, import_node_child_process.spawn)(command, { shell: true, env: { ...process.env, [ENV.images]: pics.dir }, stdio: ["pipe", "pipe", "pipe"] });
    let out = "", errTail = "";
    const timer = setTimeout(() => child.kill("SIGTERM"), timeout);
    child.stdout.on("data", (d) => {
      const t = d.toString("utf8");
      out += t;
      emit(job, { type: "delta", text: t });
    });
    child.stderr.on("data", (d) => {
      errTail = (errTail + d.toString("utf8")).slice(-4e3);
      for (const line of d.toString("utf8").split("\n").map((s) => s.trim()).filter(Boolean)) emit(job, { type: "status", text: line.slice(0, 200) });
    });
    child.stdin.on("error", () => {
    });
    child.stdin.end(promptOf(body, history, pics.files, context));
    child.on("close", (code) => {
      clearTimeout(timer);
      if (pics.dir) import_node_fs4.default.rmSync(pics.dir, { recursive: true, force: true });
      const text = unwrapAnswer(out);
      if (code === 0 && text) {
        sessions.set(session, [...history, { who: "user", text: body.message || "" }, { who: "assistant", text }].slice(-12));
        emit(job, { type: "done", text, session });
      } else {
        const why = code === 0 ? "The assistant answered nothing." : "The assistant command stopped (exit " + code + "). " + errTail.trim().split("\n").slice(-3).join(" ").slice(0, 300);
        emit(job, { type: "error", error: why, session });
      }
      job.done = true;
      for (const f of job.listeners) f(null);
      setTimeout(() => jobs.delete(id), SERVER.keepJobsMs).unref();
    });
    return id;
  }
  function stream2(id, res) {
    const job = jobs.get(id);
    if (!job) {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "No such question (it ended over 30 minutes ago, or the server restarted)." }));
      return;
    }
    res.writeHead(200, { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" });
    const write = (line) => res.write(JSON.stringify(line) + "\n");
    job.lines.forEach(write);
    if (job.done) {
      res.end();
      return;
    }
    const f = (line) => {
      if (line) write(line);
      else {
        job.listeners.delete(f);
        res.end();
      }
    };
    job.listeners.add(f);
    res.on("close", () => job.listeners.delete(f));
  }
  return { start, stream: stream2 };
}

// src/server/server.ts
var TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".md": "text/markdown; charset=utf-8",
  ".webmanifest": "application/manifest+json"
};
var MARKDOWN = "text/markdown; charset=utf-8";
var PAGE = PAGE_HEADER[0].toLowerCase();
var VER = VERSION_HEADER.toLowerCase();
var status = (message, code) => Object.assign(new Error(message), { status: code });
function optionsFromEnv(env = process.env) {
  return {
    notes: env[ENV.notes] || SERVER.notes,
    password: env[ENV.password] || "",
    assistant: env[ENV.assistant] || "",
    readOnly: /^(1|true|yes)$/i.test(env[ENV.readOnly] || ""),
    rescan: Number(env[ENV.rescan] || SERVER.rescanSeconds)
  };
}
async function createServer(options = {}) {
  const o = { ...optionsFromEnv(), log: () => {
  }, ...options };
  import_node_fs5.default.mkdirSync(o.notes, { recursive: true });
  const backend = fsBackend(o.notes);
  if (o.readOnly) Object.assign(backend, { readOnly: true });
  const store = await notesStore(backend).ready();
  const guide = formatGuide();
  const ask = o.assistant ? assistant({ command: o.assistant }) : null;
  const clients = /* @__PURE__ */ new Set();
  store.watch((what) => {
    const data = "data: " + JSON.stringify(what) + "\n\n";
    for (const res of clients) res.write(data);
  });
  let pending = null;
  const rescan = () => {
    pending ||= setTimeout(() => {
      pending = null;
      store.refresh().catch(() => {
      });
    }, 300);
  };
  const unwatch = backend.watch(rescan);
  const timer = setInterval(rescan, Math.max(1, o.rescan) * 1e3);
  const ping = setInterval(() => {
    for (const res of clients) res.write(": ping\n\n");
  }, SERVER.eventsPingMs);
  function send(res, code, body2, headers = {}) {
    const h = { "Cache-Control": "no-store", ...headers };
    if (body2 != null && typeof body2 === "object" && !Buffer.isBuffer(body2)) {
      h["Content-Type"] = "application/json";
      body2 = JSON.stringify(body2);
    }
    res.writeHead(code, h);
    res.end(body2);
  }
  const notFound = (res) => send(res, 404, "Not found", { "Content-Type": "text/plain" });
  const notAllowed = (res) => send(res, 405, { error: "Not allowed." });
  function fail(res, e) {
    if (e?.conflict) return send(res, 409, e.text, { "Content-Type": MARKDOWN, [VERSION_HEADER]: e.version });
    if (e?.taken) return send(res, 409, { error: e.message });
    if (e instanceof SyntaxError) return send(res, 400, { error: e.message });
    if (e?.status) return send(res, e.status, { error: e.message });
    o.log("error", e?.stack || e);
    return send(res, 500, { error: "Something went wrong on the server." });
  }
  const body = (req, limit) => new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) {
        reject(status("Too big.", 413));
        req.destroy();
      } else chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
  const json = async (req, limit) => JSON.parse((await body(req, limit)).toString("utf8") || "{}");
  const versionOf = (req) => String(req.headers[VER] || "0");
  function authorized(req) {
    if (!o.password) return true;
    const m = /^Basic (.+)$/.exec(req.headers.authorization || "");
    if (!m) return false;
    const given = Buffer.from(Buffer.from(m[1], "base64").toString("utf8").replace(/^[^:]*:/, ""));
    const want = Buffer.from(o.password);
    return given.length === want.length && import_node_crypto2.default.timingSafeEqual(given, want);
  }
  function serveFile(res, file, cache = "no-cache") {
    import_node_fs5.default.stat(file, (err, st) => {
      if (err || !st.isFile()) return notFound(res);
      res.writeHead(200, { "Content-Type": TYPES[import_node_path5.default.extname(file)] || "application/octet-stream", "Content-Length": st.size, "Cache-Control": cache });
      import_node_fs5.default.createReadStream(file).pipe(res);
    });
  }
  async function pictures(req, res, address, fromPage) {
    if (req.method === "GET") {
      const bytes = await store.files.bytes(address);
      if (bytes == null) return notFound(res);
      return send(res, 200, Buffer.from(bytes), { "Content-Type": store.files.type(address), "Cache-Control": "no-cache", "Content-Security-Policy": "sandbox" });
    }
    if (req.method !== "PUT") return notAllowed(res);
    if (!fromPage) return send(res, 403, { error: "Only the MarkDrawDown page can do that." });
    const data = await body(req, LIMITS.pictureBytes + 1024);
    if (/\.excalidraw$/i.test(address)) await store.files.write(address, data.toString("utf8"));
    else await store.files.upload(address, data);
    return send(res, 204);
  }
  async function notes(req, res, url) {
    const p = url.pathname;
    if (p === "/notes/" && req.method === "GET") return send(res, 200, await store.list(Object.fromEntries(url.searchParams)));
    if (p === "/notes/move" && req.method === "POST") {
      const b = await json(req, 64 * 1024);
      await store.move(String(b.from || ""), String(b.to || ""), b.version);
      return send(res, 204);
    }
    if (p === "/notes/.pins") {
      if (req.method === "GET") {
        const v = await store.pins.read();
        return send(res, 200, { pins: v.pins }, { [VERSION_HEADER]: v.version });
      }
      if (req.method !== "PUT") return notAllowed(res);
      const b = await json(req, 256 * 1024);
      const r = await store.pins.write(Array.isArray(b.pins) ? b.pins : [], versionOf(req));
      return send(res, 204, null, { [VERSION_HEADER]: r.version });
    }
    if (!p.endsWith(".md")) return send(res, 404, { error: "Not found." });
    const notePath = decodePath(p.slice("/notes/".length));
    if (req.method === "GET") {
      if (url.searchParams.has("drafts")) return send(res, 200, await store.drafts(notePath));
      const n = await store.read(notePath);
      return n ? send(res, 200, n.text, { "Content-Type": MARKDOWN, [VERSION_HEADER]: n.version }) : send(res, 404, { error: "No such note." });
    }
    if (req.method === "PUT") {
      const r = await store.write(notePath, (await body(req, LIMITS.noteBytes)).toString("utf8"), versionOf(req));
      return send(res, 204, null, { [VERSION_HEADER]: r.version });
    }
    if (req.method === "DELETE") {
      await store.remove(notePath, versionOf(req));
      return send(res, 204);
    }
    return notAllowed(res);
  }
  async function handle(req, res) {
    const url = new URL(req.url || "/", "http://x");
    const p = url.pathname;
    const fromPage = req.headers[PAGE] === PAGE_HEADER[1];
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "same-origin");
    if (!authorized(req)) return send(res, 401, "Sign in to see these notes.", { "WWW-Authenticate": 'Basic realm="MarkDrawDown", charset="UTF-8"', "Content-Type": "text/plain" });
    if (req.method === "GET" && (p === "/" || p === "/index.html")) return serveFile(res, import_node_path5.default.join(ROOT, "app", "index.html"));
    if (req.method === "GET" && /^\/(app|dist)\//.test(p)) {
      const file = import_node_path5.default.join(ROOT, import_node_path5.default.normalize(decodeURIComponent(p)).replace(/^(\.\.[/\\])+/, ""));
      const inside = (dir) => file.startsWith(dir + import_node_path5.default.sep);
      if (!(inside(import_node_path5.default.join(ROOT, "app")) || inside(DIST)) || inside(import_node_path5.default.join(DIST, "node"))) return notFound(res);
      return serveFile(res, file, p.startsWith("/dist/vendor/") ? "public, max-age=86400" : "no-cache");
    }
    if (req.method === "GET" && p === "/healthz") return send(res, 200, { ok: true, notes: store.index.size });
    if (p.startsWith("/pictures/")) return pictures(req, res, decodeURIComponent(p), fromPage);
    if (p === "/events" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", "X-Accel-Buffering": "no" });
      res.write("retry: 3000\n\n");
      clients.add(res);
      req.on("close", () => clients.delete(res));
      return;
    }
    if (p === "/export" && req.method === "GET") {
      const q = (k) => url.searchParams.get(k) || "";
      const note = q("path");
      if (note && !await store.read(note)) return notFound(res);
      const d = await exportDownload({ notes: backend.root, group: q("group"), note, title: q("title"), zip: q("format") === "zip" });
      const ascii = d.name.replace(/[^\x20-\x7e]|"/g, "_");
      return send(res, 200, typeof d.body === "string" ? d.body : Buffer.from(d.body), { "Content-Type": d.type, "Content-Disposition": 'attachment; filename="' + ascii + `"; filename*=UTF-8''` + encodeURIComponent(d.name) });
    }
    if (!fromPage) return send(res, 403, { error: "Only the MarkDrawDown page can do that (it sends " + PAGE_HEADER.join(": ") + ")." });
    if (p === "/ask") {
      if (req.method === "GET") return send(res, 200, { available: !!ask });
      if (!ask) return send(res, 404, { error: "No assistant: set " + ENV.assistant + " to a command." });
      const id = ask.start(await json(req, LIMITS.assistantRequestBytes), { guide, instructions: await store.instructions() });
      return ask.stream(id, res);
    }
    if (p.startsWith("/ask/") && req.method === "GET") return ask ? ask.stream(p.slice(5), res) : send(res, 404, { error: "No assistant." });
    if (p === "/drafts/" && req.method === "GET") return send(res, 200, await store.allDrafts());
    const dm = /^\/drafts\/(.+\.md)\/([^/]+)$/.exec(p);
    if (dm) {
      const notePath = decodePath(dm[1]), id = decodeURIComponent(dm[2]);
      if (req.method === "GET") {
        const t = await store.readDraft(notePath, id);
        return t == null ? send(res, 404, { error: "No such draft." }) : send(res, 200, t, { "Content-Type": MARKDOWN });
      }
      if (req.method === "DELETE") {
        await store.dropDraft(notePath, id);
        return send(res, 204);
      }
      return notAllowed(res);
    }
    if (p.startsWith("/notes/")) return notes(req, res, url);
    return send(res, 404, { error: "Not found." });
  }
  const server = import_node_http.default.createServer((req, res) => handle(req, res).catch((e) => fail(res, e)));
  const close = () => new Promise((resolve) => {
    clearInterval(timer);
    clearInterval(ping);
    if (pending) clearTimeout(pending);
    unwatch();
    for (const r of clients) r.end();
    server.close(() => resolve());
    server.closeAllConnections?.();
  });
  return { server, store, close };
}

// src/server/cli.ts
var HELP = `MarkDrawDown: Markdown notes with code, math, diagrams, charts, slideshows and sketches.

  markdrawdown serve  [--notes DIR] [--port ${SERVER.port}] [--host 0.0.0.0] [--mdns NAME]   the app and the notes over HTTP
  markdrawdown mcp    [--notes DIR]                                   an MCP server (stdio) for assistants
  markdrawdown mdns   [--name ${MDNS.name}]                                 only announce NAME.local on the home network
  markdrawdown export [--notes DIR] --out FILE [--group G/ | --note PATH] [--zip] [--title T]
                 one .mdd.html file to open anywhere, or the files as a .zip (--zip, or FILE ending in .zip)
  markdrawdown site   [--notes DIR] --out DIR [--title T]             a read-only website of the notes

The notes folder defaults to $${ENV.notes}, else ${SERVER.notes}. The server also reads:
  ${ENV.port}, ${ENV.host}            where to listen (default ${SERVER.host}:${SERVER.port})
  ${ENV.password}    ask for this password (HTTP Basic, any user name)
  ${ENV.assistant}   a command for the in-page chat; it reads the request on stdin, writes the note on stdout
  ${ENV.readOnly}=1  nothing can be changed from the page
  ${ENV.mdns}=NAME   answer for NAME.local on the home network (multicast DNS)
`;
function main(argv) {
  const args = [...argv];
  const cmd = args[0] && !args[0].startsWith("-") ? args.shift() : "help";
  const opt = (name, fallback = "") => {
    const i = args.indexOf("--" + name);
    return i >= 0 && args[i + 1] != null ? args[i + 1] : fallback;
  };
  const notes = import_node_path6.default.resolve(opt("notes", process.env[ENV.notes] || SERVER.notes));
  const onStop = (fn) => {
    for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => fn().then(() => process.exit(0)));
  };
  const mdnsOf = (name) => {
    if (!validName(name)) throw new Error('An mDNS name is one label: lowercase letters, digits and dashes (got "' + name + '").');
    return announcer({ name, log: (...a) => console.error(...a) });
  };
  if (cmd === "serve") return (async () => {
    const port = Number(opt("port", process.env[ENV.port] || String(SERVER.port)));
    const host = opt("host", process.env[ENV.host] || SERVER.host);
    const mdnsName = opt("mdns", process.env[ENV.mdns] || "");
    const mdns = mdnsName ? mdnsOf(mdnsName) : null;
    const { server, store, close } = await createServer({ notes, log: (...a) => console.error(...a) });
    server.listen(port, host, async () => {
      console.log("MarkDrawDown " + VERSION + ": " + store.index.size + " notes in " + notes);
      console.log("Open http://" + (host === "0.0.0.0" ? "localhost" : host) + ":" + port + "/");
      if (mdns && await mdns.start()) console.log("Also at http://" + mdns.host + (port === 80 ? "" : ":" + port) + "/");
      if (process.env[ENV.assistant]) console.log("Assistant: " + process.env[ENV.assistant].split(" ")[0]);
      if (process.env[ENV.password]) console.log("A password is required.");
    });
    onStop(async () => {
      await mdns?.close();
      await close();
    });
  })();
  if (cmd === "mdns") return (async () => {
    const mdns = mdnsOf(opt("name", process.env[ENV.mdns] || MDNS.name));
    if (!await mdns.start()) process.exit(1);
    console.log("Announcing " + mdns.host + " on the home network.");
    onStop(() => mdns.close());
  })();
  if (cmd === "mcp") return run({ notes });
  if (cmd === "export" || cmd === "site") {
    const out = opt("out");
    if (!out) {
      console.error("--out is required.\n\n" + HELP);
      process.exit(2);
    }
    const o = { notes, out: import_node_path6.default.resolve(out), group: opt("group"), note: opt("note"), title: opt("title"), zip: args.includes("--zip") };
    return (cmd === "export" ? exportFile(o) : site(o)).then((r) => console.log(r));
  }
  process.stdout.write(HELP);
  process.exit(cmd === "help" || cmd === "--help" ? 0 : 2);
}
Promise.resolve().then(() => main(process.argv.slice(2))).catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
