// Notes on a server, over the HTTP protocol in PROTOCOL.md; and an assistant over HTTP. A server with other header
// names passes its own: httpStorage("/notes/", { pageHeader: ["X-My-App", "1"], versionHeader: "X-My-Version" }).
import { PAGE_HEADER, VERSION_HEADER } from "../core/config";
import { Conflict, taken } from "../core/errors";
import { encodePath } from "../core/note-file";
import type { Assistant, AssistantEvent, AssistantRequest, Change, ListQuery, ListResult, Note, Storage, StorageFiles } from "../core/types";
import { pageHeaders } from "./dom";

export interface HttpOptions { pageHeader?: [string, string]; versionHeader?: string; picturesBase?: string; draftsBase?: string; events?: string | null }

export function httpStorage(base: string, options: HttpOptions = {}) {
  const o = { pageHeader: PAGE_HEADER, versionHeader: VERSION_HEADER, picturesBase: "/pictures/", draftsBase: "/drafts/", events: null, ...options };
  base = base.replace(/\/?$/, "/");
  const page = pageHeaders(o.pageHeader);
  const url = (path: string) => base + encodePath(path);
  const draftUrl = (path: string, id: string) => o.draftsBase + encodePath(path) + "/" + encodeURIComponent(id);
  const version = (res: Response) => res.headers.get(o.versionHeader) || "0";
  const why = async (res: Response) => "the server said " + res.status + (res.status >= 400 ? " " + (await res.text().catch(() => "")).slice(0, 200) : "");
  const get = (address: string) => fetch(address, { cache: "no-store", headers: page });
  /** The answer, or a Conflict (a 409; for a move, one with a version), or an Error with the server's reason. */
  async function checked(res: Response, { gone = false, move = false } = {}) {
    if (res.status === 409 && (!move || res.headers.get(o.versionHeader) != null)) throw new Conflict(await res.text(), version(res));
    if (!res.ok && !(gone && res.status === 404)) throw new Error(await why(res));
    return res;
  }
  const versioned = (ver: string, type?: string) => ({ ...page, [o.versionHeader]: String(ver), ...(type ? { "Content-Type": type } : {}) });
  const write = async (path: string, text: string, ver: string, extra?: RequestInit) =>
    ({ version: version(await checked(await fetch(url(path), { method: "PUT", ...extra, headers: versioned(ver, "text/markdown; charset=utf-8"), body: text }))) });

  // Notes address pictures from the notes folder's root (/pictures/...); the server may sit under a sub-path.
  const at = (address: string) => address.startsWith("/pictures/") ? o.picturesBase + address.slice("/pictures/".length) : address;
  const files: StorageFiles = {
    served: true,
    url: at,
    async read(address) {
      const res = await get(at(address));
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Could not read " + address + " (" + res.status + ").");
      return res.text();
    },
    exists: async address => (await get(at(address))).status !== 404,
    /** A new picture: refused (409) when the address is taken, so a picture a note shows is never replaced. */
    async upload(address, blob) {
      const type = (blob as Blob).type || "application/octet-stream";
      const res = await fetch(at(address), { method: "PUT", headers: { ...page, "Content-Type": type, "If-None-Match": "*" }, body: blob as BodyInit });
      if (res.status === 409 || res.status === 412) throw taken(address + " is taken");
      if (!res.ok) throw new Error(await why(res));
    },
    async write(address, body, type) {
      const res = await fetch(at(address), { method: "PUT", headers: { ...page, "Content-Type": type || "application/octet-stream" }, body: body as BodyInit });
      if (!res.ok) throw new Error(await why(res));
    },
  };

  return {
    /** A server that answers a plain array gives notes only. */
    async list(query?: ListQuery): Promise<ListResult> {
      const q = query ? "?" + new URLSearchParams(Object.entries(query).filter(([, v]) => v != null && v !== "").map(([k, v]) => [k, String(v)])) : "";
      const data = await (await checked(await fetch(base + q, { cache: "no-store", headers: page }))).json();
      const notes = (Array.isArray(data) ? data : data.notes || []).map((n: Note & { mtime?: number }) => ({ ...n, version: String(n.version ?? n.mtime ?? "0") }));
      return Array.isArray(data) ? { notes, groups: null, tags: null } : { ...data, notes };
    },
    async read(path: string) {
      const res = await get(url(path));
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("could not read the note (" + res.status + ")");
      return { text: await res.text(), version: version(res) };
    },
    write: (path: string, text: string, ver: string) => write(path, text, ver),
    /** The same, sent as the page goes away: the browser finishes it after the page is gone. */
    writeLater: (path: string, text: string, ver: string) => write(path, text, ver, { keepalive: true }),
    async remove(path: string, ver: string) { await checked(await fetch(url(path), { method: "DELETE", headers: versioned(ver) }), { gone: true }); },
    // The rest of PROTOCOL.md, for servers that have it: move, pins, drafts, live changes.
    async move(from: string, to: string, ver?: string | null) {
      await checked(await fetch(base + "move", { method: "POST", headers: { ...page, "Content-Type": "application/json" }, body: JSON.stringify({ from, to, version: ver }) }), { move: true });
    },
    pins: {
      async read() {
        const res = await get(base + ".pins");
        return res.ok ? { ...(await res.json()), version: version(res) } : { pins: [], version: "0" };
      },
      write: async (pins: string[], ver: string) =>
        ({ version: version(await checked(await fetch(base + ".pins", { method: "PUT", headers: versioned(ver, "application/json"), body: JSON.stringify({ pins }) }))) }),
    },
    drafts: async (path: string) => { const res = await get(url(path) + "?drafts"); return res.ok ? res.json() : []; },
    allDrafts: async () => { const res = await get(o.draftsBase); return res.ok ? res.json() : []; },
    readDraft: async (path: string, id: string) => { const res = await get(draftUrl(path, id)); return res.ok ? res.text() : null; },
    async dropDraft(path: string, id: string) { await checked(await fetch(draftUrl(path, id), { method: "DELETE", headers: page }), { gone: true }); },
    /** Calls back when notes, pins or drafts change on the server (Server-Sent Events, reconnecting by itself). */
    watch(fn: (c: Change) => void) {
      if (typeof EventSource === "undefined" || !o.events) return () => {};
      const es = new EventSource(o.events);
      es.onmessage = e => { try { fn(JSON.parse(e.data)); } catch { /* not ours */ } };
      return () => es.close();
    },
    files,
  } satisfies Storage;
}

