// A chat beside the note editor with an assistant the host provides (PROTOCOL.md, "Assistant"). MarkDrawDown
// itself has none: without one, there is no button and no panel.
//
//   MarkDrawDown.chat.attach(editor, { assistant: MarkDrawDown.httpAssistant("/ask"), labels, store });
//
// The user writes what the note should cover and pastes text, code, links or pictures; the assistant answers with
// a draft of the whole note. The draft is shown rendered; nothing reaches the file until the user puts it into the
// editor ("Use as the note" or "Insert at cursor"), where Ctrl+Z takes it back and the usual autosave writes it.
//
// The answer streams in: what the assistant is doing and the draft as it is written. A question runs on the host
// whatever the page does: its job id is kept with the chat, and the page picks the stream up again after a reload,
// or when a phone wakes up. One chat per note file, kept in this browser (the store, without the pictures), so a
// follow-up ("shorter", "add the Java version") continues the same session.
import { LIMITS } from "../core/config";
import { extOf, PICTURE_ACCEPT, PICTURE_NAMES } from "../core/pictures";
import type { Assistant, AssistantEvent, AssistantRequest } from "../core/types";
import { button, el, label, onImages, sleep, type Labels, type Store } from "./dom";
import type { EditorApi } from "./editor";
import { dataOf, scaled } from "./images";
import { defang, render, show } from "./render";

export interface ChatOptions { assistant?: Assistant; labels?: Labels; store?: Store }
interface Item { who: "me" | "assistant" | "error"; text?: string; pics?: number }
interface Chat { session: string; pending: string; items: Item[] }
interface View { box: HTMLElement; head: HTMLElement; steps: HTMLElement; draft: HTMLElement; drawn: number; rendered: string; renderAt: number; later: number }
interface Run { job: string; start: number; steps: string[]; text: string; view: View | null }

