// The library: groups, tags, pins, drafts and full-text search, a reader, and the editor for writing.
import { cdnUrl, demoGifUrl, REPO_URL, VERSION } from "../../core/config";
import { exportBundle, exportName, pickFiles, readBundle } from "../../core/export";
import { type Conflict, message } from "../../core/errors";
import { importFiles, importReport } from "../../core/import";
import { unzipFiles, zipFiles } from "../../core/zip";
import * as NF from "../../core/note-file";
import { esc, slug as slugOf } from "../../core/text";
import type { Backend, Change, Draft, Group, ListResult, Note, NoteText, Snippet, Tag } from "../../core/types";
import { chat } from "../chat";
import { ask, chipInput, exportDialog, type ExportChoice, metaDialog } from "../dialogs";
import { ask2, button, debounce, download, downloadText, el, filePicker, store as makeStore, toast } from "../dom";
import { commitDialog } from "../commit-dialog";
import { createEditor } from "../editor";
import { defang, draw, show } from "../render";
import { httpAssistant } from "../storage-http";
import { themeSwitch } from "../theme";
import { type AppStorage, LOGO } from "./start";

const HAS: Record<string, [string, string]> = { mermaid: ["◇", "Diagram or chart"], sketch: ["✏", "Sketch"], math: ["∑", "Math"], slides: ["🎞", "Slideshow"], pictures: ["🖼", "Pictures"] };
const when = (iso: string) => {
  const d = new Date(iso), s = (Date.now() - +d) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return Math.floor(s / 60) + " min ago";
  if (s < 86400) return Math.floor(s / 3600) + " h ago";
  if (s < 7 * 86400) return Math.floor(s / 86400) + " d ago";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
};
const slug = (t: string) => slugOf(NF.clean(t), { unicode: true, max: 70 }) || "note";
const plural = (n: number, one: string) => n + " " + one + (n === 1 ? "" : "s");
type Listed = Note & { draftOnly?: boolean };
/** A `data-a` name, for tests and scripts that drive the page. */
const hook = <T extends HTMLElement>(e: T, name: string) => { e.dataset.a = name; return e; };

