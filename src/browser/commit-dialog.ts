// The commit dialog of notes in a GitHub repository: each change with a box to leave it out of this commit, and a
// button to discard it (back to GitHub's version). Pictures no note shows any more start unticked.
import type { Status } from "../core/github";
import { esc } from "../core/text";
import { button, el } from "./dom";

export interface CommitChoice { message: string; paths: string[] }
interface Options {
  repo: string;
  status: Status;
  /** Added pictures that no note shows: unticked at first. */
  unused: string[];
  defaultMessage: (s: Status) => string;
  /** Undoes changes for good; resolves when done. */
  discard: (paths: string[]) => Promise<void>;
}

/** What to commit, and the message; null when cancelled (or nothing is left after discarding). */
export function commitDialog(o: Options): Promise<CommitChoice | null> {
  return new Promise(resolve => {
    const rows: { path: string; kind: "added" | "changed" | "removed"; box: HTMLInputElement; row: HTMLElement }[] = [];
    const dlg = el("dialog", "markdrawdown mdd-dialog mdd-form mdd-commit");
    const form = el("form");
    form.method = "dialog";
    form.innerHTML = "<h2>Commit to " + esc(o.repo) + "</h2>";
    const list = el("ul", "mdd-commit-list");
    const all = el("input") as HTMLInputElement;
    all.type = "checkbox";
    const head = el("label", "mdd-commit-all");
    head.append(all, el("span", "", "All changes"));
    const msgLabel = el("label", "", "What changed");
    const msg = el("input") as HTMLInputElement;
    msgLabel.append(msg);
    const ok = el("button", "btn primary") as HTMLButtonElement;
    ok.type = "submit";
    const acts = el("div", "mdd-form-acts");
    let answered = false, typed = false;
    const answer = (v: CommitChoice | null) => { if (!answered) { answered = true; resolve(v); } dlg.close(); };
    acts.append(button("Cancel", "btn", () => answer(null)), ok);
    form.append(head, list, msgLabel, acts);
    dlg.append(form);

    const picked = () => rows.filter(r => r.box.checked);
    function update() {
      const p = picked(), s: Status = { added: [], changed: [], removed: [] };
      for (const r of p) s[r.kind].push(r.path);
      ok.textContent = p.length ? "⇡ Commit " + p.length : "Pick a change";
      ok.disabled = !p.length;
      all.checked = p.length === rows.length; all.indeterminate = !!p.length && p.length < rows.length;
      if (!typed) msg.value = p.length ? o.defaultMessage(s) : "";
    }
    const sign = { added: "+", changed: "~", removed: "−" }, what = { added: "new", changed: "edited", removed: "deleted" };
    for (const kind of ["added", "changed", "removed"] as const) for (const path of o.status[kind]) {
      const row = el("li", "mdd-commit-row " + kind), box = el("input") as HTMLInputElement, lab = el("label");
      box.type = "checkbox"; box.checked = !o.unused.includes(path); box.dataset.path = path;
      lab.append(box, el("span", "mdd-commit-sign", sign[kind]), el("code", "", path), el("span", "mdd-commit-what", what[kind]));
      if (o.unused.includes(path)) lab.append(el("span", "mdd-commit-unused", "not in any note"));
      let armed = 0;
      const drop = button("Discard", "btn mdd-commit-drop", async () => {
        if (!armed) { drop.textContent = "Discard? Click again"; armed = window.setTimeout(() => { armed = 0; drop.textContent = "Discard"; }, 3000); return; }
        clearTimeout(armed);
        drop.disabled = true;
        await o.discard([path]);
        row.remove();
        rows.splice(rows.findIndex(r => r.path === path), 1);
        if (!rows.length) return answer(null);
        update();
      }, kind === "added" ? "Delete it here" : "Put back GitHub's version");
      row.append(lab, drop);
      list.append(row);
      rows.push({ path, kind, box, row });
    }
    list.addEventListener("change", update);
    all.addEventListener("change", () => { for (const r of rows) r.box.checked = all.checked; update(); });
    msg.addEventListener("input", () => { typed = true; });
    form.addEventListener("submit", e => {
      e.preventDefault();
      const p = picked();
      if (!p.length) return;
      answer({ message: msg.value.trim() || msg.placeholder, paths: p.map(r => r.path) });
    });
    dlg.addEventListener("cancel", e => { if (e.target === dlg) answer(null); });
    dlg.addEventListener("close", () => { if (!answered) { answered = true; resolve(null); } setTimeout(() => dlg.remove(), 0); });
    document.body.append(dlg);
    update();
    dlg.showModal();
    msg.select();
  });
}
