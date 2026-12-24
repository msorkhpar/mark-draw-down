// The notes folder on disk, as a backend for notesStore.
import fs from "node:fs";
import path from "node:path";
import { exists, reader } from "../core/memory-backend";
import type { Backend, FileEntry } from "../core/types";

const fsp = fs.promises;
const SKIP = new Set(["node_modules", ".git"]);

export function fsBackend(dir: string) {
  const rootDir = path.resolve(dir);
  const full = (rel: string) => {
    const p = path.resolve(rootDir, rel);
    if (p !== rootDir && !p.startsWith(rootDir + path.sep)) throw new Error("Outside the notes folder: " + rel);
    return p;
  };
  const last = new Map<string, number>();
  /** A write's mtime must differ from the file's last one, even on a file system that keeps whole seconds. */
  async function stamp(rel: string, p: string) {
    let st = await fsp.stat(p);
    const prev = last.get(rel) || 0;
    if (Math.floor(st.mtimeMs) <= prev) {
      const t = new Date(prev + 1);
      await fsp.utimes(p, t, t);
      st = await fsp.stat(p);
    }
    last.set(rel, Math.floor(st.mtimeMs));
    return { mtime: Math.floor(st.mtimeMs), size: st.size };
  }
  /** Written beside the file first: a reader never sees half a note. */
  const tmpOf = (p: string) => path.join(path.dirname(p), "." + path.basename(p) + "." + process.pid + "." + Date.now() + ".tmp");
  const backend = {
    root: rootDir,
    async files() {
      const out: FileEntry[] = [];
      async function walk(abs: string, prefix: string, depth: number) {
        const entries = await fsp.readdir(abs, { withFileTypes: true }).catch(() => []);
        for (const e of entries) {
          const rel = prefix + e.name;
          if (e.isDirectory()) { if (depth < 8 && !SKIP.has(e.name)) await walk(path.join(abs, e.name), rel + "/", depth + 1); continue; }
          if (!e.isFile()) continue;
          try {
            const st = await fsp.stat(path.join(abs, e.name));
            out.push({ path: rel, mtime: Math.floor(st.mtimeMs), size: st.size });
            last.set(rel, Math.max(last.get(rel) || 0, Math.floor(st.mtimeMs)));
          } catch { /* gone meanwhile */ }
        }
      }
      await walk(rootDir, "", 0);
      return out;
    },
    read: reader(async (rel, as) => {
      try { return as === "bytes" ? new Uint8Array(await fsp.readFile(full(rel))) : await fsp.readFile(full(rel), "utf8"); }
      catch (e) { if ((e as NodeJS.ErrnoException).code === "ENOENT" || (e as NodeJS.ErrnoException).code === "EISDIR") return null; throw e; }
    }),
    async write(rel: string, data: string | Uint8Array) {
      const p = full(rel), tmp = tmpOf(p);
      await fsp.mkdir(path.dirname(p), { recursive: true });
      await fsp.writeFile(tmp, data);
      await fsp.rename(tmp, p);
      return stamp(rel, p);
    },
    async create(rel: string, data: string | Uint8Array) {
      const p = full(rel), tmp = tmpOf(p);
      await fsp.mkdir(path.dirname(p), { recursive: true });
      await fsp.writeFile(tmp, data);
      try { await fsp.link(tmp, p); }
      catch (e) { throw (e as NodeJS.ErrnoException).code === "EEXIST" ? exists(rel) : e; }
      finally { await fsp.unlink(tmp).catch(() => {}); }
      return stamp(rel, p);
    },
    async remove(rel: string) { await fsp.unlink(full(rel)).catch(e => { if (e.code !== "ENOENT") throw e; }); last.delete(rel); },
    async rename(from: string, to: string) {
      const a = full(from), b = full(to);
      if (fs.existsSync(b)) throw exists(to);
      await fsp.mkdir(path.dirname(b), { recursive: true });
      await fsp.rename(a, b);
      await stamp(to, b);
    },
    async prune(folder: string) {
      for (let d = full(folder.replace(/\/$/, "") || "."); d.startsWith(rootDir + path.sep); d = path.dirname(d)) {
        try { await fsp.rmdir(d); } catch { return; }
      }
    },
    /** Calls back soon after a change (inotify where it works; the server also rescans on a timer, as watching misses
     * changes on network and some bind mounts). */
    watch(fn: () => void) {
      try { const w = fs.watch(rootDir, { recursive: true }, () => fn()); return () => w.close(); } catch { return () => {}; }
    },
  };
  return backend satisfies Backend;
}
