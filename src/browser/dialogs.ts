// Small dialogs: a form of fields, the title and tags of a note, and the tag chip input.
import { tagList } from "../core/note-file";
import { esc } from "../core/text";
import { button, el } from "./dom";

let lists = 0;
/** A datalist of `values` for an input to suggest from. */
function suggest(input: HTMLInputElement, values: readonly string[], into: HTMLElement) {
  const dl = el("datalist");
  dl.id = "mdd-dl-" + ++lists;
  for (const v of values) { const op = el("option"); op.value = v; dl.append(op); }
  into.append(dl);
  input.setAttribute("list", dl.id);
}

export interface Field {
  name: string; label: string; value?: string; placeholder?: string; list?: readonly string[];
  /** A line under the form, from the values as typed. */
  preview?: (v: Record<string, string>) => string;
  /** The reason the values cannot be used, or "". */
  check?: (v: Record<string, string>) => Promise<string> | string;
  /** A field of its own instead of a text input (a chip input). */
  element?: HTMLElement & { value?: string };
}
/** A dialog form: the values when it is sent, null when it is cancelled. */
export function ask(title: string, fields: Field[], okLabel: string, cls = ""): Promise<Record<string, string> | null> {
  return new Promise(resolve => {
    const dlg = el("dialog", "markdrawdown mdd-dialog mdd-form " + cls), form = el("form");
    form.method = "dialog";
    form.innerHTML = "<h2>" + esc(title) + "</h2>";
    const inputs: Record<string, HTMLElement & { value?: string }> = {};
    for (const f of fields) {
      const lab = el("label", "", f.label);
      let input = f.element;
      if (!input) {
        const i = el("input");
        i.value = f.value || ""; i.placeholder = f.placeholder || "";
        if (f.list) suggest(i, f.list, form);
        input = i;
      }
      inputs[f.name] = input;
      lab.append(input);
      form.append(lab);
    }
    const out = el("p", "mdd-form-out"), err = el("p", "mdd-form-err"), acts = el("div", "mdd-form-acts");
    const values = () => Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, String(v.value ?? "").trim()]));
    let answered = false;
    const answer = (v: Record<string, string> | null) => { if (!answered) { answered = true; resolve(v); } dlg.close(); };
    const ok = el("button", "btn primary", okLabel);
    ok.type = "submit";
    acts.append(button("Cancel", "btn", () => answer(null)), ok);
    form.append(out, err, acts);
    dlg.append(form);
    document.body.append(dlg);
    const preview = () => { const f = fields.find(x => x.preview); if (f) out.textContent = f.preview!(values()); };
    form.addEventListener("input", () => { err.textContent = ""; preview(); });
    preview();
    form.addEventListener("submit", async e => {
      e.preventDefault();
      const v = values(), f = fields.find(x => x.check);
      const problem = f ? await f.check!(v) : "";
      if (problem) { err.textContent = problem; return; }
      answer(v);
    });
    dlg.addEventListener("cancel", e => { if (e.target === dlg) answer(null); });
    dlg.addEventListener("close", () => { if (!answered) { answered = true; resolve(null); } setTimeout(() => dlg.remove(), 0); });
    dlg.showModal();
    const first = Object.values(inputs)[0];
    (first.querySelector?.("input") || first as HTMLInputElement).select?.();
  });
}

/** Tags as chips: Enter or "," adds what is typed (a new tag is simply made), × or Backspace removes one. `value` is
 * the tags joined by ", ". */
