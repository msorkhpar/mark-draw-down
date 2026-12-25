// MarkDrawDown.app(element): where the notes are, then the library. One page for every way MarkDrawDown runs:
//   server    the page came from `markdrawdown serve`: notes over HTTP, live changes, drafts, the assistant if set up
//   local     a static copy (a website): notes in a folder the user picks, or in this browser (IndexedDB)
//   bundle    an exported .mdd.html: the notes inside the file, read first, editable, downloaded again
// element.dataset.mode: "auto" (server if there is one, else local) or "bundle".
import { PAGE_HEADER, REPO_URL } from "../../core/config";
import { readBundle } from "../../core/export";
import { esc } from "../../core/text";
import { DEMO_HTML, showDemo } from "./demo";
import { memoryBackend } from "../../core/memory-backend";
import { notesStore } from "../../core/notes-store";
import type { Backend, Storage } from "../../core/types";
import { browserBackend, folderBackend, openDb } from "../backends";
import { finishSignIn, githubConfig, lastRepo, openRepo, pickRepo, signIn, signedIn, type GitHubConfig, type GitHubSync } from "../github";
import { pageHeaders } from "../dom";
import { configure } from "../render";
import { httpStorage } from "../storage-http";
import { initTheme, themeSwitch } from "../theme";
import { library } from "./library";

export const LOGO = '<svg class="mdd-logo" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="ikg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c9cff"/><stop offset="1" stop-color="#c47cff"/></linearGradient></defs><path d="M16 3c4.5 6 9 10.6 9 16a9 9 0 0 1-18 0c0-5.4 4.5-10 9-16z" fill="url(#ikg)"/><path d="M10.5 17.5h11M9.8 21h12.4M11.5 24.5h9" stroke="#0f1226" stroke-width="1.6" stroke-linecap="round" opacity=".75"/><path d="M13 15.5v10M16 14v12M19 15.5v10" stroke="#0f1226" stroke-width="1.1" stroke-linecap="round" opacity=".35"/></svg>';

export type AppStorage = Storage & {
  kind: "server" | "folder" | "browser" | "bundle" | "github"; label?: string; readOnlyFile?: boolean;
  /** Notes in a GitHub repository: commit and pull. */
  sync?: GitHubSync;
  exportUrl?: (o: { note?: string; group?: string; format: "html" | "zip"; title?: string }) => string; snapshot?: () => Promise<Record<string, string | Uint8Array>>;
};

