// Small text helpers shared by the page, the server and the export.

export const esc = (s: unknown) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const unesc = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

/** Lower case, accents off: how words are compared. */
export const fold = (s: unknown) => String(s).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** A file name from words: ASCII by default (pictures, drawings), letters of any script with `unicode` (notes). */
export function slug(text: unknown, { max = 40, unicode = false } = {}): string {
  const s = unicode
    ? String(text ?? "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-")
    : fold(text ?? "").replace(/[^a-z0-9]+/g, "-");
  return s.replace(/^-+|-+$/g, "").slice(0, max).replace(/-+$/, "");
}

/** One line: no line breaks, spaces collapsed. */
export const oneLine = (s: unknown) => String(s ?? "").replace(/\s*\n\s*/g, " ").trim();

export function toBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") return Buffer.from(bytes).toString("base64");
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
export function fromBase64(b64: string): Uint8Array {
  if (typeof Buffer !== "undefined") return new Uint8Array(Buffer.from(b64, "base64"));
  return Uint8Array.from(atob(b64), c => c.charCodeAt(0));
}
export const asText = (d: string | Uint8Array) => typeof d === "string" ? d : new TextDecoder().decode(d);
export const asBytes = (d: string | Uint8Array) => typeof d === "string" ? new TextEncoder().encode(d) : d;
export async function bytesOf(data: unknown): Promise<Uint8Array> {
  if (data == null) return new Uint8Array(0);
  if (data instanceof Uint8Array) return data;
  if (typeof (data as Blob).arrayBuffer === "function") return new Uint8Array(await (data as Blob).arrayBuffer());
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (typeof data === "string") return new TextEncoder().encode(data);
  return new Uint8Array(data as ArrayLike<number>);
}