export function chipInput(tags: readonly string[], suggestions: readonly string[] = [], onChange?: (tags: string[]) => void) {
  let list = tagList(tags);
  const box = el("span", "mdd-chips") as HTMLSpanElement & { value: string; tags: () => string[]; input: HTMLInputElement };
  const input = el("input", "mdd-chips-input");
  input.placeholder = "Add a tag";
  input.setAttribute("aria-label", "Add a tag");
  suggest(input, suggestions, box);
  const changed = () => { paint(); onChange?.(list); };
  function add(text: string) {
    const next = tagList([...list, ...text.split(",")]);
    input.value = "";
    if (next.length !== list.length) { list = next; changed(); }
  }
  function paint() {
    for (const c of box.querySelectorAll(".mdd-chip")) c.remove();
    for (const t of list) {
      const chip = el("span", "mdd-chip", "#" + t);
      chip.append(button("×", "mdd-chip-x", () => { list = list.filter(x => x !== t); changed(); input.focus(); }, "Remove " + t));
      input.before(chip);
    }
  }
  input.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === ",") && input.value.trim()) { e.preventDefault(); add(input.value); }
    else if (e.key === "Enter") e.preventDefault();
    else if (e.key === "Backspace" && !input.value && list.length) { list = list.slice(0, -1); changed(); }
  });
  // A suggestion picked from the list arrives as one input event with the whole tag.
  input.addEventListener("input", e => { if ((e as InputEvent).inputType === "insertReplacementText" || !(e as InputEvent).inputType) add(input.value); else if (input.value.includes(",")) add(input.value); });
  input.addEventListener("blur", () => { if (input.value.trim()) add(input.value); });
  box.append(input);
  box.addEventListener("click", e => { if (e.target === box) input.focus(); });
  paint();
  const current = () => (input.value.trim() ? tagList([...list, input.value]) : list);
  Object.defineProperty(box, "value", { get: () => current().join(", ") });
  return Object.assign(box, { input, tags: current });
}

/** The note's title and tags, as the user sets them; null when cancelled. */
export async function metaDialog(meta: { title: string; tags: readonly string[] }, suggestions: readonly string[] = []) {
  const chips = chipInput(meta.tags, suggestions);
  const v = await ask("Title and tags", [
    { name: "title", label: "Title", value: meta.title, check: v => v.title ? "" : "Give it a title." },
    { name: "tags", label: "Tags (Enter or comma adds one; a new tag is made by adding it)", element: chips },
  ], "Save", "mdd-meta");
  return v ? { title: v.title, tags: tagList(v.tags.split(",")) } : null;
}

export type ExportWhat = "note" | "group" | "all";
export interface ExportChoice { what: ExportWhat; as: "html" | "zip" }
/** What to export and how. `note`/`group`: what "This note" and "This group" are (empty: not offered). */
export function exportDialog(o: { note?: string; group?: string; what?: ExportWhat }): Promise<ExportChoice | null> {
  return new Promise(resolve => {
    const dlg = el("dialog", "markdrawdown mdd-dialog mdd-form mdd-export"), form = el("form");
    form.innerHTML = "<h2>Export</h2>";
    const radios = (name: string, title: string, items: [string, string, string, boolean][], value: string) => {
      const set = el("fieldset", "mdd-choices");
      set.append(el("legend", "", title));
      for (const [v, text, hint, off] of items) {
        const lab = el("label", "mdd-radio"), r = el("input");
        r.type = "radio"; r.name = name; r.value = v; r.disabled = off; r.checked = v === value && !off;
        r.dataset.a = "export-" + v;
        lab.append(r, el("b", "", text), el("span", "", hint));
        set.append(lab);
      }
      return set;
    };
    const what = o.what || (o.note ? "note" : o.group ? "group" : "all");
    form.append(
      radios("what", "What", [
        ["note", "This note", o.note || "Open a note first", !o.note],
        ["group", "This group", o.group ? o.group + " and its subgroups" : "Pick a group or open a note in one", !o.group],
        ["all", "All notes", "Every note, with the pins and group orders", false],
      ], what),
      radios("as", "As", [
        ["html", "Shareable page (.mdd.html)", "One file with the pictures inside: opens in any browser, to read or edit", false],
        ["zip", "Folder (.zip)", "The files as they are, with their paths: for a backup, or to move notes", false],
      ], "html"),
    );
    const acts = el("div", "mdd-form-acts"), ok = el("button", "btn primary", "Export");
    ok.type = "submit"; ok.dataset.a = "export-go";
    let answered = false;
    const answer = (v: ExportChoice | null) => { if (!answered) { answered = true; resolve(v); } dlg.close(); };
    acts.append(button("Cancel", "btn", () => answer(null)), ok);
    form.append(acts);
    form.addEventListener("submit", e => {
      e.preventDefault();
      const f = new FormData(form);
      answer({ what: f.get("what") as ExportWhat, as: f.get("as") as "html" | "zip" });
    });
    dlg.append(form);
    document.body.append(dlg);
    dlg.addEventListener("close", () => { if (!answered) { answered = true; resolve(null); } setTimeout(() => dlg.remove(), 0); });
    dlg.showModal();
  });
}
