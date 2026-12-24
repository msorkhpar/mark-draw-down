// Every setting in one place: limits, picture kinds, pinned versions of what the page loads, server defaults.
declare const __MDD_VERSION__: string;
export const VERSION: string = typeof __MDD_VERSION__ === "string" ? __MDD_VERSION__ : "0.0.0";

export const REPO_URL = "https://github.com/msorkhpar/mark-draw-down";
/** MarkDrawDown's built files for a given version, for exports that are sent around. */
/** The demo of the editor (the README's), pinned to the release: shown where no note is open yet. */
export const demoGifUrl = (version = VERSION) => "https://cdn.jsdelivr.net/gh/msorkhpar/mark-draw-down@v" + version + "/docs/media/demo.gif";
export const cdnUrl = (version = VERSION) => "https://cdn.jsdelivr.net/gh/msorkhpar/mark-draw-down@cdn-v" + version + "/";

/** The header every request from the page sends, and the one carrying a note's version (PROTOCOL.md). */
export const PAGE_HEADER: [string, string] = ["X-MDD", "1"];
export const VERSION_HEADER = "X-Note-Version";

export const LIMITS = {
  noteBytes: 2 * 1024 * 1024,
  pictureBytes: 8 * 1024 * 1024,
  assistantRequestBytes: 40 * 1024 * 1024,
  maxNotes: 20000,
  /** Pictures added in the editor are scaled down past these. */
  uploadSide: 2400,
  uploadBytes: 6 * 1024 * 1024,
  /** Pictures sent to the assistant. */
  chatPictures: 8,
  chatSide: 2000,
  chatBytes: 3 * 1024 * 1024,
  chatMessages: 20,
  snippets: 3,
  snippetWidth: 180,
};

/** Picture kinds a note may hold, by extension: their type and the bytes they start with. */
export const PICTURE_KINDS: Record<string, { mime: string; magic: number[]; at8?: string }> = {
  png: { mime: "image/png", magic: [0x89, 0x50, 0x4e, 0x47] },
  jpg: { mime: "image/jpeg", magic: [0xff, 0xd8, 0xff] },
  gif: { mime: "image/gif", magic: [0x47, 0x49, 0x46, 0x38] },
  webp: { mime: "image/webp", magic: [0x52, 0x49, 0x46, 0x46], at8: "WEBP" },
};

/** Files with a meaning in a notes folder. */
export const FILES = {
  pins: ".mdd/pins.json",
  instructions: ".mdd/instructions.md",
  drafts: ".mdd/drafts/",
  order: ".mdd-order.json",
};

// ---- What the page loads at run time from a CDN (sketches only), pinned ----
export const EXCALIDRAW_URL = "https://esm.sh/@excalidraw/excalidraw@0.18.0/dist/";
export const ELK_URL = "https://esm.sh/elkjs@0.9.3/lib/elk.bundled.js";
const REACT = "https://esm.sh/react@19.0.0", REACT_DOM = "https://esm.sh/react-dom@19.0.0";
/** React for Excalidraw, through the page's import map. */
export const IMPORT_MAP = { imports: { react: REACT, "react/jsx-runtime": REACT + "/jsx-runtime", "react-dom": REACT_DOM, "react-dom/client": REACT_DOM + "/client" } };
const LIB_BASE = "https://raw.githubusercontent.com/excalidraw/excalidraw-libraries/main/libraries/";
/** The icon libraries (libraries.excalidraw.com), searched in this order. */
export const ICON_LIBRARIES = [
  { id: "aws", name: "AWS Architecture Icons", url: LIB_BASE + "childishgirl/aws-architecture-icons.excalidrawlib" },
  { id: "awsless", name: "AWS Serverless Icons v2", url: LIB_BASE + "stojanovic/aws-serverless-icons-v2.excalidrawlib" },
  { id: "logos", name: "IT Logos", url: LIB_BASE + "pclainchard/it-logos.excalidrawlib" },
  { id: "k8s", name: "Kubernetes icons", url: LIB_BASE + "boemska-nik/kubernetes-icons.excalidrawlib" },
  { id: "data", name: "Data Platform", url: LIB_BASE + "chuqbach/data-platform.excalidrawlib" },
  { id: "sysdesign", name: "System Design Components", url: LIB_BASE + "rohanp/system-design.excalidrawlib" },
];
/** Icon sets of single SVG files, fetched one icon at a time (only the icons a sketch uses), pinned: a sketch's
 *  "simple: <slug>" (brand logos, CC0) and "lucide: <name>" (symbols, ISC). tests/fixtures/icon-libraries/ holds
 *  their names at these versions: change both together. */
