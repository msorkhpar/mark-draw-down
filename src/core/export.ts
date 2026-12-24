// The app's page, and the .mdd.html file: one HTML file holding notes, to open by double-clicking. The notes are
// inside it as Markdown, one <script type="text/markdown"> each, so the file can be imported back and its text read
// with no network. Pictures and drawings are inside too (base64 JSON). The app's JS and CSS come from `assets`: a
// version-pinned CDN address for a file to send around, or a relative folder for a website.
import { FILES, IMPORT_MAP, PAGE_SCRIPTS, PAGE_STYLES, THEME_KEY, VERSION } from "./config";
import { fileName, groupPath, stem } from "./note-file";
import { esc, fromBase64, slug, toBase64, unesc } from "./text";

// Inside a <script> the only thing to avoid is "</script" (and "<!--"): one more "\" after "<" for each such place,
// taken off again when read, so any text comes back exactly.
const hide = (s: string) => s.replace(/<(\\*)(\/?script|!--)/gi, "<\\$1$2");
const unhide = (s: string) => s.replace(/<\\(\\*)(\/?script|!--)/gi, "<$1$2");

/** Which files an export holds: notes, pictures and drawings, pins and manual orders; never drafts. */
export const bundleWanted = (p: string) => !p.startsWith(FILES.drafts) &&
  (/\.md$/i.test(p) || p.startsWith("pictures/") || p === FILES.pins || p === FILES.order || p.endsWith("/" + FILES.order));

/** What an export holds: one note, a group (with its subgroups), or every note. */
export interface ExportScope { note?: string; group?: string }
/** Whether a file belongs to an export of `scope`: the notes, their pictures and drawings, the pins, the manual orders
 * of the groups in it (a single note takes none); never drafts. */
export function inScope(p: string, scope: ExportScope = {}): boolean {
  if (!bundleWanted(p)) return false;
  if (p === FILES.pins) return true;
  if (scope.note) return p === scope.note || p.startsWith("pictures/" + stem(scope.note) + "/");
  if (scope.group) { const g = groupPath(scope.group); return p.startsWith(g) || p.startsWith("pictures/" + g); }
  return true;
}
export const pickFiles = <T>(files: Record<string, T>, scope: ExportScope = {}) =>
  Object.fromEntries(Object.entries(files).filter(([p]) => inScope(p, scope)));
