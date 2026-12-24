# MarkDrawDown protocols

The HTTP protocol between the MarkDrawDown page and a server, the assistant stream, and drafts in the notes
folder. MarkDrawDown's Node server implements all of it. A host may implement it on its own server, in any language. In the browser, the same operations
are a storage adapter (see "Storage adapters").

Paths are note paths as in FORMAT.md, URL-encoded segment by segment. Every request from the page sends
`X-MDD: 1`, and the server refuses requests without it (`403`), so another site can't use the server
from a visitor's browser (a cross-site request can't set that header without a preflight).

## Notes

| Request | Answer |
|---|---|
| `GET /notes/` | `200` JSON: `{ notes: [Note], groups: [Group], tags: [Tag] }`, plus `readOnly: true` when the server takes no changes |
| `GET /notes/?q=&group=&tag=&sort=&limit=` | the same, filtered. With `q`, each note also has `score` and `snippets` |
| `GET /notes/<path>` | `200` the file (`text/markdown`), `X-Note-Version: <v>`. `404` if there is none |
| `PUT /notes/<path>` with `X-Note-Version: <v>` | `204`, `X-Note-Version: <new>`. `409` with the current text and version when `<v>` is stale |
| `DELETE /notes/<path>` with `X-Note-Version: <v>` | `204`. `409` as above. Empty folders left behind are removed |
| `POST /notes/move` `{ from, to, version }` | `204`. `from`/`to` are a note path or a group path ending in `/`. Its pictures and drafts move with it. `409` when `to` exists or the version is stale |

- **Version:** an opaque string. MarkDrawDown uses the file's mtime in milliseconds. `0` means "this note should
  not exist yet": a `PUT` with `0` on an existing note gets `409`. The check and the write happen as one step.
- **Note:** `{ path, title, tags, url, version, updated (ISO), size, has: ["sketch", "mermaid", "math",
  "slides", "code:java", ...] }`.
- **Group:** `{ path, name, count }` for every folder (`count` includes subfolders). **Tag:** `{ tag, count }`.
- **Query** (`q`, the same syntax as `search_notes` in the MCP server): words are matched by prefix, with
  typo tolerance for words of 4 letters or more. `"exact phrase"`, `-word`, and filters `group:java/`,
  `tag:x`, `has:sketch`, `has:mermaid`, `has:math`, `lang:java`, `updated:<7d` (also `>`, and `d`, `w`, `m`).
  Fields, from the highest weight to the lowest: title, tags, headings, text, code. Diagram, chart and sketch
  labels count as text.
