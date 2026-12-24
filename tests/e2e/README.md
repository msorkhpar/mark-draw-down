# Browser end-to-end tests

Playwright tests that drive the real app in Chromium: the library, search, reader, editor, pictures, drafts, the
assistant chat (with a fake command), export and import, browser-only mode, live updates, read-only mode, themes,
title and tag editing, the app under a sub-path. This folder has its own `package.json`, so the root one stays as
it is.

## Run

In the Playwright image (nothing to install on the machine), from the repository root:

```sh
docker run --rm --network host -u "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD:/repo" -w /repo/tests/e2e \
  mcr.microsoft.com/playwright:v1.49.1-noble ./run.sh
```

`run.sh [REPO_DIR] [playwright args]` installs `@playwright/test` into `node_modules/` the first time, builds `dist/`
if it is missing, copies `examples/notes` into a temporary folder for each server, starts the servers, runs the
tests and stops only the servers it started. To test another checkout, mount it and pass its path:
`-v /path/to/other:/target ... ./run.sh /target`. Extra arguments go to Playwright: `./run.sh -g "search"`,
`./run.sh specs/editor.spec.js`. The HTML report is in `playwright-report/`, traces of failures in `test-results/`.

| Port (`E2E_PORT_BASE`, default 4661) | Server |
|---|---|
| 4661 | samples, read by tests only (list counts, search, reader, export) |
| 4662 | samples plus notes the tests write; `MDD_ASSISTANT=node fake-assistant.js` |
| 4663 | `MDD_READONLY=1` |
| 4664 | `static-server.js`: the browser-only build (`app/` and `dist/`, no API), the stand-in CDN for exported files, and `/proxy/<port>/` (4661, 4662 with the prefix taken off, as code-server does) |

Other settings: `E2E_WORKERS` (default 4), `FAKE_ASSISTANT_DELAY` (ms between streamed chunks, default 600),
`E2E_KEEP=1` keeps the temporary notes folders and server logs.

Every test fails if the page throws (`pageerror`) or a request to our servers fails or answers 4xx/5xx, except the
answers the protocol expects (a 404 for a note not written yet, the browser-only page probing for a server); a test
that expects a 409 or 403 says so with `page.allowHttp`. The sketch test needs esm.sh; without network access it
is skipped with a message.

## Selectors

Tests use roles, labels, visible text, `data-a` (app) and `data-mdd` (editor) attributes. Where the app has no such
hook they use these, which the app should keep (or give a `data-*` hook, then update the test):

- Rendered Markdown: `.mermaid-diagram` (+ `svg`), `.mermaid-error`, `.math-error`, `.sketch-diagram`, `.katex`,
  `.katex-display`, `pre code.language-<lang>` with Prism's `.token`, `.slideshow` / `.slide-count` / `figure figcaption`.
- The list rows: `[data-notes] > li > button`. A `data-path` on each row would be a better hook.
- Chat panel: `.ask-msg.me`, `.ask-live .ask-draft` (the draft while it streams), `.ask-msg.assistant:not(.ask-live)`
  (the finished answer). Suggest `data-mdd="ask-live"` and `data-mdd="ask-answer"`.
- The editor dialog is `dialog:has([data-mdd="save"])`; its text is read through CodeMirror 5's `.CodeMirror`
  element (`el.CodeMirror.getValue()`). A `data-mdd="editor"` on the dialog would be simpler.
- The picture picker input is `[data-mdd="picture"] + input[type="file"]`. Suggest `data-mdd="picture-input"`.
- The reader is the `<main>` element (it is the one that scrolls); tag menus are found by their title
  `Rename or remove #<tag>`, reader tag × by `Remove <tag>`.

## Files

`run.sh` (start, test, stop), `playwright.config.js`, `fixtures.js` (the error-checking `page`, helpers, the PNG
maker), `fake-assistant.js`, `static-server.js`, `specs/*.spec.js`.
