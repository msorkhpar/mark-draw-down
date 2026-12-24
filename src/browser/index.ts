// window.MarkDrawDown: everything a host page uses, from one classic script (dist/markdrawdown.js). The libraries it draws with
// (marked, Prism, KaTeX, Mermaid, CodeMirror) are loaded by the page before it.
import { VERSION } from "../core/config";
import { Conflict, Refused } from "../core/errors";
import { bundleWanted, exportBundle, readBundle } from "../core/export";
import { memoryBackend } from "../core/memory-backend";
import * as noteFile from "../core/note-file";
import { notesStore } from "../core/notes-store";
import { analyse, parseQuery, searchIndex } from "../core/search";
import { esc } from "../core/text";
import { app } from "./app/start";
import { browserBackend, folderBackend } from "./backends";
import { chat } from "./chat";
import { el, label, store } from "./dom";
import { createEditor } from "./editor";
import { pictures } from "./pictures";
import { configure, md_, redraw } from "./render";
import { sketch } from "./sketch/sketch";
import { snippets } from "./snippets";
import { httpAssistant, httpStorage } from "./storage-http";
import { onTheme, setTheme, theme } from "./theme";

const api = {
  version: VERSION, el, esc, store, label, noteFile,
  md: md_, snippets, httpStorage, httpAssistant, Conflict, Refused,
  createEditor, pictures, chat, sketch,
  searchIndex, analyse, parseQuery: (q?: string) => parseQuery(q),
  notesStore, memoryBackend, browserBackend, folderBackend,
  exportBundle, readBundle, bundleWanted,
  app, setTheme, theme,
};
const root = globalThis as unknown as { MarkDrawDown?: object };
root.MarkDrawDown = Object.assign(root.MarkDrawDown || {}, api);

// Diagrams in the theme's colours: Mermaid's own "default" theme on light pages, "dark" on dark ones.
if (typeof document !== "undefined") {
  let first = true;
  onTheme(t => {
    configure({ mermaidTheme: t === "light" ? "default" : "dark" });
    if (!first) redraw();
    first = false;
  });
}
