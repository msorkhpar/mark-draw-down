// Pictures and drawings beside a note: /pictures/<note path>/<name>.<ext> (FORMAT.md, "Pictures").
import { PICTURE_KINDS } from "./config";
import { stem } from "./note-file";

const SEG = "(?!\\.)[^/\\\\\\0]+";
const EXTS = [...Object.keys(PICTURE_KINDS), "jpeg"];
/** A picture or drawing file in the notes folder (relative): pictures/<1 to 5 folders>/<name>.<ext>. */
export const PICTURE_FILE = new RegExp("^pictures\\/((?:" + SEG + "\\/){1,5})(" + SEG + ")\\.(" + [...EXTS, "excalidraw"].join("|") + ")$", "i");
/** A drawing's address, as a ```sketch fence's "file" writes it. */
export const DRAWING_ADDRESS = new RegExp("^\\/pictures\\/(?:" + SEG + "\\/){1,5}" + SEG + "\\.excalidraw$");
/** Picture addresses in a note's text. */
export const PICTURE_LINKS = new RegExp("\\/pictures\\/[^\\s)\"']+\\.(?:" + EXTS.join("|") + ")", "gi");

export const pictureFolder = (notePath: string) => "/pictures/" + stem(notePath) + "/";
const kindOf = (ext: string) => PICTURE_KINDS[ext.toLowerCase() === "jpeg" ? "jpg" : ext.toLowerCase()];
/** The extension a picture of this type is saved with, or undefined for a type notes do not take. */
export const extOf = (mime: string) => Object.keys(PICTURE_KINDS).find(e => PICTURE_KINDS[e].mime === mime);
export const PICTURE_ACCEPT = Object.values(PICTURE_KINDS).map(k => k.mime).join(",");
export const PICTURE_NAMES = "PNG, JPEG, GIF or WebP";

/** The Content-Type of a picture or drawing file. */
export function typeOf(address: string): string {
  const ext = (/\.([a-z]+)$/i.exec(address) || [])[1] || "";
  if (ext.toLowerCase() === "excalidraw") return "application/json";
  return kindOf(ext)?.mime || "application/octet-stream";
}
/** Whether the bytes are the kind the extension says. */
export function bytesMatch(bytes: Uint8Array, ext: string): boolean {
  const k = kindOf(ext);
  return !!k && k.magic.every((b, i) => bytes[i] === b) && (!k.at8 || String.fromCharCode(...bytes.slice(8, 12)) === k.at8);
}
