// Notes kept in a GitHub repository, from the browser alone. The notes live in a working copy (any Backend, in the page
// IndexedDB); this module copies a repository into it, and commits its changes back as one commit, or pulls changes
// made elsewhere. It only ever adds commits: no force, no deleting a repository, no repository settings.
//
// Access is the GitHub App's: a user access token reaches only the repositories the user installed the app on, with
// the app's permissions (contents and metadata). This module never asks for more.
import { FILES } from "./config";
import type { Backend } from "./types";

export interface Repo { owner: string; name: string; branch: string; private?: boolean; full?: string }
/** What the working copy was last in step with: the commit, and each file's blob sha in it. */
export interface Base { commit: string | null; files: Record<string, string> }
export interface Status { added: string[]; changed: string[]; removed: string[] }
export interface PullResult { taken: string[]; conflicts: string[]; base: Base }

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;
type Token = string | (() => Promise<string>);

export class GitHubError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

/** The files of a repository that are notes, their pictures and drawings, and the library's own files. */
export function tracked(path: string): boolean {
  if (path.startsWith(FILES.drafts) || /\.from-github\.md$/i.test(path)) return false;   // drafts; a pull's copies to compare
  if (path === FILES.pins || path === FILES.instructions || path === FILES.order || path.endsWith("/" + FILES.order)) return true;
  if (/(^|\/)\./.test(path)) return false;   // other hidden files and folders: .github/, .gitignore
  return /\.md$/i.test(path) || /^pictures\//.test(path);
}

