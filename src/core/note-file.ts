// A note file's first lines and its path (FORMAT.md, "A note file", "Paths and groups"):
//   <!-- note: <path without .md> | <title> | <link> -->     the header (optional)
//   <!-- tags: a, b -->                                     the tags (optional), right after the header

export interface Header { path: string; title: string; url: string }

/** A header field: no "|", no line break, no "-->" (one pass turns "--->" into "-->", hence the loop). */
export function clean(s: unknown): string {
  let t = String(s ?? "").replace(/\|/g, "/").replace(/[\r\n]+/g, " ").trim();
  while (t.includes("-->")) t = t.replace(/-->/g, "->");
  return t;
}
export const stem = (path: string) => String(path).replace(/\.md$/i, "");
/** A group path as the protocol writes it: no leading "/", one trailing "/". */
export const groupPath = (g: string) => String(g).replace(/^\/+/, "").replace(/\/?$/, "/");
export const fileName = (path: string) => path.split("/").pop() || "";
export const folderOf = (path: string) => path.slice(0, path.lastIndexOf("/") + 1);

export const header = (path: string, title: string, url: string) => "<!-- note: " + stem(path) + " | " + clean(title) + " | " + clean(url) + " -->";
const HEAD = /^\uFEFF?<!-- note: (.*?) \| (.*?) \| (.*?) ?-->[ \t]*(?:\r?\n|$)/;
const TAGS = /^<!-- tags:([^\n]*?)-->[ \t]*(?:\r?\n|$)/;

export function parseHeader(text: string): Header | null {
  const m = HEAD.exec(String(text || ""));
  return m ? { path: m[1] + ".md", title: m[2], url: m[3] } : null;
}
const tagOf = (t: string) => String(t).toLowerCase().trim().replace(/\s+/g, "-").replace(/[^\p{L}\p{N}-]/gu, "").replace(/^-+|-+$/g, "");
export const tagList = (list?: readonly string[] | null) => [...new Set((list || []).map(tagOf).filter(Boolean))];
export const tagsLine = (tags: readonly string[]) => { const t = tagList(tags); return t.length ? "<!-- tags: " + t.join(", ") + " -->" : ""; };

/** Everything the first lines say, and the body after them (LF line ends). */
export function parse(text: string): { header: Header | null; tags: string[]; body: string } {
  let s = String(text || "").replace(/^\uFEFF/, "");
  const head = parseHeader(s);
  if (head) s = s.replace(HEAD, "");
  let tags: string[] = [];
  const t = TAGS.exec(s);
  if (t) { tags = tagList(t[1].split(",")); s = s.replace(TAGS, ""); }
  return { header: head, tags, body: s.replace(/\r\n?/g, "\n") };
}
/** The note without its header line (the tags line stays: the editor shows and edits it), with LF line ends. */
export const body = (text: string) => String(text || "").replace(/^\uFEFF/, "").replace(HEAD, "").replace(/\r\n?/g, "\n");
/** What is rendered: without the header and the tags lines. */
export const shown = (text: string) => parse(text).body;

/** The header's title, else the first "# " heading, else the file name. */
export function titleOf(text: string, path?: string): string {
  const p = parse(text);
  if (p.header && p.header.title) return p.header.title;
  const h = /^#[ \t]+(.+?)[ \t#]*$/m.exec(p.body);
  return h ? h[1].trim() : stem(fileName(String(path || "")));
}

/** `text` (with or without its header line) with its tags line set to `tags`: added, replaced, or gone when empty. */
export function withTags(text: string, tags: readonly string[]): string {
  const s = String(text || "").replace(/^\uFEFF/, "");
  const m = HEAD.exec(s);
  const head = m ? m[0].replace(/\r?\n?$/, "\n") : "";
  const rest = s.slice(m ? m[0].length : 0).replace(TAGS, "");
  const line = tagsLine(tags);
  return head + (line ? line + "\n" : "") + rest;
}
/** A whole note file with its header's title (a header is added when it has none) and its tags set. */
export function withMeta(text: string, path: string, meta: { title: string; tags: readonly string[] }): string {
  const p = parse(text);
  return withTags(header(path, meta.title, p.header ? p.header.url : "") + "\n" + body(text), meta.tags);
}

const SEGMENT = /^(?![.\s])[\p{L}\p{N} ._-]{1,80}(?<![\s.])$/u;
/** 1 to 5 segments, the last ending in .md, nothing hidden, nothing under pictures/. */
export function validPath(path: string): boolean {
  const parts = String(path || "").split("/");
  if (parts.length > 5 || !/\.md$/.test(parts[parts.length - 1])) return false;
  if (parts.length > 1 && parts[0] === "pictures") return false;
  return parts.every((p, i) => SEGMENT.test(i === parts.length - 1 ? stem(p) : p));
}
/** A note file in a folder listing (not hidden, not under pictures/). */
export const isNote = (p: string) => /\.md$/i.test(p) && !p.split("/").some(s => s.startsWith(".")) && !p.startsWith("pictures/");
/** Files kept as text in an export or a snapshot. */
export const isTextFile = (p: string) => /\.(md|json|excalidraw)$/i.test(p);
/** A path as a URL: each segment encoded. */
export const encodePath = (p: string) => String(p).split("/").map(encodeURIComponent).join("/");
export const decodePath = (p: string) => p.split("/").map(decodeURIComponent).join("/");