// ---- An assistant over HTTP: GET <base> says whether there is one, POST <base> asks, GET <base>/<job> replays ----
async function* lines(res: Response): AsyncGenerator<AssistantEvent> {
  const reader = res.body!.getReader(), dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    for (let nl; (nl = buf.indexOf("\n")) >= 0;) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (line) { try { yield JSON.parse(line); } catch { /* not a line of ours */ } }
    }
  }
}
export function httpAssistant(base: string, options: { pageHeader?: [string, string] } = {}): Assistant {
  const page = pageHeaders(options.pageHeader);
  base = base.replace(/\/$/, "");
  return {
    async available() {
      try { const r = await fetch(base, { headers: page, cache: "no-store" }); return r.ok ? await r.json() : { available: false }; }
      catch { return { available: false }; }
    },
    /** The events of a new question. Throws with the reason when it could not start. */
    async *ask(body: AssistantRequest) {
      let res: Response;
      try { res = await fetch(base, { method: "POST", headers: { ...page, "Content-Type": "application/json" }, body: JSON.stringify(body) }); }
      catch { throw new Error("No answer from the server. Is it running?"); }
      if (!res.ok || !(res.headers.get("Content-Type") || "").includes("ndjson")) {
        let why = "The server said " + res.status + ".";
        try { why = (await res.json()).error || why; } catch { /* no reason given */ }
        throw new Error(why);
      }
      yield* lines(res);
    },
    /** The events of a question again, from the first. Throws { lost: true } when the host no longer has it. */
    async *resume(job: string) {
      const res = await fetch(base + "/" + job, { headers: page, cache: "no-store" });
      if (res.status === 404) throw Object.assign(new Error("lost"), { lost: true });
      if (!res.ok || !res.body) throw new Error("status " + res.status);
      yield* lines(res);
    },
  };
}