- **Sort:** `relevance` (the default with `q`), `updated` (the default without it), `title`, or `manual` (the
  group's `.mdd-order.json`, a JSON list of file names, and then the rest by title).
- **Snippets:** `[{ field, text, ranges: [[start, end]], line }]`. `line` is where the match is in the file,
  so the editor can open the note there.
- **Pins:** `PUT /notes/.pins` with `{ pins: [path] }` and the version, read with `GET /notes/.pins`. The list
  is stored in `.mdd/pins.json`.

## Pictures and drawings

| Request | Answer |
|---|---|
| `GET /pictures/<note path>/<name>.<ext>` | the file |
| `PUT /pictures/<note path>/<name>.<png\|jpg\|gif\|webp>` | `204`. A new picture: its bytes must be the kind its extension says, at most 8 MB. `409` when the name is taken: a picture a note shows is never replaced, so the page tries `<name>-2` and so on. No SVG (opened on its own, it could run script) |
| `PUT /pictures/<note path>/<name>.excalidraw` | `204`. A drawing (Excalidraw's JSON, `type: "excalidraw"`), replaced on each save |

## Export

`GET /export` downloads notes; it needs no page header (a plain link downloads it) and works on read-only servers.

| Query | |
|---|---|
| `format=html` (default) | one `.mdd.html` file: the notes as Markdown and their pictures inside, opened by any browser |
| `format=zip` | the files themselves, with their paths, in a `.zip` (for a backup, or to move notes) |
| `path=<note.md>` | that note and `pictures/<note path>/…` (`404` when there is no such note) |
| `group=<group>/` | the group and its subgroups, their pictures, and their `.mdd-order.json` files |

Without `path` or `group`, every note. Each export also holds `.mdd/pins.json`, never drafts. The answer has
`Content-Disposition: attachment` with a file name from the note, the group or the folder (`systems-2026-12-24.zip`).
The page's Import takes the same `.zip` and `.mdd.html` files back, and `.md` files: notes and pictures already
there are skipped, never replaced; pins and group orders are taken only when the folder has none.

## Drafts

An assistant connected through the MCP server never writes a note. It proposes a draft instead:

- **File:** `.mdd/drafts/<note path without .md>/<id>.md`, where `<id>` is `<UTC time as
  YYYYMMDDTHHMMSSZ>-<4 random hex digits>`. The file is the whole proposed note, preceded by a header:
  `<!-- draft: by=<who> | base=<version or 0> | request=<one line, at most 200 characters> -->`.
- `GET /notes/<path>?drafts` answers `[{ id, by, base, request, created }]`. `GET /drafts/<path>/<id>` returns
  the draft. `DELETE /drafts/<path>/<id>` drops it.
- **In the editor:** a note with drafts shows "A draft is waiting (by …)". Opening one shows it beside the note
  (as a rendered view, or as a diff of the source). "Use as the note" puts it in the editor, where Ctrl+Z undoes
  it, and the usual save writes it. Then the draft file is deleted. "Drop" deletes it. When `base` is older than
  the note, the editor says so before you use it.
- A draft for a note that doesn't exist yet (`base=0`) shows in the note list as a new note with a draft.
- Drafts are kept until they're used or dropped. Moving or deleting a note moves or deletes its drafts.

## Assistant (optional)

The page shows the chat panel only when the host gives it an assistant. Over HTTP, that is these endpoints:

| Request | Answer |
|---|---|
| `GET /ask` | `{ available: bool }`. When it's false, or the endpoint is missing, there's no chat |
| `POST /ask` | JSON lines (`application/x-ndjson`), streamed. Body below |
| `GET /ask/<job>` | the same job's lines again from the first (after a reload, or a phone that slept) |

Body: `{ path, title, url, note (the editor's text), selection, message, session, images: [{ type, data
(base64) }], action }`. `action` is one of the actions the host's preset lists (e.g. `summarize`). It is empty
for a free message.

Lines, in order:
- `{ "type": "job", "id" }` first
- `{ "type": "status", "text" }`: what the assistant is doing
- `{ "type": "turn" }`: a new message starts, and text streamed before it was not the answer
- `{ "type": "delta", "text" }`: the answer as it is written
- `{ "type": "done", "text", "session" }` or `{ "type": "error", "error", "session" }` last

The answer is a draft of the whole note body, shown rendered (after removing dangerous HTML, as in FORMAT.md).
"Use as the note" and "Insert at cursor" put it in the editor. `session` continues the conversation with the
next message.

In JavaScript, an assistant is `{ available(): Promise<bool>, ask(body, { signal }): AsyncIterable<line>,
resume(job): AsyncIterable<line>, actions: [{ id, label, prompt? }] }`. `httpAssistant(base)` makes one from the
endpoints above.

## Storage adapters (JavaScript)

```js
{
  list(query) -> { notes, groups, tags },
  read(path) -> { text, version } | null,
  write(path, text, version) -> { version },     // throws Conflict { text, version }
  remove(path, version),
  move(from, to, version),
  drafts(path) -> [Draft], readDraft(path, id) -> text, dropDraft(path, id),
  picture: { url(path), write(path, blob) },
  pins: { read(), write(pins, version) },
  watch(onChange) -> unsubscribe,                // a note or group changed elsewhere
}
```

The adapters are `httpStorage(base)` (the protocol above), `folderStorage(handle)` (a local folder through the
File System Access API, Chrome and Edge), `browserStorage(name)` (IndexedDB) and `bundleStorage(element)` (the
notes inside an `.mdd.html` export). The last three run the search index in the page.

## Smaller servers

A server can implement less. `httpStorage(base, options)` takes other header names:
`{ pageHeader: ["X-My-App", "1"], versionHeader: "X-My-Version" }`, and it accepts a plain array from
`GET /notes/` (no groups, tags or search: the host's own page does the grouping). A host that implements
only `GET`, `PUT` and `DELETE` gets no move, search, pins or drafts, and the page hides those controls.
