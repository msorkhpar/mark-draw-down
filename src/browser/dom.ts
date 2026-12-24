// Small DOM helpers every part of the page uses.
import { PAGE_HEADER } from "../core/config";

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string | null): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
/** A type="button" button. */
export function button(text: string, cls: string, onClick?: (e: MouseEvent) => void, title?: string): HTMLButtonElement {
  const b = el("button", cls, text);
  b.type = "button";
  if (title) b.title = title;
  if (onClick) b.addEventListener("click", onClick);
  return b;
}
/** An element's status line: its text and data-kind (ok, dirty, warn, error). */
export function setStatus(box: HTMLElement, text: string, kind = "") {
  box.textContent = text;
  box.dataset.kind = kind;
}
/** Esc on a dialog: only its own "cancel", not the one a dismissed file picker inside it sends up from its <input>. */
export function onEscape(dialog: HTMLDialogElement, fn: () => void) {
  dialog.addEventListener("cancel", e => { if (e.target !== dialog) return; e.preventDefault(); fn(); });
}
export const imageFiles = (list?: FileList | File[] | null) => [...(list || [])].filter(f => f && f.type && f.type.startsWith("image/"));
/** Pictures pasted into or dropped on `target`: `fn` gets them (the event is consumed only when there are some). */
export function onImages(target: HTMLElement, fn: (files: File[], e: ClipboardEvent | DragEvent) => void) {
  target.addEventListener("paste", e => { const files = imageFiles(e.clipboardData?.files); if (files.length) { e.preventDefault(); fn(files, e); } });
  target.addEventListener("dragover", e => { if (e.dataTransfer && [...e.dataTransfer.types].includes("Files")) e.preventDefault(); });
  target.addEventListener("drop", e => { const files = imageFiles(e.dataTransfer?.files); if (files.length) { e.preventDefault(); fn(files, e); } });
}
/** A file input that is never shown: `pick()` opens it, `fn` gets the files. */
export function filePicker(accept: string, fn: (files: File[]) => void, multiple = true) {
  const input = el("input");
  input.type = "file"; input.accept = accept; input.multiple = multiple; input.hidden = true;
  input.addEventListener("change", () => { fn([...(input.files || [])]); input.value = ""; });
  return Object.assign(input, { pick: () => input.click() });
}
export function download(name: string, href: string) {
  const a = el("a");
  a.href = href;
  a.download = name;
  document.body.append(a); a.click(); a.remove();
}
export function downloadText(name: string, text: BlobPart, type = "text/html") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  download(name, url);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
export const debounce = <A extends unknown[]>(fn: (...a: A) => void, ms: number) => {
  let t = 0;
  return (...a: A) => { clearTimeout(t); t = window.setTimeout(() => fn(...a), ms); };
};
export const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/** The headers that say a request comes from the page (a host may use other names). */
export const pageHeaders = (h: [string, string] = PAGE_HEADER): Record<string, string> => ({ [h[0]]: h[1] });

/** localStorage under a prefix; every call survives a browser that refuses storage. */
export function store(prefix: string) {
  const k = (key: string) => prefix + key;
  const tryIt = <T>(fn: () => T, fallback: T) => { try { return fn(); } catch { return fallback; } };
  return {
    get: (key: string, fallback?: string) => tryIt(() => localStorage.getItem(k(key)) ?? fallback, fallback),
    set: (key: string, value: string) => tryIt(() => localStorage.setItem(k(key), value), undefined),
    remove: (key: string) => tryIt(() => localStorage.removeItem(k(key)), undefined),
    json: <T>(key: string, fallback: T): T => tryIt(() => JSON.parse(localStorage.getItem(k(key)) || "null") ?? fallback, fallback),
    setJson: (key: string, value: unknown) => tryIt(() => localStorage.setItem(k(key), JSON.stringify(value)), undefined),
  };
}
export type Store = ReturnType<typeof store>;

export type Labels = Record<string, string | ((arg?: unknown) => string) | undefined>;
/** A label from the host's labels, or the default; a label may be a function of `arg`. */
export function label(labels: Labels | undefined, name: string, fallback: string, arg?: unknown): string {
  const v = labels && labels[name] != null ? labels[name] : fallback;
  return typeof v === "function" ? v(arg) : v!;
}

// ---- Toasts: short messages in a corner, instead of the browser's alert() and confirm() ----
// They sit in the top layer (a popover), so they show above an open dialog too. Errors stay until closed.
let toasts: HTMLElement | null = null;
function toastBox(): HTMLElement {
  if (toasts && toasts.isConnected) return toasts;
  toasts = el("div", "markdrawdown mdd-toasts");
  toasts.setAttribute("popover", "manual");
  toasts.setAttribute("role", "status");
  toasts.setAttribute("aria-live", "polite");
  document.body.append(toasts);
  return toasts;
}
function raise(box: HTMLElement) {
  const b = box as HTMLElement & { showPopover?: () => void };
  try { if (b.showPopover) { if (b.matches(":popover-open")) b.hidePopover(); b.showPopover(); } } catch { /* shown in place */ }
}
export interface ToastOptions {
  kind?: "ok" | "info" | "error";
  /** A button in the toast, e.g. ["Sign in", fn]; pressing it closes the toast. */
  action?: [string, () => void];
  /** How long it stays, in ms (errors and toasts with an action stay until closed: 0). */
  ms?: number;
  /** More lines, shown smaller (a list of notes). */
  detail?: string[];
}
export function toast(text: string, o: ToastOptions = {}): () => void {
  const box = toastBox(), t = el("div", "mdd-toast " + (o.kind || "info"));
  t.setAttribute("role", o.kind === "error" ? "alert" : "status");
  t.append(el("p", "mdd-toast-text", text));
  if (o.detail?.length) {
    const ul = el("ul", "mdd-toast-detail");
    for (const d of o.detail.slice(0, 8)) ul.append(el("li", "", d));
    if (o.detail.length > 8) ul.append(el("li", "", "… and " + (o.detail.length - 8) + " more"));
    t.append(ul);
  }
  const acts = el("div", "mdd-toast-acts");
  const close = () => { t.classList.add("leaving"); setTimeout(() => { t.remove(); if (!box.children.length) try { box.hidePopover?.(); } catch { /* gone */ } }, 180); };
  if (o.action) acts.append(button(o.action[0], "btn primary", () => { close(); o.action![1](); }));
  acts.append(button("✕", "btn mdd-toast-x", close, "Close"));
  t.append(acts);
  box.append(t);
  raise(box);
  const ms = o.ms ?? (o.kind === "error" || o.action ? 0 : 4500);
  if (ms) setTimeout(close, ms);
  return close;
}
/** A question in a toast, not a blocking confirm(): true when the user picks `yes`. */
export function ask2(text: string, yes: string, no = "Cancel"): Promise<boolean> {
  return new Promise(resolve => {
    const box = toastBox(), t = el("div", "mdd-toast info ask");
    t.append(el("p", "mdd-toast-text", text));
    const acts = el("div", "mdd-toast-acts");
    const done = (v: boolean) => { t.remove(); if (!box.children.length) try { box.hidePopover?.(); } catch { /* gone */ } resolve(v); };
    acts.append(button(no, "btn", () => done(false)), button(yes, "btn primary", () => done(true)));
    t.append(acts);
    box.append(t);
    raise(box);
    (acts.lastElementChild as HTMLElement).focus();
  });
}
