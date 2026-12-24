// Dark, light, or the system's: a data-mdd-theme attribute on <html>, and data-mdd-scheme (the one in effect) that the
// CSS tokens follow. Diagrams and
// sketches are drawn again in the new colours when it changes.
import { THEME_KEY } from "../core/config";
import { button, el } from "./dom";

export type Theme = "dark" | "light" | "system";
const THEMES: Theme[] = ["dark", "light", "system"];
const listeners = new Set<(resolved: "dark" | "light") => void>();
const media = () => typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: light)") : null;

export const theme = (): Theme => {
  const t = document.documentElement.dataset.mddTheme as Theme | undefined;
  return t && THEMES.includes(t) ? t : "dark";
};
/** The theme in effect: "system" is the system's. */
export const resolvedTheme = (t = theme()): "dark" | "light" => t === "system" ? (media()?.matches ? "light" : "dark") : t;

let last: "dark" | "light" | null = null;
function changed() {
  const r = resolvedTheme();
  document.documentElement.dataset.mddScheme = r;   // what the CSS follows
  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-mdd-theme-btn]")) b.setAttribute("aria-pressed", String(b.dataset.mddThemeBtn === theme()));
  if (r === last) return;
  last = r;
  for (const f of listeners) f(r);
}
export function setTheme(t: Theme, remember = true) {
  if (!THEMES.includes(t)) throw new Error("A theme is dark, light or system.");
  document.documentElement.dataset.mddTheme = t;
  if (remember) { try { localStorage.setItem(THEME_KEY, t); } catch { /* not kept */ } }
  changed();
}
/** Calls `fn` with "dark" or "light" now and whenever the theme in effect changes. */
export function onTheme(fn: (resolved: "dark" | "light") => void) {
  listeners.add(fn);
  fn(resolvedTheme());
  return () => listeners.delete(fn);
}
/** The page's theme as remembered (the app does this; an embedding host calls setTheme itself). */
export function initTheme() {
  let saved: string | null = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch { /* none */ }
  setTheme(THEMES.includes(saved as Theme) ? saved as Theme : "system", false);
}
if (typeof document !== "undefined") media()?.addEventListener?.("change", () => changed());

/** ☾ / ☀ / auto, for a top bar. */
export function themeSwitch(): HTMLElement {
  const box = el("span", "mdd-theme");
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", "Theme");
  for (const [t, text, title] of [["dark", "☾", "Dark"], ["light", "☀", "Light"], ["system", "auto", "Follow the system"]] as const) {
    const b = button(text, "mdd-theme-btn", () => setTheme(t), title);
    b.dataset.mddThemeBtn = t;
    b.dataset.a = "theme-" + t;
    b.setAttribute("aria-pressed", String(theme() === t));
    box.append(b);
  }
  return box;
}
