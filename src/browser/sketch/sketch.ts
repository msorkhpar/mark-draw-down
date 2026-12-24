// Sketches, a ```sketch fence in a note, of JSON (FORMAT.md, "Sketches"):
//
//   What to draw, never where:
//     { "title": "Orders on EKS with Kafka", "direction": "RIGHT",
//       "groups": [{ "id": "vpc", "label": "VPC", "kind": "vpc", "parent": "aws" }, ...],
//       "nodes":  [{ "id": "orders", "label": "order-service\n3 pods", "kind": "spring", "group": "eks" }, ...],
//       "edges":  [{ "from": "orders", "to": "topic", "label": "produce", "dashed": false }, ...] }
//   ELK lays it out (layered, groups nested), each kind gets its icon (kinds.ts): an item of the icon libraries of
//   libraries.excalidraw.com (shapes, so they stay editable), or an SVG picture of Simple Icons (brand logos) or
//   Lucide (symbols), fetched pinned from jsDelivr; Excalidraw draws it. A node may name its icon itself:
//   "icon": "aws: DynamoDB" (library: item name), "simple: redis", "lucide: user" or "DynamoDB" (anywhere).
//
//   A drawing edited by hand: { "title": "...", "file": "/pictures/<note path>/<name>.excalidraw", "contents": {...} }
//   (the file is Excalidraw's own JSON, read and written through the editor's storage; "spec" in it keeps what it
//   was first drawn from). "contents" sums the drawing up for the note's text: "groups",
//   "boxes" (with their icon and group), "arrows" ("A → B: label", ⇢ dashed, ↔ both ways) and loose "text";
//   written on each save, never read back.
//
// In a note's preview a sketch is a picture (an SVG on a white card); in the editor's preview it has "✏ Edit",
// which opens it in Excalidraw, with a search over every icon library (Excalidraw 0.18's own library sidebar has
// none). Saving writes the .excalidraw file and points the fence at it. "✏ Sketch" in the toolbar starts a new one.
//
// Excalidraw is ES modules with ~40 dependencies, so it cannot be a classic <script> like the rest: it comes from
// esm.sh, pinned (config.ts), React through an import map in the host page ("react", "react-dom/client"),
// and is loaded only when a sketch is on screen. Sketches therefore need the internet; without it the JSON shows.
//
// MarkDrawDown.sketch.attach(editor) (the editor does it) gives sketches the editor: its open note, its storage for the
// drawings' files and its store (the libraries the user added, under "sketch-libs").
import { ELK_URL, EXCALIDRAW_URL, ICON_LIBRARIES, ICON_SETS } from "../../core/config";
import { message } from "../../core/errors";
import { DRAWING_ADDRESS, pictureFolder } from "../../core/pictures";
import { esc, slug } from "../../core/text";
import { el, setStatus, toast } from "../dom";
import type { EditorApi } from "../editor";
import { resolvedTheme } from "../theme";
import { contents } from "./contents";
import { BRAND, GROUP_DEFAULT, KIND_ALIASES, KINDS, NODE_DEFAULT } from "./kinds";

/* eslint-disable @typescript-eslint/no-explicit-any */
type El = any;   // Excalidraw's elements and scenes: its own types are not loaded at build time
interface LibDef { id: string; name: string; url: string }
interface Lib extends LibDef { items: El[]; failed?: boolean }
export interface Spec { title?: string; file?: string; direction?: string; groups?: El[]; nodes: El[]; edges?: El[]; contents?: unknown }

let host: EditorApi | null = null;   // the editor sketches belong to
const FILE = DRAWING_ADDRESS;
const CDN = EXCALIDRAW_URL;
const norm = (s: unknown) => String(s || "").toLowerCase().replace(/[\s_-]+/g, " ").trim();
const kindOf = (k: unknown) => KINDS[norm(k).replace(/ /g, "-")];
// Not a literal, so the bundler leaves these to the browser (React comes through the page's import map).
const load = (url: string): Promise<any> => import(/* @vite-ignore */ url);
const svgUrl = (svg: SVGSVGElement) => URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" }));

// ---- Loading Excalidraw, ELK and the icon libraries (once, when first needed) -----------------------------------
let libPromise: Promise<{ X: any; ELK: any; h: any; createRoot: any }> | null = null;
function lib() {
  if (!libPromise) {
    libPromise = (async () => {
      const w = window as unknown as { EXCALIDRAW_ASSET_PATH?: string };
      if (!w.EXCALIDRAW_ASSET_PATH) w.EXCALIDRAW_ASSET_PATH = CDN + "prod/";
      let X;
      try { X = await load(CDN + "prod/index.js?external=react,react-dom"); }
      catch { X = await load(CDN + "dev/index.js?external=react,react-dom"); }
      const [elk, R, RD] = await Promise.all([load(ELK_URL), load("react"), load("react-dom/client")]);
      const React = R.createElement ? R : R.default;
      return { X, ELK: elk.default || elk, h: React.createElement, createRoot: (RD.createRoot ? RD : RD.default).createRoot };
    })();
    libPromise.catch(() => { libPromise = null; });
  }
  return libPromise;
}
function css() {
  if (document.getElementById("excalidraw-css")) return;
  const link = el("link");
  link.id = "excalidraw-css";
  link.rel = "stylesheet";
  link.href = CDN + "prod/index.css";
  link.onerror = () => { link.onerror = null; link.href = CDN + "dev/index.css"; };
  document.head.append(link);
}

