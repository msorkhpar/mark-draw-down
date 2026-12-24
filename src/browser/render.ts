// The one Markdown renderer (FORMAT.md says what it draws). marked (GFM) turns Markdown into HTML, Prism colours code,
// KaTeX draws math, Mermaid draws diagrams and charts; the page loads all four before MarkDrawDown.
//
// Math: display as a ```math fence or a "$$" block, inline as $...$ or $`...`$. $...$ is math only when the opening
// "$" is not followed by a space or a digit and the closing one is not preceded by a space (so "$5 and $6" and
// "$HOME and $PATH" stay text). Code never holds math. A formula KaTeX refuses shows as its source, marked as an
// error, so nothing written is lost.
//
// HTML in a note is limited to the tags FORMAT.md lists: anything else is shown as text, and attributes are kept only
// where they cannot run anything. Notes in a shared folder or an export may come from someone else. Links and
// pictures keep only safe addresses.
import type { Tokens } from "marked";
import { MERMAID_BASE, MERMAID_SERIES } from "../core/config";
import { splitFences } from "../core/fences";
import { shown } from "../core/note-file";
import { esc } from "../core/text";
import { sketch } from "./sketch/sketch";

const ALIASES: Record<string, string> = { node: "javascript", nodejs: "javascript", "node.js": "javascript", py: "python", ts: "typescript", js: "javascript",
  kt: "kotlin", sh: "bash", shell: "bash", zsh: "bash", yml: "yaml", html: "markup", xml: "markup" };

export interface RenderConfig { mermaidTheme: string; resolve: (src: string) => string }
let config: RenderConfig = { mermaidTheme: "dark", resolve: src => src };
export function configure(next?: Partial<RenderConfig>) { config = { ...config, ...next }; drawn.clear(); mermaidReady = false; }

/** A fence tag's Prism grammar id, or null when Prism has none. */
export function langOf(tag?: string | null): string | null {
  const t = String(tag || "").trim().toLowerCase().split(/\s/)[0];
  const id = ALIASES[t] || t;
  return id && typeof Prism !== "undefined" && Prism.languages[id] && typeof Prism.languages[id] === "object" ? id : null;
}
const colour = (code: string, id: string | null) => id ? Prism.highlight(code, Prism.languages[id], id) : esc(code);
/** Source shown as code, marked as refused, with the reason. */
export const failed = (src: string, why: string, block = true) =>
  block ? '<pre class="math-error" title="' + esc(why) + '"><code>' + esc(src) + "</code></pre>" : '<span class="math-error" title="' + esc(why) + '"><code>' + esc(src) + "</code></span>";

function math(tex: string, display: boolean) {
  try { return katex.renderToString(tex, { displayMode: display, throwOnError: true, output: "htmlAndMathml" }); }
  catch (e) { return failed(tex, (e as Error)?.message || "KaTeX could not draw this", display); }
}