/** A file name for an export: from the note, the group or the title; zips carry the date ("systems-2026-12-24.zip"). */
export function exportName(format: "html" | "zip", o: ExportScope & { title?: string }, when = new Date()) {
  const base = slug(o.note ? stem(fileName(o.note)) : o.group ? o.group.replace(/\/$/, "").replace(/\//g, "-") : o.title || "notes", { unicode: true, max: 70 }) || "notes";
  const day = when.getFullYear() + "-" + String(when.getMonth() + 1).padStart(2, "0") + "-" + String(when.getDate()).padStart(2, "0");
  return format === "zip" ? base + "-" + day + ".zip" : base + ".mdd.html";
}

// The theme before anything is drawn, so a light page never flashes dark.
const THEME_BOOT = `<script>(function(d){var t="system";try{t=localStorage.getItem(${JSON.stringify(THEME_KEY)})||t}catch(e){}d.dataset.mddTheme=t;` +
  `d.dataset.mddScheme=t==="system"?(window.matchMedia&&matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):t})(document.documentElement)</script>`;

export interface PageOptions {
  /** Where the built files are: "dist/", "markdrawdown/", or a CDN address. */
  assets: string; title?: string; version?: string;
  /** Added to the version on file addresses (a hash of the files): a new build is a new address, even in one release. */
  stamp?: string;
  /** Attributes of the app's element (data-mode...), and what goes inside it and after it. */
  attrs?: Record<string, string>; inside?: string; after?: string; head?: string;
  /** When the code cannot load (offline): a plain list of the notes inside the page, instead of a blank page. */
  fallback?: boolean;
}

// An export opened offline (or before its CDN version is published) has no MarkDrawDown: it says so, and lists the notes
// held in the page, each opening to its Markdown. Plain DOM, no dependencies.
const FALLBACK = (assets: string) => String.raw`(function(){var d=document,b=d.getElementById("markdrawdown-app"),m=d.createElement("div");
m.className="mdd-fallback";m.style.cssText="font:15px/1.5 system-ui,sans-serif;max-width:52rem;margin:2rem auto;padding:0 1rem";
var p=d.createElement("p");p.textContent="MarkDrawDown's code couldn't be loaded from "+${JSON.stringify(assets).replace(/</g, "\\u003c")}+" (offline?). The notes are inside this file as Markdown: open it in a text editor to read them, or try again online.";m.appendChild(p);
d.querySelectorAll('script[type="text/markdown"][data-path]').forEach(function(s){var t=s.textContent.replace(/^\n|\n$/g,"").replace(/<\\(\\*)(\/?script|!--)/gi,"<$1$2"),h=/^\x3c!-- note: [^|]*\|([^|]*)/.exec(t)||/^#[ \t]+(.+)$/m.exec(t),
x=d.createElement("details"),y=d.createElement("summary"),z=d.createElement("pre");y.textContent=(h&&h[1].trim()||s.dataset.path)+"  ("+s.dataset.path+")";z.style.whiteSpace="pre-wrap";z.textContent=t;x.append(y,z);m.appendChild(x)});
b.replaceChildren(m)})()`;
/** An MarkDrawDown page: the libraries, MarkDrawDown, and the app started on #markdrawdown-app. */
export function pageHtml(o: PageOptions): string {
  const a = esc(String(o.assets || "").replace(/\/?$/, "/"));
  // The version on every file's address: a release is a new address, so no browser keeps last release's files.
  const v = "?v=" + encodeURIComponent((o.version || VERSION) + (o.stamp ? "-" + o.stamp : ""));
  const attrs = Object.entries(o.attrs || {}).map(([k, v]) => " " + k + '="' + esc(v) + '"').join("");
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
${PAGE_STYLES.map(f => `<link rel="stylesheet" href="${a}${f}${v}">`).join("\n")}
</head>
<body class="markdrawdown-page">
<div id="markdrawdown-app"${attrs}>${o.inside || ""}</div>
${o.after ? o.after + "\n" : ""}${PAGE_SCRIPTS.map(f => `<script src="${a}${f}${v}"></script>`).join("\n")}
<script>${o.fallback ? `if(window.MarkDrawDown)MarkDrawDown.app(document.getElementById("markdrawdown-app"));else${FALLBACK(String(o.assets || ""))}` : 'MarkDrawDown.app(document.getElementById("markdrawdown-app"));'}</script>
</body>
</html>
`;
}

export interface BundleOptions { files: Record<string, string | Uint8Array>; title?: string; assets: string; version?: string; readOnly?: boolean }
export function exportBundle(o: BundleOptions): string {
  const title = o.title || "Notes";
  const notes: string[] = [], binary: Record<string, string> = {};
  for (const [p, data] of Object.entries(o.files || {}).sort((a, b) => a[0].localeCompare(b[0]))) {
    if (!bundleWanted(p)) continue;
    if (/\.(md|json|excalidraw)$/i.test(p) && typeof data === "string") notes.push('<script type="text/markdown" data-path="' + esc(p) + '">\n' + hide(data) + "\n</script>");
    else binary[p] = toBase64(typeof data === "string" ? new TextEncoder().encode(data) : data);
  }
  return pageHtml({
    assets: o.assets, title, version: o.version, fallback: true,
    attrs: { "data-mode": "bundle", "data-title": title, ...(o.readOnly ? { "data-read-only": "1" } : {}) },
    inside: "\n<noscript><p>These notes open in a browser with JavaScript. Their text is in this file as Markdown (view the page source).</p></noscript>\n",
    after: "<!-- The notes, as Markdown. -->\n" + notes.join("\n") + '\n<script type="application/json" id="markdrawdown-files">' + JSON.stringify(binary) + "</script>",
  });
}

export function readBundle(source: string | Document): { title: string; files: Record<string, string | Uint8Array> } {
  const files: Record<string, string | Uint8Array> = {};
  let doc = source;
  if (typeof source === "string") {
    if (typeof DOMParser === "undefined") {
      // Node: the file is ours, so its shape is known.
      for (const m of source.matchAll(/<script type="text\/markdown" data-path="([^"]*)">\n([\s\S]*?)\n<\/script>/g)) files[unesc(m[1])] = unhide(m[2]);
      const bin = /<script type="application\/json" id="markdrawdown-files">([\s\S]*?)<\/script>/.exec(source);
      for (const [p, b] of Object.entries(bin ? JSON.parse(bin[1]) as Record<string, string> : {})) files[p] = fromBase64(b);
      const t = /<title>([\s\S]*?)<\/title>/.exec(source);
      return { title: t ? unesc(t[1]) : "", files };
    }
    doc = new DOMParser().parseFromString(source, "text/html");
  }
  const d = doc as Document;
  for (const s of d.querySelectorAll<HTMLScriptElement>('script[type="text/markdown"][data-path]')) files[s.dataset.path!] = unhide((s.textContent || "").replace(/^\n/, "").replace(/\n$/, ""));
  const bin = d.getElementById("markdrawdown-files");
  for (const [p, b] of Object.entries(bin ? JSON.parse(bin.textContent || "{}") as Record<string, string> : {})) files[p] = fromBase64(b);
  return { title: d.title || "", files };
}