const extraLibs = (): LibDef[] => host ? host.store.json<LibDef[]>("sketch-libs", []) : [];
const libs = new Map<string, Lib>();
let libsPromise: Promise<unknown> | null = null;
async function fetchLib(def: LibDef) {
  try {
    const res = await fetch(def.url);
    if (!res.ok) throw new Error(String(res.status));
    const data = await res.json();
    const items = (data.libraryItems || (data.library || []).map((elements: El[], i: number) => ({ id: def.id + "-" + i, name: "", elements })))
      .filter((it: El) => Array.isArray(it.elements) && it.elements.length)
      .map((it: El, i: number) => {
        const name = it.name || "";
        // Each shape of an icon says which icon it is part of (customData.icon, kept by Excalidraw in the scene and
        // its file), however it got into the drawing: drawn from a spec, the 🔍 Icons panel or Excalidraw's library.
        const icon = def.id + ": " + (name || "item " + (i + 1));
        const elements = it.elements.map((e: El) => ({ ...e, customData: { ...(e.customData || {}), icon } }));
        return { ...it, elements, id: it.id || def.id + "-" + i, name, status: "published", created: it.created || 1 };
      });
    libs.set(def.id, { ...def, items });
  } catch (e) {
    console.warn("Sketch: the icon library " + def.url + " did not load", e);
    libs.set(def.id, { ...def, items: [], failed: true });
  }
}
function libraries() {
  if (!libsPromise) libsPromise = Promise.all([...ICON_LIBRARIES, ...extraLibs()].map(fetchLib));
  return libsPromise;
}
const allItems = () => [...libs.values()].flatMap(l => l.items.map(item => ({ lib: l, item })));

// ---- Icons that are single SVG files (Simple Icons, Lucide): fetched when a sketch uses them, kept for the page ----
const svgTexts = new Map<string, Promise<string | null>>();   // url -> the SVG, or null when the set has no such icon
function fetchSvg(set: string, name: string): Promise<string | null> {
  const url = ICON_SETS[set].url(name);
  if (!svgTexts.has(url)) {
    const p = fetch(url).then(r => r.ok ? r.text() : null, () => { svgTexts.delete(url); return null; })
      .then(t => t && /<svg[\s>]/.test(t) ? t : null);
    svgTexts.set(url, p);
  }
  return svgTexts.get(url)!;
}
/** Lucide's strokes and a logo without a brand colour: the ink of the boxes' labels. Excalidraw turns the whole
 *  drawing, SVG pictures included, to dark mode itself, so this is the light drawing's ink in both themes. */
const INK = "#1e1e1e";
// The icon as a picture for the scene: coloured, sized, as a data: URL.
function svgFile(set: string, name: string, text: string) {
  const colour = set === "simple" ? "#" + (BRAND[name] || INK.slice(1)) : INK;
  let svg = text.replace(/<!--[\s\S]*?-->/g, "").trim();
  svg = svg.replace(/<svg\b([^>]*)>/, (_m, attrs: string) => {
    let a = attrs.replace(/\s(width|height|class)="[^"]*"/g, "");
    if (set === "simple") a += ' fill="' + colour + '"';
    else a = a.replace(/stroke="currentColor"/, 'stroke="' + colour + '"').replace(/stroke-width="[^"]*"/, 'stroke-width="1.75"');
    return "<svg" + a + ' width="96" height="96">';
  });
  const bytes = new TextEncoder().encode(svg);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return { id: "mdd-" + set + "-" + name + "-" + colour.slice(1).toLowerCase(), mimeType: "image/svg+xml", dataURL: "data:image/svg+xml;base64," + btoa(bin), created: 1 };
}

// An icon: a library item (shapes) or a picture from an icon set; `source` names it ("aws: EKS", "lucide: user").
type Found = { source: string; item?: El; file?: ReturnType<typeof svgFile> };
function libMatch(ids: string[], name: string): El | null {
  const want = norm(name);
  for (const how of ["exact", "start", "word"]) {
    for (const id of ids) {
      const hit = libs.get(id)?.items.find((i: El) => {
        const n = norm(i.name);
        return how === "exact" ? n === want : how === "start" ? n.startsWith(want + " ") : (" " + n + " ").includes(" " + want + " ");
      });
      if (hit) return hit;
    }
  }
  return null;
}
async function resolveIcon(source: string): Promise<Found | null> {
  const m = /^\s*([\w-]+)\s*:\s*(.+?)\s*$/.exec(source);
  if (!m) return null;
  const [, from, name] = m;
  if (Object.hasOwn(ICON_SETS, from)) {
    const slugged = from === "simple" ? name.toLowerCase().replace(/[^a-z0-9]/g, "") : name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const text = await fetchSvg(from, slugged);
    return text ? { source: from + ": " + slugged, file: svgFile(from, slugged, text) } : null;
  }
  if (from === "any") {
    const item = libMatch([...libs.keys()], name);
    if (item) return { source: name, item };
    return await resolveIcon("simple: " + name) || await resolveIcon("lucide: " + name);
  }
  const item = libMatch([from], name);
  return item ? { source: source, item } : null;
}
// A node's or group's icon: its own "icon" ("aws: DynamoDB", "simple: redis", "lucide: user" or a bare name, looked
// for everywhere), else its kind's sources, in order.
async function findIcon(icon: string | undefined, kind: string | undefined): Promise<Found | null> {
  const tries: string[] = [];
  if (icon) {
    const m = /^\s*([\w-]+)\s*:\s*(.+)$/.exec(icon);
    tries.push(m && (libs.has(m[1]) || Object.hasOwn(ICON_SETS, m[1])) ? icon : "any: " + icon);
  }
  tries.push(...(kindOf(kind)?.icons || []));
  for (const t of tries) {
    const hit = await resolveIcon(t);
    if (hit) return hit;
  }
  return null;
}

