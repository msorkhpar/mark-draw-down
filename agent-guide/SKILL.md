---
name: markdrawdown-notes
description: Write or improve notes in the MarkDrawDown format, Markdown with code, math, Mermaid diagrams and charts, slideshows and Excalidraw sketches. Use it when asked to take notes from links, pages, videos, transcripts, code or screenshots; to summarize, explain or outline something as a note; to make flashcards; or to improve an existing note. It works on its own, with no MarkDrawDown server or MCP connection.
---

# Writing MarkDrawDown notes

You get the material (pasted text, pages behind links, transcripts, code, screenshots) and turn it into a note that
reads well and shows ideas as pictures. This file covers the whole syntax you need. The full specification, with
an example of every diagram type, is in [reference/format.md](reference/format.md); open it when you need the
exact syntax of a diagram type, or of something that isn't summarized here.

## 1. Where the note goes

Follow the first of these that applies:

1. **The host or the user says how to deliver it** (print it as your answer, write a file, call a tool): do that
   exactly. Their writing rules also beat this guide where the two differ.
2. **The MarkDrawDown MCP tools are connected** (`format_guide`, `propose_note`, ...): call `format_guide` once (it adds
   the folder's own rules), and deliver with `propose_note { path, text, request }`.
3. **You can write files in the notes folder:** never overwrite a note there. Propose a draft instead (see
   "Drafts" at the end). The user accepts or drops it in the editor.
4. **Otherwise:** answer with the whole note and nothing else: no greeting, no explanation around it, and no code
   fence around the whole answer.

If the notes folder has `.mdd/instructions.md`, read it: those are the owner's writing rules.

## 2. Before writing

- **Read the sources.** Fetch the links you were given (when you can) and read the attached material in full.
  Build the note from what the sources say: don't invent facts, numbers or quotes. If a source can't be
  read, say so in one line at the top of the note's body as a `> ` quote, and work from the rest.
- **Improving a note?** Read the whole note first, keep what is right, and change only what the request asks for.
  Always return the whole note. Keep its header and tags lines, and keep any `sketch` fence with a `"file"`
  exactly as it is (that drawing was edited by hand).
- **New note?** Pick a path in the group (folder) where similar notes live: lowercase words with dashes,
  `group/sub-group/name.md`, at most 4 folders.

## 3. The note

```text
<!-- note: systems/rate-limiting | Rate limiting | https://example.com/source-article -->
<!-- tags: system-design, apis -->
# Rate limiting

> Cap how often a client may call an API, so one client can't starve the others.

...the body...
```

- **Header line:** `<!-- note: <path without .md> | <title> | <source link> -->`. Both `|` stay even when the
  title or link is empty. Put the main source's link here; neither part may contain `|` or `-->`.
- **Tags line:** `<!-- tags: a, b -->` right after it: lowercase letters, digits and `-`, a few tags at most.
  Reuse the folder's existing tags when they fit.
- Then `# Title` and a one- or two-line summary in a `> ` quote.
- **Body:** short sections with `##` headings. Prefer tables and short lists to long paragraphs. Put the traps
  under `**Watch out:**`, and end with a `## Sources` list when you used more than the header's link.

### Syntax cheat sheet

| What | Write |
|---|---|
| Code | a fence with its language: `python`, `java`, `kotlin`, `typescript`, `javascript`, `sql`, `bash`, `json`, `yaml`, `html`, `xml` |
| Math | inline `$O(n \log n)$`; display: `$$` on its own line, the formula, `$$` |
| A question to try first | `<details><summary>Question</summary>`, a blank line, the answer, a blank line, `</details>` |
| Keys, highlights | `<kbd>Ctrl</kbd>`, `<mark>`, `<sub>`, `<sup>` (only these and `details`, `summary`, `abbr`, `ins`, `del`, `br`, `img` are kept) |
| A task list | `- [ ] step` |
| A picture | `![what it shows](/pictures/<note path without .md>/<name>.png)` |
| A slideshow | a `slides` fence, one `![caption](/pictures/...)` per line; a line without a picture is a text slide |
| A link to another note | an ordinary Markdown link to its path, `[Caching](../systems/caching.md)` |

Inline math is skipped when the `$` is followed by a space or a digit, so prices like `$5` stay text.

## 4. Show it, don't describe it

Each idea that has a shape gets one picture. Choose by what the reader should see:

- **Things they should recognise** (users, phones, browsers, services, databases, caches, queues, clouds): a
  **sketch**. Its icons make a system or a request path quicker to read than boxes. Use it for system overviews,
  how a request travels, and what runs where. Prefer it to a flowchart or `architecture-beta`.
- **Structure, where icons add nothing:** Mermaid, with the type chosen by the idea:

  | The idea | Mermaid first line |
  |---|---|
  | Calls in time order | `sequenceDiagram` |
  | Steps and decisions in a process or an algorithm | `flowchart LR` |
  | A lifecycle, a state machine | `stateDiagram-v2` |
  | Tables and keys | `erDiagram` |
  | Classes and interfaces | `classDiagram` |
  | A schedule | `gantt` |
  | Project phases or history | `timeline` |
  | A topic overview | `mindmap` |
  | Parts of a whole | `pie` |
  | Values over time or by category | `xychart-beta` |
  | Effort against impact | `quadrantChart` |
  | Flows that split and merge | `sankey-beta` |
  | Causes of a problem | `ishikawa-beta` |
  | A task board | `kanban` |

  There are 32 types in all (radar, treemap, venn, packet, git graph, swimlanes and more). For the others, and
  for any type whose syntax you aren't sure of, check its example in [reference/format.md](reference/format.md)
  under "Diagrams and charts". Use the keyword exactly as written there, including `-beta` and `-v2`.
- **Often both:** a sketch of the system, then a sequence diagram of one request through it.
- **A process with pictures you were given** (screenshots of steps, frames of a video): a slideshow.

### A sketch

Describe *what* to draw, never where: MarkDrawDown lays it out and gives each node the icon for its `kind`.

````text
```sketch
{
  "title": "Rate limiter in front of the API",
  "nodes": [
    { "id": "client", "label": "Mobile app", "kind": "client" },
    { "id": "gw", "label": "API gateway", "kind": "apigw" },
    { "id": "redis", "label": "Redis\ntoken buckets", "kind": "redis" },
    { "id": "api", "label": "orders-service", "kind": "service" }
  ],
  "edges": [
    { "from": "client", "to": "gw", "label": "HTTPS" },
    { "from": "gw", "to": "redis", "label": "take a token" },
    { "from": "gw", "to": "api", "label": "allowed" },
    { "from": "gw", "to": "client", "label": "429 when empty", "dashed": true }
  ]
}
```
````

- `nodes`: `id`, `label` (short; `\n` starts a second line), `kind`, optional `group`. `edges`: `from`, `to`,
  `label` (a few words), `dashed: true` (async or failure paths), `both: true` (two-way). `direction`: `"RIGHT"`
  (default) or `"DOWN"`.
- `groups` (optional) are dashed boxes, `{ "id", "label", "kind", "parent" }`; a node joins one with `"group"`.
- Kinds with icons: people and devices `user`, `users`, `client`, `browser`, `mobile`, `laptop`; compute
  `service`, `server`, `api`, `function`, `spring`, `nodejs`, `python`, `java`, `go`, `graphql`, `nginx`,
  `docker`, `pod`, `deploy`, `k8s-service`, `ingress`, `k8s-node`, `lambda`, `ec2`, `fargate`, `github`,
  `gitlab`; messaging `kafka`, `topic`, `queue`, `rabbitmq`, `sqs`, `sns`, `eventbridge`, `kinesis`, `email`;
  data `db`, `cache`, `storage`, `file`, `postgres`, `mysql`, `mongodb`, `cassandra`, `elasticsearch`, `redis`,
  `rds`, `aurora`, `dynamodb`, `elasticache`, `s3`; edge `lb`, `cdn`, `internet`, `auth`, `alb`, `apigw`,
  `cloudfront`, `route53`, `cognito`, `cloudwatch`, `iam`; for groups, `cloud`, `region`, `vpc`, `subnet`,
  `az`, `eks`, `ecs`, `cluster`, `namespace`, `msk`.
  Any other kind is a plain box. For any other product logo or symbol, set `icon` to `"simple: <slug>"`
  (Simple Icons) or `"lucide: <name>"` (Lucide); see `icon` in the reference's "Sketches" section.

## 5. Pictures from the sources

- A picture lives in the notes folder at `pictures/<note path without .md>/<name>.png` and is linked as
  `/pictures/<note path without .md>/<name>.png`, with the leading `/`. Use PNG, JPEG, GIF or WebP.
- Link only pictures that exist there: ones the host saved for you, or ones you saved yourself when you can
  write files. Choose short, descriptive names (`token-bucket-1.png`) and never reuse a name that is taken.
- An `https://` picture works too, but it disappears offline and from exports, so prefer a saved copy.
- Write alt text that says what the picture shows: it is also the caption in slideshows.

## 6. Recipes

- **Summarize a source:** the core idea in the summary quote, the key points as a table or list, one picture for
  the main process or system, the traps under **Watch out:**, the link in the header.
- **Explain a concept:** the idea in two lines, a small example (code or numbers), a picture, and when *not* to
  use it.
- **From a video or transcript:** follow its order with `##` sections, keep the concrete examples and numbers,
  and drop the filler.
- **Flashcards:** one `<details><summary>Question</summary>Answer</details>` per card, grouped under headings.
- **Outline:** headings and bullet points only, plus a `mindmap` for the overview.

## Drafts

When you write a draft as a file, put it at `.mdd/drafts/<note path without .md>/<id>.md` in the notes folder.
`<id>` is the UTC time plus 4 random hex digits, `YYYYMMDDTHHMMSSZ-xxxx` (e.g. `20261224T093000Z-3f9a`). The file's
first line is `<!-- draft: by=<your name> | base=<version> | request=<the request, one line> -->`, followed by the
whole note, header and tags lines included. `<version>` is the note file's modification time in milliseconds since
1970, or `0` for a note that doesn't exist yet. Never edit the note file itself.
