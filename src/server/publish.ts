// Notes out of the folder: `markdrawdown export` (one .mdd.html file, or the files in a .zip) and `markdrawdown site` (a read-only website: the
// same page plus MarkDrawDown's built files, for GitHub Pages or any static host).
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { cdnUrl, VERSION } from "../core/config";
import { type ExportScope, exportBundle, exportName, inScope } from "../core/export";
import { isTextFile } from "../core/note-file";
import { setCodec, zipFiles } from "../core/zip";
import { fsBackend } from "./fs-backend";
import { DIST } from "./root";

// Zips deflate with zlib here (a zip's entries are checked against the store's limits before they unpack).
setCodec({ deflate: async d => zlib.deflateRawSync(d), inflate: async d => zlib.inflateRawSync(d) });

export interface PublishOptions extends ExportScope { notes: string; out?: string; title?: string; assets?: string; zip?: boolean }

/** Every file an export of `scope` holds, from a notes folder. */
export async function collect(notes: string, scope: ExportScope = {}) {
  const b = fsBackend(notes), files: Record<string, string | Uint8Array> = {};
  for (const f of await b.files()) {
    if (inScope(f.path, scope)) files[f.path] = (await b.read(f.path, isTextFile(f.path) ? "text" : "bytes"))!;
  }
  return files;
}
const count = (files: Record<string, unknown>) => Object.keys(files).filter(p => p.endsWith(".md")).length;
const titleOf = (o: PublishOptions) => o.title || path.basename(path.resolve(o.notes));

export async function exportHtml(o: PublishOptions) {
  const files = await collect(o.notes, o);
  return { html: exportBundle({ files, title: titleOf(o), assets: o.assets || cdnUrl(), version: VERSION }), count: count(files) };
}
export async function exportZip(o: PublishOptions) {
  const files = await collect(o.notes, o);
  return { zip: await zipFiles(files), count: count(files) };
}
/** An export as a download: its bytes, type and file name. */
export async function exportDownload(o: PublishOptions) {
  const name = exportName(o.zip ? "zip" : "html", { ...o, title: titleOf(o) });
  if (o.zip) return { name, type: "application/zip", body: (await exportZip(o)).zip };
  return { name, type: "text/html; charset=utf-8", body: (await exportHtml(o)).html };
}

export async function exportFile(o: PublishOptions & { out: string }) {
  const zip = o.zip || /\.zip$/i.test(o.out);
  const { body, n } = zip ? await exportZip(o).then(r => ({ body: r.zip, n: r.count })) : await exportHtml(o).then(r => ({ body: r.html, n: r.count }));
  fs.mkdirSync(path.dirname(o.out), { recursive: true });
  fs.writeFileSync(o.out, body);
  return "Wrote " + n + " notes to " + o.out;
}

/** index.html (the notes, read-only) and markdrawdown/ (the app's files): the site needs no CDN but for sketches. */
export async function site(o: PublishOptions & { out: string }) {
  if (!fs.existsSync(path.join(DIST, "markdrawdown.js"))) throw new Error("Build first: npm ci && npm run build");
  fs.mkdirSync(o.out, { recursive: true });
  // The page's files only, not the server's (dist/node).
  fs.cpSync(DIST, path.join(o.out, "markdrawdown"), { recursive: true, filter: src => !src.startsWith(path.join(DIST, "node")) });
  const files = await collect(o.notes, o);
  fs.writeFileSync(path.join(o.out, "index.html"), exportBundle({ files, title: titleOf(o), assets: "markdrawdown/", version: VERSION, readOnly: true }));
  fs.writeFileSync(path.join(o.out, ".nojekyll"), "");
  return "Wrote a site of " + count(files) + " notes to " + o.out;
}
