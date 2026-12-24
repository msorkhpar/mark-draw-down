// A drawing, summed up for the note's text.
// Written into the fence as "contents" on each save, read by people and assistants, never read back to draw (the file
// is the drawing). Groups are shapes with others inside; boxes are labelled shapes, or icons standing alone (named by
// the text next to them); arrows go between what they are bound to, or what their ends touch; the rest of the text
// is listed as it is.
// Excalidraw's elements, as far as this reads them.
/* eslint-disable @typescript-eslint/no-explicit-any */
type El = any;
interface Rect { x: number; y: number; w: number; h: number }
interface Thing { ids: string[]; r: Rect; label: string; icon: string; kids: number }
export interface Contents { groups?: string[]; boxes?: string[]; arrows?: string[]; text?: string[] }

export function contents(all: El[]): Contents {
  const els = all.filter(e => e && !e.isDeleted);
  const one = (t: unknown) => String(t || "").replace(/\s*\n\s*/g, " ").trim();
  const R = (e: El): Rect => ({ x: Math.min(e.x, e.x + e.width), y: Math.min(e.y, e.y + e.height), w: Math.abs(e.width), h: Math.abs(e.height) });
  const within = (a: Rect, b: Rect, pad: number) => a.x >= b.x - pad && a.y >= b.y - pad && a.x + a.w <= b.x + b.w + pad && a.y + a.h <= b.y + b.h + pad;
  const holds = (b: Rect, p: { x: number; y: number }, pad: number) => p.x >= b.x - pad && p.x <= b.x + b.w + pad && p.y >= b.y - pad && p.y <= b.y + b.h + pad;
  const mid = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  const area = (r: Rect) => r.w * r.h;
  const iconOf = (e: El): string | undefined => e.customData && e.customData.icon;
  const bound = new Map<string, string>();
  for (const e of els) if (e.type === "text" && e.containerId) bound.set(e.containerId, one(e.originalText || e.text));

  // Shapes (not the shapes icons are made of).
  const shapes = els.filter(e => ["rectangle", "ellipse", "diamond", "frame", "magicframe"].includes(e.type) && !iconOf(e))
    .map((e: El): Thing => ({ ids: [e.id], r: R(e), label: /frame/.test(e.type) ? one(e.name) : bound.get(e.id) || "", icon: "", kids: 0 }));
  for (const a of shapes) a.kids = shapes.filter(b => b !== a && within(b.r, a.r, 0) && area(b.r) < area(a.r)).length;

  // Icons: their shapes, put together per icon (one Excalidraw group each, or touching pieces of the same icon).
  const clusters: { icon: string; group: string | null; r: Rect; ids: string[] }[] = [];
  for (const e of els) {
    const icon = iconOf(e);
    if (!icon) continue;
    const r = R(e), g = (e.groupIds || [])[(e.groupIds || []).length - 1] || null;
    const near = (a: Rect, b: Rect) => a.x <= b.x + b.w + 12 && b.x <= a.x + a.w + 12 && a.y <= b.y + b.h + 12 && b.y <= a.y + a.h + 12;
    const c = clusters.find(c => c.icon === icon && (g ? c.group === g : !c.group && near(r, c.r)));
    if (!c) { clusters.push({ icon, group: g, r: { ...r }, ids: [e.id] }); continue; }
    const x2 = Math.max(c.r.x + c.r.w, r.x + r.w), y2 = Math.max(c.r.y + c.r.h, r.y + r.h);
    c.r.x = Math.min(c.r.x, r.x); c.r.y = Math.min(c.r.y, r.y); c.r.w = x2 - c.r.x; c.r.h = y2 - c.r.y;
    c.ids.push(e.id);
  }
  const free = els.filter(e => e.type === "text" && !e.containerId && !iconOf(e))
    .map((e: El) => ({ id: e.id as string, r: R(e), text: one(e.originalText || e.text), used: false })).filter(t => t.text);
  const smallest = <T extends { r: Rect }>(list: T[], test: (t: T) => boolean): T | null => list.filter(test).sort((a, b) => area(a.r) - area(b.r))[0] || null;

  // An icon inside a shape is that shape's icon; one standing alone is a box of its own.
  const loose: Thing[] = [];
  for (const c of clusters) {
    const s = smallest(shapes, s => holds(s.r, mid(c.r), 0) && area(s.r) > area(c.r));
    if (s && !s.icon) { s.icon = c.icon; s.ids.push(...c.ids); continue; }
    const t = free.filter(t => !t.used && holds({ x: c.r.x - 60, y: c.r.y - 40, w: c.r.w + 120, h: c.r.h + 100 }, mid(t.r), 0))
      .sort((a, b) => Math.hypot(mid(a.r).x - mid(c.r).x, mid(a.r).y - mid(c.r).y) - Math.hypot(mid(b.r).x - mid(c.r).x, mid(b.r).y - mid(c.r).y))[0];
    if (t) t.used = true;
    loose.push({ ids: c.ids, r: c.r, label: t ? t.text : "", icon: c.icon, kids: 0 });
  }
  // A shape without a label of its own takes the text written inside it (a group: the topmost, outside its boxes).
  for (const s of shapes) {
    if (s.label) continue;
    const t = free.filter(t => !t.used && within(t.r, s.r, 2) && !shapes.some(o => o !== s && area(o.r) < area(s.r) && within(o.r, s.r, 0) && within(t.r, o.r, 2)))
      .sort((a, b) => a.r.y - b.r.y)[0];
    if (t) { t.used = true; s.label = t.text; s.ids.push(t.id); }
  }

  const arrows = els.filter(e => e.type === "arrow");
  const things = [...shapes, ...loose];
  const owner = (id: string) => things.find(t => t.ids.includes(id)) || null;
  const at = (p: { x: number; y: number }) => smallest(things.filter(t => !t.kids), t => holds(t.r, p, 24)) || smallest(things, t => holds(t.r, p, 24));
  const touched = new Set<Thing>();
  const ends = arrows.map((a: El) => {
    const pts = a.points && a.points.length ? a.points : [[0, 0], [a.width, a.height]];
    const p0 = { x: a.x + pts[0][0], y: a.y + pts[0][1] }, p1 = { x: a.x + pts[pts.length - 1][0], y: a.y + pts[pts.length - 1][1] };
    const end = (binding: El, p: { x: number; y: number }): Thing | null => (binding && owner(binding.elementId)) || at(p);
    const from = end(a.startBinding, p0), to = end(a.endBinding, p1);
    if (from) touched.add(from);
    if (to) touched.add(to);
    return { a, from, to };
  });
  const iconName = (icon: string) => icon.replace(/^[\w-]+:\s*/, "");
  const name = (t: Thing | null) => t ? t.label || (t.icon ? iconName(t.icon) : "unnamed box") : "?";
  const parent = (t: Thing) => smallest(shapes.filter(s => s.kids && s !== t), s => within(t.r, s.r, 0) && area(s.r) > area(t.r));
  const where = (t: Thing) => { const p = parent(t); return p ? " · in " + name(p) : ""; };
  const out: Contents = {};
  const groups = shapes.filter(s => s.kids);
  const boxes = things.filter(t => !t.kids && (t.label || t.icon || touched.has(t)));
  if (groups.length) out.groups = groups.map(g => name(g) + (g.icon ? " · icon " + g.icon : "") + where(g));
  if (boxes.length) out.boxes = boxes.map(b => name(b) + (b.icon ? " · icon " + b.icon : "") + where(b));
  const arrowLines = ends.map(({ a, from, to }: { a: El; from: Thing | null; to: Thing | null }) => {
    const both = a.startArrowhead && a.endArrowhead, back = a.startArrowhead && !a.endArrowhead;
    const sign = both ? " ↔ " : a.strokeStyle !== "solid" ? " ⇢ " : " → ";
    const label = bound.get(a.id);
    return (back ? name(to) + sign + name(from) : name(from) + sign + name(to)) + (label ? ": " + label : "");
  });
  if (arrowLines.length) out.arrows = arrowLines;
  const text = free.filter(t => !t.used && !things.some(s => s.ids.includes(t.id))).map(t => t.text).slice(0, 30);
  if (text.length) out.text = text;
  return out;
}

