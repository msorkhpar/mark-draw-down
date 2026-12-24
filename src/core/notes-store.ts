// A notes folder as a storage adapter (PROTOCOL.md, "Storage adapters"), over a backend that only knows files: the
// disk for the server, a local folder or IndexedDB in the page, the notes inside an exported file. The rules live
// here once: versions and conflicts, the search index, moving notes with their pictures and drafts, pins, drafts,
// picture uploads.
import { FILES, LIMITS } from "./config";
import { DRAFT_FILE, draftFile, draftFolder, draftText, newDraftId, parseDraft } from "./drafts";
import { Conflict, isTaken, Refused, taken } from "./errors";
import { folderOf, isNote, stem, validPath } from "./note-file";
import { bytesMatch, PICTURE_FILE, PICTURE_LINKS, typeOf } from "./pictures";
import { searchIndex } from "./search";
import { bytesOf } from "./text";
import type { Backend, Change, Draft, DraftRef, ListQuery, NoteText, Pins, Storage, StorageFiles } from "./types";

const version = (mtime?: number) => String(Math.floor(mtime || 0));
const readOnly = () => new Refused("This copy is read-only.", 403);

export function notesStore(backend: Backend, options: { maxNotes?: number } = {}) {
  const maxNotes = options.maxNotes ?? LIMITS.maxNotes;
  const index = searchIndex();
  const known = new Map<string, number>();            // note path -> mtime as indexed
  let orders: Record<string, string[]> = {};          // group path -> file names (<group>/.mdd-order.json)
  let pins: Pins = { pins: [], version: "0" };
  const listeners = new Set<(c: Change) => void>();
  const locks = new Map<string, Promise<void>>();     // one change at a time per file
  const pictureUrls = new Map<string, string>();      // address -> blob: URL, for backends that cannot serve files
  let scanning: Promise<string[]> | null = null;
  let draftsKnown = new Map<string, number>(), draftsSeen = false;   // draft file -> mtime

  const emit = (what: Change) => { for (const f of listeners) { try { f(what); } catch { /* a listener's own problem */ } } };
  const writable = () => { if (backend.readOnly) throw readOnly(); };
  async function locked<T>(path: string, fn: () => Promise<T>): Promise<T> {
    const before = locks.get(path) || Promise.resolve();
    let release!: () => void;
    const mine = new Promise<void>(r => { release = r; });
    locks.set(path, before.then(() => mine));
    await before.catch(() => {});
    try { return await fn(); } finally { release(); if (locks.get(path) === mine) locks.delete(path); }
  }
  function checkPath(path: string) {
    if (!validPath(path)) throw new Refused("Not a note path: " + path + ". See FORMAT.md, \"Paths and groups\".");
  }
  async function current(path: string) {
    const f = (await backend.files()).find(x => x.path === path);
    return f ? version(f.mtime) : "0";
  }
  async function conflict(path: string, now: string) {
    return new Conflict(now === "0" ? "" : (await backend.read(path, "text")) || "", now);
  }
  async function indexOne(path: string, mtime: number, size: number) {
    const text = await backend.read(path, "text");
    if (text == null) { index.remove(path); known.delete(path); return; }
    index.set(path, text, { version: version(mtime), updated: new Date(mtime || 0).toISOString(), size });
    known.set(path, mtime);
  }
  const readJson = async (path: string) => { try { return JSON.parse((await backend.read(path, "text")) || "null"); } catch { return null; } };
  const dropTree = async (prefix: string) => { for (const f of await backend.files()) if (f.path.startsWith(prefix)) await backend.remove(f.path); };
  const prune = async (...folders: string[]) => { if (backend.prune) for (const f of folders) await backend.prune(f); };

  /** Reads the folder again and indexes what changed. Returns the paths that changed. */
  async function refresh(): Promise<string[]> {
    if (scanning) return scanning;
    scanning = (async () => {
      const files = await backend.files();
      const changed: string[] = [], seen = new Set<string>(), nextOrders: Record<string, string[]> = {};
      const nextDrafts = new Map<string, number>(), draftNotes = new Set<string>();
      let pinsFile = null;
      for (const f of files) {
        if (f.path === FILES.pins) pinsFile = f;
        // Drafts written by another program (the MCP server, an agent) must reach open pages too.
        const d = DRAFT_FILE.exec(f.path);
        if (d) { nextDrafts.set(f.path, f.mtime); if (draftsKnown.get(f.path) !== f.mtime) draftNotes.add(d[1] + ".md"); }
        if (f.path === FILES.order || f.path.endsWith("/" + FILES.order)) {
          const list = await readJson(f.path);
          if (Array.isArray(list)) nextOrders[f.path.slice(0, -FILES.order.length)] = list.map(String);
        }
        if (!isNote(f.path) || seen.size >= maxNotes) continue;
        seen.add(f.path);
        if (known.get(f.path) !== f.mtime) { await indexOne(f.path, f.mtime, f.size); changed.push(f.path); }
      }
      for (const p of [...known.keys()]) if (!seen.has(p)) { index.remove(p); known.delete(p); changed.push(p); }
      for (const p of draftsKnown.keys()) if (!nextDrafts.has(p)) draftNotes.add(DRAFT_FILE.exec(p)![1] + ".md");
      const firstScan = !draftsSeen;
      draftsKnown = nextDrafts; draftsSeen = true;
      orders = nextOrders;
      if (!pinsFile) pins = { pins: [], version: "0" };
      else if (version(pinsFile.mtime) !== pins.version) {
        const v = await readJson(pinsFile.path);
        if (v) pins = { pins: Array.isArray(v.pins) ? v.pins.map(String) : [], version: version(pinsFile.mtime) };
      }
      if (changed.length) emit({ changed });
      if (draftNotes.size && !firstScan) emit({ drafts: [...draftNotes] });
      return changed;
    })();
    try { return await scanning; } finally { scanning = null; }
  }

  async function read(path: string): Promise<NoteText | null> {
    checkPath(path);
    const text = await backend.read(path, "text");
    return text == null ? null : { text, version: await current(path) };
  }

  async function write(path: string, text: string, ver: string) {
    writable();
    checkPath(path);
    return locked(path, async () => {
      const now = await current(path);
      if (String(ver) !== now) throw await conflict(path, now);
      const r = await backend.write(path, String(text));
      await indexOne(path, r.mtime, r.size);
      emit({ changed: [path] });
      return { version: version(r.mtime) };
    });
  }

  async function remove(path: string, ver: string) {
    writable();
    checkPath(path);
    return locked(path, async () => {
      const now = await current(path);
      if (now === "0") return;
      if (String(ver) !== now) throw await conflict(path, now);
      await backend.remove(path);
      index.remove(path); known.delete(path);
      await dropTree(draftFolder(path));
      await prune(folderOf(path), draftFolder(path));
      emit({ changed: [path] });
    });
  }

  /** A note, or a group (a path ending in "/"), somewhere else. Its pictures and drafts go with it, and the note's
   * own lines that name them (header, picture and drawing addresses) follow. */
  async function move(from: string, to: string, ver?: string | null) {
    writable();
    const group = from.endsWith("/");
    if (group !== to.endsWith("/")) throw new Refused("Move a note to a note path, a group to a group path (ending in /).");
    const files = await backend.files();
    const notes = group ? files.filter(f => isNote(f.path) && f.path.startsWith(from)).map(f => f.path) : [from];
    if (!notes.length) throw new Refused("Nothing to move at " + from + ".", 404);
    const plan = notes.map(p => [p, group ? to + p.slice(from.length) : to]);
    for (const [, b] of plan) checkPath(b);
    if (group && to.startsWith(from)) throw new Refused("A group cannot move inside itself.");
    if (plan.some(([, b]) => files.some(f => f.path === b))) throw new Refused("Something is already at " + to + ".", 409);
    if (!group) {
      const now = files.find(f => f.path === from);
      if (!now) throw new Refused("No note at " + from + ".", 404);
      if (ver != null && String(ver) !== version(now.mtime)) throw await conflict(from, version(now.mtime));
    }
    const moved: string[] = [];
    for (const [a, b] of plan) {
      const text = (await backend.read(a, "text")) || "";
      const fixed = text
        .replace(/^(\uFEFF?<!-- note: )(.*?)( \|)/, (_m, x, _p, y) => x + stem(b) + y)
        .split("/pictures/" + stem(a) + "/").join("/pictures/" + stem(b) + "/");
      for (const f of files) {
        for (const [dirA, dirB] of [["pictures/" + stem(a) + "/", "pictures/" + stem(b) + "/"], [draftFolder(a), draftFolder(b)]]) {
          if (!f.path.startsWith(dirA)) continue;
          const rest = f.path.slice(dirA.length);
          if (dirA.startsWith("pictures/") && rest.includes("/")) continue;   // another note's folder below this one
          await backend.rename(f.path, dirB + rest);
        }
      }
      if (fixed !== text) { await backend.write(b, fixed); await backend.remove(a); }
      else await backend.rename(a, b);
      index.remove(a); known.delete(a);
      moved.push(a, b);
    }
    for (const [a] of plan) await prune(folderOf(a), "pictures/" + stem(a) + "/", draftFolder(a));
    await refresh();
    emit({ changed: moved });
  }

  // ---- Drafts (PROTOCOL.md, "Drafts") ----
  async function drafts(path: string): Promise<Draft[]> {
    const dir = draftFolder(path), out: Draft[] = [];
    for (const f of await backend.files()) {
      if (!f.path.startsWith(dir) || f.path.slice(dir.length).includes("/") || !f.path.endsWith(".md")) continue;
      const { by, base, request } = parseDraft((await backend.read(f.path, "text")) || "");
      out.push({ id: f.path.slice(dir.length, -3), by, base, request, created: new Date(f.mtime).toISOString() });
    }
    return out.sort((a, b) => a.id.localeCompare(b.id));
  }
  async function allDrafts(): Promise<DraftRef[]> {
    const out: DraftRef[] = [];
    for (const f of await backend.files()) { const m = DRAFT_FILE.exec(f.path); if (m) out.push({ path: m[1] + ".md", id: m[2] }); }
    return out;
  }
  async function readDraft(path: string, id: string) {
    checkPath(path);
    const text = await backend.read(draftFile(path, id), "text");
    return text == null ? null : parseDraft(text).body;
  }
  async function dropDraft(path: string, id: string) {
    checkPath(path);
    const p = draftFile(path, id);
    if ((await backend.read(p, "text")) != null) await backend.remove(p);
    await prune(draftFolder(path));
    emit({ drafts: [path] });
  }
  async function proposeDraft(path: string, text: string, meta: { by?: string; request?: string } = {}) {
    checkPath(path);
    const id = newDraftId();
    await backend.write(draftFile(path, id), draftText(text, { ...meta, base: await current(path) }));
    emit({ drafts: [path] });
    return { id };
  }

  // ---- Pictures and drawings: addresses as notes write them, /pictures/<note path>/<name>.<ext> ----
  const fileOf = (address: string) => {
    const p = decodeURI(String(address)).replace(/^\/+/, "");
    if (!PICTURE_FILE.test(p)) throw new Refused("Not a picture address: " + address);
    return p;
  };
  const files: Required<StorageFiles> = {
    served: true,
    read: address => backend.read(fileOf(address), "text"),
    bytes: address => backend.read(fileOf(address), "bytes"),
    async exists(address) { const p = fileOf(address); return (await backend.files()).some(f => f.path === p); },
    /** A new picture, never replacing one (a taken name throws { taken }); its bytes must be the kind its name says. */
    async upload(address, blob) {
      writable();
      const p = fileOf(address);
      const ext = PICTURE_FILE.exec(p)![3].toLowerCase();
      if (ext === "excalidraw") throw new Refused("Drawings are saved with write().");
      const bytes = await bytesOf(blob);
      if (bytes.length > LIMITS.pictureBytes) throw new Refused("Pictures can be " + LIMITS.pictureBytes / 1048576 + " MB at most.", 413);
      if (!bytesMatch(bytes, ext)) throw new Refused("That file is not a " + ext.toUpperCase() + " picture.", 415);
      try { await backend.create(p, bytes); } catch (e) { throw isTaken(e) ? taken(address + " is taken") : e; }
      pictureUrls.delete(address);
    },
    /** A drawing, replaced on each save. */
    async write(address, body) {
      writable();
      const p = fileOf(address);
      if (!p.endsWith(".excalidraw")) throw new Refused("Only drawings are written over.");
      const text = typeof body === "string" ? body : new TextDecoder().decode(await bytesOf(body));
      let ok = false;
      try { ok = JSON.parse(text).type === "excalidraw"; } catch { /* not JSON */ }
      if (!ok) throw new Refused("Not an Excalidraw drawing.");
      await backend.write(p, text);
    },
    type: typeOf,
    /** For pages whose pictures are not served (browser storage): a blob: URL, once loaded with prefetch(). */
    url: address => pictureUrls.get(address) || address,
    async prefetch(text) {
      if (typeof URL === "undefined" || !URL.createObjectURL || typeof Blob === "undefined") return;
      for (const [a] of String(text).matchAll(PICTURE_LINKS)) {
        if (pictureUrls.has(a)) continue;
        try { const b = await backend.read(fileOf(a), "bytes"); if (b) pictureUrls.set(a, URL.createObjectURL(new Blob([b as BlobPart], { type: typeOf(a) }))); } catch { /* not there */ }
      }
    },
  };

  const store = {
    Conflict, Refused, index, backend,
    get readOnly() { return !!backend.readOnly; },
    async ready() { await refresh(); return store; },
    refresh,
    list: async (query?: ListQuery) => ({ ...index.query({ ...query, pins: pins.pins, order: orders }), ...(backend.readOnly ? { readOnly: true } : {}) }),
    read, write, writeLater: write, remove, move,
    drafts, allDrafts, readDraft, dropDraft, proposeDraft,
    pins: {
      read: async () => ({ ...pins }),
      write: (list: string[], ver: string) => locked(FILES.pins, async () => {
        if (String(ver) !== pins.version) throw new Conflict(JSON.stringify({ pins: pins.pins }), pins.version);
        const next = [...new Set(list.map(String))];
        const r = await backend.write(FILES.pins, JSON.stringify({ pins: next }, null, 2) + "\n");
        pins = { pins: next, version: version(r.mtime) };
        emit({ pins: true });
        return { version: pins.version };
      }),
    },
    files,
    async instructions() { try { return (await backend.read(FILES.instructions, "text")) || ""; } catch { return ""; } },
    watch(fn: (c: Change) => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },
  };
  return store satisfies Storage;
}
export type NotesStore = ReturnType<typeof notesStore>;
