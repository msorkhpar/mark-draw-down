// MarkDrawDown's server: a notes folder over HTTP (PROTOCOL.md), the app, live changes, and the optional assistant.
// Node built-ins only. Started by `markdrawdown serve`.
import crypto from "node:crypto";
import fs from "node:fs";
import http, { type IncomingMessage, type ServerResponse } from "node:http";
import path from "node:path";
import { ENV, LIMITS, PAGE_HEADER, SERVER, VERSION_HEADER } from "../core/config";
import { decodePath } from "../core/note-file";
import { notesStore } from "../core/notes-store";
import { assistant } from "./assistant";
import { fsBackend } from "./fs-backend";
import { exportDownload } from "./publish";
import { DIST, formatGuide, ROOT } from "./root";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json",
  ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".md": "text/markdown; charset=utf-8", ".webmanifest": "application/manifest+json",
};
const MARKDOWN = "text/markdown; charset=utf-8";
const PAGE = PAGE_HEADER[0].toLowerCase(), VER = VERSION_HEADER.toLowerCase();

export interface ServerOptions {
  notes?: string; password?: string; assistant?: string; readOnly?: boolean; rescan?: number;
  log?: (...args: unknown[]) => void;
}
type Status = Error & { status?: number; conflict?: boolean; taken?: boolean; text?: string; version?: string };
const status = (message: string, code: number): Status => Object.assign(new Error(message), { status: code });

export function optionsFromEnv(env = process.env): ServerOptions {
  return {
    notes: env[ENV.notes] || SERVER.notes,
    password: env[ENV.password] || "",
    assistant: env[ENV.assistant] || "",
    readOnly: /^(1|true|yes)$/i.test(env[ENV.readOnly] || ""),
    rescan: Number(env[ENV.rescan] || SERVER.rescanSeconds),
  };
}

