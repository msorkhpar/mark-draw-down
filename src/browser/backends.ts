// Backends for notesStore that run in the page (the server has its own, on the disk):
//   browserBackend(name)   IndexedDB: notes kept in this browser (every browser)
//   folderBackend(handle)  a local folder the user picked (File System Access: Chrome, Edge)
import { as, clock, exists, reader, snapshotOf } from "../core/memory-backend";
import { asBytes } from "../core/text";
import type { Backend, FileEntry } from "../core/types";
import { sleep } from "./dom";

const done = <T>(req: IDBRequest<T>) => new Promise<T>((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
export function openDb(name: string, stores: string[]) {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => { for (const s of stores) req.result.createObjectStore(s, s === "meta" ? { keyPath: "path" } : undefined); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** IndexedDB: a "meta" store ({ path, mtime, size }) to list quickly, a "data" store for the contents. */
export function browserBackend(name?: string) {
  const tick = clock();
  let dbp: Promise<IDBDatabase> | null = null;
  async function tx<T>(mode: IDBTransactionMode, fn: (meta: IDBObjectStore, data: IDBObjectStore) => T | Promise<T>): Promise<T> {
    const t = (await (dbp ||= openDb("markdrawdown:" + (name || "notes"), ["meta", "data"]))).transaction(["meta", "data"], mode);
    const result = await fn(t.objectStore("meta"), t.objectStore("data"));
    await new Promise((resolve, reject) => { t.oncomplete = resolve; t.onerror = () => reject(t.error); t.onabort = () => reject(t.error); });
    return result;
  }
  const put = (path: string, data: string | Uint8Array, fresh: boolean) => {
    const meta = { path, mtime: tick(path), size: asBytes(data).length };
    return tx("readwrite", async (m, d) => {
      if (fresh && await done(m.get(path))) throw exists(path);
      m.put(meta); d.put(data, path);
      return meta;
    });
  };
  const backend = {
    files: () => tx("readonly", m => done(m.getAll() as IDBRequest<FileEntry[]>)),
    read: reader(async (path, kind) => as(await tx("readonly", (_m, d) => done(d.get(path) as IDBRequest<string | Uint8Array | undefined>)), kind)),
    write: (path: string, data: string | Uint8Array) => put(path, data, false),
    create: (path: string, data: string | Uint8Array) => put(path, data, true),
    async remove(path: string) { await tx("readwrite", (m, d) => { m.delete(path); d.delete(path); }); },
    async rename(from: string, to: string) {
      const raw = await tx("readonly", (_m, d) => done(d.get(from) as IDBRequest<string | Uint8Array | undefined>));
      if (raw == null) return;
      await backend.create(to, raw);
      await backend.remove(from);
    },
    /** Every note and picture, for an export. */
    snapshot: () => snapshotOf(backend),
    async clear() { await tx("readwrite", (m, d) => { m.clear(); d.clear(); }); },
  };
  return backend satisfies Backend;
}

type Dir = FileSystemDirectoryHandle & { entries(): AsyncIterable<[string, FileSystemHandle]>; keys(): AsyncIterable<string> };
/** A local folder (File System Access): the same files the server would use. */
export function folderBackend(dir: FileSystemDirectoryHandle) {
  async function handleOf(path: string, create = false) {
    const parts = path.split("/");
    let d = dir;
    for (const p of parts.slice(0, -1)) d = await d.getDirectoryHandle(p, { create });
    return { dir: d, name: parts[parts.length - 1] };
  }
  async function fileHandle(path: string, create = false) {
    try { const h = await handleOf(path, create); return await h.dir.getFileHandle(h.name, { create }); }
    catch (e) { if ((e as Error)?.name === "NotFoundError" || (e as Error)?.name === "TypeError") return null; throw e; }
  }
  const last = new Map<string, number>();
  const backend = {
    name: dir.name,
    async files() {
      const out: FileEntry[] = [];
      async function walk(d: Dir, prefix: string, depth: number) {
        for await (const [name, h] of d.entries()) {
          if (h.kind === "directory") { if (depth < 8 && name !== "node_modules" && name !== ".git") await walk(h as Dir, prefix + name + "/", depth + 1); continue; }
          const f = await (h as FileSystemFileHandle).getFile();
          out.push({ path: prefix + name, mtime: f.lastModified, size: f.size });
          last.set(prefix + name, f.lastModified);
        }
      }
      await walk(dir as Dir, "", 0);
      return out;
    },
    read: reader(async (path, kind) => {
      const h = await fileHandle(path);
      if (!h) return null;
      const f = await h.getFile();
      return kind === "bytes" ? new Uint8Array(await f.arrayBuffer()) : f.text();
    }),
    async write(path: string, data: string | Uint8Array) {
      // The file system keeps milliseconds: wait one out, so this write's time differs from the last one's.
      const prev = last.get(path) || 0;
      if (Date.now() <= prev) await sleep(prev - Date.now() + 1);
      const h = (await fileHandle(path, true))!;
      const w = await h.createWritable();
      await w.write(data as FileSystemWriteChunkType);
      await w.close();
      const f = await h.getFile();
      last.set(path, f.lastModified);
      return { mtime: f.lastModified, size: f.size };
    },
    async create(path: string, data: string | Uint8Array) { if (await fileHandle(path)) throw exists(path); return backend.write(path, data); },
    async remove(path: string) {
      const h = await handleOf(path).catch(() => null);
      if (h) await h.dir.removeEntry(h.name).catch(e => { if (e.name !== "NotFoundError") throw e; });
      last.delete(path);
    },
    async rename(from: string, to: string) {
      if (await fileHandle(to)) throw exists(to);
      const data = await backend.read(from, "bytes");
      if (data == null) return;
      await backend.write(to, data);
      await backend.remove(from);
    },
    /** Empty folders from `folder` (a path ending in "/") up to the top. */
    async prune(folder: string) {
      const parts = folder.replace(/\/$/, "").split("/").filter(Boolean);
      for (let n = parts.length; n > 0; n--) {
        try {
          let parent = dir;
          for (const p of parts.slice(0, n - 1)) parent = await parent.getDirectoryHandle(p);
          const d = await parent.getDirectoryHandle(parts[n - 1]) as Dir;
          for await (const _ of d.keys()) return;
          await parent.removeEntry(parts[n - 1]);
        } catch { return; }
      }
    },
    snapshot: () => snapshotOf(backend, p => p.startsWith(".git/")),
  };
  return backend satisfies Backend;
}
