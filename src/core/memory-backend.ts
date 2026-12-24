// Backends share these: a version clock, "taken", and the read signature.
import { taken } from "./errors";
import { isTextFile } from "./note-file";
import { asBytes, asText } from "./text";
import type { Backend, ReadFn } from "./types";

/** Each write gets a time later than the file's last one, so a version always changes. */
export function clock() {
  const last = new Map<string, number>();
  return (path: string) => { const t = Math.max(Date.now(), (last.get(path) || 0) + 1); last.set(path, t); return t; };
}
export const exists = (path: string) => taken(path + " exists");
/** A backend's read(path, "text" | "bytes") from one that returns either. */
export const reader = (read: (path: string, as?: "text" | "bytes") => Promise<string | Uint8Array | null>) => read as ReadFn;
export const as = (data: string | Uint8Array | null | undefined, kind?: "text" | "bytes") =>
  data == null ? null : kind === "bytes" ? asBytes(data) : asText(data);
/** Every file of a backend, the text ones as text: for an export. */
export async function snapshotOf(b: Backend, skip = (_p: string) => false) {
  const out: Record<string, string | Uint8Array> = {};
  for (const f of await b.files()) if (!skip(f.path)) out[f.path] = (await b.read(f.path, isTextFile(f.path) ? "text" : "bytes"))!;
  return out;
}

/** Files in memory: an export's notes, and tests. */
export function memoryBackend(initial: Record<string, string | Uint8Array> = {}, options: { readOnly?: boolean } = {}) {
  const files = new Map<string, { data: string | Uint8Array; mtime: number }>();
  const tick = clock();
  for (const [p, data] of Object.entries(initial)) files.set(p, { data, mtime: tick(p) });
  const size = (d: string | Uint8Array) => asBytes(d).length;
  const backend = {
    readOnly: !!options.readOnly,
    async files() { return [...files].map(([path, f]) => ({ path, mtime: f.mtime, size: size(f.data) })); },
    read: reader(async (path, kind) => as(files.get(path)?.data, kind)),
    async write(path: string, data: string | Uint8Array) { const f = { data, mtime: tick(path) }; files.set(path, f); return { mtime: f.mtime, size: size(data) }; },
    async create(path: string, data: string | Uint8Array) { if (files.has(path)) throw exists(path); return backend.write(path, data); },
    async remove(path: string) { files.delete(path); },
    async rename(from: string, to: string) {
      if (files.has(to)) throw exists(to);
      const f = files.get(from);
      if (!f) return;
      files.delete(from);
      files.set(to, { data: f.data, mtime: tick(to) });
    },
    snapshot: () => Object.fromEntries([...files].map(([p, f]) => [p, f.data])),
  };
  return backend satisfies Backend;
}
