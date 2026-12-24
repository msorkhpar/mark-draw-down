// Notes in from an export (.zip, .mdd.html) or loose .md files, through a storage adapter: nothing already there is
// replaced. Notes and pictures that exist are skipped and counted; drawings go through files.write; pins and manual
// orders are taken only when the folder has none.
import { FILES } from "./config";
import { isTaken } from "./errors";
import { isNote } from "./note-file";
import { asBytes, asText } from "./text";
import type { Backend, Storage } from "./types";

export interface ImportResult { notes: number; pictures: number; skipped: number }
const isOrder = (p: string) => p === FILES.order || p.endsWith("/" + FILES.order);

/** `backend`: the folder's own files, when the storage has them (a page's local notes), for the manual orders. */
export async function importFiles(storage: Storage, files: Record<string, string | Uint8Array>, backend?: Backend): Promise<ImportResult> {
  const r: ImportResult = { notes: 0, pictures: 0, skipped: 0 };
  for (const [p, data] of Object.entries(files)) {
    try {
      if (isNote(p)) {
        if (await storage.read(p)) { r.skipped++; continue; }
        await storage.write(p, asText(data), "0");
        r.notes++;
      } else if (p.startsWith("pictures/")) {
        const address = "/" + p, f = storage.files;
        if (!f) { r.skipped++; continue; }
        if (/\.excalidraw$/i.test(p)) {
          if (await f.exists(address)) { r.skipped++; continue; }
          await f.write(address, asText(data), "application/json");
        } else {
          try { await f.upload(address, new Blob([asBytes(data) as BlobPart])); } catch (e) { if (isTaken(e)) { r.skipped++; continue; } throw e; }
        }
        r.pictures++;
      } else if (p === FILES.pins && storage.pins) {
        const now = await storage.pins.read();
        const pins = JSON.parse(asText(data)).pins;
        if (!now.pins.length && Array.isArray(pins)) await storage.pins.write(pins.map(String), now.version);
      } else if (isOrder(p) && backend) {
        if (!(await backend.files()).some(f => f.path === p)) await backend.create(p, asText(data));
      }
    } catch { r.skipped++; }
  }
  await storage.refresh?.();
  return r;
}
export const importReport = (r: ImportResult) =>
  "Imported " + r.notes + (r.notes === 1 ? " note, " : " notes, ") + r.pictures + (r.pictures === 1 ? " picture" : " pictures") + (r.skipped ? "; " + r.skipped + " skipped (already here, or not valid)." : ".");