// ---- A library item, copied into the scene: scaled into a size x size box at (x, y), with fresh ids ---------------
const newId = () => Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 6);
function placeItem(item: El, x: number, y: number, size: number, groupId: string | null): El[] {
  const els: El[] = item.elements.filter((e: El) => !e.isDeleted);
  const minX = Math.min(...els.map(e => e.x)), minY = Math.min(...els.map(e => e.y));
  const maxX = Math.max(...els.map(e => e.x + Math.abs(e.width))), maxY = Math.max(...els.map(e => e.y + Math.abs(e.height)));
  const s = size / Math.max(maxX - minX, maxY - minY, 1);
  const dx = x + (size - (maxX - minX) * s) / 2, dy = y + (size - (maxY - minY) * s) / 2;
  const ids: Record<string, string> = {}, groups: Record<string, string> = {};
  els.forEach(e => { ids[e.id] = newId(); });
  const map = (id: string) => ids[id] || null;
  return els.map(e => {
    const c = structuredClone(e);
    c.id = ids[e.id];
    c.x = dx + (e.x - minX) * s;
    c.y = dy + (e.y - minY) * s;
    c.width = e.width * s;
    c.height = e.height * s;
    if (c.points) c.points = e.points.map(([px, py]: number[]) => [px * s, py * s]);
    if (c.fontSize) c.fontSize = Math.max(1, e.fontSize * s);   // scaled like the rest: a bigger floor makes it spill out of the icon
    c.strokeWidth = Math.max(0.5, Math.min(e.strokeWidth || 1, (e.strokeWidth || 1) * s * 1.5));
    c.groupIds = [...(e.groupIds || []).map((g: string) => groups[g] || (groups[g] = newId())), ...(groupId ? [groupId] : [])];
    c.frameId = null;
    c.index = null;
    if (c.containerId) c.containerId = map(c.containerId);
    if (c.boundElements) c.boundElements = c.boundElements.map((b: El) => ({ ...b, id: map(b.id) })).filter((b: El) => b.id);
    if (c.startBinding) c.startBinding = map(c.startBinding.elementId) ? { ...c.startBinding, elementId: map(c.startBinding.elementId) } : null;
    if (c.endBinding) c.endBinding = map(c.endBinding.elementId) ? { ...c.endBinding, elementId: map(c.endBinding.elementId) } : null;
    c.seed = Math.floor(Math.random() * 2 ** 31);
    c.version = 1;
    c.versionNonce = Math.floor(Math.random() * 2 ** 31);
    c.updated = Date.now();
    return c;
  });
}

function check(spec: Spec) {
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) throw new Error("A sketch is a JSON object.");
  if (spec.file != null) {
    if (!FILE.test(spec.file)) throw new Error("\"file\" must be /pictures/<note path>/<name>.excalidraw.");
    return;
  }
  if (!Array.isArray(spec.nodes) || !spec.nodes.length) throw new Error("A sketch needs \"nodes\" (or a \"file\").");
  const ids = new Set();
  for (const x of [...spec.nodes, ...(spec.groups || [])]) {
    if (!x || typeof x.id !== "string" || !x.id) throw new Error("Every node and group needs an \"id\".");
    if (x.id === "root" || /^(__e\d|g-|grp-|node-)/.test(x.id)) throw new Error("The id \"" + x.id + "\" is reserved: pick another.");
    if (ids.has(x.id)) throw new Error("The id \"" + x.id + "\" is used twice.");
    ids.add(x.id);
  }
}
const lines = (s: unknown) => String(s == null ? "" : s).split("\n");

