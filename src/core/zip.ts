// Zip files, written and read with no dependency: the "Folder (.zip)" export and import. Deflate comes from the
// platform: CompressionStream("deflate-raw") in browsers (and Node), or a codec the host sets (the server uses zlib).
// Reading follows the central directory, so zips from other tools (data descriptors, extra fields) read too.
import { LIMITS } from "./config";
import { Refused } from "./errors";

export interface Codec { deflate(data: Uint8Array): Promise<Uint8Array>; inflate(data: Uint8Array): Promise<Uint8Array> }
async function stream(data: Uint8Array, s: { readable: ReadableStream<Uint8Array>; writable: WritableStream<BufferSource> }) {
  const out = new Response(s.readable).arrayBuffer();
  const w = s.writable.getWriter();
  w.write(data as BufferSource).catch(() => {});
  w.close().catch(() => {});
  return new Uint8Array(await out);
}
let codec: Codec = {
  deflate: data => stream(data, new CompressionStream("deflate-raw" as CompressionFormat)),
  inflate: data => stream(data, new DecompressionStream("deflate-raw" as CompressionFormat)),
};
/** Another deflate (the server's zlib). */
export const setCodec = (c: Codec) => { codec = c; };

const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
export function crc32(data: Uint8Array) {
  let c = 0xffffffff;
  for (const b of data) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
/** DOS time and date, local time, from 1980 on. */
function dosTime(d: Date) {
  const y = Math.max(1980, d.getFullYear());
  return { time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date: ((y - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() };
}
const MARK_TEXT = "markdrawdown notes";

/** A zip of `files` (path -> text or bytes), each deflated unless that does not make it smaller. */
export async function zipFiles(files: Record<string, string | Uint8Array>, when = new Date()): Promise<Uint8Array> {
  const enc = new TextEncoder(), MARK = enc.encode(MARK_TEXT);
  const { time, date } = dosTime(when);
  const local: Uint8Array[] = [], central: Uint8Array[] = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const data = typeof content === "string" ? enc.encode(content) : content;
    const packed = data.length ? await codec.deflate(data) : data;
    const deflated = packed.length < data.length;
    const body = deflated ? packed : data, nameBytes = enc.encode(name), crc = crc32(data);
    const head = (size: number, sig: number) => {
      const h = new DataView(new ArrayBuffer(size));
      h.setUint32(0, sig, true);
      return h;
    };
    const l = head(30, 0x04034b50);
    l.setUint16(4, 20, true); l.setUint16(6, 0x0800, true); l.setUint16(8, deflated ? 8 : 0, true);
    l.setUint16(10, time, true); l.setUint16(12, date, true); l.setUint32(14, crc, true);
    l.setUint32(18, body.length, true); l.setUint32(22, data.length, true); l.setUint16(26, nameBytes.length, true);
    const c = head(46, 0x02014b50);
    c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, deflated ? 8 : 0, true);
    c.setUint16(12, time, true); c.setUint16(14, date, true); c.setUint32(16, crc, true);
    c.setUint32(20, body.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nameBytes.length, true);
    c.setUint32(38, 0o100644 << 16, true); c.setUint32(42, offset, true);
    local.push(new Uint8Array(l.buffer), nameBytes, body);
    central.push(new Uint8Array(c.buffer), nameBytes);
    offset += 30 + nameBytes.length + body.length;
  }
  const size = central.reduce((n, p) => n + p.length, 0), count = Object.keys(files).length;
  // The archive's comment says the paths are a notes folder's own (never a top folder to take off when read).
  const end = new DataView(new ArrayBuffer(22 + MARK.length));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, count, true); end.setUint16(10, count, true);
  end.setUint32(12, size, true); end.setUint32(16, offset, true); end.setUint16(20, MARK.length, true);
  MARK.forEach((b, i) => end.setUint8(22 + i, b));
  const parts = [...local, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

export interface UnzipLimits { maxEntries?: number; maxEntryBytes?: number; maxTotalBytes?: number }
/** The files of a zip (path -> bytes). Refuses absolute paths, "..", and entries over the limits; leaves out folders,
 * __MACOSX/ and .DS_Store; when every path shares one top folder (a folder zipped by the system), it is taken off. */
export async function unzipFiles(bytes: Uint8Array, limits: UnzipLimits = {}): Promise<Record<string, Uint8Array>> {
  const { maxEntries = LIMITS.maxNotes * 4, maxEntryBytes = LIMITS.pictureBytes, maxTotalBytes = 512 * 1048576 } = limits;
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) if (v.getUint32(i, true) === 0x06054b50) { end = i; break; }
  if (end < 0) throw new Refused("Not a zip file.");
  const count = v.getUint16(end + 10, true), commentLen = v.getUint16(end + 20, true);
  const ours = new TextDecoder().decode(bytes.subarray(end + 22, end + 22 + commentLen)) === MARK_TEXT;
  let at = v.getUint32(end + 16, true), total = 0;
  if (count > maxEntries) throw new Refused("The zip holds too many files (" + count + ").");
  const dec = new TextDecoder();
  const out: Record<string, Uint8Array> = {};
  for (let i = 0; i < count; i++) {
    if (at + 46 > bytes.length || v.getUint32(at, true) !== 0x02014b50) throw new Refused("A broken zip file.");
    const method = v.getUint16(at + 10, true), packed = v.getUint32(at + 20, true), size = v.getUint32(at + 24, true);
    const nameLen = v.getUint16(at + 28, true), extra = v.getUint16(at + 30, true), comment = v.getUint16(at + 32, true);
    const offset = v.getUint32(at + 42, true);
    const name = dec.decode(bytes.subarray(at + 46, at + 46 + nameLen)).replace(/\\/g, "/");
    at += 46 + nameLen + extra + comment;
    if (name.endsWith("/") || /(^|\/)(__MACOSX\/|\.DS_Store$)/.test(name)) continue;
    if (/^\//.test(name) || /^[a-z]:/i.test(name) || name.split("/").some(s => s === ".." || s === "." || s === "")) throw new Refused("A path in the zip is not allowed: " + name);
    if (size > maxEntryBytes) throw new Refused(name + " is too large (" + Math.ceil(size / 1048576) + " MB).");
    if ((total += size) > maxTotalBytes) throw new Refused("The zip is too large once unpacked.");
    if (v.getUint32(offset, true) !== 0x04034b50) throw new Refused("A broken zip file.");
    const start = offset + 30 + v.getUint16(offset + 26, true) + v.getUint16(offset + 28, true);
    const body = bytes.subarray(start, start + packed);
    let data: Uint8Array;
    if (method === 0) data = body.slice();
    else if (method === 8) data = await codec.inflate(body);
    else throw new Refused(name + ": a compression this reader does not know (" + method + ").");
    if (data.length !== size) throw new Refused(name + " did not unpack to its size.");
    out[name] = data;
  }
  // A folder zipped by the system: everything inside one top folder.
  const names = Object.keys(out), top = names[0]?.split("/")[0];
  if (!ours && names.length && names.every(n => n.includes("/") && n.split("/")[0] === top) && !/^(pictures|\.mdd)$/.test(top)) {
    return Object.fromEntries(names.map(n => [n.slice(top.length + 1), out[n]]));
  }
  return out;
}