export const SIMPLE_ICONS_VERSION = "16.41.0";
export const LUCIDE_VERSION = "1.96.0";
export const ICON_SETS: Record<string, { name: string; url: (name: string) => string }> = {
  simple: { name: "Simple Icons", url: n => "https://cdn.jsdelivr.net/npm/simple-icons@" + SIMPLE_ICONS_VERSION + "/icons/" + n + ".svg" },
  lucide: { name: "Lucide", url: n => "https://cdn.jsdelivr.net/npm/lucide-static@" + LUCIDE_VERSION + "/icons/" + n + ".svg" },
};

// ---- Mermaid ----
// Series colours (pie, radar, treemap, mindmap, timeline...): Mermaid's dark theme makes them near black.
export const MERMAID_SERIES = {
  dark: ["#2f6fb0", "#b0892f", "#3f8f5f", "#a04a5a", "#6f5fb0", "#2f9fa0", "#8a6f3a", "#4a7f9f", "#7f4a7f", "#5f8f3f", "#9f5f3a", "#3a5f9f"],
  light: ["#9cc3ec", "#ecd39a", "#a6d8b6", "#e8a9b4", "#c3b8ec", "#9fdcdc", "#e0c69d", "#a9cbe0", "#d6aad6", "#bcdca3", "#ecb796", "#a3b6e0"],
};
/** "dagre" and "classic" keep flowcharts, state, class and ER diagrams laid out as before Mermaid 12. */
export const MERMAID_BASE = { startOnLoad: false, securityLevel: "strict", fontFamily: "inherit", layout: "dagre", look: "classic" };

// ---- The page: what it loads, from the built files (dist/), in order ----
export const PAGE_STYLES = ["vendor/codemirror.css", "vendor/katex.min.css", "markdrawdown.css"];
export const PAGE_SCRIPTS = ["vendor/marked.umd.js", "vendor/prism.js", "vendor/katex.min.js", "vendor/mermaid.min.js", "vendor/codemirror.js", "vendor/cm-modes.js", "markdrawdown.js"];
/** Where the theme is remembered (localStorage). */
export const THEME_KEY = "markdrawdown/theme";

/** dist/vendor/: each output file from one package's files (package.json pins the versions). */
const PRISM = ["core", "clike", "markup", "javascript", "typescript", "java", "python", "kotlin", "sql", "bash", "json", "yaml"];
const CM_MODES = ["addon/mode/overlay.js", "mode/meta.js", "mode/xml/xml.js", "mode/markdown/markdown.js", "mode/gfm/gfm.js",
  "mode/clike/clike.js", "mode/python/python.js", "mode/javascript/javascript.js", "mode/sql/sql.js", "mode/shell/shell.js", "mode/yaml/yaml.js",
  "addon/edit/continuelist.js", "addon/edit/matchbrackets.js", "addon/edit/closebrackets.js"];
export const VENDOR: Record<string, [pkg: string, ...files: string[]]> = {
  "marked.umd.js": ["marked", "lib/marked.umd.js"],
  "prism.js": ["prismjs", ...PRISM.map(c => "components/prism-" + c + ".min.js")],
  "katex.min.js": ["katex", "dist/katex.min.js"],
  "katex.min.css": ["katex", "dist/katex.min.css"],
  "mermaid.min.js": ["mermaid", "dist/mermaid.min.js"],
  "codemirror.js": ["codemirror", "lib/codemirror.js"],
  "codemirror.css": ["codemirror", "lib/codemirror.css"],
  "cm-modes.js": ["codemirror", ...CM_MODES],
};
export const VENDOR_LICENSES: Record<string, string> = { marked: "LICENSE.md", prismjs: "LICENSE", katex: "LICENSE", mermaid: "LICENSE", codemirror: "LICENSE" };

// ---- The server ----
export const ENV = {
  notes: "MDD_NOTES",
  port: "PORT",
  host: "HOST",
  password: "MDD_PASSWORD",
  assistant: "MDD_ASSISTANT",
  readOnly: "MDD_READONLY",
  rescan: "MDD_RESCAN_SECONDS",
  assistantTimeout: "MDD_ASSISTANT_TIMEOUT",
  images: "MDD_IMAGES",
  mdns: "MDD_MDNS",
} as const;
export const SERVER = {
  notes: "./notes",
  port: 4655,
  host: "127.0.0.1",
  rescanSeconds: 3,
  assistantTimeoutSeconds: 600,
  /** How long a finished assistant job can still be replayed. */
  keepJobsMs: 30 * 60 * 1000,
  assistantPictures: 8,
  eventsPingMs: 25000,
};
/** Multicast DNS: <name>.local on the home network (RFC 6762). */
export const MDNS = { name: "markdrawdown", port: 5353, group: "224.0.0.251", ttl: 120, announcements: 3 };
/** The MCP protocol version the stdio server speaks. */
export const MCP_PROTOCOL = "2025-06-18";
