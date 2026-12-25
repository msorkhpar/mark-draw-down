<div align="center">

<img src="app/favicon.svg" width="88" alt="">

# MarkDrawDown

**Markdown, with drawing in it: notes that hold code, math, diagrams, charts, slideshows and sketches, all written as text.**

Run it as an app over a folder of notes, deploy it to GitHub Pages with no server at all,
or embed the editor in your own product.

[![CI](https://github.com/msorkhpar/mark-draw-down/actions/workflows/ci.yml/badge.svg)](https://github.com/msorkhpar/mark-draw-down/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-7c9cff.svg)](LICENSE)
[![Docker](https://img.shields.io/badge/docker-ghcr.io%2Fmsorkhpar%2Fmark-draw-down-c47cff.svg)](https://github.com/msorkhpar/mark-draw-down/pkgs/container/mark-draw-down)

[**Try it in your browser**](https://mdd.sorkhpar.dev/) ·
[Sample notes](https://mdd.sorkhpar.dev/samples/) ·
[Quick start](#quick-start) ·
[Embed it](#embed-the-editor-in-your-app) ·
[AI assistants](#ai-assistants)

<img src="docs/media/demo.gif" alt="Writing a note side by side: a sketch with service icons, a sequence diagram, a formula and a table appear in the preview as they are typed; then the assistant drafts an addition" width="900">

</div>

<table>
<tr>
<td width="50%"><img src="docs/media/sketch.png" alt="The editor with a sketch fence on the left and the drawn sketch, with Redis and PostgreSQL icons, on the right"><br><sub><b>Sketches</b>: describe the parts, get a drawing with real icons</sub></td>
<td width="50%"><img src="docs/media/diagrams.png" alt="The editor with formulas and a sankey diagram in the preview"><br><sub><b>Math and diagrams</b>: KaTeX and 32 Mermaid types, live</sub></td>
</tr>
<tr>
<td><img src="docs/media/assistant.png" alt="The Ask panel beside the editor, holding a drafted note"><br><sub><b>Assistant</b>: drafts you accept or drop</sub></td>
<td><img src="docs/media/search.png" alt="Search results with highlighted snippets"><br><sub><b>Search</b>: typo-tolerant, inside diagrams and sketches too</sub></td>
</tr>
<tr>
<td><img src="docs/media/library-light.png" alt="The library in the light theme"><br><sub><b>Light, dark or auto</b></sub></td>
<td><img src="docs/media/export.png" alt="An exported notes file opened from disk, showing a slideshow"><br><sub><b>Export</b>: one file that opens anywhere, or a zip of the folder</sub></td>
</tr>
</table>

## Why MarkDrawDown

Most note apps make you choose: plain Markdown files you own, or rich content locked in a database. MarkDrawDown keeps
every note a plain `.md` file, and still renders code, math, 32 kinds of diagrams and charts, step-by-step
slideshows and architecture sketches with real service icons, all from text inside the note. Your notes stay
greppable, diffable and versionable in git, and other tools (your IDE, scripts, an AI assistant) can work on the
same folder at the same time.

## Features

**Writing**
- Side-by-side editor with live preview, toolbar and a visual palette for formulas, diagrams and tables
- **Code** with syntax colours for Python, Java, Kotlin, TypeScript, JavaScript, SQL, shell, JSON and YAML
- **Math** with KaTeX: `$inline$`, `$$display$$`, and a palette of formulas picked by how they look
- **Diagrams and charts** with Mermaid 12: flowcharts, sequence, state, class and ER diagrams, gantt, timeline,
  mindmap, kanban, pie, XY and quadrant charts, sankey, radar, treemap, fishbone, swimlanes and more
- **Sketches**: describe components and connections in JSON and get a laid-out Excalidraw drawing with AWS,
  Kubernetes, Kafka and database icons; open it in Excalidraw to edit by hand
- **Pictures and slideshows**: paste, drop or pick pictures; build a step-by-step slideshow with captions
- Autosave, drafts kept in the browser until saved, and conflict handling when a file changed elsewhere
- Titles and tags edited from the reader; new tags made by typing them; rename or remove a tag across every note
- Dark and light themes, or follow the system

**Organizing**
- **Groups are folders** (nested up to 4 levels), **tags** cut across them, pins keep notes on top
- **Full-text search** with typo tolerance and highlighted snippets, including the labels inside diagrams and
  sketches, plus filters: `tag:`, `group:`, `has:mermaid`, `lang:java`, `updated:<7d`
- Links between notes are ordinary Markdown links
- Live updates when files change on disk, from any program

**Running**
- **Server**: one command or one container over a notes folder, zero runtime dependencies
- **Browser only**: a static build for GitHub Pages; notes live in a local folder (Chrome, Edge) or in the browser
- **Export** any set of notes as one `.mdd.html` file that opens anywhere as a reader with an Edit button
- **Publish** a git repository of notes as a website with a reusable GitHub Action
- **AI assistants** connect through an MCP server or an agent guide and propose drafts you accept or drop
- **Embeddable**: the editor, renderer and storage are a JS library with a small, documented protocol

## Quick start

### Docker

```sh
docker run -p 4655:4655 -v "$PWD/notes:/notes" ghcr.io/msorkhpar/mark-draw-down
```

Open http://localhost:4655. Any `.md` files already in `./notes` show up; folders become groups.

With Docker Compose, use [`compose.yaml`](compose.yaml):

```sh
mkdir notes && docker compose up -d
```

Then open **http://markdrawdown.local** from any phone or laptop on your network: a small sidecar announces the name
over multicast DNS (Linux hosts), so no router or DNS changes are needed. Set `MDD_NAME` for another name, or
`MDD_HTTP_PORT` if port 80 is taken (then add the port to the address). Without Docker, `markdrawdown serve --mdns
markdrawdown` does the same.

> The container runs as uid 1000. If your notes folder belongs to another user, set `user:` in the compose file.

### From source

Needs Node 20 or later.

```sh
git clone https://github.com/msorkhpar/mark-draw-down && cd markdrawdown
npm ci && npm run build
node bin/markdrawdown.js serve --notes ~/notes          # http://127.0.0.1:4655
```

### In the browser, with no server

Open **https://mdd.sorkhpar.dev/** and pick where your notes live:

- **A folder** on your computer (Chrome and Edge): the notes stay there as Markdown files.
- **This browser** (any browser): stored on your device; export them whenever you like.
- **A GitHub repository**: your notes are committed to a repository you choose, with their history.

Nothing is uploaded anywhere unless you connect GitHub. To host your own copy, fork this repository and enable
GitHub Pages with "GitHub Actions" as the source; [`pages.yml`](.github/workflows/pages.yml) deploys it.

### Notes in a GitHub repository

Pick **A GitHub repository**, sign in with GitHub, and install the **MarkDrawDown** GitHub App on the repositories
it may use (choose **Only select repositories**). Then pick one:

- You write as usual; the notes are kept in your browser as you type.
- **⇡ Commit** sends every change as one commit, with a message you can edit. **⇣ Pull** brings in commits made
  elsewhere. A note changed in both places keeps your text, with GitHub's next to it to compare.
- To use another repository, give the app access from the repository list (**＋ Give it a repository**), or create
  one first with **New repository on GitHub**.

What MarkDrawDown can do with your GitHub account, and what it cannot:

- It sees **only the repositories you gave the app**, and you can take any of them back at any time in your
  GitHub settings (Applications → Installed GitHub Apps).
- Its permissions are **contents (read and write) and metadata (read)**. It cannot delete a repository, create one,
  change settings, or read anything else. It only ever adds commits; it never force-pushes.
- The sign-in token (good for 8 hours) stays in that browser tab and is sent only to GitHub. The token that renews it
  is never stored: it lives in the open page only and is sent only to the sign-in helper, so after a reload you sign
  in again once the 8 hours are over. To cut every token off at once: GitHub settings → Applications → Authorized
  GitHub Apps → MarkDrawDown → Revoke.
- Notes from a repository are untrusted: HTML in them is limited to a few harmless tags, links to the web and mail,
  diagrams and formulas to their safe modes, and sketches are shown as pictures. A test opens a repository full of
  script-injection tricks and checks that none of them runs.
- Give the app only repositories that hold notes. For more safety, protect the branch against force-pushes in the
  repository's settings.

#### Setting it up for your own copy

Signing in needs the app's secret once, which a page cannot keep, so a small [Cloudflare Worker](worker/auth-worker.js)
does that step. It stays on Cloudflare's free plan: past the free daily limit it stops answering, it does not bill.

1. **A GitHub App** with the permissions *Contents: read and write* and *Metadata: read* (nothing else), no webhook,
   *Callback URL* your site's address (e.g. `https://notes.example.com/`), and *Setup URL* the same.
2. **Turnstile** (Cloudflare dashboard → Turnstile): a widget for your site's domain.
3. **The Worker**: copy [`worker/wrangler.example.toml`](worker/wrangler.example.toml) to `worker/wrangler.toml`, fill in
   your domains and the app's client id, then `npx wrangler secret put GITHUB_CLIENT_SECRET`,
   `npx wrangler secret put TURNSTILE_SECRET` and `npx wrangler deploy`. It runs only on your own domain
   (`workers_dev = false`), so your firewall rules apply.
4. **A rate-limit rule** on the Worker's host (Security → WAF → Rate limiting rules; the free plan has one), e.g. 10
   requests per 10 seconds per IP, then block.
5. **Your site on a domain of its own** (Settings → Pages → Custom domain, e.g. `notes.example.com`): browser storage is
   shared by everything on one domain, so the app should not share it with other pages.
6. **Repository variables** (Settings → Secrets and variables → Actions → Variables): `MDD_GITHUB_CLIENT_ID`,
   `MDD_GITHUB_APP` (the app's URL name), `MDD_GITHUB_AUTH` (the Worker's address) and `MDD_GITHUB_TURNSTILE` (the
   widget's site key). The next Pages build shows the GitHub choice.

## Writing notes

A note is Markdown. Everything else is a fenced block inside it:

````markdown
<!-- tags: system-design, caching -->
# Caching strategies

> A cache trades freshness for latency.

| Strategy | Writes go to | Risk |
|---|---|---|
| Cache-aside | the database | a burst of misses after a deploy |
| Write-back | the cache first | data loss if the cache dies |

```mermaid
sequenceDiagram
  API->>Redis: GET product:42
  Redis-->>API: miss
  API->>PostgreSQL: SELECT ...
```

```sketch
{ "nodes": [ { "id": "api", "label": "API", "kind": "service" },
             { "id": "redis", "label": "Redis", "kind": "redis" } ],
  "edges": [ { "from": "api", "to": "redis", "label": "look up" } ] }
```

The lookup costs $O(1)$ on average.
````

The full format, with every diagram type and an example of each, is in **[FORMAT.md](FORMAT.md)**. The
[sample notes](examples/notes) show it in use.

### Search

| Query | Finds |
|---|---|
| `redis cluster` | notes with both words (prefix matches, small typos forgiven) |
| `"write-through cache"` | the exact phrase |
| `cache -redis` | without a word |
| `tag:java group:systems/` | filters by tag and group |
| `has:mermaid` `has:sketch` `has:math` `has:slides` | notes containing a kind of block |
| `lang:python` | notes with Python code |
| `updated:<7d` | changed in the last 7 days (`d`, `w`, `m`; `>` for older) |

Press <kbd>Ctrl</kbd>+<kbd>K</kbd> anywhere to search.

### Export and share

**Export…** (in the ⋯ menu, or ⬇ on an open note) asks two things:

| | Choices |
|---|---|
| **What** | this note · this group, with its subgroups · all notes. Each note's pictures and drawings come along; drafts don't. |
| **As** | **Shareable page** (`.mdd.html`): one file that opens in any browser as a reader with search and an Edit button; download it again to keep your edits. **Folder** (`.zip`): the real files (`.md`, `pictures/`), for backups or other Markdown tools. |

The notes stay inside a shared page as plain Markdown, so the text is readable even without the app. Its code loads
from a version-pinned CDN address, so a file exported today keeps working after later releases; if it can't load
(offline), the page lists the notes' text instead. **Import** takes `.zip`, `.mdd.html` and `.md` files back; notes
and pictures already there are skipped, never replaced.

From the command line:

```sh
node bin/markdrawdown.js export --notes ~/notes --out notes.mdd.html [--group java/ | --note java/streams.md]
node bin/markdrawdown.js export --notes ~/notes --out notes.zip                 # a zip of the files
node bin/markdrawdown.js site   --notes ~/notes --out ./site                    # a read-only website
```

### Publish a notes repository on GitHub Pages

Keep your notes in a git repository and add `.github/workflows/notes.yml`:

```yaml
on:
  push: { branches: [main] }
  workflow_dispatch: {}
permissions: { contents: read, pages: write, id-token: write }
jobs:
  site:
    uses: msorkhpar/mark-draw-down/.github/workflows/publish-notes.yml@v0.2.0
    with:
      notes: notes        # the folder with your notes ("." for the whole repository)
      title: My notes
```

Enable Pages with "GitHub Actions" as the source. Every push publishes a searchable, read-only site.

## AI assistants

MarkDrawDown doesn't ship or call any AI service. You connect the assistant you already use, in one of three ways.
In every case **the assistant proposes drafts**: a draft appears on the note as "A draft is waiting", and you
view it, use it (Ctrl+Z still undoes) or drop it. Nothing is written over your notes without you.

### 1. MCP server (Claude Desktop, Claude Code, and other MCP clients)

`markdrawdown mcp` is a [Model Context Protocol](https://modelcontextprotocol.io) server over the same notes folder.
Its tools: `list_notes`, `read_note`, `search_notes`, `format_guide`, `propose_note` and `list_drafts`, plus
prompts for summarizing, explaining, outlining and making flashcards.

**Claude Code:**

```sh
claude mcp add markdrawdown -- docker run -i --rm -v "$HOME/notes:/notes" ghcr.io/msorkhpar/mark-draw-down mcp
# or, from a clone:
claude mcp add markdrawdown -- node /path/to/markdrawdown/bin/markdrawdown.js mcp --notes "$HOME/notes"
```

**Claude Desktop** (`claude_desktop_config.json`), or any client that takes a command:

```json
{
  "mcpServers": {
    "markdrawdown": {
      "command": "docker",
      "args": ["run", "-i", "--rm", "-v", "/home/you/notes:/notes", "ghcr.io/msorkhpar/mark-draw-down", "mcp"]
    }
  }
}
```

Then ask, for example: *"Summarize this article into a note in my systems group"*, and open MarkDrawDown to review the
draft.

### 2. Agent guide

[`agent-guide/`](agent-guide/SKILL.md) is a skill folder that teaches an agent the note format and the draft
workflow, with or without the MCP server. For Claude Code, copy it into your skills:

```sh
cp -r agent-guide ~/.claude/skills/markdrawdown-notes
```

Other agents that read skill folders or instruction files can use the same `SKILL.md`.

### 3. Chat in the editor (opt-in)

Set `MDD_ASSISTANT` to any command that reads a request on stdin and prints a note on stdout, and the editor
gets an **✨ Ask** panel: describe what the note should cover, paste text, code or screenshots, and get a draft of
the whole note. The request includes the note format, the folder's instructions and the current note.

For Claude Code, save this as `claude-note` somewhere on your PATH and make it executable (`chmod +x`). It streams
the draft into the panel as Claude writes it (needs `jq`):

```sh
#!/bin/sh
claude -p --output-format stream-json --include-partial-messages --verbose |
  jq -rj --unbuffered 'select(.type == "stream_event" and .event.delta.type? == "text_delta") | .event.delta.text'
```

```sh
MDD_ASSISTANT=claude-note node bin/markdrawdown.js serve --notes ~/notes
# Other commands work the same way:
MDD_ASSISTANT="claude -p"            # simpler, but the draft appears only when it is finished
MDD_ASSISTANT="ollama run llama3.1"  # a local model
MDD_ASSISTANT="llm -m gpt-4o-mini"   # the llm CLI
```

Whatever the command prints shows up in the panel as it arrives, so prefer a command that streams its output;
lines it prints on stderr show as progress.

The command runs on the server, as the server's user, so only set it on a machine you trust. Without it, there is
no button and no chat code runs. In Docker, the command must exist inside the container: extend the image with it.

### Folder instructions

Put your own writing rules in `<notes>/.mdd/instructions.md` ("every note ends with a Watch out section",
"Java examples first"). The MCP server, the agent guide and the chat all pass them to the assistant.

## Embed the editor in your app

MarkDrawDown is plain browser scripts with a global `MarkDrawDown` object, so it works with any framework or none. Load the
libraries it uses and the bundle (from your own copy of `dist/`, or the CDN), give it a storage, and open notes:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/msorkhpar/mark-draw-down@cdn-v0.2.0/vendor/codemirror.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/msorkhpar/mark-draw-down@cdn-v0.2.0/vendor/katex.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/msorkhpar/mark-draw-down@cdn-v0.2.0/markdrawdown.css">
<!-- marked, prism, katex, mermaid, codemirror, cm-modes from the same vendor/ folder, then: -->
<script src="https://cdn.jsdelivr.net/gh/msorkhpar/mark-draw-down@cdn-v0.2.0/markdrawdown.js"></script>
<script>
  const editor = MarkDrawDown.createEditor({
    storage: MarkDrawDown.httpStorage("/api/notes/"),   // or your own adapter, see below
    onSaved: note => console.log("saved", note.path),
  });
  document.querySelector("#edit").onclick = () =>
    editor.open({ path: "projects/launch.md", title: "Launch plan" });
</script>
```

Only need rendering? `MarkDrawDown.md.show(element, markdownText)` then `MarkDrawDown.md.draw(element)`.

**Storage.** Either implement the small HTTP protocol in [PROTOCOL.md](PROTOCOL.md) on your server (`GET`, `PUT`
and `DELETE` per note, with a version header for conflicts; search, move, pins and drafts are optional), or pass
an object with `read(path)`, `write(path, text, version)` and `remove(path, version)` (plus `files` for pictures
and sketches). In the browser, `MarkDrawDown.notesStore(MarkDrawDown.browserBackend("name"))` gives you a complete store in
IndexedDB, search included.

**The whole app.** `MarkDrawDown.app(element)` mounts the library (list, groups, tags, search, reader and editor).

**Assistant.** `MarkDrawDown.chat.attach(editor, { assistant })` adds the chat panel with any object that has
`available()` and `ask(body)` returning the event stream described in PROTOCOL.md, or
`MarkDrawDown.httpAssistant("/your/endpoint")`.

**Theme.** Every colour is a CSS custom property (`--mdd-ground`, `--mdd-ink`, `--mdd-accent`, ...); set them to match
your product. `MarkDrawDown.setTheme("light" | "dark" | "system")` switches the built-in themes.

## Configuration

| Setting | Default | |
|---|---|---|
| `--notes` / `MDD_NOTES` | `./notes` (`/notes` in Docker) | the notes folder |
| `--port` / `PORT` | `4655` | |
| `--host` / `HOST` | `127.0.0.1` (`0.0.0.0` in Docker) | |
| `MDD_PASSWORD` | none | ask for this password (HTTP Basic, any user name) |
| `MDD_READONLY` | off | `1`: nothing can be changed from the page |
| `MDD_ASSISTANT` | none | the command for the editor's chat |
| `MDD_ASSISTANT_TIMEOUT` | `600` | seconds before the command is stopped |
| `--mdns` / `MDD_MDNS` | off | announce `<name>.local` on the network |
| `MDD_RESCAN_SECONDS` | `3` | how often the folder is checked for outside changes |

## Security

- With no password, anyone who can reach the port can read and change the notes. Keep it on `127.0.0.1` or a
  trusted network, set `MDD_PASSWORD`, or put it behind your reverse proxy's authentication.
- Every changing request must carry an `X-MDD` header, which other sites can't send from a visitor's browser.
- Notes may come from other people (a shared folder, an exported file), so HTML in notes is limited to a short
  list of safe tags, links to `http(s)`, `mailto` and relative addresses, and pictures are served with a sandbox
  policy. Uploaded pictures must really be PNG, JPEG, GIF or WebP, and are never overwritten.
- The assistant command runs with the server's permissions.
- Notes in a GitHub repository: see [what the app can and cannot do](#notes-in-a-github-repository). The page that
  offers it carries a policy that lets it send data only to GitHub, the sign-in helper and the hosts sketches load from.

## Development

```sh
npm ci
npm run build        # dist/: markdrawdown.js, markdrawdown.css, vendor/
npm test             # builds, then runs every test
npm run typecheck
npm start            # serve ./notes on http://127.0.0.1:4655
```

[`FORMAT.md`](FORMAT.md) is the note format (its examples are tested against the renderer), [`PROTOCOL.md`](PROTOCOL.md)
the HTTP protocol, storage adapters, drafts and the assistant stream. After upgrading Mermaid,
`node tools/check-mermaid.js` draws every diagram example in a real browser.

Releases: bump `version` in `package.json` and push a tag `vX.Y.Z`. The release workflow publishes the built files
for the CDN (tag `cdn-vX.Y.Z`) and a GitHub release; the Docker workflow publishes the image.

## Credits

Built on [marked](https://marked.js.org), [CodeMirror 5](https://codemirror.net/5/), [KaTeX](https://katex.org),
[Mermaid](https://mermaid.js.org), [Prism](https://prismjs.com), [Excalidraw](https://excalidraw.com) and
[ELK](https://eclipse.dev/elk/). Sketch icons: brand logos from [Simple Icons](https://simpleicons.org) (CC0; the
logos remain their owners' trademarks), symbols from [Lucide](https://lucide.dev) (ISC), and the community
[Excalidraw libraries](https://libraries.excalidraw.com) (MIT). Excalidraw, React, ELK and the icons load from CDNs when a
sketch is on screen, so sketches need an internet connection.

## License

[MIT](LICENSE)