// ---- Safe addresses and HTML ----
// The scheme as a browser reads it: browsers drop tabs, line breaks and spaces from a URL ("java\tscript:").
const schemeOf = (u: string) => { const m = /^([a-z][\w+.-]*):/i.exec(String(u).replace(/[\u0000-\u0020\u007f]/g, "")); return m ? m[1].toLowerCase() : ""; };
/** A link: the web, mail, or an address on the same site. Never javascript:, data: or the like. */
export function safeLink(href?: string | null): string {
  const h = String(href || "").trim(), s = schemeOf(h);
  return h && (!s || s === "http" || s === "https" || s === "mailto") ? h : "#blocked";
}
/** A picture: the web, a path on the same site, or an embedded picture (an offline export). null when refused. */
export function safePicture(src?: string | null): string | null {
  const s = String(src || "").trim();
  if (/^data:image\/(png|jpeg|gif|webp|svg\+xml);base64,[a-z0-9+/=\s]+$/i.test(s)) return s;
  const scheme = schemeOf(s);
  if (!s || (scheme && scheme !== "http" && scheme !== "https") || /^[\\/]{2}/.test(s)) return null;
  return config.resolve(s);
}
const ALLOWED: Record<string, string[]> = {
  details: ["open"], summary: [], kbd: [], sub: [], sup: [], mark: [], br: [], abbr: ["title"], ins: [], del: [],
  img: ["src", "alt", "title", "width", "height"],
};
/** Raw HTML from a note: comments dropped, allowed tags kept with their harmless attributes, the rest shown as text. */
export function sanitizeHtml(html: string): string {
  return String(html)
    .replace(/<!--[\s\S]*?(?:-->|$)/g, "")
    .replace(/<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|<|>/g, (all, close: string, name: string, attrs: string) => {
      if (!name) return all === "<" ? "&lt;" : "&gt;";
      const tag = name.toLowerCase();
      if (!ALLOWED[tag]) return esc(all);
      if (close) return "</" + tag + ">";
      let out = "<" + tag;
      for (const m of (attrs || "").matchAll(/([a-zA-Z_:][\w:.-]*)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'=<>`]+))?/g)) {
        const key = m[1].toLowerCase();
        if (!ALLOWED[tag].includes(key)) continue;
        let value: string | null = m[2] == null ? "" : m[2].replace(/^["']|["']$/g, "");
        if (key === "src" && (value = safePicture(value)) == null) continue;
        if ((key === "width" || key === "height") && !/^\d{1,4}%?$/.test(value)) continue;
        out += m[2] == null ? " " + key : " " + key + '="' + esc(value) + '"';
      }
      return out + (/\/\s*$/.test(attrs || "") ? " />" : ">");
    });
}

// ---- marked, with math, diagrams, slideshows and sketches ----
const DEFAULTS = { inlineLang: null as string | null, math: true };
let opts = { ...DEFAULTS };
// The closing "$" may not be followed by a letter, digit, "$" or "{" ("$HOME/$USER", Kotlin's "$first$last").
const INLINE_MATH = /^\$(?![\s\d$])((?:\\.|[^\\$\n])+?)(?<!\s)\$(?![\w${])/;
const TICK_MATH = /^\$`([^`\n]+)`\$/;
const placeholder = (cls: string, text: string) => '<div class="' + cls + '" data-src="' + esc(text.replace(/\n$/, "")) + '"></div>\n';

let parser: InstanceType<typeof marked.Marked> | null = null;
function md() {
  if (parser) return parser;
  parser = new marked.Marked({ gfm: true });
  parser.use({
    extensions: [
      {
        name: "mathBlock", level: "block",
        start: src => opts.math ? src.match(/^\$\$/m)?.index : undefined,
        tokenizer(src) {
          if (!opts.math) return;
          const m = /^ {0,3}\$\$[ \t]*\n([\s\S]+?)\n {0,3}\$\$[ \t]*(?:\n+|$)/.exec(src);
          if (m) return { type: "mathBlock", raw: m[0], text: m[1] };
        },
        renderer: t => math(t.text, true) + "\n",
      },
      {
        name: "mathInline", level: "inline",
        // An opening "$" right after a letter or digit ("x$y$") is not math.
        start: src => { if (!opts.math) return; const m = /(^|[^\w$])\$/.exec(src); return m ? m.index + m[1].length : undefined; },
        tokenizer(src, tokens) {
          if (!opts.math) return;
          const before = tokens && tokens.length ? tokens[tokens.length - 1].raw || "" : "";
          if (/[\w$]$/.test(before) && !TICK_MATH.test(src)) return;
          const m = TICK_MATH.exec(src) || INLINE_MATH.exec(src);
          if (m) return { type: "mathInline", raw: m[0], text: m[1] };
        },
        renderer: t => math(t.text, false),
      },
    ],
    renderer: {
      code({ text, lang }: Tokens.Code) {
        const tag = String(lang || "").trim().split(/\s/)[0], low = tag.toLowerCase();
        if (opts.math && low === "math") return math(text, true) + "\n";
        if (low === "slides") return slides(text);
        // Diagrams and sketches are drawn by draw() once the HTML is in the page (they draw asynchronously).
        if (low === "mermaid") return placeholder("mermaid-diagram", text);
        if (low === "sketch") return placeholder("sketch-diagram", text);
        const id = langOf(tag);
        const cls = tag ? ' class="language-' + esc(id || low) + '"' : "";
        return "<pre" + cls + "><code" + cls + ">" + colour(text.replace(/\n$/, ""), id) + "</code></pre>\n";
      },
      html({ text }: Tokens.HTML | Tokens.Tag) { return sanitizeHtml(text); },
      // A web link opens in a new tab (the page, or a note being written, stays where it is).
      link({ href, title, tokens }: Tokens.Link) {
        const h = safeLink(href);
        const out = /^https?:/i.test(h) ? ' target="_blank" rel="noopener"' : "";
        return '<a href="' + esc(h) + '"' + (title ? ' title="' + esc(title) + '"' : "") + out + ">" + this.parser.parseInline(tokens) + "</a>";
      },
      image({ href, title, text }: Tokens.Image) {
        const src = safePicture(href);
        if (src == null) return esc(text || "");
        return '<img src="' + esc(src) + '" alt="' + esc(text || "") + '"' + (title ? ' title="' + esc(title) + '"' : "") + ">";
      },
      codespan({ text }: Tokens.Codespan) {
        const id = opts.inlineLang ? langOf(opts.inlineLang) : null;
        return "<code" + (id ? ' class="language-' + id + '"' : "") + ">" + colour(text, id) + "</code>";
      },
    },
  });
  return parser;
}

// ---- Slideshow, a ```slides fence, one slide a line: ![What this step shows](/pictures/<note path>/<name>-1.png). The
// caption is the alt text (`code` in it allowed); a line without a picture is a slide of text. Every slide's picture
// loads with the note and all slides share one grid cell, so the frame keeps the tallest slide's height.
export const SLIDE = /^!\[([^\]\n]*)\]\(\s*<?([^\s<>()]+)>?(?:\s+"[^"\n]*")?\s*\)$/;
export const parseSlides = (text: string) => String(text || "").split("\n").map(l => l.trim()).filter(Boolean).map(line => {
  const m = SLIDE.exec(line);
  return m ? { caption: m[1], src: m[2] } : { caption: line };
});
function slides(text: string) {
  const items = parseSlides(text);
  if (!items.length) return "";
  const caption = (c: string) => esc(c).replace(/`([^`]+)`/g, "<code>$1</code>");
  const figs = items.map((it, i) => {
    const src = it.src ? safePicture(it.src) : null;
    return '<figure class="slide"' + (i ? " hidden" : "") + ">" + (src ? '<img src="' + esc(src) + '" alt="' + esc(it.caption) + '">' : "") +
      (it.caption ? "<figcaption>" + caption(it.caption) + "</figcaption>" : "") + "</figure>";
  }).join("");
  const go = (to: string, label: string, title: string, text: string, off: boolean) =>
    '<button type="button" class="slide-go" data-go="' + to + '" aria-label="' + label + '" title="' + title + '"' + (off ? " disabled" : "") + ">" + text + "</button>";
  return '<div class="slideshow" tabindex="0" data-at="1" data-n="' + items.length + '"><div class="slides">' + figs + "</div>" +
    '<div class="slide-bar">' + go("first", "First slide", "First slide", "⏮", true) + go("prev", "Previous slide", "Previous (←)", "‹", true) +
    '<span class="slide-count"><b>1</b> / ' + items.length + "</span>" + go("next", "Next slide", "Next (→)", "›", items.length < 2) + "</div></div>\n";
}
/** A slideshow's buttons and arrow keys, for every one on the page however it got there: one listener on the document. */
function slideGo(show: HTMLElement, go?: string) {
  const n = +show.dataset.n!, at = +show.dataset.at! || 1;
  const to = go === "first" ? 1 : go === "prev" ? Math.max(1, at - 1) : go === "next" ? Math.min(n, at + 1) : at;
  show.dataset.at = String(to);
  show.querySelectorAll<HTMLElement>(".slides > .slide").forEach((f, i) => { f.hidden = i + 1 !== to; });
  show.querySelector(".slide-count b")!.textContent = String(to);
  const b = (g: string) => show.querySelector<HTMLButtonElement>('[data-go="' + g + '"]')!;
  b("first").disabled = b("prev").disabled = to === 1;
  b("next").disabled = to === n;
}
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("click", e => {
    const b = (e.target as Element).closest?.<HTMLElement>(".slideshow .slide-go");
    if (b) slideGo(b.closest<HTMLElement>(".slideshow")!, b.dataset.go);
  });
  document.addEventListener("keydown", e => {
    const show = e.target as HTMLElement;
    if (!show.classList?.contains("slideshow") || e.altKey || e.ctrlKey || e.metaKey) return;
    const go = ({ ArrowLeft: "prev", ArrowRight: "next", Home: "first" } as Record<string, string>)[e.key];
    if (go) { e.preventDefault(); slideGo(show, go); }
  });
}

/** Markdown to HTML. `inlineLang`: colour inline `code` in that language. `math: false` leaves dollars alone. The note's
 * header and tags lines are not shown. */
export function render(text: string, options?: Partial<typeof DEFAULTS>): string {
  opts = { ...DEFAULTS, ...options };
  try { return md().parse(shown(String(text || "").replace(/\r/g, ""))) as string; } finally { opts = { ...DEFAULTS }; }
}

// ---- Diagrams: each placeholder render() left is drawn, Mermaid's from a cache when the same source was drawn before
// (a live preview does not flicker while typing elsewhere). Without Mermaid the source shows as code.
const drawn = new Map<string, string>();
let mermaidReady = false, diagramNo = 0;
export function mermaidSettings() {
  const dark = config.mermaidTheme === "dark", vars: Record<string, string> = {};
  (dark ? MERMAID_SERIES.dark : MERMAID_SERIES.light).forEach((c, i) => { vars["cScale" + i] = c; vars["cScaleLabel" + i] = dark ? "#ffffff" : "#1c2033"; vars["pie" + (i + 1)] = c; });
  return { ...MERMAID_BASE, theme: config.mermaidTheme, themeVariables: vars };
}
const asCode = (src: string) => "<pre><code>" + esc(src) + "</code></pre>";
export async function draw(root?: ParentNode | null) {
  const within = root || document;
  // Sketches draw themselves, each on its own time.
  for (const box of within.querySelectorAll<HTMLElement>(".sketch-diagram:not([data-drawn])")) { box.dataset.drawn = "1"; sketch.draw(box); }
  const boxes = [...within.querySelectorAll<HTMLElement>(".mermaid-diagram:not([data-drawn])")];
  if (!boxes.length) return;
  const can = typeof mermaid !== "undefined";
  if (can && !mermaidReady) { mermaid.initialize(mermaidSettings()); mermaidReady = true; }
  for (const box of boxes) {
    const src = box.dataset.src || "";
    box.dataset.drawn = "1";
    if (!can) { box.innerHTML = asCode(src); continue; }
    if (drawn.has(src)) { box.innerHTML = drawn.get(src)!; continue; }
    try {
      const { svg } = await mermaid.render("mmd-" + ++diagramNo, src);
      if (drawn.size > 200) drawn.clear();
      drawn.set(src, svg);
      box.innerHTML = svg;
    } catch (e) {
      const why = String((e as Error)?.message || e);
      box.innerHTML = failed(src, why || "Mermaid could not draw this") + '<p class="mermaid-error">' + esc(why.split("\n")[0]) + "</p>";
      document.getElementById("dmmd-" + diagramNo)?.remove();   // Mermaid leaves its failed attempt in the body
    }
  }
}
/** Every diagram and sketch on the page again (the theme changed). */
export function redraw() {
  for (const box of document.querySelectorAll<HTMLElement>(".mermaid-diagram[data-drawn], .sketch-diagram[data-drawn]")) delete box.dataset.drawn;
  draw(document);
}
/** Rendered Markdown in `box`, with its diagrams drawn. */
export function show(box: HTMLElement, text: string, options?: Partial<typeof DEFAULTS>) {
  box.innerHTML = render(text, options);
  draw(box);
}

// ---- Text from an assistant is text from the web as much as from the assistant: pages it read could have put HTML in
// it. The renderer already limits HTML; this also takes tags that run or load things out of plain text, so a draft
// copied elsewhere carries none. Fenced blocks and `inline code` are left exactly as they are.
const BAD_TAG = /<(\/?)(script|iframe|frame|object|embed|style|link|meta|base|form|svg|math|template)\b/gi;
const defangText = (t: string) => t
  .replace(BAD_TAG, "&lt;$1$2")
  .replace(/<[a-z][^>]*>/gi, tag => tag
    .replace(/\s(on[a-z]+)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src|xlink:href|action|formaction)\s*=\s*(["']?)\s*(javascript|vbscript|data):/gi, "$1=$2#blocked:"))
  .replace(/\]\(\s*<?\s*(javascript|vbscript|data):/gi, "](#blocked:");
export const defang = (text: string) => splitFences(String(text))
  .map(p => p.code ? p.text : p.text.split(/(`+[^`]*?`+)/).map((s, j) => j % 2 ? s : defangText(s)).join(""))
  .join("\n");

export const md_ = { render, draw, show, langOf, defang, sanitizeHtml, safeLink, safePicture, configure, mermaidSettings, redraw };