async function build(spec: Spec): Promise<{ elements: El[]; files: Record<string, El>; missing: string[] }> {
  const L = await lib();
  await libraries();
  const groups: El[] = (spec.groups || []).filter((g: El) => g && g.id);
  const gIds = new Set(groups.map(g => g.id)), nIds = new Set(spec.nodes.map((n: El) => n.id));
  // A group's parent, or "root" (also when the parents go round in a circle).
  const rawParent = (g: El): string => g.parent && gIds.has(g.parent) && g.parent !== g.id ? g.parent : "root";
  const rooted = (g: El) => { for (let p = g, n = 0; rawParent(p) !== "root"; n++) { if (n > groups.length) return false; p = groups.find((q: El) => q.id === rawParent(p)); } return true; };
  const parentOf = (g: El) => rooted(g) ? rawParent(g) : "root";
  const icons = new Map<string, Found>(), missing: string[] = [];
  await Promise.all([...spec.nodes, ...groups].map(async x => {
    const it = await findIcon(x.icon, x.kind);
    if (it) icons.set(x.id, it);
    else if (x.icon || (x.kind && kindOf(x.kind)?.icons.length)) missing.push(x.icon || x.kind);
  }));
  const size = (n: El) => {
    const ls = lines(n.label || n.id), icon = icons.has(n.id);
    const w = Math.min(280, Math.max(icon ? 170 : 140, Math.max(...ls.map(l => l.length)) * 8.6 + 40));
    return { w, h: (icon ? 74 : 26) + ls.length * 22 };
  };

  // ELK: a layered layout, groups as nested boxes, edges routed at right angles around them.
  const dir = /^(RIGHT|DOWN|LEFT|UP)$/i.test(spec.direction || "") ? spec.direction!.toUpperCase() : "RIGHT";
  const byId: Record<string, El> = { root: { id: "root", children: [], edges: [], layoutOptions: {
    "elk.algorithm": "layered", "elk.direction": dir, "elk.hierarchyHandling": "INCLUDE_CHILDREN",
    "elk.edgeRouting": "ORTHOGONAL", "elk.json.edgeCoords": "ROOT", "elk.spacing.nodeNode": "40",
    "elk.layered.spacing.nodeNodeBetweenLayers": "100", "elk.spacing.edgeNode": "28", "elk.spacing.edgeLabel": "6" } } };
  for (const g of groups) byId[g.id] = { id: g.id, children: [], layoutOptions: {
    "elk.padding": "[top=" + (34 + lines(g.label).length * 24) + ",left=26,bottom=26,right=26]", "elk.direction": dir } };
  for (const g of groups) byId[parentOf(g)].children.push(byId[g.id]);
  for (const n of spec.nodes) {
    const s = size(n);
    byId[n.id] = { id: n.id, width: s.w, height: s.h };
    byId[n.group && gIds.has(n.group) ? n.group : "root"].children.push(byId[n.id]);
  }
  const edges = (spec.edges || []).filter((e: El) => e && nIds.has(e.from) && nIds.has(e.to) && e.from !== e.to);
  edges.forEach((e: El, i: number) => {
    const ls = e.label ? lines(e.label) : [];
    byId.root.edges.push({ id: "__e" + i, sources: [e.from], targets: [e.to],
      labels: ls.length ? [{ text: String(e.label), width: Math.max(...ls.map(l => l.length)) * 7.6 + 14, height: ls.length * 18 + 4 }] : [] });
  });
  // Empty groups would have no size.
  for (const g of groups) if (!byId[g.id].children.length) Object.assign(byId[g.id], { width: 160, height: 80 });
  const laid = await new L.ELK().layout(byId.root);

  const box: Record<string, { x: number; y: number; w: number; h: number }> = {};
  (function walk(node: El, ox: number, oy: number) {
    for (const c of node.children || []) {
      const x = ox + c.x, y = oy + c.y;
      box[c.id] = { x, y, w: c.width, h: c.height };
      walk(c, x, y);
    }
  })(laid, 0, 0);

  const skel: El[] = [], iconEls: El[] = [], pics: El[] = [], files: Record<string, El> = {};
  // A library item's shapes fill the square; a picture (its own square, with a margin of its own) a bit less of it.
  const addIcon = (id: string, x: number, y: number, s: number, gid: string) => {
    const it = icons.get(id);
    if (it?.item) iconEls.push(...placeItem(it.item, x, y, s, gid));
    else if (it?.file) {
      const p = Math.round(s * (it.source.startsWith("simple:") ? 0.1 : 0.04));
      files[it.file.id] = it.file;
      pics.push({ type: "image", fileId: it.file.id, x: x + p, y: y + p, width: s - 2 * p, height: s - 2 * p, groupIds: [gid], customData: { icon: it.source } });
    }
    return !!it;
  };
  const depth = (g: El) => { let d = 0; for (let p = g; p && parentOf(p) !== "root" && d < 10; p = groups.find((q: El) => q.id === parentOf(p))) d++; return d; };
  for (const g of [...groups].sort((a, b) => depth(a) - depth(b))) {
    const r = box[g.id], k = kindOf(g.kind) || GROUP_DEFAULT, gid = "grp-" + g.id;
    skel.push({ type: "rectangle", id: "g-" + g.id, x: r.x, y: r.y, width: r.w, height: r.h, strokeColor: k.stroke,
      backgroundColor: k.fill, fillStyle: "solid", strokeStyle: "dashed", strokeWidth: 2, roundness: { type: 3 }, groupIds: [gid] });
    const has = addIcon(g.id, r.x + 12, r.y + 12, 32, gid);
    if (g.label) skel.push({ type: "text", x: r.x + (has ? 52 : 16), y: r.y + 16, text: String(g.label), fontSize: 18, strokeColor: k.stroke, groupIds: [gid] });
  }
  for (const n of spec.nodes) {
    const r = box[n.id], k = kindOf(n.kind) || NODE_DEFAULT, gid = "node-" + n.id, icon = icons.has(n.id);
    skel.push({ type: "rectangle", id: n.id, x: r.x, y: r.y, width: r.w, height: r.h, strokeColor: k.stroke,
      backgroundColor: "#ffffff", fillStyle: "solid", roundness: { type: 3 }, groupIds: [gid],
      label: { text: String(n.label || n.id), fontSize: 16, verticalAlign: icon ? "bottom" : "middle" } });
    addIcon(n.id, r.x + (r.w - 50) / 2, r.y + 12, 50, gid);
  }
  const route = Object.fromEntries((laid.edges || []).map((e: El) => [e.id, e.sections && e.sections[0]]));
  const near = (p: El, r: { x: number; y: number; w: number; h: number }) => p && p.x >= r.x - 4 && p.x <= r.x + r.w + 4 && p.y >= r.y - 4 && p.y <= r.y + r.h + 4;
  edges.forEach((e: El, i: number) => {
    const s = route["__e" + i];
    let pts = s ? [s.startPoint, ...(s.bendPoints || []), s.endPoint] : null;
    if (!pts || !near(pts[0], box[e.from]) || !near(pts[pts.length - 1], box[e.to])) pts = straight(box[e.from], box[e.to]);
    const x0 = pts[0].x, y0 = pts[0].y, rel = pts.map((p: El) => [p.x - x0, p.y - y0]);
    const xs = rel.map(p => p[0]), ys = rel.map(p => p[1]);
    skel.push({ type: "arrow", x: x0, y: y0, points: rel,
      width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys),
      start: { id: e.from }, end: { id: e.to }, endArrowhead: "arrow", startArrowhead: e.both ? "arrow" : null,
      roundness: null, strokeStyle: e.dashed ? "dashed" : "solid", strokeColor: "#343a40",
      ...(e.label ? { label: { text: String(e.label), fontSize: 14 } } : {}) });
  });
  const shapes = L.X.convertToExcalidrawElements(skel, { regenerateIds: false });
  // Pictures keep their group and name: the skeleton API would drop them.
  const images = L.X.convertToExcalidrawElements(pics).map((e: El, i: number) => ({ ...e, groupIds: pics[i].groupIds, customData: pics[i].customData, status: "saved" }));
  iconEls.push(...images);
  // Icons above the boxes they sit in, arrows (and their labels) above everything.
  const cut = shapes.findIndex((x: El) => x.type === "arrow");
  const at = cut < 0 ? shapes.length : cut;
  return { elements: [...shapes.slice(0, at), ...iconEls, ...shapes.slice(at)], files, missing };
}
// Border to border, when ELK's route does not meet the boxes.
type Box = { x: number; y: number; w: number; h: number };
function straight(a: Box, b: Box) {
  const ca = { x: a.x + a.w / 2, y: a.y + a.h / 2 }, cb = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  const dx = cb.x - ca.x, dy = cb.y - ca.y;
  const t = (r: Box) => Math.min(Math.abs(dx) ? r.w / 2 / Math.abs(dx) : Infinity, Math.abs(dy) ? r.h / 2 / Math.abs(dy) : Infinity);
  const ta = t(a), tb = t(b);
  return [{ x: ca.x + dx * ta, y: ca.y + dy * ta }, { x: cb.x - dx * tb, y: cb.y - dy * tb }];
}

