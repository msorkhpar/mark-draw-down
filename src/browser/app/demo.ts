// The editor's demo (the README's GIF), where a visitor has nothing open yet: the start screen and the empty library.
// It comes from the release's tag on the CDN, loads lazily, waits for a click when the visitor prefers reduced
// motion, and takes itself away when it cannot load.
import { demoGifUrl, VERSION } from "../../core/config";
import { button, el } from "../dom";

export const DEMO_HTML = '<figure class="mdd-demo" data-demo><figcaption>What a note can hold: writing, sketches, diagrams and formulas.</figcaption></figure>';

export function showDemo(root: ParentNode): void {
  const demo = root.querySelector<HTMLElement>("[data-demo]");
  if (!demo) return;
  const gif = () => {
    const img = el("img") as HTMLImageElement;
    img.src = demoGifUrl(VERSION);
    img.alt = "A note being written: text, a sketch with icons, a Mermaid diagram and a formula, shown side by side as they are typed.";
    img.loading = "lazy"; img.decoding = "async";
    img.addEventListener("error", () => demo.remove());
    demo.prepend(img);
  };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) demo.prepend(button("▶ Watch the demo", "btn", e => { (e.currentTarget as HTMLElement).remove(); gif(); }));
  else gif();
}
