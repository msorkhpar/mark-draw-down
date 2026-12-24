// The editor's palette (formulas, diagrams and more, each button showing what it makes) and the table size grid.
import { openFence } from "../../core/fences";
import { el } from "../dom";
import { draw } from "../render";
import { snippets as S, type Item, type PaletteGroup } from "../snippets";
import type { Store } from "../dom";

export interface PaletteHost {
  editor: HTMLElement; id: string; store: Store;
  $: (name: string) => HTMLElement;
  cm: () => CodeMirror.Editor | null;
  /** The editor holds a note that can be typed in. */
  writable: () => boolean;
  place: (text: string, pick?: string | null, asBlock?: boolean) => void;
}

export function palette(h: PaletteHost) {
  const { editor, $, store } = h;
  const cm = () => h.cm()!;
  const refresh = () => setTimeout(() => h.cm()?.refresh(), 0);
  /** What is above the cursor, and its line up to it (for "is this inside a formula / a diagram"). */
  const above = () => { const c = cm().getCursor("from"); return { before: cm().getLine(c.line).slice(0, c.ch), lines: cm().getRange({ line: 0, ch: 0 }, { line: c.line, ch: 0 }) }; };
  const fenceLine = (l: number) => /^\s*```/.test(cm().getLine(l));

  function insertItem(tab: string, group: { head?: string }, item: Item) {
    if (!h.writable()) return;
    const { before, lines } = above();
    if (tab === "math") {
      if (S.insideMath(before, lines)) return h.place(item.tex!, item.pick);
      if (item.block || store.get("note-math-as", "inline") === "block") return h.place("$$\n" + item.tex + "\n$$", item.pick, true);
      return h.place("$" + item.tex + "$", item.pick);
    }
    if (tab !== "diagram" || item.whole) return h.place(item.text!, item.pick, true);
    // A piece goes into the diagram the cursor is in, on a line of its own; outside one, it starts one, and the cursor
    // stays inside it so the next piece joins it.
    const piece = "    " + item.text!.replace(/\n/g, "\n    ");
    const stayInside = () => { if (!item.pick) cm().setCursor({ line: cm().getCursor().line - 1, ch: Infinity }); };
    if (openFence(lines) !== "mermaid") { return h.place("```mermaid\n" + group.head + "\n" + piece + "\n```", item.pick, true); }
    const c = cm().getCursor("from"), line = cm().getLine(c.line);
    if (fenceLine(c.line)) { cm().setCursor({ line: c.line, ch: 0 }); h.place(piece + "\n", item.pick); return stayInside(); }   // on the closing fence
    if (line.trim()) { cm().setCursor({ line: c.line, ch: line.length }); return h.place("\n" + piece, item.pick); }
    cm().setCursor({ line: c.line, ch: 0 });
    h.place(piece, item.pick);
  }
  function face(tab: string, item: Item) {
    const b = el("button", "pal-item");
    b.type = "button";
    if (tab === "math") {
      b.innerHTML = katex.renderToString(item.tex!, { throwOnError: false, displayMode: false });
      b.title = item.tex + (item.block ? "  (a formula on its own line)" : "");
      if (item.block) b.classList.add("wide");
      return b;
    }
    b.title = item.text!;
    if (item.whole) {
      b.classList.add("pal-diagram");
      const pic = el("div", "mermaid-diagram");
      pic.dataset.src = item.text!.replace(/^```mermaid\n|\n```$/g, "");
      b.append(el("span", "pal-name", item.label), pic);
    } else {
      b.classList.add("pal-text");
      b.append(el("span", "pal-name", item.label), el("code", "", item.text!.split("\n")[0]));
    }
    return b;
  }

  // ---- The helpers: plain words in, a Mermaid line out ----
  const field = (ph: string, width: string) => { const i = el("input", "pal-field"); i.type = "text"; i.placeholder = ph; i.style.width = width; return i; };
  function choice(opts: [string, string][]) {
    const sel = el("select", "pal-field");
    for (const [v, text] of opts) sel.append(Object.assign(el("option", "", text), { value: v }));
    return sel;
  }
  function helperRow(title: string, parts: (HTMLElement | string)[], add: () => void) {
    const row = el("form", "pal-helper"), go = el("button", "btn primary", "Add");
    go.type = "submit";
    row.append(el("span", "pal-name", title), ...parts, go);
    row.addEventListener("submit", e => { e.preventDefault(); add(); });
    return row;
  }
  /** The diagram the cursor is in, as text ("" outside one). */
  function diagramHere() {
    if (openFence(above().lines) !== "mermaid") return "";
    let a = cm().getCursor().line, b = a;
    while (a > 0 && !fenceLine(a)) a--;
    while (b < cm().lineCount() - 1 && !fenceLine(b)) b++;
    return cm().getRange({ line: a, ch: 0 }, { line: b, ch: 0 });
  }
  function connectForm() {
    const from = field("From, e.g. Start", "9rem"), to = field("To, e.g. Check input", "9rem"), lbl = field("label (optional)", "8rem");
    const arrow = choice([["arrow", "→ arrow"], ["dotted", "⇢ dotted"], ["thick", "⇒ thick"], ["line", "— line"]]);
    const shape = choice([["box", "▭ box"], ["round", "▢ rounded"], ["circle", "◯ circle"], ["decision", "◇ decision"], ["database", "⛁ database"]]);
    return helperRow("Connect", [from, arrow, lbl, to, el("span", "pal-hint-inline", "new boxes as"), shape], () => {
      const text = S.edgeText({ from: from.value, to: to.value, label: lbl.value, arrow: arrow.value, shape: shape.value, known: diagramHere() });
      if (!text) return (from.value.trim() ? to : from).focus();
      insertItem("diagram", { head: "flowchart TD" }, { text });
      // Ready to chain: the next connection starts where this one ended.
      from.value = to.value; to.value = ""; lbl.value = "";
      to.focus();
    });
  }
  function messageForm() {
    const from = field("From, e.g. Client", "8rem"), to = field("To, e.g. Server", "8rem"), text = field("message, e.g. GET /users", "12rem");
    const kind = choice([["call", "→ calls"], ["reply", "⇠ replies to"]]);
    return helperRow("Message", [from, kind, to, text], () => {
      const line = S.messageText({ from: from.value, to: to.value, text: text.value, reply: kind.value === "reply" });
      if (!line) return (from.value.trim() ? to : from).focus();
      insertItem("diagram", { head: "sequenceDiagram" }, { text: line });
      [from.value, to.value] = [to.value, from.value];
      text.value = "";
      text.focus();
    });
  }

  const pal = $("palette"), body = $("palette-body");
  let tab: string | null = null;
  function close() {
    pal.hidden = true; tab = null;
    for (const t of editor.querySelectorAll("[data-palette]")) t.setAttribute("aria-expanded", "false");
    refresh();
  }
  function show(next: string) {
    if (tab === next && !pal.hidden) return close();
    tab = next;
    pal.hidden = false;
    grid.hidden = true;
    for (const t of editor.querySelectorAll<HTMLElement>("[data-palette]")) t.setAttribute("aria-expanded", String(t.dataset.palette === next && t.matches(".note-tools *")));
    for (const t of pal.querySelectorAll<HTMLElement>("[data-tab]")) t.setAttribute("aria-pressed", String(t.dataset.tab === next));
    body.replaceChildren();
    if (next === "math") {
      const as = el("div", "pal-as");
      as.append(el("span", "", "Put a formula"));
      for (const [v, text] of [["inline", "in the sentence  $…$"], ["block", "on its own line  $$…$$"]]) {
        const lab = el("label"), r = el("input");
        r.type = "radio"; r.name = h.id + "-pal-as"; r.value = v; r.checked = store.get("note-math-as", "inline") === v;
        r.addEventListener("change", () => store.set("note-math-as", v));
        lab.append(r, " " + text);
        as.append(lab);
      }
      as.append(el("span", "pal-hint", "Inside a formula already? The symbol goes in as is. Hover a button to see what it types."));
      body.append(as);
    } else if (next === "diagram") {
      body.append(el("p", "pal-hint", "Start a diagram, or just connect two things below: it starts one for you, or adds to the one the cursor is in. The preview redraws as you type."),
        connectForm(), messageForm());
    }
    for (const g of S.groups[next] as PaletteGroup[]) {
      const sec = el("section", "pal-group"), items = el("div", "pal-grid");
      sec.append(el("h4", "", g.name), items);
      for (const item of g.items) {
        const b = face(next, item);
        b.addEventListener("click", () => insertItem(next, g, item));
        items.append(b);
      }
      body.append(sec);
    }
    if (next === "diagram") draw(body);
    refresh();
  }
  for (const b of editor.querySelectorAll<HTMLElement>("[data-palette]")) b.addEventListener("click", () => show(b.dataset.palette!));
  $("palette-close").addEventListener("click", close);

  // ---- Table: pick its size on a grid, as in a word processor ----
  const grid = $("table-grid"), cells = $("table-cells"), size = $("table-size"), opener = $("table-open");
  const rows = $("table-rows") as HTMLInputElement, cols = $("table-cols") as HTMLInputElement;
  let pickR = 2, pickC = 3;
  function mark(r: number, c: number) {
    pickR = r; pickC = c;
    for (const cell of cells.children as HTMLCollectionOf<HTMLElement>) cell.classList.toggle("on", +cell.dataset.r! <= r && +cell.dataset.c! <= c);
    size.textContent = r + " row" + (r > 1 ? "s" : "") + " × " + c + " column" + (c > 1 ? "s" : "") + " (plus the header row)";
    rows.value = String(r); cols.value = String(c);
  }
  function insertTable(r: number, c: number) {
    grid.hidden = true;
    opener.setAttribute("aria-expanded", "false");
    if (h.writable()) h.place(S.tableText(Math.max(1, Math.min(50, r | 0)), Math.max(1, Math.min(12, c | 0))), "Column 1", true);
  }
  for (let r = 1; r <= 8; r++) for (let c = 1; c <= 8; c++) {
    const cell = el("button", "tg-cell");
    cell.type = "button"; cell.dataset.r = String(r); cell.dataset.c = String(c);
    cell.setAttribute("aria-label", r + " by " + c);
    cell.addEventListener("mouseenter", () => mark(r, c));
    cell.addEventListener("focus", () => mark(r, c));
    cell.addEventListener("click", () => insertTable(r, c));
    cells.append(cell);
  }
  opener.addEventListener("click", () => {
    grid.hidden = !grid.hidden;
    opener.setAttribute("aria-expanded", String(!grid.hidden));
    if (!grid.hidden) mark(pickR, pickC);
  });
  $("table-insert").addEventListener("click", () => insertTable(+rows.value, +cols.value));

  // Esc closes what is on top: the table grid, then the palette, and only then the editor.
  editor.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (!grid.hidden) { grid.hidden = true; opener.setAttribute("aria-expanded", "false"); opener.focus(); }
    else if (!pal.hidden) close();
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
}