// A drawing's file: the scene, and the spec it was first drawn from.
async function loadFile(file: string) {
  if (!host || !host.storage.files) throw new Error("A drawing's file needs the notes' storage.");
  const text = await host.storage.files.read(file);
  if (text == null) throw new Error("The drawing " + file + " is not there.");
  const L = await lib();
  const scene = await L.X.loadFromBlob(new Blob([text], { type: "application/json" }), null, null);
  let spec = null;
  try { spec = JSON.parse(text).spec || null; } catch { /* not JSON */ }
  return { elements: scene.elements, files: scene.files || {}, appState: scene.appState || {}, spec };
}

// ---- In a note: a picture, drawn once per source and theme -------------------------------------------------------
const drawnPictures = new Map<string, Promise<{ url: string; w: number; h: number; missing: string[] }>>();
const versions = new Map<string, number>();   // file -> n, raised on each save, so a drawing saved here is drawn again
const keyOf = (src: string, spec: Spec) => resolvedTheme() + ":" + (spec.file ? spec.file + "#" + (versions.get(spec.file) || 0) : src);
const heights = new Map<string, number>();    // src -> the height it last had, so a redraw does not make the preview jump
function picture(key: string, spec: Spec) {
  if (!drawnPictures.has(key)) {
    const dark = resolvedTheme() === "dark";
    const p = (async () => {
      const L = await lib();
      let elements: El[], files: Record<string, El> | null = null, missing: string[] = [];
      if (spec.file) ({ elements, files } = await loadFile(spec.file));
      else ({ elements, files, missing } = await build(spec));
      // Like the page: Excalidraw's own dark mode (the white canvas and colours inverted), or as drawn.
      const svg = await L.X.exportToSvg({ elements, files,
        appState: { exportBackground: true, viewBackgroundColor: "#ffffff", exportWithDarkMode: dark }, exportPadding: 18 });
      const w = parseFloat(svg.getAttribute("width")) || 0, h = parseFloat(svg.getAttribute("height")) || 0;
      return { url: svgUrl(svg), w, h, missing };
    })();
    drawnPictures.set(key, p);
    p.catch(() => drawnPictures.delete(key));
    if (drawnPictures.size > 100) {
      const [k] = drawnPictures.keys();
      drawnPictures.get(k)!.then(x => URL.revokeObjectURL(x.url), () => {});
      drawnPictures.delete(k);
    }
  }
  return drawnPictures.get(key)!;
}
function fail(box: HTMLElement, src: string, why: string) {
  box.classList.remove("sketch-loading");
  box.innerHTML = '<pre class="math-error" title="' + esc(why) + '"><code>' + esc(src) + "</code></pre>" +
    '<p class="mermaid-error">Sketch: ' + esc(why) + "</p>";
}
function draw(box: HTMLElement) {
  const src = box.dataset.src || "";
  let spec: Spec;
  try { spec = JSON.parse(src); check(spec); }
  catch (e) { return fail(box, src, e instanceof SyntaxError ? "not valid JSON (" + e.message + ")" : message(e)); }
  box.classList.add("sketch-loading");
  box.style.minHeight = (heights.get(src) || 140) + "px";
  box.textContent = "Drawing the sketch…";
  picture(keyOf(src, spec), spec).then(p => {
    if (!box.isConnected) return;
    box.classList.remove("sketch-loading");
    box.style.minHeight = "";
    box.replaceChildren();
    const img = el("img");
    img.src = p.url;
    img.alt = spec.title || "Sketch";
    if (p.w) img.width = Math.round(p.w);
    if (p.h) img.height = Math.round(p.h);
    img.addEventListener("load", () => heights.set(src, box.offsetHeight), { once: true });
    box.append(img);
    if (spec.title) box.append(el("p", "sketch-title", spec.title));
    if (p.missing.length) img.title = "No icon found for: " + [...new Set(p.missing)].join(", ");
    // In the note editor's preview: open it in Excalidraw.
    if (host && box.closest(".note-preview")) {
      const b = el("button", "btn sketch-edit", "✏ Edit");
      b.type = "button";
      b.title = "Open this sketch in Excalidraw: move things, draw, add icons";
      b.addEventListener("click", () => edit(host!, { src, spec }));
      box.append(b);
    }
  }, e => { if (box.isConnected) fail(box, src, message(e) || "could not draw it (is the internet there?)"); });
}
function redrawFile(file: string) {
  for (const box of document.querySelectorAll<HTMLElement>(".sketch-diagram")) if ((box.dataset.src || "").includes(file)) draw(box);
}

