// The note editor: a full-window dialog with a code editor (CodeMirror 5) and a live preview side by side, a toolbar
// and a palette.
//
//   const ed = MarkDrawDown.createEditor({ storage, store, labels, header, showLink, onOpen, onClose, onSaved, onDeleted });
//   ed.open({ key, path, title, url, source, template });
//
// The files are the user's own: one is written only when they write in it. What is typed is kept in this browser (the
// store) until the file has it, so a closed tab, a reload or a failed save loses nothing. A save made from an older
// version of a file is refused by the storage and offered back as a choice, never written over.
//
// Options:
//   storage    the notes (httpStorage or another adapter): read, write, writeLater, remove, files
//   store      MarkDrawDown.store(prefix): drafts and settings, under "note-draft/", "note-view", "note-lang", "note-math-as"
//   header     write the "<!-- note: path | title | link -->" line (default true)
//   showLink   (url) -> whether the bar shows the note's link (default: web links)
//   labels     words the host may change: openLink, pathPrefix, linkTitle
//   fences     [[id, label]]: the languages of the code block button
//   tags       () -> the folder's tags, suggested in "Title and tags"
//   mount, pictures (false: none), sketch (false: none)
//   onOpen(note), onClose(), onSaved({ path, title, url, version }), onDeleted({ path })
import { type Conflict, message } from "../../core/errors";
import { fences } from "../../core/fences";
import * as NF from "../../core/note-file";
import type { Storage } from "../../core/types";
import { metaDialog } from "../dialogs";
import { el, label, onEscape, setStatus, store as makeStore, type Labels, type Store } from "../dom";
import { pictures } from "../pictures";
import { show } from "../render";
import { sketch } from "../sketch/sketch";
import { snippets as S } from "../snippets";
import { markup } from "./markup";
import { palette } from "./palette";

const FENCES: [string, string][] = [["python", "Python"], ["java", "Java"], ["kotlin", "Kotlin"], ["typescript", "TypeScript"],
  ["javascript", "JavaScript (Node.js)"], ["sql", "SQL"], ["bash", "Shell"], ["mermaid", "Mermaid"]];
const DRAFT = "note-draft/";   // + path: { text, mtime, at }
let instances = 0;

export interface OpenNote { key?: string; path: string; title?: string; url?: string; source?: string; template?: string }
interface Current extends OpenNote { key: string; mtime: string; saved: string; isNew: boolean; template: string; metaDirty?: boolean }
export interface SavedInfo { path: string; title?: string; url?: string; version: string }
export interface EditorOptions {
  storage: Storage; store?: Store; labels?: Labels; header?: boolean; showLink?: (url?: string) => boolean;
  fences?: [string, string][]; mount?: HTMLElement; pictures?: boolean; sketch?: boolean; tags?: () => string[];
  onOpen?: (note: OpenNote) => void; onClose?: () => void; onSaved?: (info: SavedInfo) => void; onDeleted?: (info: { path: string }) => void;
}