const utf8 = (s: string) => new TextEncoder().encode(s);
const bytesOf = (data: string | Uint8Array) => typeof data === "string" ? utf8(data) : data;
function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function fromBase64(b64: string): Uint8Array {
  const s = atob(b64.replace(/\s/g, "")), out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
const TEXT = /\.(md|json|excalidraw|svg|txt)$/i;

/** Git's id for a file's content: sha1 of "blob <size>\0" and the bytes. Lets the page see what changed without a copy. */
export async function blobSha(data: string | Uint8Array): Promise<string> {
  const body = bytesOf(data), head = utf8("blob " + body.length + "\0"), all = new Uint8Array(head.length + body.length);
  all.set(head); all.set(body, head.length);
  const sum = new Uint8Array(await crypto.subtle.digest("SHA-1", all));
  return [...sum].map(b => b.toString(16).padStart(2, "0")).join("");
}

// ---- The REST API, the few calls this needs ----
export function githubApi(token: Token, o: { fetch?: Fetch; base?: string } = {}) {
  const f: Fetch = o.fetch || ((u, i) => fetch(u, i)), base = o.base || "https://api.github.com";
  async function call<T>(method: string, path: string, body?: unknown, allow: number[] = []): Promise<T | null> {
    const t = typeof token === "function" ? await token() : token;
    const res = await f(base + path, {
      method,
      headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + t, "X-GitHub-Api-Version": "2022-11-28", ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    if (allow.includes(res.status)) return null;
    if (!res.ok) {
      let msg = res.statusText;
      try { msg = ((await res.json()) as { message?: string }).message || msg; } catch { /* no body */ }
      throw new GitHubError(res.status, msg);
    }
    return res.status === 204 ? null : (await res.json()) as T;
  }
  const r = (repo: Repo) => "/repos/" + encodeURIComponent(repo.owner) + "/" + encodeURIComponent(repo.name);
  return {
    call,
    user: () => call<{ login: string; name?: string }>("GET", "/user") as Promise<{ login: string; name?: string }>,
    /** Only the repositories the user gave the app: those of its installations. */
    async repos(): Promise<Repo[]> {
      const out: Repo[] = [];
      const inst = await call<{ installations: { id: number }[] }>("GET", "/user/installations?per_page=100");
      for (const i of inst!.installations) {
        for (let page = 1; page < 50; page++) {
          const res = await call<{ repositories: { name: string; owner: { login: string }; default_branch: string; private: boolean; full_name: string }[] }>("GET", "/user/installations/" + i.id + "/repositories?per_page=100&page=" + page);
          for (const x of res!.repositories) out.push({ owner: x.owner.login, name: x.name, branch: x.default_branch || "main", private: x.private, full: x.full_name });
          if (res!.repositories.length < 100) break;
        }
      }
      return out.sort((a, b) => a.full!.localeCompare(b.full!));
    },
    /** The branch's last commit, or null for an empty repository (it has no commits). */
    async head(repo: Repo): Promise<string | null> {
      const ref = await call<{ object: { sha: string } }>("GET", r(repo) + "/git/ref/heads/" + encodeURIComponent(repo.branch), undefined, [404, 409]);
      return ref ? ref.object.sha : null;
    },
    async tree(repo: Repo, commit: string): Promise<{ path: string; sha: string; size: number }[]> {
      const c = await call<{ tree: { sha: string } }>("GET", r(repo) + "/git/commits/" + commit);
      const t = await call<{ tree: { path: string; type: string; sha: string; size: number }[]; truncated: boolean }>("GET", r(repo) + "/git/trees/" + c!.tree.sha + "?recursive=1");
      if (t!.truncated) throw new GitHubError(413, "This repository has too many files to open here.");
      return t!.tree.filter(e => e.type === "blob");
    },
    async blob(repo: Repo, sha: string): Promise<Uint8Array> {
      const b = await call<{ content: string }>("GET", r(repo) + "/git/blobs/" + sha);
      return fromBase64(b!.content);
    },
    async createBlob(repo: Repo, data: string | Uint8Array): Promise<string> {
      return (await call<{ sha: string }>("POST", r(repo) + "/git/blobs", { content: toBase64(bytesOf(data)), encoding: "base64" }))!.sha;
    },
    async commitTree(repo: Repo, parent: string, entries: { path: string; sha: string | null }[], message: string): Promise<string> {
      const p = await call<{ tree: { sha: string } }>("GET", r(repo) + "/git/commits/" + parent);
      const tree = await call<{ sha: string }>("POST", r(repo) + "/git/trees", { base_tree: p!.tree.sha, tree: entries.map(e => ({ path: e.path, mode: "100644", type: "blob", sha: e.sha })) });
      return (await call<{ sha: string }>("POST", r(repo) + "/git/commits", { message, tree: tree!.sha, parents: [parent] }))!.sha;
    },
    /** Moves the branch to `sha` only if that adds to it (never force): false when the branch moved meanwhile. */
    async advance(repo: Repo, sha: string): Promise<boolean> {
      const res = await call("PATCH", r(repo) + "/git/refs/heads/" + encodeURIComponent(repo.branch), { sha, force: false }, [422]);
      return res !== null;
    },
    /** The first commit of an empty repository: the Git data API needs one to exist, the contents API makes it. */
    async firstFile(repo: Repo, path: string, data: string | Uint8Array, message: string): Promise<string> {
      const res = await call<{ commit: { sha: string } }>("PUT", r(repo) + "/contents/" + path.split("/").map(encodeURIComponent).join("/"), { message, content: toBase64(bytesOf(data)), branch: repo.branch });
      return res!.commit.sha;
    },
  };
}
export type GitHubApi = ReturnType<typeof githubApi>;

async function localShas(backend: Backend): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const f of await backend.files()) {
    if (!tracked(f.path)) continue;
    const data = await backend.read(f.path, "bytes");
    if (data) out[f.path] = await blobSha(data);
  }
  return out;
}

/** Copies the repository's notes into an empty working copy. */
export async function clone(api: GitHubApi, repo: Repo, backend: Backend): Promise<Base> {
  const commit = await api.head(repo);
  if (!commit) return { commit: null, files: {} };
  const files: Record<string, string> = {};
  for (const e of await api.tree(repo, commit)) {
    if (!tracked(e.path)) continue;
    const bytes = await api.blob(repo, e.sha);
    await backend.write(e.path, TEXT.test(e.path) ? new TextDecoder().decode(bytes) : bytes);
    files[e.path] = e.sha;
  }
  return { commit, files };
}

/** What changed in the working copy since `base`. */
export async function status(backend: Backend, base: Base): Promise<Status> {
  const now = await localShas(backend), s: Status = { added: [], changed: [], removed: [] };
  for (const [p, sha] of Object.entries(now)) if (!(p in base.files)) s.added.push(p); else if (base.files[p] !== sha) s.changed.push(p);
  for (const p of Object.keys(base.files)) if (!(p in now)) s.removed.push(p);
  for (const k of ["added", "changed", "removed"] as const) s[k].sort();
  return s;
}
export const changeCount = (s: Status) => s.added.length + s.changed.length + s.removed.length;

export class BehindError extends Error { constructor() { super("The repository has newer commits: pull them first."); } }

/** Every change (or only those in `only`) as one commit on the branch; the others stay waiting. Throws BehindError
 * when the branch has commits the working copy lacks. */
export async function commit(api: GitHubApi, repo: Repo, backend: Backend, base: Base, message: string, only?: string[]): Promise<{ base: Base; commit: string | null; status: Status }> {
  const all = await status(backend, base), keep = (p: string) => !only || only.includes(p);
  const s: Status = { added: all.added.filter(keep), changed: all.changed.filter(keep), removed: all.removed.filter(keep) };
  if (!changeCount(s)) return { base, commit: null, status: s };
  const head = await api.head(repo);
  if (head !== base.commit) throw new BehindError();
  const files = { ...base.files };
  let parent = head, todo = [...s.added, ...s.changed];
  if (!parent) {   // an empty repository: its first file makes its first commit
    const first = todo.shift()!, data = (await backend.read(first, "bytes"))!;
    parent = await api.firstFile(repo, first, data, message);
    files[first] = await blobSha(data);
    if (!todo.length && !s.removed.length) return { base: { commit: parent, files }, commit: parent, status: s };
  }
  const entries: { path: string; sha: string | null }[] = [];
  for (const p of todo) {
    const data = (await backend.read(p, "bytes"))!;
    const sha = await api.createBlob(repo, data);
    entries.push({ path: p, sha });
    files[p] = sha;
  }
  for (const p of s.removed) { entries.push({ path: p, sha: null }); delete files[p]; }
  const sha = await api.commitTree(repo, parent, entries, message);
  if (!(await api.advance(repo, sha))) throw new BehindError();
  return { base: { commit: sha, files }, commit: sha, status: s };
}

/** Changes undone: the working copy's files back as GitHub has them (a new file removed, an edited or removed one
 * as it was in the last commit seen). */
export async function discard(api: GitHubApi, repo: Repo, backend: Backend, base: Base, paths: string[]): Promise<void> {
  for (const p of paths) {
    const sha = base.files[p];
    if (!sha) { await backend.remove(p).catch(() => {}); continue; }
    const b = await api.blob(repo, sha);
    await backend.write(p, TEXT.test(p) ? new TextDecoder().decode(b) : b);
  }
}

/** Pictures added since the last commit that no note shows any more: a commit should leave them out. */
export async function unusedPictures(backend: Backend, s: Status): Promise<string[]> {
  const added = s.added.filter(p => p.startsWith("pictures/"));
  if (!added.length) return [];
  let text = "";
  for (const f of await backend.files()) if (/\.md$/i.test(f.path) && !f.path.startsWith(FILES.drafts)) text += (await backend.read(f.path, "text")) || "";
  return added.filter(p => !text.includes("/" + p) && !text.includes(encodeURI("/" + p)));
}

/** The branch's new commits into the working copy. A file changed on both sides keeps the local text; GitHub's is
 * put next to it as "<name>.from-github.md" (a note too, to compare), and the next commit writes the local one. */
export async function pull(api: GitHubApi, repo: Repo, backend: Backend, base: Base): Promise<PullResult> {
  const head = await api.head(repo);
  if (!head || head === base.commit) return { taken: [], conflicts: [], base };
  const remote: Record<string, string> = {};
  for (const e of await api.tree(repo, head)) if (tracked(e.path)) remote[e.path] = e.sha;
  const local = await localShas(backend), taken: string[] = [], conflicts: string[] = [];
  for (const p of new Set([...Object.keys(remote), ...Object.keys(base.files)])) {
    const was = base.files[p], theirs = remote[p], mine = local[p];
    if (theirs === was) continue;                     // not changed on GitHub
    if (mine === theirs) continue;                    // the same change on both sides
    if (mine === was) {                               // changed only on GitHub: take it
      if (theirs) { const b = await api.blob(repo, theirs); await backend.write(p, TEXT.test(p) ? new TextDecoder().decode(b) : b); }
      else await backend.remove(p);
      taken.push(p);
      continue;
    }
    if (theirs && /\.md$/i.test(p)) {                 // changed on both sides: keep both
      const b = await api.blob(repo, theirs);
      await backend.write(p.replace(/\.md$/i, ".from-github.md"), new TextDecoder().decode(b));
    }
    conflicts.push(p);
  }
  return { taken: taken.sort(), conflicts: conflicts.sort(), base: { commit: head, files: remote } };
}

/** A commit message from the changes: "Update notes: a.md, b.md" (and how many more). */
export function defaultMessage(s: Status): string {
  const names = [...s.added, ...s.changed, ...s.removed].filter(p => /\.md$/i.test(p)).map(p => p.split("/").pop()!);
  const all = names.length ? names : [...s.added, ...s.changed, ...s.removed].map(p => p.split("/").pop()!);
  return "Update notes: " + all.slice(0, 3).join(", ") + (all.length > 3 ? " and " + (all.length - 3) + " more" : "");
}