// ---- The editor: Excalidraw in a dialog over the note, with a search over the icon libraries -----------------------
interface Origin { src?: string; spec?: Spec; insert?: boolean }
let dlg: HTMLDialogElement | null = null, root: El = null, api: El = null;
let session: { origin: Origin; note: { path: string }; file: string | null; spec: Spec | null; changes: number; armed: number } | null = null;
const q = <T extends HTMLElement = HTMLElement>(sel: string) => dlg!.querySelector<T>(sel)!;
function dialog() {
  if (dlg) return dlg;
  dlg = el("dialog", "sketch-editor markdrawdown");
  dlg.setAttribute("aria-label", "Sketch");
  dlg.innerHTML =
    '<div class="sketch-bar">' +
      "<strong>✏ Sketch</strong>" +
      '<input type="text" class="sketch-name" placeholder="Title, e.g. Orders on EKS with Kafka" aria-label="Title">' +
      '<span class="sketch-status" role="status"></span>' +
      '<button type="button" class="btn" data-act="icons" aria-pressed="true" title="Search the icon libraries (AWS, Kafka, Kubernetes, databases…)">🔍 Icons</button>' +
      '<button type="button" class="btn" data-act="cancel">Cancel</button>' +
      '<button type="button" class="btn primary" data-act="save" title="Save the drawing beside the note and show it in the note">Save to note</button>' +
    "</div>" +
    '<div class="sketch-main">' +
      '<div class="sketch-host"></div>' +
      '<aside class="sketch-icons">' +
        '<input type="search" class="sketch-find" placeholder="Search icons: kafka, eks, rds, pod…" aria-label="Search icons">' +
        '<p class="sketch-hint">Click one to put it in the middle of the view. The libraries are also in Excalidraw\'s own library (📚, top right).</p>' +
        '<div class="sketch-results"></div>' +
        '<details class="sketch-add"><summary>Add a library</summary>' +
          '<p class="sketch-hint">From <a href="https://libraries.excalidraw.com/" target="_blank" rel="noopener">libraries.excalidraw.com</a>: the link of its "Add to Excalidraw" button, or of the .excalidrawlib file.</p>' +
          '<form class="sketch-add-form"><input type="url" required placeholder="https://…" aria-label="Library link"><button type="submit" class="btn">Add</button></form>' +
          '<p class="sketch-libs"></p>' +
        "</details>" +
      "</aside>" +
    "</div>";
  document.body.append(dlg);
  // Esc belongs to Excalidraw (deselect, leave a tool); the dialog closes by its buttons only.
  dlg.addEventListener("cancel", e => e.preventDefault());
  q('[data-act="cancel"]').addEventListener("click", cancel);
  q('[data-act="save"]').addEventListener("click", save);
  q('[data-act="icons"]').addEventListener("click", e => {
    const on = dlg!.classList.toggle("no-icons");
    (e.currentTarget as HTMLElement).setAttribute("aria-pressed", String(!on));
  });
  let t = 0;
  q(".sketch-find").addEventListener("input", () => { clearTimeout(t); t = window.setTimeout(search, 120); });
  q(".sketch-add-form").addEventListener("submit", e => { e.preventDefault(); addLibrary((e.target as HTMLElement).querySelector("input")!); });
  return dlg;
}
const say = (text: string, kind = "") => setStatus(q(".sketch-status"), text, kind);