export function library(root: HTMLElement, storage: AppStorage, _options: Record<string, unknown> = {}) {
  const state = { q: "", group: "", tag: "", view: "all", sort: "", current: null as string | null, result: null as ListResult | null, dirty: false, tags: [] as Tag[] };
  const can = {
    write: !storage.readOnlyFile && !storage.readOnly,
    move: typeof storage.move === "function",
    pins: !!storage.pins,
    drafts: typeof storage.drafts === "function",
  };
  const where = storage.kind === "server" ? "" : storage.label || "";
  root.innerHTML = `
    <div class="mdd-app" data-kind="${storage.kind}">
      <header class="mdd-top">
        <button type="button" class="mdd-menu-btn mdd-only-narrow" data-a="side" aria-label="Groups and tags">☰</button>
        <a class="mdd-brand" href="#" data-a="home">${LOGO}<span>MarkDrawDown</span></a>
        ${storage.sync ? '<a class="mdd-where" href="' + esc(storage.sync.url) + '" target="_blank" rel="noopener" title="Open the repository on GitHub">🐙 ' + esc(where) + "</a>"
          : where ? '<span class="mdd-where" title="Where these notes are">' + esc(where) + "</span>" : ""}
        <label class="mdd-search"><span aria-hidden="true">⌕</span><input type="search" data-a="q" placeholder="Search notes   Ctrl+K" aria-label="Search notes" autocomplete="off"></label>
        <span class="mdd-top-acts">
          <button type="button" class="btn mdd-download" data-a="download" hidden title="Your edits are only in this page until you download the file again">⬇ Download with your edits</button>
          ${storage.sync ? `<button type="button" class="btn" data-a="pull" title="Bring in commits made elsewhere">⇣ Pull</button>
          <button type="button" class="btn" data-a="commit" title="Commit your changes to GitHub">⇡ Commit <span class="mdd-badge" data-changes hidden></span></button>` : ""}
          <button type="button" class="btn primary" data-a="new">＋ New note</button>
          <span data-theme></span>
          <span class="mdd-more">
            <button type="button" class="btn" data-a="more" aria-haspopup="true" aria-expanded="false" title="More">⋯</button>
            <div class="mdd-pop" data-pop hidden>
              <button type="button" data-a="export">⬇ Export…</button>
              <button type="button" data-a="import">⬆ Import notes</button>
              <button type="button" data-a="switch" ${storage.kind === "folder" || storage.kind === "browser" || storage.kind === "github" ? "" : "hidden"}>⇄ Use other notes</button>
              <a href="${REPO_URL}#readme" target="_blank" rel="noopener">? Help and the note format</a>
            </div>
          </span>
        </span>
      </header>
      <aside class="mdd-side">
        <nav class="mdd-views">
          <button type="button" data-view="all">All notes <span data-count="all"></span></button>
          <button type="button" data-view="pinned">📌 Pinned <span data-count="pinned"></span></button>
          <button type="button" data-view="drafts" hidden>✨ Drafts waiting <span data-count="drafts"></span></button>
        </nav>
        <h3>Groups</h3>
        <ul class="mdd-tree" data-tree></ul>
        <h3 data-tags-title>Tags</h3>
        <div class="mdd-tags" data-tags></div>
      </aside>
      <section class="mdd-list">
        <div class="mdd-list-head">
          <span data-list-title>All notes</span>
          <select data-a="sort" aria-label="Sort">
            <option value="">Recently updated</option><option value="title">Title</option><option value="manual">Group order</option><option value="relevance">Best match</option>
          </select>
        </div>
        <ul class="mdd-notes" data-notes></ul>
      </section>
      <main class="mdd-reader">
        <div class="mdd-empty" data-empty>
          ${LOGO}
          <h2>Pick a note, or write a new one</h2>
          <p>Notes are Markdown files with code, math, Mermaid diagrams and charts, slideshows and sketches.
            <kbd>Ctrl</kbd>+<kbd>K</kbd> searches everything, diagram labels included.</p>
          ${storage.kind === "bundle" ? "" : '<figure class="mdd-demo" data-demo><figcaption>What a note can hold: writing, sketches, diagrams and formulas.</figcaption></figure>'}
        </div>
        <article class="mdd-note" data-note hidden>
          <div class="mdd-note-bar">
            <button type="button" class="btn mdd-only-narrow" data-a="back">‹ Notes</button>
            <div class="mdd-note-where"><span data-crumbs></span><span class="mdd-note-meta" data-meta></span></div>
            <span class="mdd-note-acts">
              <button type="button" class="btn" data-a="pin" title="Pin to the top">📌</button>
              <button type="button" class="btn" data-a="export-note" title="Export this note, its group or all notes">⬇</button>
              <button type="button" class="btn" data-a="move" title="Move or rename the file">Move</button>
              <button type="button" class="btn primary" data-a="edit">✎ Edit</button>
            </span>
          </div>
          <div class="mdd-note-head"><span class="mdd-note-title" data-title></span><button type="button" class="mdd-title-edit" data-a="meta" title="Change the title and tags">✎</button></div>
          <div class="mdd-drafts" data-drafts hidden></div>
          <div class="mdd-note-tags" data-note-tags></div>
          <div class="note-view md mdd-note-body" data-body></div>
        </article>
      </main>
    </div>`;
  const $ = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const A = <T extends HTMLElement = HTMLButtonElement>(name: string) => root.querySelector<T>('[data-a="' + name + '"]')!;
  let countChanges: () => void = () => {};   // set below, for notes in a GitHub repository
  const app = $(".mdd-app");
  $("[data-theme]").replaceWith(themeSwitch());
  const store = makeStore("markdrawdown/" + (storage.kind === "server" ? location.host : storage.kind + ":" + (storage.label || "")) + "/");
  const changed = () => { if (storage.kind === "bundle") markDirty(); };

  // ---- The editor, and the chat when the server has an assistant ----
  const ed = createEditor({
    storage, store,
    labels: { openLink: "Open the link ↗" },
    tags: () => state.tags.map(t => t.tag),
    onSaved: () => { refreshList(); changed(); },
    onDeleted: ({ path }) => { if (state.current === path) closeNote(); refreshList(); changed(); },
    onClose: () => { if (state.current) openNote(state.current, { keep: true }); },
  });
  if (storage.kind === "server") chat.attach(ed, { assistant: httpAssistant(new URL("ask", location.href).pathname), store });
  function applyCan() {
    app.classList.toggle("mdd-read-only", !can.write);
    for (const name of ["new", "edit", "import", "meta"]) A(name).hidden = !can.write;
    if (!can.write) A("move").hidden = true;
  }
  applyCan();

  // ---- Lists ----
  async function refreshList() {
    if (storage.sync) setTimeout(() => countChanges(), 0);
    const query = { q: state.q, group: state.group, tag: state.tag, sort: state.sort };
    let r: ListResult;
    try { r = await storage.list(query); } catch (e) { $("[data-notes]").innerHTML = '<li class="mdd-msg">Could not load the notes: ' + esc(message(e)) + "</li>"; return; }
    if (r.readOnly && can.write) { can.write = false; applyCan(); }
    let notes: Listed[] = r.notes;
    const drafts = can.drafts && storage.allDrafts ? await storage.allDrafts().catch(() => []) : [];
    const draftPaths = [...new Set(drafts.map(d => d.path))];
    if (state.view === "pinned") notes = notes.filter(n => n.pinned);
    if (state.view === "drafts") {
      const known = new Set(notes.map(n => n.path));
      notes = notes.filter(n => draftPaths.includes(n.path)).concat(draftPaths.filter(p => !known.has(p))
        .map(p => ({ path: p, title: NF.stem(NF.fileName(p)), tags: [], has: [], url: "", version: "0", size: 0, updated: new Date().toISOString(), draftOnly: true })));
    }
    state.result = r;
    const all = await storage.list({}).catch(() => r);
    state.tags = all.tags || [];
    $('[data-count="all"]').textContent = String(all.notes.length);
    $('[data-count="pinned"]').textContent = String(all.notes.filter(n => n.pinned).length || "");
    $('[data-view="drafts"]').hidden = !draftPaths.length;
    $('[data-count="drafts"]').textContent = String(draftPaths.length);
    paintTree(all.groups || []);
    paintTags(state.tags);
    paintNotes(notes, new Set(draftPaths));
    for (const b of root.querySelectorAll<HTMLElement>("[data-view]")) b.classList.toggle("on", b.dataset.view === state.view && !state.group && !state.tag);
    $("[data-list-title]").textContent = state.q ? plural(notes.length, "match").replace(/hs$/, "hes") :
      state.tag ? "#" + state.tag : state.group ? state.group.slice(0, -1) : ({ all: "All notes", pinned: "Pinned", drafts: "Drafts waiting" } as Record<string, string>)[state.view];
  }
  const show_ = (fn: () => void) => () => { fn(); refreshList(); app.classList.remove("side-open"); };
  function paintTree(groups: Group[]) {
    const ul = $("[data-tree]");
    ul.innerHTML = "";
    const closed = new Set(store.json<string[]>("closed-groups", []));
    for (const g of groups) {
      if ([...closed].some(c => g.path !== c && g.path.startsWith(c))) continue;
      const li = el("li");
      li.style.setProperty("--d", String(g.path.split("/").length - 2));
      const hasKids = groups.some(x => x.path !== g.path && x.path.startsWith(g.path));
      const tw = button(hasKids ? (closed.has(g.path) ? "▸" : "▾") : "", "mdd-twist", () => {
        if (closed.has(g.path)) closed.delete(g.path); else closed.add(g.path);
        store.setJson("closed-groups", [...closed]);
        paintTree(groups);
      });
      tw.tabIndex = hasKids ? 0 : -1;
      const b = button("", "mdd-group" + (state.group === g.path ? " on" : ""), show_(() => { state.group = state.group === g.path ? "" : g.path; state.tag = ""; state.view = "all"; }));
      b.append(el("span", "mdd-group-name", g.name), el("span", "mdd-count", String(g.count)));
      b.addEventListener("dragover", e => { if (can.move && can.write) { e.preventDefault(); b.classList.add("drop"); } });
      b.addEventListener("dragleave", () => b.classList.remove("drop"));
      b.addEventListener("drop", e => {
        e.preventDefault(); b.classList.remove("drop");
        const p = e.dataTransfer!.getData("text/x-markdrawdown-note");
        if (p) moveNote(p, g.path + NF.fileName(p));
      });
      li.append(tw, b);
      ul.append(li);
    }
    if (!groups.length) ul.innerHTML = '<li class="mdd-hint">Folders become groups. Put a note in one with “Move”.</li>';
  }
  function paintTags(tags: Tag[]) {
    const box = $("[data-tags]");
    box.innerHTML = "";
    $("[data-tags-title]").hidden = !tags.length;
    for (const t of tags.slice(0, 60)) {
      const wrap = el("span", "mdd-tag-wrap");
      const b = button("#" + t.tag, "mdd-tag" + (state.tag === t.tag ? " on" : ""), show_(() => { state.tag = state.tag === t.tag ? "" : t.tag; state.group = ""; state.view = "all"; }), plural(t.count, "note"));
      wrap.append(b);
      if (can.write) {
        const menu = hook(button("⋯", "mdd-tag-menu", e => { e.stopPropagation(); tagMenu(t, menu); }, "Rename or remove #" + t.tag), "tag-menu");
        b.addEventListener("contextmenu", e => { e.preventDefault(); tagMenu(t, menu); });
        wrap.append(menu);
      }
      box.append(wrap);
    }
  }
  function highlight(s: Snippet) {
    const out = el("p", "mdd-snip");
    let at = 0;
    for (const [a, b] of s.ranges) { if (a < at) continue; out.append(document.createTextNode(s.text.slice(at, a)), el("mark", "", s.text.slice(a, b))); at = b; }
    out.append(document.createTextNode(s.text.slice(at)));
    return out;
  }
  function paintNotes(notes: Listed[], withDrafts: Set<string>) {
    const ul = $("[data-notes]");
    ul.innerHTML = "";
    if (!notes.length) {
      ul.innerHTML = '<li class="mdd-msg">' + (state.q ? "Nothing matches. Try fewer words, or <code>has:mermaid</code>, <code>tag:</code>, <code>group:</code>." : "No notes here yet.") + "</li>";
      return;
    }
    for (const n of notes.slice(0, 500)) {
      const li = el("li");
      const b = button("", "mdd-item" + (n.path === state.current ? " on" : ""), () => openNote(n.path, { line: n.snippets?.[0]?.line || 0 }));
      b.draggable = can.move && can.write && !n.draftOnly;
      b.addEventListener("dragstart", e => e.dataTransfer!.setData("text/x-markdrawdown-note", n.path));
      const top = el("div", "mdd-item-top"), icons = el("span", "mdd-has");
      top.append(el("span", "mdd-item-title", (n.pinned ? "📌 " : "") + n.title));
      for (const h of n.has || []) if (HAS[h]) { const i = el("span", "", HAS[h][0]); i.title = HAS[h][1]; icons.append(i); }
      if (withDrafts.has(n.path)) { const i = el("span", "mdd-has-draft", "✨"); i.title = "A draft is waiting"; icons.append(i); }
      top.append(icons);
      const meta = el("div", "mdd-item-meta");
      const g = NF.folderOf(n.path).slice(0, -1);
      if (g) meta.append(el("span", "mdd-item-group", g));
      meta.append(el("span", "", n.draftOnly ? "new note, drafted" : when(n.updated)));
      for (const t of (n.tags || []).slice(0, 3)) meta.append(el("span", "mdd-chip", "#" + t));
      b.append(top, meta, ...(n.snippets || []).slice(0, 2).map(highlight));
      li.append(b);
      ul.append(li);
    }
  }

  // ---- The reader ----
  let shownNote: NoteText | null = null;
  async function openNote(path: string, opts: { keep?: boolean; line?: number } = {}) {
    state.current = path;
    if (!opts.keep && location.hash !== "#" + encodeURI(path)) history.replaceState(null, "", "#" + encodeURI(path));
    for (const b of root.querySelectorAll(".mdd-item")) b.classList.remove("on");
    $("[data-empty]").hidden = true;
    $("[data-note]").hidden = false;
    app.classList.add("reading");
    let n: NoteText | null = null;
    try { n = await storage.read(path); } catch { /* shown as not written */ }
    if (state.current !== path) return;
    shownNote = n;
    const body = $("[data-body]"), crumbs = $("[data-crumbs]");
    crumbs.innerHTML = "";
    const parts = path.split("/");
    parts.slice(0, -1).forEach((p, i) => {
      crumbs.append(button(p, "mdd-crumb", () => { state.group = parts.slice(0, i + 1).join("/") + "/"; state.view = "all"; state.tag = ""; refreshList(); }), el("span", "mdd-sep", "/"));
    });
    crumbs.append(el("span", "mdd-crumb-file", parts[parts.length - 1]));
    const info = state.result?.notes.find(x => x.path === path);
    $("[data-meta]").textContent = n ? (info ? "Updated " + when(info.updated) : "") : "Not written yet";
    $("[data-title]").textContent = n ? NF.titleOf(n.text, path) : NF.stem(NF.fileName(path));
    A("meta").hidden = !can.write || !n;
    paintNoteTags(path, n);
    if (n) {
      if (storage.files?.prefetch) await storage.files.prefetch(n.text);
      show(body, n.text);
      if (opts.line) scrollToLine(n.text, opts.line);
      else if (!opts.keep) $(".mdd-reader").scrollTop = 0;
    } else body.innerHTML = '<p class="mdd-hint">This note has no text yet. Its draft is below.</p>';
    A("pin").hidden = !can.pins || !n;
    A("move").hidden = !can.move || !can.write || !n;
    A("pin").classList.toggle("on", !!info?.pinned);
    paintDrafts(path, n);
  }
  /** The note's tags: each a filter, with × to take it off; "+ tag" adds one (a new tag is simply made). */
  function paintNoteTags(path: string, n: NoteText | null) {
    const box = $("[data-note-tags]");
    box.innerHTML = "";
    if (!n) return;
    const tags = NF.parse(n.text).tags;
    for (const t of tags) {
      const chip = el("span", "mdd-chip mdd-note-tag");
      chip.append(button("#" + t, "mdd-chip-text", () => { state.tag = t; state.group = ""; refreshList(); }));
      if (can.write) chip.append(hook(button("×", "mdd-chip-x", () => setMeta(path, { tags: tags.filter(x => x !== t) }), "Remove " + t), "remove-tag"));
      box.append(chip);
    }
    if (!can.write) return;
    const add: HTMLButtonElement = hook(button("+ tag", "mdd-chip mdd-add-tag", () => {
      // The new tags only; they join the note's when the input is left or Enter is pressed on it empty.
      const input = chipInput([], state.tags.map(x => x.tag).filter(x => !tags.includes(x)));
      add.replaceWith(input);
      input.input.focus();
      let done = false;
      const commit = () => {
        if (done) return;
        done = true;
        const next = NF.tagList([...tags, ...input.tags()]);
        if (next.length !== tags.length) setMeta(path, { tags: next }); else paintNoteTags(path, n);
      };
      input.input.addEventListener("keydown", e => {
        if (e.key === "Escape") { e.preventDefault(); done = true; paintNoteTags(path, n); }
        else if (e.key === "Enter" && !input.input.value.trim()) commit();
      });
      input.addEventListener("focusout", () => setTimeout(() => { if (!input.contains(document.activeElement)) commit(); }, 0));
    }, "Add a tag"), "add-tag");
    box.append(add);
  }

  // ---- Title and tags, written through the storage with the version read (a change made elsewhere meanwhile is a
  // conflict, reported, never written over). With the note open in the editor, the editor makes the change.
  async function writeMeta(path: string, change: (text: string) => string) {
    if (ed.isOpen() && ed.current()?.path === path) {
      const m = ed.meta();
      if (!m) return false;
      const next = NF.parse(change(NF.withMeta(ed.text(), path, m)));
      return ed.setMeta({ title: next.header?.title, tags: next.tags });
    }
    const n = await storage.read(path);
    if (!n) return false;
    const text = change(n.text);
    if (text === n.text) return true;
    await storage.write(path, text, n.version);
    return true;
  }
  async function setMeta(path: string, meta: { title?: string; tags?: readonly string[] }) {
    try {
      await writeMeta(path, text => {
        const p = NF.parse(text);
        return NF.withMeta(text, path, { title: meta.title ?? NF.titleOf(text, path), tags: meta.tags ?? p.tags });
      });
    } catch (e) {
      toast((e as Conflict)?.conflict ? "The note changed meanwhile (" + path + "). Nothing was written: look at it again and retry." : "Not saved: " + message(e), { kind: "error" });
    }
    changed();
    await refreshList();
    if (state.current === path) openNote(path, { keep: true });
  }
  async function editMeta() {
    if (!state.current || !shownNote) return;
    const path = state.current, text = shownNote.text;
    const m = await metaDialog({ title: NF.titleOf(text, path), tags: NF.parse(text).tags }, state.tags.map(t => t.tag));
    if (m) await setMeta(path, m);
  }
  /** Renames a tag on every note that has it (to = null: takes it off), one versioned write each. */
  async function retag(from: string, to: string | null) {
    const notes = (await storage.list({ tag: from })).notes;
    const failed: string[] = [];
    for (const n of notes) {
      try {
        await writeMeta(n.path, text => {
          const tags = NF.parse(text).tags;
          return NF.withTags(text, to ? tags.map(t => t === from ? to : t) : tags.filter(t => t !== from));
        });
      } catch (e) { failed.push(n.path + ((e as Conflict)?.conflict ? " (changed meanwhile)" : ": " + message(e))); }
    }
    if (state.tag === from) state.tag = to || "";
    changed();
    await refreshList();
    if (state.current) openNote(state.current, { keep: true });
    if (failed.length) toast("Done, except " + plural(failed.length, "note") + ":", { kind: "error", detail: failed });
  }
  let menuBox: HTMLElement | null = null;
  function tagMenu(t: Tag, near: HTMLElement) {
    menuBox?.remove();
    const box = menuBox = el("div", "mdd-pop mdd-tag-pop");
    box.append(
      hook(button("Rename tag…", "", async () => {
        box.remove();
        const v = await ask("Rename #" + t.tag, [{ name: "to", label: "New name", value: t.tag,
          preview: v => { const to = NF.tagList([v.to])[0]; return to && to !== t.tag ? "#" + t.tag + " becomes #" + to + " on " + plural(t.count, "note") + "." : ""; },
          check: v => NF.tagList([v.to]).length ? "" : "Give it a name." }], "Rename");
        const to = v && NF.tagList([v.to])[0];
        if (to && to !== t.tag) retag(t.tag, to);
      }), "tag-rename"),
      hook(button("Remove tag…", "", async () => {
        box.remove();
        if (await ask2("Take #" + t.tag + " off " + plural(t.count, "note") + "? The notes stay.", "Take it off")) retag(t.tag, null);
      }), "tag-remove"),
    );
    near.after(box);
    box.hidden = false;
    setTimeout(() => document.addEventListener("click", () => box.remove(), { once: true }), 0);
  }

  /** Brings the heading nearest a line of the file into view. */
  function scrollToLine(text: string, line: number) {
    const near = text.split("\n").slice(0, line).reverse().find(l => /^#{1,6}\s/.test(l));
    if (!near) return;
    const want = near.replace(/^#{1,6}\s+/, "").trim();
    [...$("[data-body]").querySelectorAll("h1,h2,h3,h4,h5,h6")].find(x => x.textContent!.trim() === want)?.scrollIntoView({ block: "start" });
  }
  function closeNote() {
    state.current = null; shownNote = null;
    $("[data-note]").hidden = true;
    $("[data-empty]").hidden = false;
    app.classList.remove("reading");
    history.replaceState(null, "", location.pathname + location.search);
  }
  async function paintDrafts(path: string, n: NoteText | null) {
    const box = $("[data-drafts]");
    box.hidden = true;
    box.innerHTML = "";
    if (!can.drafts || !storage.drafts) return;
    const list = await storage.drafts(path).catch(() => [] as Draft[]);
    if (state.current !== path || !list.length) return;
    box.hidden = false;
    for (const d of list) {
      const row = el("div", "mdd-draft"), txt = el("div", "mdd-draft-text"), acts = el("div", "mdd-draft-acts");
      txt.append(el("b", "", "✨ A draft is waiting" + (d.by ? " from " + d.by : "")), el("span", "", (d.request ? "“" + d.request + "” · " : "") + when(d.created)));
      acts.append(
        button("View", "btn", async () => showDraft(d, await storage.readDraft!(path, d.id))),
        ...(can.write ? [button("Use as the note", "btn primary", () => useDraft(path, d, n))] : []),
        button("Drop", "btn", async () => { await storage.dropDraft!(path, d.id); paintDrafts(path, n); refreshList(); }),
      );
      row.append(txt, acts);
      box.append(row);
    }
  }
  async function useDraft(path: string, d: Draft, n: NoteText | null) {
    const text = await storage.readDraft!(path, d.id);
    if (text == null) return;
    if (n && d.base !== "0" && d.base !== n.version && !(await ask2("The note changed after this draft was written. Use the draft anyway? (Ctrl+Z in the editor takes it back.)", "Use the draft"))) return;
    await ed.open({ path, title: NF.titleOf(text, path) });
    ed.replace(NF.body(text));
    ed.status("The draft is in the editor. Ctrl+Z takes it back; it saves itself like your own typing.", "dirty");
    await storage.dropDraft!(path, d.id).catch(() => {});
  }
  function showDraft(d: Draft, text: string | null) {
    const dlg = el("dialog", "markdrawdown mdd-dialog mdd-draft-view");
    dlg.innerHTML = '<div class="mdd-dialog-head"><b>Draft' + (d.by ? " from " + esc(d.by) : "") + '</b><span class="mdd-grow"></span></div><div class="note-view md"></div>';
    dlg.querySelector(".mdd-dialog-head")!.append(button("Close", "btn", () => dlg.close()));
    document.body.append(dlg);
    show(dlg.querySelector<HTMLElement>(".md")!, defang(text || ""));
    draw(dlg);
    dlg.addEventListener("close", () => dlg.remove());
    dlg.showModal();
  }

  // ---- Actions ----
  const groupList = () => (state.result?.groups || []).map(g => g.path);
  const pathFor = (v: Record<string, string>) => (v.group ? NF.groupPath(v.group) : "") + slug(v.title) + ".md";
  async function newNote() {
    const v = await ask("New note", [
      { name: "title", label: "Title", placeholder: "What is it about?" },
      { name: "group", label: "Group (a folder; leave empty for none)", value: state.group, list: groupList(), placeholder: "e.g. java/concurrency",
        preview: v => v.title ? "Saved as " + pathFor(v) : "",
        check: async v => {
          if (!v.title) return "Give it a title.";
          const p = pathFor(v);
          if (!NF.validPath(p)) return "That group is not a valid folder path (up to 4 levels, no leading dots).";
          return (await storage.read(p)) ? "A note is already at " + p + "." : "";
        } },
    ], "Create");
    if (!v) return;
    const path = pathFor(v);
    state.current = path;
    await ed.open({ path, title: v.title, template: "# " + NF.clean(v.title) + "\n\n" });
  }
  async function moveNote(from: string, to?: string) {
    if (!to) {
      const v = await ask("Move or rename", [{ name: "to", label: "New path", value: from, list: groupList().map(g => g + NF.fileName(from)),
        check: async v => {
          if (!NF.validPath(v.to)) return "Not a note path: folders up to 4 levels, ending in .md.";
          return v.to !== from && await storage.read(v.to) ? "A note is already at " + v.to + "." : "";
        } }], "Move");
      if (!v || v.to === from) return;
      to = v.to;
    }
    if (to === from) return;
    try {
      const n = await storage.read(from);
      await storage.move!(from, to, n ? n.version : null);
      if (state.current === from) state.current = to;
      await refreshList();
      if (state.current === to) openNote(to);
      changed();
    } catch (e) { toast("Could not move it: " + message(e), { kind: "error" }); }
  }
  async function togglePin() {
    if (!state.current || !storage.pins) return;
    const cur = state.current, p = await storage.pins.read();
    const pins = p.pins.includes(cur) ? p.pins.filter(x => x !== cur) : [cur, ...p.pins];
    try { await storage.pins.write(pins, p.version); } catch { /* shown as it is */ }
    await refreshList();
    A("pin").classList.toggle("on", pins.includes(cur));
  }
  function markDirty() { state.dirty = true; A("download").hidden = false; }
  function assets() {
    const link = document.querySelector('link[href*="markdrawdown.css"]');
    return storage.kind === "bundle" && link ? link.getAttribute("href")!.replace(/markdrawdown\.css(\?.*)?$/, "") : cdnUrl(VERSION);
  }
  /** The export dialog (or `choice` as given): one note, a group or all, as a page or a zip. Read-only copies too. */
  async function exportNotes(choice?: ExportChoice) {
    const group = state.group || (state.current ? NF.folderOf(state.current) : "");
    const note = shownNote && state.current ? state.current : "";
    const c = choice || await exportDialog({ note, group });
    if (!c) return;
    const scope = c.what === "note" ? { note } : c.what === "group" ? { group } : {};
    const base = storage.kind === "bundle" ? storage.label || "Notes" : where || "Notes";
    const title = c.what === "note" ? NF.titleOf(shownNote!.text, note) : c.what === "group" ? group.slice(0, -1) + " · " + base : base;
    const name = exportName(c.as, { ...scope, title: base });
    if (storage.kind === "server") return download(name, storage.exportUrl!({ ...scope, format: c.as, title }));
    const files = pickFiles(await storage.snapshot!(), scope);
    if (c.as === "zip") return downloadText(name, (await zipFiles(files)) as BlobPart, "application/zip");
    downloadText(name, exportBundle({ files, title, assets: assets() }));
    if (storage.kind === "bundle" && c.what === "all") { state.dirty = false; A("download").hidden = true; }
  }
  const importer = filePicker(".zip,.html,.md,application/zip,text/html,text/markdown", async list => {
    const total = { notes: 0, pictures: 0, skipped: 0 };
    for (const f of list) {
      try {
        const files = /\.md$/i.test(f.name) ? { [f.name]: await f.text() }
          : /\.zip$/i.test(f.name) || f.type.includes("zip") ? await unzipFiles(new Uint8Array(await f.arrayBuffer()))
          : readBundle(await f.text()).files;
        const r = await importFiles(storage, files, (storage as { backend?: Backend }).backend);
        total.notes += r.notes; total.pictures += r.pictures; total.skipped += r.skipped;
      } catch (e) { total.skipped++; console.warn("Import: " + f.name + ": " + message(e)); }
    }
    await refreshList();
    toast(importReport(total), { kind: "ok", ms: 7000 });
    if (total.notes || total.pictures) changed();
  });
  root.append(importer);

  // ---- Wiring ----
  const search = A<HTMLInputElement>("q");
  const runSearch = debounce(() => { state.q = search.value.trim(); refreshList(); }, 140);
  search.addEventListener("input", runSearch);
  search.addEventListener("keydown", e => {
    const first = $(".mdd-item") as HTMLElement | null;
    if (e.key === "Enter") first?.click();
    if (e.key === "ArrowDown" && first) { e.preventDefault(); first.focus(); }
    if (e.key === "Escape") { search.value = ""; runSearch(); }
  });
  $("[data-notes]").addEventListener("keydown", e => {
    const items = [...root.querySelectorAll<HTMLElement>(".mdd-item")], i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown" && i >= 0 && items[i + 1]) { e.preventDefault(); items[i + 1].focus(); }
    if (e.key === "ArrowUp" && i >= 0) { e.preventDefault(); (items[i - 1] || search).focus(); }
  });
  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !ed.isOpen()) { e.preventDefault(); search.focus(); search.select(); }
  });
  A<HTMLSelectElement>("sort").addEventListener("change", e => { state.sort = (e.target as HTMLSelectElement).value; refreshList(); });
  A("new").addEventListener("click", newNote);
  A("edit").addEventListener("click", async () => {
    if (!state.current) return;
    const n = await storage.read(state.current);
    ed.open({ path: state.current, title: n ? NF.titleOf(n.text, state.current) : NF.stem(NF.fileName(state.current)), url: (n && NF.parseHeader(n.text)?.url) || "" });
  });
  A("meta").addEventListener("click", editMeta);
  $("[data-title]").addEventListener("click", () => { if (can.write && shownNote) editMeta(); });
  A("pin").addEventListener("click", togglePin);
  A("move").addEventListener("click", () => state.current && moveNote(state.current));
  A("back").addEventListener("click", closeNote);
  A("home").addEventListener("click", e => { e.preventDefault(); state.q = ""; search.value = ""; state.group = ""; state.tag = ""; state.view = "all"; closeNote(); refreshList(); });
  A("side").addEventListener("click", () => app.classList.toggle("side-open"));
  A("download").addEventListener("click", () => exportNotes({ what: "all", as: "html" }));
  const pop = $("[data-pop]");
  A("more").addEventListener("click", e => { e.stopPropagation(); pop.hidden = !pop.hidden; A("more").setAttribute("aria-expanded", String(!pop.hidden)); });
  document.addEventListener("click", () => { pop.hidden = true; A("more").setAttribute("aria-expanded", "false"); });
  A("export").addEventListener("click", () => exportNotes());
  A("export-note").addEventListener("click", () => exportNotes());
  A("import").addEventListener("click", () => importer.pick());
  A("switch").addEventListener("click", () => location.reload());

  // ---- The demo, where no note is open yet: what the editor does, without a trip to the README ----
  const demo = root.querySelector<HTMLElement>("[data-demo]");
  if (demo) {
    const gif = () => {
      const img = el("img") as HTMLImageElement;
      img.src = demoGifUrl(VERSION); img.alt = "A note being written: text, a sketch with icons, a Mermaid diagram and a formula, shown side by side as they are typed.";
      img.loading = "lazy"; img.decoding = "async";
      img.addEventListener("error", () => demo.remove());
      demo.prepend(img);
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) demo.prepend(button("▶ Watch the demo", "btn", e => { (e.currentTarget as HTMLElement).remove(); gif(); }));
    else gif();
  }

  // ---- Notes in a GitHub repository: how many changes wait, commit them, pull what changed elsewhere ----
  const sync = storage.sync;
  function setChanges(n: number) {
    const badge = root.querySelector<HTMLElement>("[data-changes]")!;
    badge.textContent = String(n); badge.hidden = !n;
    A("commit").title = n ? n + " change" + (n > 1 ? "s" : "") + " to commit to GitHub" : "Nothing to commit";
  }
  countChanges = debounce(async () => {
    if (!sync) return;
    setChanges(await sync.status().then(s => s.added.length + s.changed.length + s.removed.length, () => 0));
  }, 800);
  async function gitError(e: unknown, what: string) {
    if (sync && e instanceof sync.NeedSignIn) { toast("Your GitHub sign-in ended. Your changes stay in this browser.", { action: ["Sign in again", () => sync.signIn()] }); return; }
    if (sync && e instanceof sync.BehindError) { toast("GitHub has commits that are not here yet: pull them first, then commit.", { action: ["⇣ Pull now", () => A("pull").click()] }); return; }
    toast(what + ": " + message(e), { kind: "error" });
  }
  async function afterChange() { await storage.refresh?.(); await refreshList(); if (state.current) await openNote(state.current, { keep: true }).catch(() => {}); }
  if (sync) {
    countChanges();
    A("commit").addEventListener("click", async () => {
      const s = await sync.status();
      if (!(s.added.length + s.changed.length + s.removed.length)) { toast("Nothing to commit: GitHub has every change.", { kind: "ok" }); return; }
      const v = await commitDialog({
        repo: sync.repo.owner + "/" + sync.repo.name, status: s, unused: await sync.unused(s), defaultMessage: sync.defaultMessage,
        discard: async paths => { await sync.discard(paths); await afterChange(); countChanges(); },
      });
      if (!v) { countChanges(); return; }
      A("commit").setAttribute("disabled", "");
      try {
        const r = await sync.commit(v.message, v.paths);
        const left = await sync.status().then(x => x.added.length + x.changed.length + x.removed.length, () => 0);
        setChanges(left);
        toast("Committed " + v.paths.length + " change" + (v.paths.length > 1 ? "s" : "") + " to " + sync.repo.owner + "/" + sync.repo.name + (left ? "; " + left + " still waiting." : "."),
          { kind: "ok", action: r.commit ? ["View on GitHub", () => window.open(sync.url + "/commit/" + r.commit, "_blank", "noopener")] : undefined, ms: 6000 });
      }
      catch (e) { await gitError(e, "Not committed"); }
      finally { A("commit").removeAttribute("disabled"); countChanges(); }
    });
    A("pull").addEventListener("click", async () => {
      A("pull").setAttribute("disabled", "");
      try {
        const r = await sync.pull();
        await afterChange();
        if (r.conflicts.length) toast("Changed both here and on GitHub, so your text was kept. GitHub's is next to each, as a note ending in “.from-github”: merge what you want, delete that note, then commit.", { detail: r.conflicts, ms: 0 });
        else if (r.taken.length) toast("Pulled " + r.taken.length + " change" + (r.taken.length > 1 ? "s" : "") + " from GitHub.", { kind: "ok", detail: r.taken });
        else toast("Nothing new on GitHub.", { kind: "ok" });
      } catch (e) { await gitError(e, "Could not pull"); }
      finally { A("pull").removeAttribute("disabled"); countChanges(); }
    });
  }
  for (const b of root.querySelectorAll<HTMLElement>("[data-view]")) b.addEventListener("click", show_(() => { state.view = b.dataset.view!; state.group = ""; state.tag = ""; }));
  // Links between notes: [text](other.md) opens that note.
  $("[data-body]").addEventListener("click", e => {
    const a = (e.target as Element).closest("a[href]");
    if (!a || !state.current) return;
    const href = a.getAttribute("href")!;
    if (/^[a-z]+:|^#|^\//i.test(href) || !/\.md(#.*)?$/i.test(href)) return;
    e.preventDefault();
    const base = state.current.split("/").slice(0, -1);
    for (const part of href.replace(/#.*$/, "").split("/")) { if (part === "..") base.pop(); else if (part !== ".") base.push(decodeURIComponent(part)); }
    openNote(base.join("/"));
  });
  addEventListener("hashchange", () => { const p = decodeURI(location.hash.slice(1)); if (p && p !== state.current && /\.md$/.test(p)) openNote(p); });
  addEventListener("beforeunload", e => { if (state.dirty) { e.preventDefault(); e.returnValue = ""; } });
  if (storage.watch) {
    // Changes arrive in bursts: gather every event's paths until the debounced refresh runs, so none is lost.
    const touched = new Set<string>();
    const refreshSoon = debounce(async () => {
      const paths = new Set(touched);
      touched.clear();
      await refreshList();
      if (state.current && !ed.isOpen() && paths.has(state.current)) openNote(state.current, { keep: true });
    }, 250);
    storage.watch((what: Change) => {
      for (const p of [...(what?.changed || []), ...(what?.drafts || [])]) touched.add(p);
      refreshSoon();
    });
  }
  // A local folder edited by other programs: look again every few seconds while the page is visible.
  if (storage.kind === "folder") setInterval(() => { if (!document.hidden) storage.refresh?.(); }, 4000);

  refreshList().then(() => {
    const p = decodeURI(location.hash.slice(1));
    if (p && /\.md$/.test(p)) openNote(p);
  });
  return { storage, editor: ed, open: openNote, refresh: refreshList };
}
