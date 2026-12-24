// The search index over a notes folder (PROTOCOL.md, "Notes": the query, groups, tags, snippets). In memory: a few
// thousand notes index in about a second, so containers sharing one folder never share an index file. Words match
// by prefix, with typo tolerance from 4 letters; title counts most, then tags, headings, text, code. Labels in
// diagrams, charts and sketches count as text.
import { LIMITS } from "./config";
import { fenceOfLine } from "./fences";
import * as NF from "./note-file";
import { fold } from "./text";
import type { Group, ListQuery, ListResult, Note, Snippet, Tag } from "./types";

const WEIGHT = { title: 8, tags: 5, headings: 3, text: 1, code: 0.6 };
type Field = keyof typeof WEIGHT;
const FIELDS = Object.keys(WEIGHT) as Field[];
const words = (s: string) => fold(s).match(/[\p{L}\p{N}]+/gu) || [];
/** Fences whose text is a picture's labels, not code. */
const PICTURE_FENCES = new Set(["mermaid", "sketch", "slides", "math"]);

type LineKind = "text" | "heading" | "code" | "fence" | "sketch" | "mermaid" | "label";

// ---- A line as a reader sees it: what snippets show, and what is indexed as text ----
const pictureAlt = (s: string) => s.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1");
/** Markdown and HTML syntax off: "- [ ] Press <kbd>Ctrl</kbd>" is "Press Ctrl". */
export function plainText(line: string): string {
  let s = line
    .replace(/^\s{0,3}#{1,6}[ \t]+(.*?)[ \t#]*$/, "$1")
    .replace(/^\s*(?:>\s?)+/, "")
    .replace(/^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<\/?[a-zA-Z][^>]*>/g, "")
    .replace(/\*\*|~~|`|(?<![\w*])\*|\*(?![\w*])|(?<!\w)_+|_+(?!\w)/g, "");
  if (/^\s*\|/.test(s)) s = /^[\s|:-]+$/.test(s) ? "" : s.replace(/^\s*\||\|\s*$/g, "").split("|").map(c => c.trim()).join(" · ");
  return s.replace(/\s+/g, " ").trim();
}
/** A Mermaid line's words: shapes as their labels, arrows as "→". */
export function mermaidText(line: string): string {
  return line.replace(/#quot;/g, '"')
    .replace(/\b[\w-]+\s*(?:\[\[|\[\(|\(\(|\{\{|\[|\(|\{)"?([^\])}"]*?)"?(?:\]\]|\)\]|\)\)|\}\}|\]|\)|\})/g, "$1")
    .replace(/([-=.]+>*)\s*\|"?([^|"]*)"?\|/g, "$1 $2 $1")
    .replace(/\s*[<|}{*]*(?:[-=.]{2,}|[-=.]+(?=>))[>|}{*)]*(?:[ox](?!\w))?\s*/g, " → ")
    .replace(/"/g, "").replace(/\s+/g, " ").trim();
}
const LABEL_KEYS = new Set(["label", "title", "text", "name", "boxes", "arrows", "groups"]);
/** A sketch line's words. `labels`: only what is shown (labels, titles, the drawing's contents), not ids or kinds. */
export function sketchText(line: string, labels: boolean): string {
  const out: string[] = [];
  let key = "";
  for (const m of line.matchAll(/"((?:[^"\\]|\\.)*)"(\s*:)?/g)) {
    if (m[2]) { key = m[1]; continue; }
    if (labels && !LABEL_KEYS.has(key)) continue;
    let v = m[1];
    try { v = JSON.parse('"' + m[1] + '"'); } catch { /* keep it as written */ }
    out.push(v.replace(/\s*\n\s*/g, " "));
  }
  return out.join(labels ? " · " : " ");
}
function shownLine(line: string, kind: LineKind): string {
  if (kind === "code") return line.trim();
  if (kind === "sketch") return sketchText(line, true);
  if (kind === "mermaid") return mermaidText(line);
  if (kind === "label") return pictureAlt(line).trim();
  return kind === "fence" ? "" : plainText(line);
}

export interface Analysis {
  title: string; tags: string[]; url: string; headings: string; text: string; code: string; has: string[];
  lines: string[];
  /** Each body line as a snippet shows it, and what it is. */
  shown: string[]; kinds: LineKind[];
}
/** What a note says, by field, and what it has (has: sketch, mermaid, math, slides, pictures, code:<lang>). */
export function analyse(text: string, path?: string): Analysis {
  const p = NF.parse(text);
  const lines = p.body.split("\n");
  const inFence = fenceOfLine(lines);
  const has = new Set<string>(), headings: string[] = [], prose: string[] = [], code: string[] = [], kinds: LineKind[] = [];
  lines.forEach((line, i) => {
    const f = inFence[i];
    let kind: LineKind;
    if (f) {
      kind = i === f.from || (i === f.close) ? "fence" : f.lang === "sketch" ? "sketch" : f.lang === "mermaid" ? "mermaid" : PICTURE_FENCES.has(f.lang) ? "label" : "code";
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
    title: NF.titleOf(text, path), tags: p.tags, url: p.header ? p.header.url : "",
    headings: headings.join("\n"), text: prose.join("\n"), code: code.join("\n"), has: [...has],
    lines, kinds, shown: lines.map((l, i) => shownLine(l, kinds[i])),
  };
}

/** Edit distance at most `max` (gives up early). */
function within(a: string, b: string, max: number): boolean {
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

export interface ParsedQuery {
  terms: string[]; phrases: string[]; not: string[]; group: string; tags: string[]; has: string[];
  updated: { newer: boolean; ms: number } | null;
}
/** The query: words, "phrases", -words and filters (group: tag: has: lang: updated:). */
export function parseQuery(q?: string): ParsedQuery {
  const out: ParsedQuery = { terms: [], phrases: [], not: [], group: "", tags: [], has: [], updated: null };
  for (const m of String(q || "").matchAll(/(-?)"([^"]*)"|(\S+)/g)) {
    if (m[2] != null) { if (m[1]) out.not.push(...words(m[2])); else if (m[2].trim()) out.phrases.push(fold(m[2].trim())); continue; }
    const t = m[3];
    const f = /^(group|tag|has|lang|updated):(.+)$/i.exec(t);
    if (f) {
      const key = f[1].toLowerCase(), v = f[2];
      if (key === "group") out.group = NF.groupPath(v);
      else if (key === "tag") out.tags.push(NF.tagList([v])[0] || v.toLowerCase());
      else if (key === "has") out.has.push(v.toLowerCase());
      else if (key === "lang") out.has.push("code:" + v.toLowerCase());
      else {
        const u = /^([<>])(\d+)([dwm])$/.exec(v);
        if (u) out.updated = { newer: u[1] === "<", ms: Number(u[2]) * { d: 864e5, w: 6048e5, m: 2592e6 }[u[3] as "d" | "w" | "m"] };
      }
    } else if (t[0] === "-" && t.length > 1) out.not.push(...words(t.slice(1)));
    else out.terms.push(...words(t));
  }
  return out;
}

/** `s` folded, with where each folded character came from in `s`. */
function foldMap(s: string): { folded: string; at: number[] } {
  let folded = "";
  const at: number[] = [];
  for (let i = 0; i < s.length;) {
    const ch = String.fromCodePoint(s.codePointAt(i)!);
    const f = fold(ch);
    for (let k = 0; k < f.length; k++) at.push(i);
    folded += f;
    i += ch.length;
  }
  at.push(s.length);
  return { folded, at };
}
/** Where the matched words start a word in `text`, merged. */
export function matchRanges(text: string, matched: Iterable<string>): [number, number][] {
  const { folded, at } = foldMap(text);
  const found: [number, number][] = [];
  for (const w of matched) {
    for (let k = folded.indexOf(w); k >= 0; k = folded.indexOf(w, k + w.length)) {
      if (k && /[\p{L}\p{N}]/u.test(folded[k - 1])) continue;
      let e = k + w.length;
      while (e < at.length - 1 && at[e] === at[e - 1]) e++;
      found.push([at[k], at[e]]);
    }
  }
  found.sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  for (const r of found) {
    const last = out[out.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]); else out.push([...r]);
  }
  return out;
}

interface Doc extends Omit<Note, "pinned" | "score" | "snippets"> {
  words: string[]; folded: string; shown: string[]; kinds: LineKind[]; bodyStart: number;
}

export function searchIndex() {
  const docs = new Map<string, Doc>();
  const postings = new Map<string, Map<string, number>>();   // word -> path -> score

  function remove(path: string) {
    const d = docs.get(path);
    if (!d) return;
    for (const w of d.words) { const p = postings.get(w); if (p) { p.delete(path); if (!p.size) postings.delete(w); } }
    docs.delete(path);
  }

  function set(path: string, text: string, meta?: { version?: string | number; updated?: string; size?: number }) {
    remove(path);
    const a = analyse(text, path);
    const value: Record<Field, string> = { title: a.title, tags: a.tags.join(" "), headings: a.headings, text: a.text, code: a.code };
    const scores = new Map<string, number>();
    for (const field of FIELDS) {
      const counts = new Map<string, number>();
      for (const w of words(value[field])) counts.set(w, (counts.get(w) || 0) + 1);
      for (const [w, n] of counts) scores.set(w, (scores.get(w) || 0) + WEIGHT[field] * (1 + Math.log(n)));
    }
    for (const [w, s] of scores) {
      if (!postings.has(w)) postings.set(w, new Map());
      postings.get(w)!.set(path, s);
    }
    const m = meta || {};
    docs.set(path, {
      path, title: a.title, tags: a.tags, url: a.url, has: a.has,
      version: String(m.version ?? "0"), updated: m.updated || new Date(0).toISOString(), size: m.size ?? text.length,
      words: [...scores.keys()], folded: fold([a.title, a.headings, a.text, a.code].join("\n")),
      shown: a.shown, kinds: a.kinds, bodyStart: text.split("\n").length - a.lines.length,
    });
  }

  /** The index's words a query word matches, and how well: itself 1, a longer word it starts 0.7, a typo away 0.4. */
  function expand(term: string): Map<string, number> {
    const out = new Map<string, number>();
    const max = term.length >= 8 ? 2 : term.length >= 4 ? 1 : 0;
    for (const w of postings.keys()) {
      if (w === term) out.set(w, 1);
      else if (w.startsWith(term)) out.set(w, 0.7);
      else if (max && within(term, w, max)) out.set(w, 0.4);
    }
    return out;
  }

  function snippetsOf(d: Doc, matched: Set<string>): Snippet[] {
    const out: Snippet[] = [];
    for (let i = 0; i < d.shown.length && out.length < LIMITS.snippets; i++) {
      const line = d.shown[i];
      const ranges = line ? matchRanges(line, matched) : [];
      if (!ranges.length) continue;
      const start = Math.max(0, ranges[0][0] - 60), end = start + LIMITS.snippetWidth, lead = start ? 1 : 0;
      out.push({
        field: d.kinds[i] === "heading" ? "headings" : d.kinds[i] === "code" ? "code" : "text",
        text: (start ? "…" : "") + line.slice(start, end) + (end < line.length ? "…" : ""),
        ranges: ranges.filter(r => r[1] <= end).map(r => [r[0] - start + lead, r[1] - start + lead]),
        line: d.bodyStart + i + 1,
      });
    }
    return out;
  }

  const note = (d: Doc, extra?: Partial<Note>): Note => {
    const { path, title, tags, url, has, version, updated, size } = d;
    return { path, title, tags, url, has, version, updated, size, ...extra };
  };

  function groupsAndTags(): { groups: Group[]; tags: Tag[] } {
    const groups = new Map<string, number>(), tags = new Map<string, number>();
    for (const d of docs.values()) {
      const parts = d.path.split("/");
      for (let i = 1; i < parts.length; i++) { const g = parts.slice(0, i).join("/") + "/"; groups.set(g, (groups.get(g) || 0) + 1); }
      for (const t of d.tags) tags.set(t, (tags.get(t) || 0) + 1);
    }
    return {
      groups: [...groups].sort((a, b) => a[0].localeCompare(b[0])).map(([path, count]) => ({ path, name: path.slice(0, -1).split("/").pop()!, count })),
      tags: [...tags].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([tag, count]) => ({ tag, count })),
    };
  }

  function query(o: ListQuery = {}): ListResult & { total: number; groups: Group[]; tags: Tag[] } {
    const pq = parseQuery(o.q);
    if (o.group) pq.group = NF.groupPath(o.group);
    if (o.tag) pq.tags.push(...NF.tagList(([] as string[]).concat(o.tag)));
    const now = Date.now();
    let pool = [...docs.values()].filter(d =>
      (!pq.group || pq.group === "/" || d.path.startsWith(pq.group)) &&
      pq.tags.every(t => d.tags.includes(t)) &&
      pq.has.every(h => h === "code" ? d.has.some(x => x.startsWith("code:")) : d.has.includes(h)) &&
      (!pq.updated || (now - Date.parse(d.updated) <= pq.updated.ms) === pq.updated.newer) &&
      pq.phrases.every(p => d.folded.includes(p)));
    const scored = new Map<string, number>();
    const matched = new Set(pq.phrases.flatMap(words));
    pq.terms.forEach((term, n) => {
      const hits = new Map<string, number>();
      for (const [w, quality] of expand(term)) {
        matched.add(w);
        for (const [path, s] of postings.get(w)!) hits.set(path, Math.max(hits.get(path) || 0, s * quality));
      }
      if (!n) for (const [p, s] of hits) scored.set(p, s);
      else for (const p of [...scored.keys()]) { if (hits.has(p)) scored.set(p, scored.get(p)! + hits.get(p)!); else scored.delete(p); }
    });
    if (pq.terms.length) pool = pool.filter(d => scored.has(d.path));
    if (pq.not.length) {
      const bad = new Set<string>();
      for (const t of pq.not) for (const [w, p] of postings) if (w.startsWith(t)) for (const path of p.keys()) bad.add(path);
      pool = pool.filter(d => !bad.has(d.path));
    }
    const searching = pq.terms.length > 0 || pq.phrases.length > 0;
    const pins = new Set(o.pins || []);
    const byTitle = (a: Doc, b: Doc) => a.title.localeCompare(b.title, undefined, { sensitivity: "base", numeric: true });
    const pos = (d: Doc) => {
      const g = NF.folderOf(d.path), i = (o.order?.[g] || []).indexOf(d.path.slice(g.length));
      return i < 0 ? Infinity : i;
    };
    const sorts: Record<string, (a: Doc, b: Doc) => number> = {
      relevance: (a, b) => (scored.get(b.path) || 0) - (scored.get(a.path) || 0) || byTitle(a, b),
      updated: (a, b) => Date.parse(b.updated) - Date.parse(a.updated) || byTitle(a, b),
      title: byTitle,
      manual: (a, b) => pos(a) - pos(b) || byTitle(a, b),
    };
    const cmp = sorts[o.sort || (searching ? "relevance" : "updated")] || byTitle;
    pool.sort((a, b) => (Number(pins.has(b.path)) - Number(pins.has(a.path))) || cmp(a, b));
    const total = pool.length;
    if (o.limit) pool = pool.slice(0, Number(o.limit));
    const notes = pool.map(d => note(d, {
      pinned: pins.has(d.path) || undefined,
      ...(searching ? { score: Math.round((scored.get(d.path) || 1) * 100) / 100, snippets: snippetsOf(d, matched) } : {}),
    }));
    return { notes, total, ...groupsAndTags() };
  }

  return {
    set, remove, query, parseQuery,
    has: (path: string) => docs.has(path),
    get: (path: string) => { const d = docs.get(path); return d ? note(d) : null; },
    paths: () => [...docs.keys()],
    get size() { return docs.size; },
  };
}
export type SearchIndex = ReturnType<typeof searchIndex>;