/** origin: { src, spec } (a sketch in the note) or { insert: true } (a new one, at the cursor). */
async function edit(ed: EditorApi | null, origin: Origin) {
  if (ed) host = ed;
  const note = host?.current();
  if (!note) return;
  dialog();
  if (session) return;
  session = { origin, note, file: origin.spec?.file || null, spec: null, changes: 0, armed: 0 };
  q<HTMLInputElement>(".sketch-name").value = origin.spec?.title || "";
  q('[data-act="cancel"]').textContent = "Cancel";
  dlg!.showModal();
  css();
  say("Loading Excalidraw and the icon libraries…");
  try {
    const L = await lib();
    await libraries();
    let scene: { elements: El[]; files: El; appState: El } = { elements: [], files: {}, appState: {} };
    if (session.file) { const f = await loadFile(session.file); scene = f; session.spec = f.spec; }
    else if (origin.spec) { session.spec = origin.spec; const b = await build(origin.spec); scene.elements = b.elements; scene.files = b.files; }
    if (!session) return;
    // Excalidraw takes the whole of its container, which must have a size of its own.
    const canvas = el("div", "sketch-canvas");
    q(".sketch-host").replaceChildren(canvas);
    root = L.createRoot(canvas);
    root.render(L.h(L.X.Excalidraw, {
      initialData: { elements: scene.elements, files: scene.files,
        // The page's theme; Excalidraw's menu can still switch it for this session.
        appState: { theme: resolvedTheme(), viewBackgroundColor: scene.appState.viewBackgroundColor || "#ffffff", currentItemFontFamily: scene.appState.currentItemFontFamily || 5 },
        libraryItems: allItems().map(x => x.item), scrollToContent: true },
      excalidrawAPI: (a: El) => { api = a; },
      onChange: () => { if (session) session.changes++; },
      name: q<HTMLInputElement>(".sketch-name").value || "sketch",
      UIOptions: { canvasActions: { loadScene: false, saveToActiveFile: false } },
    }));
    // Excalidraw reports a change or two while it starts; only what comes after is the user's.
    setTimeout(() => { if (session) session.changes = 0; }, 800);
    showLibs();
    search();
    const failed = [...libs.values()].filter(l => l.failed).map(l => l.name);
    say(failed.length ? "Some icon libraries did not load: " + failed.join(", ") : "", failed.length ? "warn" : "");
  } catch (e) {
    say("Could not open the sketch: " + message(e) + ". Is the internet there?", "error");
  }
}
function shut() {
  if (root) { try { root.unmount(); } catch { /* gone */ } }
  root = null; api = null; session = null;
  if (dlg?.open) dlg.close();
}
function cancel() {
  if (!session) return shut();
  const b = q('[data-act="cancel"]');
  if (session.changes > 0 && !session.armed) {
    session.armed = window.setTimeout(() => { if (session) { session.armed = 0; b.textContent = "Cancel"; } }, 4000);
    b.textContent = "Drop the changes? Click again";
    return;
  }
  shut();
}

/** A file name beside the note's pictures that is not taken yet. */
async function freeName(notePath: string, title: string) {
  const dir = pictureFolder(notePath), base = slug(title) || "sketch";
  for (let n = 1; n < 50; n++) {
    const file = dir + base + (n > 1 ? "-" + n : "") + ".excalidraw";
    if (!FILE.test(file)) throw new Error("This note's path cannot hold a drawing (" + dir + ").");
    if (!(await host!.storage.files!.exists(file))) return file;
  }
  throw new Error("Too many drawings named " + base);
}
async function save() {
  if (!session || !api || !host) return;
  const s = session, note = host.current();
  if (!note || note.path !== s.note.path) return say("The note it belongs to is closed: copy what you need, then Cancel.", "error");
  const elements = api.getSceneElements();
  if (!elements.length) return say("Nothing drawn yet.", "warn");
  const L = await lib();
  const title = q<HTMLInputElement>(".sketch-name").value.trim();
  say("Saving…");
  try {
    const scene = JSON.parse(L.X.serializeAsJSON(elements, api.getAppState(), api.getFiles(), "local"));
    if (s.spec) scene.spec = s.spec;
    const file = s.file || await freeName(note.path, title);
    await host.storage.files!.write!(file, JSON.stringify(scene), "application/json");
    s.file = file;
    versions.set(file, (versions.get(file) || 0) + 1);
    // The fence: the title, the file, and what the drawing holds, for reading (regenerated on each save).
    let summary = {};
    try { summary = contents(elements); } catch (e) { console.warn("Sketch: could not sum up the drawing", e); }
    const body = JSON.stringify({ ...(title ? { title } : {}), file, ...(Object.keys(summary).length ? { contents: summary } : {}) }, null, 2);
    const fence = "```sketch\n" + body + "\n```";
    let placed = true;
    if (s.origin.insert) placed = host.insertBlock(fence);
    else if (s.origin.src!.trim() !== body) placed = host.replaceFence("sketch", s.origin.src!, body);
    redrawFile(file);
    shut();
    if (!placed) toast("The drawing is saved as " + file + ", but its sketch block was not found in the note. Copy the block and put it in the note.", { action: ["Copy the block", () => { navigator.clipboard?.writeText(fence).catch(() => {}); }] });
  } catch (e) {
    say("Not saved: " + message(e), "error");
  }
}

