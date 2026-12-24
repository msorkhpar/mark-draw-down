// Pictures the user adds to a note, kept beside it as /pictures/<note path>/<name>.<ext> (FORMAT.md, "Pictures",
// "Slideshows"):
//   - pasted or dropped into the text, or "🖼 Picture" (a file picker): each is uploaded and goes in as
//     ![caption](address), the caption selected to type over. Several at once make a slideshow.
//   - "🎞 Slideshow": a dialog listing the slides (picture, caption, ↑ ↓ ✕); it puts a ```slides block at the cursor,
//     or updates the one the cursor is in.
// A picture is never replaced: a new one takes a free name. Very large ones are scaled down first (as JPEG when they
// were not PNG), so a note stays quick to open.
import { LIMITS } from "../core/config";
import { isTaken, message } from "../core/errors";
import { extOf, PICTURE_ACCEPT, PICTURE_NAMES, pictureFolder } from "../core/pictures";
import { slug } from "../core/text";
import { button, el, filePicker, imageFiles, onEscape, onImages, setStatus } from "./dom";
import type { EditorApi } from "./editor";
import { scaled } from "./images";
import { parseSlides, safePicture } from "./render";

const MB = LIMITS.uploadBytes / 1048576;
const nameOf = (file: File) => slug(String(file.name || "").replace(/\.[a-z0-9]+$/i, "")) || "picture";
/** A caption to start from: the file's name in words, unless it is a camera's or a screenshot tool's. */
const captionOf = (file: File) => {
  const n = String(file.name || "").replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").trim();
  return !n || /^(img|image|dsc|pxl|screenshot|screen shot|capture|photo|pasted)\b/i.test(n) || /^\d[\d ]*$/.test(n) ? "" : n;
};
const notPicture = (file: File) => (file.name || "That file") + " is not a " + PICTURE_NAMES + " picture.";

/** A picture as it will be uploaded: scaled down when it is very large (a GIF is kept as it is: it may move). */
async function prepare(file: File): Promise<Blob> {
  if (!extOf(file.type)) throw new Error(notPicture(file));
  if (file.type === "image/gif") {
    if (file.size > LIMITS.uploadBytes) throw new Error((file.name || "A GIF") + " is larger than " + MB + " MB.");
    return file;
  }
  try {
    return await scaled(file, LIMITS.uploadSide, s => ({
      keep: s === 1 && file.size <= LIMITS.uploadBytes, quality: 0.88,
      type: file.type === "image/png" && file.size * s * s <= LIMITS.uploadBytes ? "image/png" : "image/jpeg",
    }));
  } catch {
    if (file.size > LIMITS.uploadBytes) throw new Error((file.name || "A picture") + " is larger than " + MB + " MB and could not be scaled down.");
    return file;
  }
}

/** Uploads `blob` beside the note as <base>.<ext>, or <base>-2.<ext> and so on when taken. Returns its address. */
async function upload(ed: EditorApi, blob: Blob, base: string): Promise<string> {
  const note = ed.current();
  if (!note) throw new Error("Open a note first.");
  const ext = extOf(blob.type) || "png", dir = pictureFolder(note.path);
  for (let n = 1; n < 100; n++) {
    const address = dir + base + (n > 1 ? "-" + n : "") + "." + ext;
    try { await ed.storage.files!.upload(address, blob); return address; } catch (e) { if (!isTaken(e)) throw e; }
  }
  throw new Error("Too many pictures named " + base + ".");
}
const pictureLine = (caption: string, address: string) => "![" + String(caption || "").replace(/[[\]\n]/g, " ").trim() + "](" + address + ")";
const slidesBlock = (lines: string[]) => "```slides\n" + lines.join("\n") + "\n```";

/** Pictures from a paste, a drop or the picker: one goes in as a picture, several as a slideshow. */
async function addFiles(ed: EditorApi, list: File[]) {
  const files = imageFiles(list);
  if (!files.length) return;
  ed.status("Adding " + (files.length > 1 ? files.length + " pictures" : "the picture") + "…", "dirty");
  try {
    const lines: string[] = [];
    let first = "";
    for (const f of files) {
      const caption = captionOf(f) || "What it shows";
      first ||= caption.replace(/[[\]\n]/g, " ").trim();
      lines.push(pictureLine(caption, await upload(ed, await prepare(f), nameOf(f))));
    }
    ed.place(lines.length > 1 ? slidesBlock(lines) : lines[0], first, true);
    ed.status(lines.length > 1 ? "Added a slideshow of " + lines.length + " pictures. Write each caption." : "Added the picture. Write what it shows.", "ok");
  } catch (e) {
    ed.status("Not added: " + message(e), "error");
  }
}

