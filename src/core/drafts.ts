// Drafts in the notes folder (PROTOCOL.md, "Drafts"): .mdd/drafts/<note path without .md>/<id>.md
import { FILES } from "./config";
import { Refused } from "./errors";
import { clean, stem } from "./note-file";

export const DRAFT_ID = /^\d{8}T\d{6}Z-[0-9a-f]{4}$/;
/** A draft file in a folder listing: [, note path without .md, id]. */
export const DRAFT_FILE = /^\.mdd\/drafts\/(.+)\/([^/]+)\.md$/;
const HEAD = /^<!-- draft: by=(.*?) \| base=(.*?) \| request=(.*?) -->\r?\n?/;

const pad = (n: number) => String(n).padStart(2, "0");
export function newDraftId(d = new Date()): string {
  return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + "T" + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) +
    "Z-" + Math.floor(Math.random() * 65536).toString(16).padStart(4, "0");
}
export const draftFolder = (path: string) => FILES.drafts + stem(path) + "/";
export function draftFile(path: string, id: string): string {
  if (!DRAFT_ID.test(id)) throw new Refused("Not a draft id: " + id);
  return draftFolder(path) + id + ".md";
}
const field = (s: unknown) => clean(s).slice(0, 200);
export const draftText = (text: string, m: { by?: string; base: string; request?: string }) =>
  "<!-- draft: by=" + field(m.by || "assistant") + " | base=" + m.base + " | request=" + field(m.request) + " -->\n" + String(text);
export function parseDraft(text: string) {
  const h = HEAD.exec(text) || [];
  return { by: h[1] || "", base: h[2] || "0", request: h[3] || "", body: text.replace(HEAD, "") };
}