// The search: every word in the item's name or its library's.
const thumbs = new Map<string, string>();   // item id -> a blob URL of its SVG ("" when it would not draw)
let searchNo = 0;
async function search() {
  if (!dlg) return;
  const no = ++searchNo;
  const words = norm(q<HTMLInputElement>(".sketch-find").value).split(" ").filter(Boolean);
  const hits = allItems().filter(({ lib: l, item }) => {
    const hay = " " + norm(item.name) + " " + norm(l.name) + " " + l.id + " ";
    return words.every(w => hay.includes(w));
  });
  const out = q(".sketch-results");
  out.replaceChildren();
  const shown = hits.slice(0, 150);
  if (!hits.length) out.append(el("p", "sketch-hint", words.length ? "No icon matches." : "No icon libraries loaded."));
  const cells = shown.map(({ lib: l, item }) => {
    const b = el("button", "sketch-icon");
    b.type = "button";
    b.title = (item.name || "(no name)") + " · " + l.name;
    const pic = el("span", "sketch-thumb");
    b.append(pic, el("span", "sketch-icon-name", item.name || "(no name)"), el("span", "sketch-icon-lib", l.name));
    b.addEventListener("click", () => insertIcon(item));
    out.append(b);
    return { pic, item };
  });
  if (hits.length > shown.length) out.append(el("p", "sketch-hint", (hits.length - shown.length) + " more: type more of the name."));
  const L = await lib();
  for (const { pic, item } of cells) {
    if (no !== searchNo) return;
    if (!thumbs.has(item.id)) {
      try {
        const svg = await L.X.exportToSvg({ elements: item.elements.filter((e: El) => !e.isDeleted), files: null,
          appState: { exportBackground: false, viewBackgroundColor: "transparent", exportWithDarkMode: resolvedTheme() === "dark" }, exportPadding: 2, skipInliningFonts: true });
        thumbs.set(item.id, svgUrl(svg));
      } catch { thumbs.set(item.id, ""); }
    }
    if (thumbs.get(item.id)) { const img = el("img"); img.src = thumbs.get(item.id)!; img.alt = ""; pic.append(img); }
  }
}
function insertIcon(item: El) {
  if (!api) return;
  const st = api.getAppState(), zoom = st.zoom?.value || 1;
  const size = 90, cx = -st.scrollX + st.width / 2 / zoom, cy = -st.scrollY + st.height / 2 / zoom;
  const els = placeItem(item, cx - size / 2, cy - size / 2, size, newId());
  api.updateScene({ elements: [...api.getSceneElementsIncludingDeleted(), ...els] });
}
function showLibs() {
  q(".sketch-libs").textContent = "Loaded: " + [...libs.values()].map(l => l.name + " (" + (l.failed ? "failed" : l.items.length) + ")").join(" · ");
}
async function addLibrary(input: HTMLInputElement) {
  let url = input.value.trim();
  const add = /[#&?]addLibrary=([^&]+)/.exec(url);
  if (add) url = decodeURIComponent(add[1]);
  if (!/^https:\/\/[^\s]+$/i.test(url)) return say("A library link starts with https://", "warn");
  const mine = extraLibs();
  if ([...ICON_LIBRARIES, ...mine].some(l => l.url === url)) return say("That library is in already.", "warn");
  const def = { id: "lib" + (mine.length + 1) + "-" + Date.now().toString(36), name: decodeURIComponent(url.split("/").pop()!.replace(/\.excalidrawlib$/, "")).replace(/[-_]+/g, " "), url };
  say("Loading " + def.name + "…");
  await fetchLib(def);
  if (libs.get(def.id)!.failed) { libs.delete(def.id); return say("Could not load that library.", "error"); }
  host!.store.setJson("sketch-libs", [...mine, def]);
  api?.updateLibrary({ libraryItems: libs.get(def.id)!.items, merge: true });
  input.value = "";
  showLibs();
  search();
  say("Added " + def.name + " (" + libs.get(def.id)!.items.length + " items).", "ok");
}

export const sketch = {
  draw, edit, build, contents,
  attach: (ed: EditorApi) => { host = ed; },
  kinds: () => Object.keys(KINDS).sort(),
  aliases: () => ({ ...KIND_ALIASES }),
};