export async function createServer(options: ServerOptions = {}) {
  const o = { ...optionsFromEnv(), log: () => {}, ...options } as Required<ServerOptions>;
  fs.mkdirSync(o.notes, { recursive: true });
  const backend = fsBackend(o.notes);
  if (o.readOnly) Object.assign(backend, { readOnly: true });
  const store = await notesStore(backend).ready();
  const guide = formatGuide();
  const ask = o.assistant ? assistant({ command: o.assistant }) : null;

  // ---- Live changes: the folder is watched and rescanned on a timer, and every page hears about it (SSE) ----
  const clients = new Set<ServerResponse>();
  store.watch(what => { const data = "data: " + JSON.stringify(what) + "\n\n"; for (const res of clients) res.write(data); });
  let pending: NodeJS.Timeout | null = null;
  const rescan = () => { pending ||= setTimeout(() => { pending = null; store.refresh().catch(() => {}); }, 300); };
  const unwatch = backend.watch(rescan);
  const timer = setInterval(rescan, Math.max(1, o.rescan) * 1000);
  const ping = setInterval(() => { for (const res of clients) res.write(": ping\n\n"); }, SERVER.eventsPingMs);

  function send(res: ServerResponse, code: number, body?: unknown, headers: Record<string, string | number> = {}) {
    const h: Record<string, string | number> = { "Cache-Control": "no-store", ...headers };
    if (body != null && typeof body === "object" && !Buffer.isBuffer(body)) { h["Content-Type"] = "application/json"; body = JSON.stringify(body); }
    res.writeHead(code, h);
    res.end(body as string | Buffer | undefined);
  }
  const notFound = (res: ServerResponse) => send(res, 404, "Not found", { "Content-Type": "text/plain" });
  const notAllowed = (res: ServerResponse) => send(res, 405, { error: "Not allowed." });
  function fail(res: ServerResponse, e: Status) {
    if (e?.conflict) return send(res, 409, e.text, { "Content-Type": MARKDOWN, [VERSION_HEADER]: e.version! });
    if (e?.taken) return send(res, 409, { error: e.message });
    if (e instanceof SyntaxError) return send(res, 400, { error: e.message });
    if (e?.status) return send(res, e.status, { error: e.message });
    o.log("error", e?.stack || e);
    return send(res, 500, { error: "Something went wrong on the server." });
  }
  const body = (req: IncomingMessage, limit: number) => new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (c: Buffer) => { size += c.length; if (size > limit) { reject(status("Too big.", 413)); req.destroy(); } else chunks.push(c); });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
  const json = async (req: IncomingMessage, limit: number) => JSON.parse((await body(req, limit)).toString("utf8") || "{}");
  const versionOf = (req: IncomingMessage) => String(req.headers[VER] || "0");
  function authorized(req: IncomingMessage) {
    if (!o.password) return true;
    const m = /^Basic (.+)$/.exec(req.headers.authorization || "");
    if (!m) return false;
    const given = Buffer.from(Buffer.from(m[1], "base64").toString("utf8").replace(/^[^:]*:/, ""));
    const want = Buffer.from(o.password);
    return given.length === want.length && crypto.timingSafeEqual(given, want);
  }
  function serveFile(res: ServerResponse, file: string, cache = "no-cache") {
    fs.stat(file, (err, st) => {
      if (err || !st.isFile()) return notFound(res);
      res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Content-Length": st.size, "Cache-Control": cache });
      fs.createReadStream(file).pipe(res);
    });
  }

  async function pictures(req: IncomingMessage, res: ServerResponse, address: string, fromPage: boolean) {
    if (req.method === "GET") {
      const bytes = await store.files.bytes(address);
      if (bytes == null) return notFound(res);
      return send(res, 200, Buffer.from(bytes), { "Content-Type": store.files.type(address), "Cache-Control": "no-cache", "Content-Security-Policy": "sandbox" });
    }
    if (req.method !== "PUT") return notAllowed(res);
    if (!fromPage) return send(res, 403, { error: "Only the MarkDrawDown page can do that." });
    const data = await body(req, LIMITS.pictureBytes + 1024);
    if (/\.excalidraw$/i.test(address)) await store.files.write(address, data.toString("utf8"));
    else await store.files.upload(address, data);
    return send(res, 204);
  }

  async function notes(req: IncomingMessage, res: ServerResponse, url: URL) {
    const p = url.pathname;
    if (p === "/notes/" && req.method === "GET") return send(res, 200, await store.list(Object.fromEntries(url.searchParams)));
    if (p === "/notes/move" && req.method === "POST") {
      const b = await json(req, 64 * 1024);
      await store.move(String(b.from || ""), String(b.to || ""), b.version);
      return send(res, 204);
    }
    if (p === "/notes/.pins") {
      if (req.method === "GET") { const v = await store.pins.read(); return send(res, 200, { pins: v.pins }, { [VERSION_HEADER]: v.version }); }
      if (req.method !== "PUT") return notAllowed(res);
      const b = await json(req, 256 * 1024);
      const r = await store.pins.write(Array.isArray(b.pins) ? b.pins : [], versionOf(req));
      return send(res, 204, null, { [VERSION_HEADER]: r.version });
    }
    if (!p.endsWith(".md")) return send(res, 404, { error: "Not found." });
    const notePath = decodePath(p.slice("/notes/".length));
    if (req.method === "GET") {
      if (url.searchParams.has("drafts")) return send(res, 200, await store.drafts(notePath));
      const n = await store.read(notePath);
      return n ? send(res, 200, n.text, { "Content-Type": MARKDOWN, [VERSION_HEADER]: n.version }) : send(res, 404, { error: "No such note." });
    }
    if (req.method === "PUT") {
      const r = await store.write(notePath, (await body(req, LIMITS.noteBytes)).toString("utf8"), versionOf(req));
      return send(res, 204, null, { [VERSION_HEADER]: r.version });
    }
    if (req.method === "DELETE") { await store.remove(notePath, versionOf(req)); return send(res, 204); }
    return notAllowed(res);
  }

  async function handle(req: IncomingMessage, res: ServerResponse) {
    const url = new URL(req.url || "/", "http://x");
    const p = url.pathname;
    const fromPage = req.headers[PAGE] === PAGE_HEADER[1];
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "same-origin");
    if (!authorized(req)) return send(res, 401, "Sign in to see these notes.", { "WWW-Authenticate": 'Basic realm="MarkDrawDown", charset="UTF-8"', "Content-Type": "text/plain" });

    // The app and its built files (not the server's own, in dist/node).
    if (req.method === "GET" && (p === "/" || p === "/index.html")) return serveFile(res, path.join(ROOT, "app", "index.html"));
    if (req.method === "GET" && /^\/(app|dist)\//.test(p)) {
      const file = path.join(ROOT, path.normalize(decodeURIComponent(p)).replace(/^(\.\.[/\\])+/, ""));
      const inside = (dir: string) => file.startsWith(dir + path.sep);
      if (!(inside(path.join(ROOT, "app")) || inside(DIST)) || inside(path.join(DIST, "node"))) return notFound(res);
      return serveFile(res, file, p.startsWith("/dist/vendor/") ? "public, max-age=86400" : "no-cache");
    }
    if (req.method === "GET" && p === "/healthz") return send(res, 200, { ok: true, notes: store.index.size });

    // Pictures and drawings: <img> tags cannot send headers, so reading them needs none.
    if (p.startsWith("/pictures/")) return pictures(req, res, decodeURIComponent(p), fromPage);
    if (p === "/events" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", "X-Accel-Buffering": "no" });
      res.write("retry: 3000\n\n");
      clients.add(res);
      req.on("close", () => clients.delete(res));
      return;
    }
    // An export is downloaded by a plain link, which cannot send the page's header; reading it changes nothing.
    if (p === "/export" && req.method === "GET") {
      const q = (k: string) => url.searchParams.get(k) || "";
      const note = q("path");
      if (note && !(await store.read(note))) return notFound(res);
      const d = await exportDownload({ notes: backend.root, group: q("group"), note, title: q("title"), zip: q("format") === "zip" });
      const ascii = d.name.replace(/[^\x20-\x7e]|"/g, "_");
      return send(res, 200, typeof d.body === "string" ? d.body : Buffer.from(d.body), { "Content-Type": d.type, "Content-Disposition": 'attachment; filename="' + ascii + '"; filename*=UTF-8\'\'' + encodeURIComponent(d.name) });
    }
    // Everything else is the page's: it sends the page header, which a page on another site cannot do without asking.
    if (!fromPage) return send(res, 403, { error: "Only the MarkDrawDown page can do that (it sends " + PAGE_HEADER.join(": ") + ")." });

    if (p === "/ask") {
      if (req.method === "GET") return send(res, 200, { available: !!ask });
      if (!ask) return send(res, 404, { error: "No assistant: set " + ENV.assistant + " to a command." });
      const id = ask.start(await json(req, LIMITS.assistantRequestBytes), { guide, instructions: await store.instructions() });
      return ask.stream(id, res);
    }
    if (p.startsWith("/ask/") && req.method === "GET") return ask ? ask.stream(p.slice(5), res) : send(res, 404, { error: "No assistant." });

    if (p === "/drafts/" && req.method === "GET") return send(res, 200, await store.allDrafts());
    const dm = /^\/drafts\/(.+\.md)\/([^/]+)$/.exec(p);
    if (dm) {
      const notePath = decodePath(dm[1]), id = decodeURIComponent(dm[2]);
      if (req.method === "GET") { const t = await store.readDraft(notePath, id); return t == null ? send(res, 404, { error: "No such draft." }) : send(res, 200, t, { "Content-Type": MARKDOWN }); }
      if (req.method === "DELETE") { await store.dropDraft(notePath, id); return send(res, 204); }
      return notAllowed(res);
    }
    if (p.startsWith("/notes/")) return notes(req, res, url);
    return send(res, 404, { error: "Not found." });
  }

  const server = http.createServer((req, res) => handle(req, res).catch(e => fail(res, e)));
  /** Stops watching, ends the live connections (which would keep the server open), then closes. */
  const close = () => new Promise<void>(resolve => {
    clearInterval(timer); clearInterval(ping); if (pending) clearTimeout(pending); unwatch();
    for (const r of clients) r.end();
    server.close(() => resolve());
    server.closeAllConnections?.();
  });
  return { server, store, close };
}