// ---- The slideshow dialog. Nothing is uploaded until "Put in the note". ----
interface Slide { caption: string; src?: string; file?: File | null; url?: string | null }
interface State { ed: EditorApi; fence: { from: number; to: number; body: string } | null; slides: Slide[]; busy: boolean }
let dlg: HTMLDialogElement | null = null, state: State | null = null;
const q = <T extends HTMLElement>(s: string) => dlg!.querySelector<T>(s)!;
const say = (text: string, kind = "") => setStatus(q(".slides-status"), text, kind);

function dialog() {
  if (dlg) return dlg;
  dlg = el("dialog", "slides-editor markdrawdown");
  dlg.setAttribute("aria-label", "Slideshow");
  dlg.innerHTML =
    '<div class="slides-bar"><strong>🎞 Slideshow</strong>' +
      '<label class="slides-name-label">Name <input type="text" class="slides-name" placeholder="e.g. swap-steps" aria-label="Name of the slideshow (its pictures are named after it)"></label>' +
      '<span class="slides-status" role="status"></span>' +
      '<button type="button" class="btn" data-act="cancel">Cancel</button>' +
      '<button type="button" class="btn primary" data-act="done">Put in the note</button></div>' +
    '<p class="slides-hint">One slide at a time, in this order. The caption says what changes in that step. Add pictures with the button, or drop or paste them here. A slide without a picture is a slide of text.</p>' +
    '<ol class="slides-list"></ol>' +
    '<div class="slides-add"><label class="btn">🖼 Add pictures<input type="file" accept="' + PICTURE_ACCEPT + '" multiple hidden></label>' +
      '<button type="button" class="btn" data-act="text">＋ Text slide</button></div>';
  document.body.append(dlg);
  onEscape(dlg, shut);
  q('[data-act="cancel"]').addEventListener("click", shut);
  q('[data-act="done"]').addEventListener("click", done);
  q('[data-act="text"]').addEventListener("click", () => { state!.slides.push({ caption: "" }); paint(state!.slides.length - 1); });
  const input = q<HTMLInputElement>('input[type="file"]');
  input.addEventListener("change", () => { addToShow([...(input.files || [])]); input.value = ""; });
  onImages(dlg, files => addToShow(files));
  return dlg;
}
function addToShow(list: File[]) {
  for (const file of imageFiles(list)) {
    if (!extOf(file.type)) { say(notPicture(file), "warn"); continue; }
    state!.slides.push({ caption: captionOf(file), file, url: URL.createObjectURL(file) });
  }
  paint(state!.slides.length - 1);
}
function paint(focusAt: number) {
  const s = state!, list = q(".slides-list");
  list.replaceChildren();
  const swap = (i: number, j: number) => { [s.slides[i], s.slides[j]] = [s.slides[j], s.slides[i]]; paint(j); };
  s.slides.forEach((slide, i) => {
    const li = el("li", "slides-item"), pic = el("span", "slides-thumb");
    const src = slide.url || (slide.src ? safePicture(slide.src) : null);
    if (src) { const img = el("img"); img.src = src; img.alt = ""; pic.append(img); } else pic.append(el("span", "slides-text-mark", "Aa"));
    const cap = el("input", "slides-caption");
    cap.type = "text"; cap.value = slide.caption || "";
    cap.placeholder = slide.file || slide.src ? "What this step shows" : "The text of this slide";
    cap.setAttribute("aria-label", "Caption of slide " + (i + 1));
    cap.addEventListener("input", () => { slide.caption = cap.value; });
    const acts = el("span", "slides-acts");
    const act = (text: string, title: string, fn: () => void, off = false) => { const b = button(text, "btn", fn, title); b.disabled = off; acts.append(b); };
    act("↑", "Earlier", () => swap(i, i - 1), i === 0);
    act("↓", "Later", () => swap(i, i + 1), i === s.slides.length - 1);
    act("✕", "Remove this slide (a picture already saved stays in the note's folder)", () => {
      if (slide.url) URL.revokeObjectURL(slide.url);
      s.slides.splice(i, 1);
      paint(Math.min(i, s.slides.length - 1));
    });
    li.append(el("span", "slides-no", String(i + 1)), pic, cap, acts);
    list.append(li);
    if (i === focusAt) setTimeout(() => cap.focus(), 0);
  });
  if (!s.slides.length) list.append(el("li", "slides-empty", "No slides yet."));
}
function open(ed: EditorApi) {
  if (!ed.current()) return;
  const d = dialog();
  const fence = ed.fenceHere();
  const editing = fence && fence.lang === "slides" ? fence : null;
  state = { ed, fence: editing, slides: editing ? parseSlides(editing.body) : [], busy: false };
  const first = state.slides.find(s => s.src);
  q<HTMLInputElement>(".slides-name").value = first ? (/([^/]+?)(?:-\d+)?\.[a-z0-9]+$/i.exec(first.src!) || [])[1] || "" : "";
  q('[data-act="done"]').textContent = editing ? "Update the slideshow" : "Put in the note";
  say(editing ? "Editing the slideshow the cursor is in." : "");
  paint(-1);
  d.showModal();
}
function shut() {
  if (state?.busy) return;
  for (const s of state?.slides || []) if (s.url) URL.revokeObjectURL(s.url);
  state = null;
  if (dlg?.open) dlg.close();
}
async function done() {
  if (!state || state.busy) return;
  const s = state, { ed } = s;
  if (!ed.current()) return say("The note it belongs to is closed.", "error");
  if (!s.slides.length) return say("Add a slide first.", "warn");
  s.busy = true;
  say("Saving the pictures…");
  try {
    const base = slug(q<HTMLInputElement>(".slides-name").value) || "slides";
    const lines: string[] = [];
    let n = 0;
    for (const slide of s.slides) {
      if (slide.file) {
        slide.src = await upload(ed, await prepare(slide.file), base + "-" + ++n);
        URL.revokeObjectURL(slide.url!);
        slide.file = null; slide.url = null;
      } else if (slide.src) n++;
      lines.push(slide.src ? pictureLine(slide.caption, slide.src) : String(slide.caption || "").replace(/\n/g, " ").trim() || "…");
    }
    const block = slidesBlock(lines);
    // The block the dialog opened on, if it is still there and unchanged; else at the cursor.
    const now = s.fence && ed.fenceHere();
    const same = now && now.lang === "slides" && now.from === s.fence!.from && now.body === s.fence!.body;
    const placed = same ? ed.replaceLines(s.fence!.from, s.fence!.to, block) : ed.place(block, null, true);
    s.busy = false;
    shut();
    ed.status(placed ? "Slideshow saved in the note." : "The pictures are saved, but the note could not take the slideshow.", placed ? "ok" : "error");
  } catch (e) {
    s.busy = false;
    say("Not saved: " + message(e), "error");
  }
}

export const pictures = {
  attach(ed: EditorApi, buttons: { picture?: HTMLElement | null; slides?: HTMLElement | null }) {
    ed.on("codemirror", (cm: CodeMirror.Editor) => {
      cm.on("paste", (_c: CodeMirror.Editor, e: ClipboardEvent) => {
        const files = imageFiles(e.clipboardData?.files);
        if (files.length) { e.preventDefault(); addFiles(ed, files); }
      });
      cm.on("drop", (c: CodeMirror.Editor, e: DragEvent) => {
        const files = imageFiles(e.dataTransfer?.files);
        if (!files.length) return;
        e.preventDefault();
        c.setCursor(c.coordsChar({ left: e.clientX, top: e.clientY }));
        addFiles(ed, files);
      });
    });
    if (buttons.picture) {
      const input = filePicker(PICTURE_ACCEPT, files => addFiles(ed, files));
      buttons.picture.after(input);
      buttons.picture.hidden = false;
      buttons.picture.addEventListener("click", () => { if (ed.current()) input.pick(); });
    }
    if (buttons.slides) {
      buttons.slides.hidden = false;
      buttons.slides.addEventListener("click", () => open(ed));
    }
  },
  parseSlides,
};