export function createEditor(options: EditorOptions) {
  const o = { header: true, fences: FENCES, labels: {} as Labels, showLink: (url?: string) => /^https?:/.test(url || ""), ...options };
  const storage = o.storage, store = o.store || makeStore("markdrawdown/"), labels = o.labels;
  const id = "mdd" + ++instances;
  const listeners: Record<string, ((arg?: any) => void)[]> = {};
  const emit = (name: string, arg?: unknown) => { for (const f of listeners[name] || []) { try { f(arg); } catch (e) { console.error(e); } } };

  const editor = el("dialog", "note-editor markdrawdown");
  editor.setAttribute("aria-labelledby", id + "-title");
  editor.dataset.pane = "write";
  editor.innerHTML = markup(id, labels);
  (o.mount || document.body).append(editor);
  const $ = (name: string) => editor.querySelector<HTMLElement>('[data-mdd="' + name + '"]')!;
  const srcBox = $("src"), preview = $("preview"), statusEl = $("status"), conflictEl = $("conflict"), delBtn = $("delete");

  let cm: CodeMirror.Editor | null = null, cur: Current | null = null, inflight: Promise<boolean> | null = null;
  let autoTimer = 0, previewTimer = 0, delArmed = 0, resolve: { key: string; theirs: string; theirMtime: string } | null = null;
  let pageAt: { x: number; y: number } | null = null;   // where the page was when the editor opened: back there on close
  const draftOf = (path: string) => store.json<{ text: string; mtime: string; at: string } | null>(DRAFT + path, null);
  const dropDraft = (path: string, text?: string) => { const d = draftOf(path); if (d && (text == null || d.text === text)) store.remove(DRAFT + path); };
  const keepDraft = (target: Current, text: string) => store.setJson(DRAFT + target.path, { text, mtime: target.mtime, at: new Date().toISOString() });
  const fileText = (t: Current, text: string) => o.header ? NF.header(t.path, t.title || "", t.source ?? t.url ?? "") + "\n" + text : text;
  const status = (text: string, kind?: string) => setStatus(statusEl, text, kind);
  const ready = () => !!(cur && cm && !cm.getOption("readOnly"));
  const unwritten = (t: Current, text: string) => t.isNew && (!text.trim() || text === t.template);

  function makeEditor() {
    const c = cm = CodeMirror(srcBox, {
      mode: { name: "gfm", highlightFormatting: true, fencedCodeBlockHighlighting: true } as CodeMirror.ModeSpec<{ highlightFormatting: boolean }>,
      lineNumbers: true, lineWrapping: true, indentUnit: 4, tabSize: 4, indentWithTabs: false, viewportMargin: 50,
      extraKeys: {
        Tab: (e: CodeMirror.Editor) => e.somethingSelected() ? e.indentSelection("add") : e.replaceSelection(" ".repeat(e.getOption("indentUnit") || 4), "end"),
        "Shift-Tab": (e: CodeMirror.Editor) => e.indentSelection("subtract"),
        Enter: "newlineAndIndentContinueMarkdownList",
        "Ctrl-S": () => { save(); }, "Cmd-S": () => { save(); },
      },
      ...({ matchBrackets: true, autoCloseBrackets: true } as object),
    });
    // CodeMirror also scrolls the window to the cursor; the editor covers the window, so that would move the page
    // behind it, unseen until the note closed. Its own pane still scrolls.
    c.on("scrollCursorIntoView", (_e: CodeMirror.Editor, ev: Event) => ev.preventDefault());
    emit("codemirror", c);
    c.on("changes", () => {
      clearTimeout(previewTimer);
      previewTimer = window.setTimeout(renderPreview, 250);
      if (!cur) return;
      const text = c.getValue();
      clearTimeout(autoTimer);
      if (text === cur.saved && !cur.metaDirty) return dropDraft(cur.path);
      status(cur.isNew ? "Not saved yet" : "Unsaved changes", "dirty");
      keepDraft(cur, text);
      autoTimer = window.setTimeout(() => save(true), 2000);
    });
  }
  async function renderPreview() {
    const text = cm!.getValue();
    // Pictures kept with the notes (browser storage, a folder, a GitHub working copy) have no web address: load them
    // first, so the preview shows them as the reader does.
    if (storage.files?.prefetch) await storage.files.prefetch(text).catch(() => {});
    if (text !== cm!.getValue()) return;   // typed on meanwhile: the next preview comes
    const top = preview.scrollTop;
    show(preview, text);
    preview.scrollTop = top;
  }
  const dirtyNow = () => !!(cur && cm && (cm.getValue() !== cur.saved || cur.metaDirty));
  /** Waits for a save on its way. */
  async function settle() { while (inflight) { try { await inflight; } catch { /* reported by the save */ } } }

  async function open(note: OpenNote) {
    if (!note || !note.path) return;
    const key = note.key ?? note.path;
    if (cur && editor.open && cur.key === key) return;
    if (cur && editor.open && !(await leave())) return;
    if (!cm) makeEditor();
    const c = cm!;
    // Empty and read-only until the file is read, so nothing typed now (or left from the last note) is saved here.
    cur = null;
    c.setOption("readOnly", true);
    c.setValue("");
    $("title").textContent = note.title || note.path;
    const link = $("link") as HTMLAnchorElement;
    link.hidden = !o.showLink(note.url);
    link.href = note.url || "#";
    if (labels.linkTitle) link.title = label(labels, "linkTitle", "", note);
    $("path").textContent = label(labels, "pathPrefix", "") + note.path;
    conflictEl.hidden = true;
    disarmDelete();
    delBtn.hidden = true;
    if (!editor.open) { pageAt = { x: scrollX, y: scrollY }; editor.showModal(); }
    status("Opening…");
    let got = null;
    try { got = await storage.read(note.path); } catch (e) { return status(message(e) + ". Close and try again.", "error"); }
    const next: Current = { ...note, key, mtime: "0", saved: "", isNew: true, template: "" };
    if (got) { next.mtime = got.version; next.isNew = false; next.saved = NF.body(got.text); }
    else next.saved = next.template = note.template ?? "# " + NF.clean(note.title || "") + "\n\n";
    c.setValue(next.saved);
    cur = next;
    c.setOption("readOnly", false);
    c.clearHistory();
    delBtn.hidden = cur.isNew;
    const draft = draftOf(note.path);
    if (draft && draft.text !== cur.saved) {
      // Text that never reached the file: back in the editor, saved against the version it was typed on.
      cur.mtime = draft.mtime;
      c.setValue(draft.text);
      status("Brought back what you had not saved (" + new Date(draft.at).toLocaleString() + "). Saving it now.", "dirty");
    } else {
      if (draft) dropDraft(note.path);
      status(got ? "Saved" : "A new note. It is saved as " + label(labels, "pathPrefix", "") + note.path + " once you write in it.", got ? "ok" : "");
    }
    setTimeout(() => { c.refresh(); c.focus(); c.setCursor(c.lineCount(), 0); }, 0);
    renderPreview();
    setPane(store.get("note-view", "both")!);
    o.onOpen?.(note);
    emit("open", note);
    editor.dispatchEvent(new CustomEvent("note-opened"));   // for code that only has the dialog
  }

  /** Saves the note if it changed, after any save already on its way. `auto`: from the pause after typing. */
  async function save(auto = false): Promise<boolean> {
    await settle();
    if (!cur) return true;
    clearTimeout(autoTimer);
    const text = cm!.getValue();
    if (text === cur.saved && !cur.metaDirty) { if (!auto) status(cur.isNew ? "Nothing written yet" : "Saved", cur.isNew ? "" : "ok"); return true; }
    if (unwritten(cur, text)) { status("Nothing written yet"); return true; }   // still empty, or just the template
    return put(text, cur.mtime);
  }
  /** One save at a time; the note it is for is fixed when it starts. */
  async function put(text: string, mtime: string) {
    await settle();
    if (!cur) return false;
    inflight = doPut(cur, text, mtime);
    try { return await inflight; } finally { inflight = null; }
  }
  function saved(target: Current, text: string, version: string) {
    target.mtime = version;
    target.saved = text; target.isNew = false; target.metaDirty = false;
    dropDraft(target.path, text);
    const info = { path: target.path, title: target.title, url: target.url, version };
    o.onSaved?.(info);
    emit("save", info);
  }
  async function doPut(target: Current, text: string, mtime: string) {
    const mine = () => cur === target;
    if (mine()) status("Saving…");
    try {
      const r = await storage.write(target.path, fileText(target, text), mtime);
      saved(target, text, r.version);
      if (mine()) {
        delBtn.hidden = false;
        const same = cm!.getValue() === text;
        status(same ? "Saved " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Unsaved changes", same ? "ok" : "dirty");
      }
      return true;
    } catch (e) {
      // The text stays in this browser's draft; another note open now is left alone.
      if ((e as Conflict)?.conflict) { if (mine()) conflict((e as Conflict).text, (e as Conflict).version); return false; }
      if (mine()) status("Not saved: " + message(e) + ". Your text is kept in this browser.", "error");
      return false;
    }
  }
  /** The file changed since it was opened: show it, and let the user choose. */
  function conflict(theirs: string, theirMtime: string) {
    clearTimeout(autoTimer);
    status("The file changed since you opened it. Nothing was written.", "error");
    conflictEl.hidden = false;
    show(conflictEl.querySelector<HTMLElement>(".note-conflict-file")!, theirs);
    resolve = { key: cur!.key, theirs, theirMtime };
  }
  const resolving = () => cur && resolve && resolve.key === cur.key ? resolve : null;
  const act = (name: string, fn: (e: MouseEvent) => void) => conflictEl.querySelector("[data-act=" + name + "]")!.addEventListener("click", fn as EventListener);
  act("mine", async () => { const r = resolving(); if (r && await put(cm!.getValue(), r.theirMtime)) conflictEl.hidden = true; });
  act("theirs", () => {
    const r = resolving();
    if (!r || !cur) return;
    cur.mtime = r.theirMtime; cur.isNew = false;
    cur.saved = NF.body(r.theirs);
    cm!.setValue(cur.saved);
    dropDraft(cur.path);
    conflictEl.hidden = true;
    status("Showing the file as it is now", "ok");
  });
  act("copy", async e => {
    const b = e.target as HTMLElement;
    try { await navigator.clipboard.writeText(cm!.getValue()); b.textContent = "Copied"; } catch { b.textContent = "Copy failed"; }
    setTimeout(() => { b.textContent = "Copy mine"; }, 2000);
  });

  // Delete asks once, on the button itself.
  function disarmDelete() { clearTimeout(delArmed); delArmed = 0; delBtn.textContent = "Delete"; delBtn.classList.remove("armed"); }
  delBtn.addEventListener("click", async () => {
    if (!cur || cur.isNew) return;
    if (!delArmed) {
      delArmed = window.setTimeout(disarmDelete, 4000);
      delBtn.textContent = "Delete the file? Click again";
      delBtn.classList.add("armed");
      return;
    }
    disarmDelete();
    clearTimeout(autoTimer);
    await settle();
    if (!cur) return;
    const target = cur;
    try { await storage.remove(target.path, target.mtime); } catch (e) {
      if ((e as Conflict)?.conflict) { if (cur === target) conflict((e as Conflict).text, (e as Conflict).version); return; }
      return status("Not deleted: " + message(e), "error");
    }
    dropDraft(target.path);
    if (cur === target) { cur.saved = cm!.getValue(); cur.metaDirty = false; }   // nothing left to save on close
    o.onDeleted?.({ path: target.path });
    emit("delete", { path: target.path });
    close(true);
  });

  /** Closing saves what is unsaved first; if that fails (or the file changed) the editor stays open. */
  async function leave() {
    if (!dirtyNow()) { await settle(); return true; }
    return save();
  }
  async function close(force = false) {
    if (!force && !(await leave())) return;
    clearTimeout(autoTimer);
    editor.close();
  }
  // The editor closing anyway (Esc twice, which the browser does not let a page stop) or the page going away with
  // text not saved: it is sent once more as the page goes, and stays in this browser's draft either way.
  function flush() {
    if (!dirtyNow()) return;
    const target = cur!, text = cm!.getValue();
    if (unwritten(target, text)) return;
    keepDraft(target, text);
    try { (storage.writeLater || storage.write)(target.path, fileText(target, text), target.mtime).then(r => saved(target, text, r.version), () => {}); }
    catch { /* kept in the draft */ }
  }
  onEscape(editor, () => close());
  editor.addEventListener("close", e => {
    if (e.target !== editor) return;   // a dialog opened from the editor closing
    clearTimeout(autoTimer);
    flush();
    cur = null;   // nothing typed after closing reaches the file
    o.onClose?.();
    emit("close");
    // Back where the page was when the note opened, whatever moved it meanwhile.
    if (pageAt) {
      const at = pageAt;
      pageAt = null;
      scrollTo(at.x, at.y);
      requestAnimationFrame(() => scrollTo(at.x, at.y));
    }
  });
  addEventListener("pagehide", flush);
  $("close").addEventListener("click", () => close());
  $("save").addEventListener("click", () => save());

  /** Write, side by side, or the rendered note alone (remembered). A narrow window shows one at a time. */
  function setPane(which: string) {
    store.set("note-view", which);
    editor.dataset.pane = which;
    for (const b of editor.querySelectorAll<HTMLElement>("[data-pane-btn]")) b.setAttribute("aria-pressed", String(b.dataset.paneBtn === which));
    if (which === "write" && cm) setTimeout(() => cm!.refresh(), 0);
  }
  for (const b of editor.querySelectorAll<HTMLElement>("[data-pane-btn]")) b.addEventListener("click", () => setPane(b.dataset.paneBtn!));

  // ---- The toolbar: each button inserts at the cursor, or wraps the selection ----
  function wrap(before: string, after: string, placeholder: string) {
    const c = cm!, sel = c.getSelection() || placeholder;
    c.replaceSelection(before + sel + after);
    if (!c.getSelection() && placeholder) {
      const at = c.getCursor();
      c.setSelection({ line: at.line, ch: at.ch - after.length - sel.length }, { line: at.line, ch: at.ch - after.length });
    }
    c.focus();
  }
  /** Puts `text` at the cursor (replacing the selection). `asBlock`: on lines of its own, with blank lines around it where
   * it meets other text. Then selects `pick` inside it, to type over, or leaves the cursor after it. */
  function place(text: string, pick?: string | null, asBlock?: boolean) {
    const c = cm!;
    // A fenced block (a diagram, sketch, slideshow, code, $$ math) is never put inside another block, nor inside a
    // paragraph, list or table: it goes after them, and leaves the cursor on an empty line below it, so pressing the
    // button again makes a second block. A selection stays only when the block wraps it (the Code button).
    const fenced = !!asBlock && /^(```|~~~|\$\$)/.test(text);
    // Any block (a picture, a table too) leaves a selection it does not wrap alone: the caption left selected after a
    // picture is not replaced by the next picture, it goes after it.
    if (asBlock && c.somethingSelected() && !text.includes(c.getSelection())) c.setCursor(c.getCursor("to"));
    if (fenced && !c.somethingSelected()) {
      let line = c.getCursor().line;
      const around = fences(c.getValue().split("\n")).find(f => line >= f.from && line <= f.to);
      if (around) line = around.to;
      else while (c.getLine(line).trim() && line < c.lastLine() && c.getLine(line + 1).trim() && !/^(```|~~~)/.test(c.getLine(line + 1))) line++;
      c.setCursor({ line, ch: c.getLine(line).length });
    }
    // A block never splits the line the cursor is in, nor a table: it goes after it.
    if (asBlock && !c.somethingSelected()) {
      let line = c.getCursor().line;
      if (/^\s*\|/.test(c.getLine(line))) while (line < c.lastLine() && /^\s*\|/.test(c.getLine(line + 1))) line++;
      c.setCursor({ line, ch: c.getLine(line).length });
    }
    const from = c.getCursor("from"), to = c.getCursor("to");
    let pre = "", post = "";
    if (asBlock) {
      const before = c.getLine(from.line).slice(0, from.ch), after = c.getLine(to.line).slice(to.ch);
      pre = before.trim() ? "\n\n" : from.line > 0 && c.getLine(from.line - 1).trim() ? "\n" : "";
      post = after.trim() ? "\n\n" : "\n";
    }
    const start = c.indexFromPos(from) + pre.length;
    c.replaceSelection(pre + text + post);
    if (fenced) {
      const end = c.posFromIndex(start + text.length).line, next = end + 1;
      if (next > c.lastLine() || c.getLine(next).trim()) c.replaceRange("\n", { line: end, ch: c.getLine(end).length });
      c.setCursor({ line: next, ch: 0 });
      c.focus();
      return;
    }
    const i = pick ? S.pickAt(text, pick) : -1;
    if (i >= 0) c.setSelection(c.posFromIndex(start + i), c.posFromIndex(start + i + pick!.length));
    else c.setCursor(c.posFromIndex(start + text.length));
    c.focus();
  }
  function prefixLines(make: (n: number) => string) {
    const c = cm!, from = c.getCursor("from").line, to = c.getCursor("to").line;
    c.operation(() => { for (let l = from, n = 1; l <= to; l++, n++) c.replaceRange(make(n), { line: l, ch: 0 }); });
    c.focus();
  }
  const langSel = $("lang") as HTMLSelectElement;
  for (const [v, text] of o.fences) langSel.append(Object.assign(el("option", "", text), { value: v }));
  langSel.value = store.get("note-lang", o.fences[0][0])!;
  langSel.addEventListener("change", () => store.set("note-lang", langSel.value));
  const TOOLS: Record<string, () => void> = {
    code: () => {
      const sel = cm!.getSelection();
      place("```" + langSel.value + "\n" + (sel ? sel.replace(/\n?$/, "\n") : "\n") + "```", null, true);
      if (!sel) cm!.setCursor({ line: cm!.getCursor().line - 1, ch: 0 });
    },
    inlinecode: () => wrap("`", "`", "code"),
    h2: () => prefixLines(() => "## "), h3: () => prefixLines(() => "### "),
    bullet: () => prefixLines(() => "- "), number: () => prefixLines(n => n + ". "), check: () => prefixLines(() => "- [ ] "),
    bold: () => wrap("**", "**", "bold"), italic: () => wrap("*", "*", "italic"),
    link: () => wrap("[", "](https://)", "text"), quote: () => prefixLines(() => "> "),
  };
  for (const b of editor.querySelectorAll<HTMLElement>("[data-tool]")) b.addEventListener("click", () => { if (ready()) TOOLS[b.dataset.tool!](); });
  palette({ editor, id, store, $, cm: () => cm, writable: ready, place });

  // ---- Title and tags: the title goes in the header line on the next save, the tags line is edited as text ----
  const metaOf = () => ({ title: cur?.title || NF.titleOf(cm?.getValue() || "", cur?.path), tags: NF.parse(cm?.getValue() || "").tags });
  function setMeta(meta: { title?: string; tags?: readonly string[] }) {
    if (!ready()) return false;
    const c = cm!, t = cur!;
    if (meta.title != null && NF.clean(meta.title) && NF.clean(meta.title) !== t.title) {
      t.title = NF.clean(meta.title);
      t.metaDirty = true;
      $("title").textContent = t.title;
    }
    if (meta.tags) {
      const line = NF.tagsLine(meta.tags), had = /^<!-- tags:/.test(c.getLine(0));
      if (had && line !== c.getLine(0)) c.replaceRange(line, { line: 0, ch: 0 }, line ? { line: 0, ch: c.getLine(0).length } : { line: 1, ch: 0 });
      else if (!had && line) c.replaceRange(line + "\n", { line: 0, ch: 0 });
    }
    if (t.metaDirty) { status("Unsaved changes", "dirty"); clearTimeout(autoTimer); autoTimer = window.setTimeout(() => save(true), 300); }
    return true;
  }
  $("meta").addEventListener("click", async () => {
    if (!ready()) return;
    const m = await metaDialog(metaOf(), o.tags ? o.tags() : []);
    if (m) setMeta(m);
  });

  // ---- What the host and the add-ons (chat, sketch, pictures) use ----
  const api = {
    element: editor, storage, store, open,
    close: () => close(),
    save: () => save(),
    on(name: string, fn: (arg?: any) => void) { (listeners[name] ||= []).push(fn); return () => { listeners[name] = listeners[name].filter(f => f !== fn); }; },
    isOpen: () => editor.open,
    /** The open note: what it is, and its text as it is in the editor. */
    current: () => cur && cm && editor.open ? { key: cur.key, path: cur.path, title: cur.title, url: cur.source ?? cur.url } : null,
    text: () => cm ? cm.getValue() : "",
    /** The note's title and tags as they are in the editor; setMeta changes them like typing does. */
    meta: () => ready() ? metaOf() : null,
    setMeta,
    /** The file was seen at `version` elsewhere (the host's list): the editor warns when that is not its own. */
    noticeVersion(path: string, version: string) {
      if (cur && editor.open && cur.path === path && cur.mtime !== "0" && String(version) !== String(cur.mtime) && !inflight) {
        status("The file changed since it was opened. Saving will ask what to keep.", "warn");
      }
    },
    // Putting text in goes through CodeMirror like typing does, so Ctrl+Z takes it back and autosave writes it.
    replace(text: string) {
      if (!ready()) return false;
      const c = cm!, last = c.lastLine();
      c.replaceRange(text, { line: 0, ch: 0 }, { line: last, ch: c.getLine(last).length });
      c.focus();
      return true;
    },
    insert(text: string) { if (!ready()) return false; cm!.replaceSelection(text); cm!.focus(); return true; },
    /** A block (a ```sketch fence) on lines of its own after the cursor's line. */
    insertBlock(text: string) { if (!ready()) return false; place(text, null, true); return true; },
    /** The text inside the first ```<lang> fence whose text is `body`, replaced by `next`. */
    replaceFence(lang: string, body: string, next: string) {
      if (!ready()) return false;
      const c = cm!, f = fences(c.getValue().split("\n")).find(x => x.lang === lang && x.body.trim() === String(body).trim());
      if (!f) return false;
      if (f.close > f.from + 1) c.replaceRange(next, { line: f.from + 1, ch: 0 }, { line: f.close - 1, ch: c.getLine(f.close - 1).length });
      else c.replaceRange(next + "\n", { line: f.close, ch: 0 });
      return true;
    },
    /** The fenced block the cursor is in: { lang, from, to (its fence lines), body }, or null. */
    fenceHere() {
      if (!ready()) return null;
      const at = cm!.getCursor().line, f = fences(cm!.getValue().split("\n")).find(x => at >= x.from && at <= x.to);
      return f ? { lang: f.lang, from: f.from, to: f.to, body: f.body } : null;
    },
    /** Lines `from` to `to` (both included) replaced by `text`, as one edit. */
    replaceLines(from: number, to: number, text: string) {
      if (!ready()) return false;
      cm!.replaceRange(text, { line: from, ch: 0 }, { line: to, ch: cm!.getLine(to).length });
      cm!.focus();
      return true;
    },
    /** Text at the cursor, the way the toolbar puts it: `asBlock` on lines of its own; `pick` selected to type over. */
    place(text: string, pick?: string | null, asBlock?: boolean) { if (!ready()) return false; place(text, pick, asBlock); return true; },
    status,
    /** For add-ons: a button in the bar (before Delete), and the panes, to put a panel beside them. */
    addBarButton<B extends HTMLElement>(b: B) { $("bar-extra").before(b); return b; },
    panes: $("panes"),
    preview,
  };

  const files = storage.files;
  if (files && files.served && o.pictures !== false) pictures.attach(api, { picture: $("picture"), slides: $("slides") });
  if (files && files.served && o.sketch !== false) {
    sketch.attach(api);
    const b = $("sketch");
    b.hidden = false;
    b.addEventListener("click", () => sketch.edit(api, { insert: true }));
  }
  return api;
}
export type EditorApi = ReturnType<typeof createEditor>;
