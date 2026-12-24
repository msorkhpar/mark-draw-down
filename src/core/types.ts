// The public shapes (PROTOCOL.md): notes, lists, drafts, storage adapters, backends, the assistant.

export interface Snippet { field: "headings" | "text" | "code"; text: string; ranges: [number, number][]; line: number }

export interface Note {
  path: string; title: string; tags: string[]; url: string; has: string[];
  version: string; updated: string; size: number;
  pinned?: boolean; score?: number; snippets?: Snippet[];
}
export interface Group { path: string; name: string; count: number }
export interface Tag { tag: string; count: number }
export interface ListResult { notes: Note[]; total?: number; groups: Group[] | null; tags: Tag[] | null; readOnly?: boolean }
export interface ListQuery {
  q?: string; group?: string; tag?: string | string[]; sort?: string; limit?: number | string;
  /** group path -> file names, for sort "manual" */
  order?: Record<string, string[]>;
  pins?: string[];
}
export interface NoteText { text: string; version: string }
export interface Draft { id: string; by: string; base: string; request: string; created: string }
export interface DraftRef { path: string; id: string }
export interface Change { changed?: string[]; drafts?: string[]; pins?: boolean }
export interface Pins { pins: string[]; version: string }

/** Pictures and drawings, by address (/pictures/<note path>/<name>.<ext>). */
export interface StorageFiles {
  served: boolean;
  read(address: string): Promise<string | null>;
  exists(address: string): Promise<boolean>;
  upload(address: string, blob: Blob | Uint8Array): Promise<void>;
  write(address: string, body: string | Blob | Uint8Array, type?: string): Promise<void>;
  bytes?(address: string): Promise<Uint8Array | null>;
  type?(address: string): string;
  url?(address: string): string;
  prefetch?(text: string): Promise<void>;
}

/** A storage adapter: what the editor and the app need of the notes. */
export interface Storage {
  list(query?: ListQuery): Promise<ListResult>;
  read(path: string): Promise<NoteText | null>;
  write(path: string, text: string, version: string): Promise<{ version: string }>;
  writeLater?(path: string, text: string, version: string): Promise<{ version: string }>;
  remove(path: string, version: string): Promise<void>;
  move?(from: string, to: string, version?: string | null): Promise<void>;
  pins?: { read(): Promise<Pins>; write(pins: string[], version: string): Promise<{ version: string }> };
  drafts?(path: string): Promise<Draft[]>;
  allDrafts?(): Promise<DraftRef[]>;
  readDraft?(path: string, id: string): Promise<string | null>;
  dropDraft?(path: string, id: string): Promise<void>;
  watch?(fn: (change: Change) => void): () => void;
  refresh?(): Promise<unknown>;
  files?: StorageFiles;
  readOnly?: boolean;
}

export interface FileEntry { path: string; mtime: number; size: number }
export type ReadFn = {
  (path: string, as: "bytes"): Promise<Uint8Array | null>;
  (path: string, as?: "text"): Promise<string | null>;
  (path: string, as?: "text" | "bytes"): Promise<string | Uint8Array | null>;
};
/** What notesStore needs of a place that keeps files. Paths are relative, with "/". */
export interface Backend {
  files(): Promise<FileEntry[]>;
  read: ReadFn;
  /** Makes the folders; the mtime grows with each write. */
  write(path: string, data: string | Uint8Array): Promise<{ mtime: number; size: number }>;
  /** Throws { taken: true } when the file exists, as one step. */
  create(path: string, data: string | Uint8Array): Promise<{ mtime: number; size: number }>;
  remove(path: string): Promise<void>;
  /** Throws { taken: true } when `to` exists. */
  rename(from: string, to: string): Promise<void>;
  prune?(folder: string): Promise<void>;
  watch?(fn: () => void): () => void;
  snapshot?(): Record<string, string | Uint8Array> | Promise<Record<string, string | Uint8Array>>;
  readOnly?: boolean;
  root?: string;
  name?: string;
}

export type AssistantEvent =
  | { type: "job"; id: string }
  | { type: "status"; text: string }
  | { type: "turn" }
  | { type: "delta"; text: string }
  | { type: "done"; text: string; session: string }
  | { type: "error"; error: string; session?: string };
export interface AssistantRequest {
  path?: string; title?: string; url?: string; note?: string; selection?: string; message?: string; session?: string;
  images?: { type: string; data: string }[]; action?: string;
}
export interface Assistant {
  available(): Promise<{ available: boolean; [key: string]: unknown }>;
  ask(body: AssistantRequest): AsyncIterable<AssistantEvent>;
  resume(job: string): AsyncIterable<AssistantEvent>;
}
