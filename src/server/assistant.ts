// The optional in-page chat (PROTOCOL.md, "Assistant"), run by any command line program the server's owner picks
// (MDD_ASSISTANT). It gets the whole request as text on stdin (the note format, the folder's instructions, the
// note, the conversation so far and the message) and answers with the note on stdout, as it writes it. Pictures the
// user pasted are saved as files and listed in the request (their folder is also in MDD_IMAGES). What it prints
// on stderr shows as its progress.
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { ServerResponse } from "node:http";
import { ENV, SERVER } from "../core/config";
import { unwrapAnswer } from "../core/fences";
import { extOf } from "../core/pictures";
import type { AssistantEvent, AssistantRequest } from "../core/types";

interface Job { lines: AssistantEvent[]; done: boolean; listeners: Set<(e: AssistantEvent | null) => void> }
interface Turn { who: "user" | "assistant"; text: string }
export interface AssistantContext { guide: string; instructions: string }

const tag = (name: string, text: string, attrs = "") => ["", "<" + name + attrs + ">", text, "</" + name + ">"];
export function promptOf(body: AssistantRequest, history: Turn[], images: string[], c: AssistantContext): string {
  const parts = [
    "You help write one note in MarkDrawDown, a Markdown note app. Answer with the whole note, in Markdown, and nothing else:",
    "no greeting, no explanation around it, no code fence around the whole answer. The user reviews your draft before it",
    "replaces anything. Follow the note format below exactly.",
    ...tag("note-format", c.guide),
  ];
  if (c.instructions) parts.push(...tag("folder-instructions", c.instructions));
  parts.push(...tag("note", body.note || "", ' path="' + (body.path || "") + '" title="' + String(body.title || "").replace(/"/g, "'") + '"'));
  if (body.selection) parts.push(...tag("selection", body.selection));
  for (const t of history) parts.push(...tag(t.who === "user" ? "earlier-request" : "earlier-draft", t.text));
  if (images.length) parts.push("", "Pictures the user attached (files you may open): " + images.join(", "));
  parts.push(...tag("request", body.message || ""));
  return parts.join("\n");
}

export function assistant({ command, timeoutMs }: { command: string; timeoutMs?: number }) {
  const timeout = timeoutMs ?? Number(process.env[ENV.assistantTimeout] || SERVER.assistantTimeoutSeconds) * 1000;
  const jobs = new Map<string, Job>();
  const sessions = new Map<string, Turn[]>();
  const newId = () => crypto.randomBytes(8).toString("hex");
  const emit = (job: Job, line: AssistantEvent) => { job.lines.push(line); for (const f of job.listeners) f(line); };

  function savePictures(list: AssistantRequest["images"]) {
    if (!Array.isArray(list) || !list.length) return { dir: "", files: [] as string[] };
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "markdrawdown-ask-")), files: string[] = [];
    list.slice(0, SERVER.assistantPictures).forEach((img, i) => {
      const ext = extOf(img.type);
      if (!ext || typeof img.data !== "string") return;
      const f = path.join(dir, "picture-" + (i + 1) + "." + ext);
      fs.writeFileSync(f, Buffer.from(img.data, "base64"));
      files.push(f);
    });
    return { dir, files };
  }

  function start(body: AssistantRequest, context: AssistantContext): string {
    const id = newId();
    const session = body.session && sessions.has(body.session) ? body.session : newId();
    const history = sessions.get(session) || [];
    const job: Job = { lines: [], done: false, listeners: new Set() };
    jobs.set(id, job);
    emit(job, { type: "job", id });
    const pics = savePictures(body.images);
    emit(job, { type: "status", text: "Asking the assistant" });
    const child = spawn(command, { shell: true, env: { ...process.env, [ENV.images]: pics.dir }, stdio: ["pipe", "pipe", "pipe"] });
    let out = "", errTail = "";
    const timer = setTimeout(() => child.kill("SIGTERM"), timeout);
    child.stdout.on("data", d => { const t = d.toString("utf8"); out += t; emit(job, { type: "delta", text: t }); });
    child.stderr.on("data", d => {
      errTail = (errTail + d.toString("utf8")).slice(-4000);
      for (const line of d.toString("utf8").split("\n").map((s: string) => s.trim()).filter(Boolean)) emit(job, { type: "status", text: line.slice(0, 200) });
    });
    child.stdin.on("error", () => {});
    child.stdin.end(promptOf(body, history, pics.files, context));
    child.on("close", code => {
      clearTimeout(timer);
      if (pics.dir) fs.rmSync(pics.dir, { recursive: true, force: true });
      const text = unwrapAnswer(out);
      if (code === 0 && text) {
        sessions.set(session, [...history, { who: "user" as const, text: body.message || "" }, { who: "assistant" as const, text }].slice(-12));
        emit(job, { type: "done", text, session });
      } else {
        const why = code === 0 ? "The assistant answered nothing." : "The assistant command stopped (exit " + code + "). " + errTail.trim().split("\n").slice(-3).join(" ").slice(0, 300);
        emit(job, { type: "error", error: why, session });
      }
      job.done = true;
      for (const f of job.listeners) f(null);
      setTimeout(() => jobs.delete(id), SERVER.keepJobsMs).unref();
    });
    return id;
  }

  /** Streams a job's lines to an HTTP response, from the first one, until it is done. */
  function stream(id: string, res: ServerResponse) {
    const job = jobs.get(id);
    if (!job) {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "No such question (it ended over 30 minutes ago, or the server restarted)." }));
      return;
    }
    res.writeHead(200, { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" });
    const write = (line: AssistantEvent) => res.write(JSON.stringify(line) + "\n");
    job.lines.forEach(write);
    if (job.done) { res.end(); return; }
    const f = (line: AssistantEvent | null) => { if (line) write(line); else { job.listeners.delete(f); res.end(); } };
    job.listeners.add(f);
    res.on("close", () => job.listeners.delete(f));
  }

  return { start, stream };
}
