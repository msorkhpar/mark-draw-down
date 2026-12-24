// Fenced blocks (```lang ... ``` or ~~~), found once for the editor, the search, the palette and defang.

/** An opening fence: its marker and its tag. */
export const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([^\s`]*)/;

export interface Fence {
  lang: string;
  /** The opening fence line. */
  from: number;
  /** The closing fence line, or the last line when the block is not closed. */
  to: number;
  /** The closing fence line, or lines.length when there is none. */
  close: number;
  body: string;
  closed: boolean;
}

export function fences(lines: readonly string[]): Fence[] {
  const out: Fence[] = [];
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

/** For each line, the fence it belongs to (its fence lines included), or null. */
export function fenceOfLine(lines: readonly string[]): (Fence | null)[] {
  const out: (Fence | null)[] = lines.map(() => null);
  for (const f of fences(lines)) for (let i = f.from; i <= f.to; i++) out[i] = f;
  return out;
}

/** The tag of the block still open at the end of `text` ("" untagged), or null when none is. */
export function openFence(text: string): string | null {
  const all = fences(String(text || "").split("\n"));
  const last = all[all.length - 1];
  return last && !last.closed ? last.lang : null;
}

/** Text cut into fenced blocks and the text between them; joined with "\n" they give the text back. */
export function splitFences(text: string): { text: string; code: boolean }[] {
  const lines = String(text).split("\n"), out: { text: string; code: boolean }[] = [];
  let at = 0;
  for (const f of fences(lines)) {
    if (f.from > at) out.push({ text: lines.slice(at, f.from).join("\n"), code: false });
    out.push({ text: lines.slice(f.from, f.close + 1).join("\n"), code: true });
    at = f.close + 1;
  }
  if (at < lines.length) out.push({ text: lines.slice(at).join("\n"), code: false });
  return out;
}

/** An answer that is one ```markdown block: the note is what is inside. */
export const OUTER_FENCE = /^\s*```(?:markdown|md)?\s*\n/;
export function unwrapAnswer(text: string): string {
  const t = text.trim();
  const m = /^```(?:markdown|md)?\n([\s\S]*)\n```$/.exec(t);
  return m ? m[1] : t;
}