async function findServer() {
  try {
    const res = await fetch(new URL("notes/", location.href), { headers: pageHeaders(PAGE_HEADER), cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    return data && Array.isArray(data.notes) ? data : null;
  } catch { return null; }
}
function serverStorage(): AppStorage {
  const base = new URL(".", location.href).pathname;
  const s = httpStorage(base + "notes/", { draftsBase: base + "drafts/", picturesBase: base + "pictures/", events: base + "events" });
  configure({ resolve: src => s.files!.url!(src) });
  return Object.assign(s, {
    kind: "server" as const,
    exportUrl: (o: { note?: string; group?: string; format: string; title?: string }) => base + "export?" +
      new URLSearchParams(Object.entries({ format: o.format, path: o.note, group: o.group, title: o.title }).filter(([, v]) => v) as [string, string][]),
  });
}
async function local(backend: Backend, kind: AppStorage["kind"], label: string): Promise<AppStorage> {
  const s = await notesStore(backend).ready();
  configure({ resolve: src => s.files.url!(src) });
  return Object.assign(s, { kind, label, snapshot: async () => (await backend.snapshot?.()) || {} });
}
// A folder the user picked last time: its handle is kept in IndexedDB (handles can be), its permission asked again.
type Handle = FileSystemDirectoryHandle & { requestPermission(o: { mode: string }): Promise<string> };
const handles = {
  async get(): Promise<Handle | null> {
    try {
      const db = await openDb("markdrawdown:handles", ["h"]);
      return await new Promise(r => { const q = db.transaction("h").objectStore("h").get("folder"); q.onsuccess = () => r(q.result || null); q.onerror = () => r(null); });
    } catch { return null; }
  },
  async set(h: FileSystemDirectoryHandle) { try { (await openDb("markdrawdown:handles", ["h"])).transaction("h", "readwrite").objectStore("h").put(h, "folder"); } catch { /* not kept */ } },
};

export async function app(root: HTMLElement, options: Record<string, unknown> = {}) {
  initTheme();
  root.classList.add("mdd-root");
  document.body.classList.add("markdrawdown-page");
  const mode = root.dataset.mode || "auto";
  // Back from installing the GitHub App: GitHub adds ?installation_id=…&setup_action=…, which mean nothing here.
  if (/[?&]setup_action=/.test(location.search)) history.replaceState(null, "", location.pathname + location.hash);
  let storage: AppStorage | undefined;
  if (mode === "bundle") {
    const { title, files } = readBundle(document);
    storage = await local(memoryBackend(files), "bundle", root.dataset.title || title || "Notes");
    storage.readOnlyFile = root.dataset.readOnly === "1";
  } else if (await findServer()) {
    storage = serverStorage();
  } else {
    const gh = githubConfig(root);
    let problem = "";
    if (gh) {
      try { if (await finishSignIn(gh)) storage = await fromGitHub(root, gh); }
      catch (e) { problem = (e as Error).message; }
    }
    storage ??= await chooseLocal(root, gh, problem);
  }
  return library(root, storage, options);
}

/** A repository the user picks (signed in already), opened as the notes. Back: the start page again. */
async function fromGitHub(root: HTMLElement, gh: GitHubConfig, repo?: ReturnType<typeof lastRepo>): Promise<AppStorage> {
  const chosen = repo || await pickRepo(root, gh);
  if (!chosen) return chooseLocal(root, gh, "");
  root.innerHTML = '<div class="mdd-start"><div class="mdd-start-card"><p>Opening ' + esc(chosen.owner + "/" + chosen.name) + "…</p></div></div>";
  const { backend, sync } = await openRepo(gh, chosen);
  const s = await local(backend, "github", chosen.owner + "/" + chosen.name);
  return Object.assign(s, { sync });
}

/** The start page of a static copy: where to keep the notes. */
function chooseLocal(root: HTMLElement, gh: GitHubConfig | null = null, problem = ""): Promise<AppStorage> {
  return new Promise(resolve => {
    const picker = (window as unknown as { showDirectoryPicker?: (o: object) => Promise<Handle> }).showDirectoryPicker;
    const canFolder = typeof picker === "function";
    root.innerHTML = `
      <div class="mdd-start">
        <div class="mdd-start-card">
          <div class="mdd-start-brand">${LOGO}<h1>MarkDrawDown</h1><span class="mdd-grow"></span></div>
          <p class="mdd-tagline">Markdown notes that weave text, code, math, diagrams, charts, slideshows and sketches.
            This copy runs entirely in your browser: nothing is sent anywhere unless you connect GitHub.</p>
          <div class="mdd-start-choices">
            <button type="button" class="mdd-choice" data-c="reopen" hidden><b>📂 Reopen <span data-name></span></b><span>The folder you used last time.</span></button>
            <button type="button" class="mdd-choice" data-c="folder" ${canFolder ? "" : "disabled"}><b>📁 Open a folder</b><span>${canFolder ? "Your notes stay in it as Markdown files, next to your other tools." : "Needs Chrome or Edge."}</span></button>
            <button type="button" class="mdd-choice" data-c="browser"><b>🗂 Keep notes in this browser</b><span>Stored on this device (IndexedDB). Export them any time.</span></button>
            <button type="button" class="mdd-choice" data-c="github" hidden><b>🐙 A GitHub repository</b><span>Commit your notes to a repository you pick. Only the ones you choose, never deleted.</span></button>
            <button type="button" class="mdd-choice" data-c="github-last" hidden><b>🐙 Reopen <span data-repo></span></b><span>The repository you used last time.</span></button>
            <button type="button" class="mdd-choice" data-c="sample" hidden><b>✨ Try the sample notes</b><span>A few notes that show what a note can hold.</span></button>
          </div>
          <p class="mdd-start-err" data-problem hidden></p>
          <p class="mdd-start-foot">Open an exported <code>.mdd.html</code> file by double-clicking it. <a href="${REPO_URL}" target="_blank" rel="noopener">About MarkDrawDown</a></p>
        </div>
        ${DEMO_HTML}
      </div>`;
    showDemo(root);
    root.querySelector(".mdd-start-brand")!.append(themeSwitch());
    const pick = (c: string) => root.querySelector<HTMLButtonElement>('[data-c="' + c + '"]')!;
    let last: Handle | null = null;
    // Comes after a moment: the start screen may be gone by then (a choice was already made).
    handles.get().then(h => {
      const b = h ? root.querySelector<HTMLButtonElement>('[data-c="reopen"]') : null;
      if (!h || !b) return;
      last = h; b.hidden = false; b.querySelector("[data-name]")!.textContent = h.name;
    });
    fetch(new URL("samples.mdd.html", location.href), { method: "HEAD" }).then(r => { if (r.ok) pick("sample").hidden = false; }, () => {});
    pick("reopen").addEventListener("click", async () => {
      if (!last || (await last.requestPermission({ mode: "readwrite" })) !== "granted") return;
      resolve(await local(folderBackend(last), "folder", last.name));
    });
    pick("folder").addEventListener("click", async () => {
      let h: Handle;
      try { h = await picker!({ id: "markdrawdown-notes", mode: "readwrite" }); } catch { return; }
      await handles.set(h);
      resolve(await local(folderBackend(h), "folder", h.name));
    });
    if (problem) { const p = root.querySelector<HTMLElement>("[data-problem]")!; p.textContent = problem; p.hidden = false; }
    if (gh) {
      pick("github").hidden = false;
      pick("github").addEventListener("click", async () => { if (!signedIn()) return signIn(gh); try { resolve(await fromGitHub(root, gh)); } catch (e) { resolve(chooseLocal(root, gh, (e as Error).message)); } });
      const last = lastRepo();
      if (last && signedIn()) {
        pick("github-last").hidden = false;
        pick("github-last").querySelector("[data-repo]")!.textContent = last.owner + "/" + last.name;
        pick("github-last").addEventListener("click", async () => { try { resolve(await fromGitHub(root, gh, last)); } catch (e) { resolve(chooseLocal(root, gh, (e as Error).message)); } });
      }
    }
    pick("browser").addEventListener("click", async () => resolve(await local(browserBackend("notes"), "browser", "This browser")));
    pick("sample").addEventListener("click", async () => {
      const b = browserBackend("samples");
      if (!(await b.files()).length) {
        const html = await (await fetch(new URL("samples.mdd.html", location.href))).text();
        for (const [p, data] of Object.entries(readBundle(html).files)) await b.write(p, data);
      }
      resolve(await local(b, "browser", "Sample notes"));
    });
  });
}