// ---- The chat ----------------------------------------------------------------------------------------------------
export function attach(ed: EditorApi, options: ChatOptions = {}) {
  const o = options;
  if (!o.assistant) return null;
  const assistant = o.assistant, labels = o.labels || {}, store = o.store || ed.store;
  const L = (name: string, fallback: string, arg?: unknown) => label(labels, name, fallback, arg);
  const editor = ed.element;
  const CHAT = "ask-chat/";   // + note path: { session, pending (job id), items: [{ who, text, pics }] }

  const toggle = ed.addBarButton(button(L("toggle", "✨ Ask"), "btn ask-toggle"));
  toggle.hidden = true;
  toggle.setAttribute("aria-expanded", "false");
  toggle.title = L("toggleTitle", "Chat with your assistant about this note: paste text, code, links or pictures and it drafts the note");
  const panel = el("aside", "note-ask");
  panel.hidden = true;
  panel.setAttribute("aria-label", L("panelTitle", "✨ Ask").replace(/^\W+\s*/, ""));
  panel.innerHTML =
    '<div class="ask-head"><strong></strong>' +
      '<button type="button" class="btn" data-ask="new" title="Forget this chat and start again (the note is not touched)">New chat</button>' +
      '<button type="button" class="btn" data-ask="hide" aria-label="Hide the chat">✕</button></div>' +
    '<div class="ask-log" aria-live="polite"></div>' +
    '<form class="ask-form"><div class="ask-shots"></div><textarea rows="4"></textarea>' +
      '<div class="ask-acts"><label class="btn ask-file-btn" title="Add screenshots or pictures">🖼 Image' +
        '<input type="file" accept="' + PICTURE_ACCEPT + '" multiple hidden></label>' +
        '<span class="ask-status" role="status"></span><button type="submit" class="btn primary">Send</button></div></form>';
  panel.querySelector(".ask-head strong")!.textContent = L("panelTitle", "✨ Ask");
  ed.panes.append(panel);
  const q = <T extends HTMLElement = HTMLElement>(s: string) => panel.querySelector<T>(s)!;
  const log = q(".ask-log"), form = q(".ask-form"), input = q<HTMLTextAreaElement>("textarea"), shotsBox = q(".ask-shots"), statusEl = q(".ask-status"), sendBtn = q<HTMLButtonElement>('button[type="submit"]');
  input.placeholder = L("placeholder", "What should the note cover? Paste text, code, links, or screenshots (Ctrl+V). Ctrl+Enter sends.");

  let pics: { type: string; data: string; url: string }[] = [];   // pasted, not sent yet
  let info: unknown = {};        // what the assistant said about itself (available, browser...)
  // Questions being followed in this page, by note path: { job, start, steps: [text], text (the draft so far), view }
  const live = new Map<string, Run>();
  // The draft while it is written: without the header line or an outer fence it may start with.
  const liveBody = (t: string) => t.replace(/^\s*```(?:markdown|md)?\s*\n/, "").replace(/^\s*<!-- note:[^\n]*\n?/, "");

  function chatOf(path: string): Chat {
    const c = store.json<Chat | null>(CHAT + path, null);
    return c && Array.isArray(c.items) ? c : { session: "", pending: "", items: [] };
  }
  function saveChat(path: string, chat: Chat) {
    chat.items = chat.items.slice(-LIMITS.chatMessages);
    if (!chat.items.length && !chat.session && !chat.pending) { store.remove(CHAT + path); return; }
    store.setJson(CHAT + path, chat);
  }
  function updateChat(path: string, change: (c: Chat) => void) { const c = chatOf(path); change(c); saveChat(path, c); return c; }
  const shown = () => ed.current()?.path || "";

  function draw() {
    const path = shown();
    log.textContent = "";
    const chat = path ? chatOf(path) : { session: "", pending: "", items: [] as Item[] };
    // A question asked before a reload (or in another tab) and still on its way: follow it here.
    // (follow() draws the panel again itself, with the question going on.)
    if (path && chat.pending && !live.has(path)) { follow(path, chat.pending, null); return; }
    if (!chat.items.length && !live.has(path)) {
      log.append(el("p", "ask-empty", L("empty",
        "Tell the assistant what this note should cover, and paste what you have: text, code, error messages, links, " +
        "screenshots (Ctrl+V or 🖼 Image). It answers with a draft of the whole note: Markdown, math, diagrams. You " +
        "see what it is doing and the draft as it is written. Nothing is saved until you use the draft. Then ask for " +
        "changes (\"shorter\", \"add an example\") in the same chat.", info)));
    }
    for (const item of chat.items) log.append(messageOf(item, path));
    const run = live.get(path);
    if (run) { run.view = progressView(path); log.append(run.view.box); paintProgress(path, true); }
    log.scrollTop = log.scrollHeight;
    sendBtn.disabled = !!run;
  }
  function messageOf(item: Item, path: string) {
    if (item.who === "me") {
      const box = el("div", "ask-msg me");
      box.append(el("span", "ask-who", "You"), document.createTextNode(item.text || ""));
      if (item.pics) box.append(el("span", "ask-who", "🖼 " + item.pics + (item.pics > 1 ? " pictures" : " picture")));
      return box;
    }
    if (item.who === "error") {
      const box = el("div", "ask-msg error");
      box.append(el("span", "ask-who", "Not answered"), document.createTextNode(item.text || ""));
      return box;
    }
    const box = el("div", "ask-msg assistant");
    box.append(el("span", "ask-who", L("draftWho", "A draft of the note")));
    const text = item.text || "";
    const view = el("div", "ask-draft note-view md");
    try { show(view, defang(text)); } catch { view.textContent = text; }
    const acts = el("div", "ask-draft-acts");
    const act = (label: string, cls: string, title: string, fn: () => void) => acts.append(button(label, cls, fn, title || undefined));
    act("Use as the note", "btn primary", "Replace the text in the editor with this draft (Ctrl+Z in the editor takes it back)", () => {
      if (shown() !== path) return say("Open this note's editor first.");
      if (ed.replace(defang(text))) say("Put in the note. It saves itself; Ctrl+Z in the editor takes it back.");
    });
    act("Insert at cursor", "btn", "Put the draft where the cursor is in the editor", () => {
      if (shown() !== path) return say("Open this note's editor first.");
      if (ed.insert(defang(text))) say("Inserted. Ctrl+Z in the editor takes it back.");
    });
    act("Copy", "btn", "", async () => {
      try { await navigator.clipboard.writeText(defang(text)); say("Copied the Markdown."); } catch { say("Copy failed."); }
    });
    act("⤢ Full view", "btn", "Read the draft in the whole window (Esc closes)", () => openFull(text));
    box.append(view, acts);
    return box;
  }

  // A draft in the whole window: a dialog over the editor, closed by Esc, Close or a click outside the page. It
  // only shows; the buttons under the draft act.
  let full: (HTMLDialogElement & { view: HTMLElement }) | null = null;
  function openFull(text: string) {
    if (!full) {
      const d = full = Object.assign(el("dialog", "ask-full markdrawdown"), { view: el("div", "ask-full-view note-view md") });
      d.setAttribute("aria-label", L("fullTitle", "The draft"));
      const bar = el("div", "ask-full-bar");
      bar.append(el("strong", "", L("fullTitle", "The draft")), button("Close", "btn primary", () => d.close()));
      d.append(bar, d.view);
      d.addEventListener("click", e => { if (e.target === d) d.close(); });
      document.body.append(d);
    }
    try { show(full.view, defang(text)); } catch { full.view.textContent = text; }
    full.showModal();
    full.view.scrollTop = 0;
  }

  // ---- While the assistant works: its steps, the time, and the draft as it comes -------------------------------
  function progressView(path: string): View {
    const box = el("div", "ask-msg assistant ask-live");
    const head = el("span", "ask-who");
    const steps = el("ol", "ask-steps");
    const draft = el("div", "ask-draft note-view md");
    draft.hidden = true;
    box.append(head, steps, draft);
    const timer: number = window.setInterval(() => {
      if (!box.isConnected || !live.has(path)) return clearInterval(timer);
      paintTime(path);
    }, 1000);
    return { box, head, steps, draft, drawn: 0, rendered: "", renderAt: 0, later: 0 };
  }
  function paintTime(path: string) {
    const run = live.get(path);
    if (!run || !run.view) return;
    const s = Math.round((Date.now() - run.start) / 1000);
    run.view.head.textContent = (run.text ? L("writing", "Writing the draft… ") : L("working", "Working… ")) + (s >= 60 ? Math.floor(s / 60) + " min " : "") + (s % 60) + " s";
  }
  function paintProgress(path: string, now = false) {
    const run = live.get(path);
    if (!run || !run.view || !run.view.box.isConnected) return;
    const v = run.view;
    paintTime(path);
    // Steps: each new one is added, the last is the one going on.
    for (; v.drawn < run.steps.length; v.drawn++) v.steps.append(el("li", "", run.steps[v.drawn]));
    [...v.steps.children].forEach((li, i) => li.classList.toggle("now", i === run.steps.length - 1 && !run.text));
    // The draft, rendered at most a few times a second (diagrams are drawn once it is done).
    const body = liveBody(run.text);
    v.draft.hidden = !body;
    if (body && body !== v.rendered && (now || Date.now() - v.renderAt > 400)) {
      const stick = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
      try { v.draft.innerHTML = render(defang(body)); } catch { v.draft.textContent = body; }
      v.rendered = body; v.renderAt = Date.now();
      v.draft.scrollTop = v.draft.scrollHeight;
      if (stick) log.scrollTop = log.scrollHeight;
    } else if (body !== v.rendered) {
      clearTimeout(v.later);
      v.later = window.setTimeout(() => paintProgress(path, true), 450);
    }
  }

  // Reads a question's events to their end: those of the question just asked (`events`), else the replay of its
  // job. A stream cut short (a phone asleep, the network) is picked up again from the start; the host keeps the job.
  async function follow(path: string, job: string, events: AsyncIterable<AssistantEvent> | null) {
    const run: Run = live.get(path) || { job, start: Date.now(), steps: [], text: "", view: null };
    live.set(path, run);
    if (shown() === path && !run.view) draw();
    let final: AssistantEvent | null = null;
    for (let attempt = 0; !final && attempt < 30; attempt++) {
      let stream = events;
      events = null;
      try {
        if (!stream) stream = assistant.resume(run.job);
        // Read from the start again: the replay repeats what was seen, so the state is rebuilt from it.
        run.steps = []; run.text = "";
        if (run.view) { run.view.steps.textContent = ""; run.view.drawn = 0; }
        for await (const ev of stream) {
          if (ev.type === "job") { const id = ev.id; run.job = id; updateChat(path, c => { c.pending = id; }); }
          else if (ev.type === "status") run.steps.push(ev.text);
          else if (ev.type === "turn") run.text = "";
          else if (ev.type === "delta") run.text += ev.text;
          else if (ev.type === "done" || ev.type === "error") final = ev;
          if (shown() === path) paintProgress(path);
        }
      } catch (e) {
        if ((e as { lost?: boolean })?.lost) { final = { type: "error", error: "The answer was lost: the server restarted, or it was too long ago." }; break; }
        if ((e as Error)?.message && attempt === 0 && !run.job) { final = { type: "error", error: (e as Error).message }; break; }
      }
      if (!final && !run.job) break;
      if (!final) await sleep(document.hidden ? 5000 : 2000);
    }
    const end = (final || { type: "error", error: "Lost touch with the server. Reopen the note to try again." }) as AssistantEvent & { session?: string; text?: string; error?: string };
    live.delete(path);
    updateChat(path, c => {
      if (end.session) c.session = end.session;
      c.pending = "";
      c.items.push(end.type === "done" ? { who: "assistant", text: end.text } : { who: "error", text: end.error });
    });
    if (shown() === path) draw();
  }

  // ---- Pictures: pasted, dropped or picked ----------------------------------------------------------------------
  // Big screenshots are scaled down so the request stays small; the assistant sees no more anyway.
  async function addPicture(file: File) {
    if (!extOf(file.type)) return say("Only " + PICTURE_NAMES + " pictures.");
    if (pics.length >= LIMITS.chatPictures) return say("At most " + LIMITS.chatPictures + " pictures per message.");
    const big = file.size > LIMITS.chatBytes;
    let blob: Blob = file;
    try { blob = await scaled(file, LIMITS.chatSide, s => ({ keep: s === 1 && !big, type: big ? "image/jpeg" : "image/png", quality: 0.9 })); } catch { /* sent as it is */ }
    pics.push({ type: blob.type || file.type, data: await dataOf(blob), url: URL.createObjectURL(blob) });
    drawPics();
  }
  function drawPics() {
    shotsBox.textContent = "";
    pics.forEach((p, i) => {
      const wrap = el("span", "ask-shot"), img = el("img");
      img.src = p.url; img.alt = "Picture " + (i + 1);
      wrap.append(img, button("✕", "", () => { URL.revokeObjectURL(p.url); pics.splice(i, 1); drawPics(); }, "Remove this picture"));
      shotsBox.append(wrap);
    });
  }
  function clearPics() { for (const p of pics) URL.revokeObjectURL(p.url); pics = []; drawPics(); }
  function say(text: string) { statusEl.textContent = text; }
  onImages(panel, files => files.forEach(addPicture));
  const picker = q<HTMLInputElement>('input[type="file"]');
  picker.addEventListener("change", () => { [...(picker.files || [])].forEach(addPicture); picker.value = ""; });

  // ---- Asking ----------------------------------------------------------------------------------------------------
  async function send() {
    const note = ed.current();
    if (!note) return;
    const path = note.path;
    const text = input.value.trim();
    if (live.has(path) || chatOf(path).pending) return say(L("busy", "The assistant is still on the last question."));
    if (!text && !pics.length) return say("Write something or paste a picture first.");
    const chat = chatOf(path);
    const body: AssistantRequest = {
      path, title: note.title, url: note.url, note: ed.text(), message: text, session: chat.session || "",
      images: pics.map(p => ({ type: p.type, data: p.data })),
    };
    updateChat(path, c => { c.items.push({ who: "me", text, pics: pics.length }); });
    input.value = "";
    clearPics();
    say("");
    live.set(path, { job: "", start: Date.now(), steps: ["Sending your message"], text: "", view: null });
    draw();
    follow(path, "", assistant.ask(body));
  }
  form.addEventListener("submit", e => { e.preventDefault(); send(); });
  input.addEventListener("keydown", e => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); }
  });
  q('[data-ask="new"]').addEventListener("click", () => {
    const path = shown();
    if (!path || live.has(path)) return say(L("wait", "Wait for the answer first."));
    store.remove(CHAT + path);
    clearPics();
    say("A new chat. The note itself is unchanged.");
    draw();
  });

  // ---- Showing the panel -----------------------------------------------------------------------------------------
  function setOpen(on: boolean) {
    store.set("ask-open", on ? "1" : "0");
    panel.hidden = !on;
    editor.dataset.ask = on ? "on" : "off";
    toggle.setAttribute("aria-expanded", String(on));
    if (on) { draw(); setTimeout(() => input.focus(), 0); }
  }
  toggle.addEventListener("click", () => setOpen(panel.hidden));
  q('[data-ask="hide"]').addEventListener("click", () => setOpen(false));
  ed.on("open", () => {
    say(""); clearPics();
    const path = shown();
    // An answer on its way for this note opens the panel, so it is not missed.
    if (path && chatOf(path).pending && panel.hidden && !toggle.hidden) setOpen(true);
    else if (!panel.hidden) draw();
  });

  Promise.resolve(assistant.available()).then(a => {
    if (!a?.available) return;
    info = a;
    toggle.hidden = false;
    if (store.get("ask-open", "0") === "1") setOpen(true);
  }, () => {});
  return { open: () => setOpen(true), close: () => setOpen(false) };
}

export const chat = { attach };
