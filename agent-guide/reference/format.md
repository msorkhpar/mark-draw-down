# The MarkDrawDown note format

An MarkDrawDown note is a Markdown file (GitHub-flavoured) with a few additions: math, diagrams, charts,
slideshows and sketches. This file describes everything the editor renders. People and AI assistants both
read it: the MCP server's `format_guide` tool returns it, followed by the folder's
`.mdd/instructions.md` when that file exists, and the agent guide is built from it.

It describes the format only, not how to write a good note. A host or a folder can add its own writing rules
(a folder's go in `.mdd/instructions.md`).

## A note file

```text
<!-- note: java/streams | Java streams | https://example.com/streams -->
<!-- tags: java, collections -->
# Java streams

> A stream is a lazy pipeline over a source: nothing runs until a terminal operation.
...
```

- **Header line (optional):** `<!-- note: <path without .md> | <title> | <link> -->`. It records where the
  note came from. The title and the link may be empty, but both `|` must stay. Neither the title nor the link
  may contain `|`, `-->` or a line break. Hosts that track a source for each note may require
  this line. MarkDrawDown adds it when a note is created.
- **Tags line (optional):** `<!-- tags: a, b, c -->`, right after the header line, or as the first line when
  there is no header. A tag is lowercase letters, digits and `-`, with no spaces.
- **Title:** the header's title when it has one, otherwise the first `# ` heading, otherwise the file name.
- **Body:** everything after these lines. Neither line is shown when the note is rendered.
- Files are UTF-8, with LF line ends (CRLF is read too).

## Paths and groups

- A note's path is relative to the notes folder, e.g. `java/streams.md`. Each folder is a group, nested up to
  4 levels (`a/b/c/d/note.md`).
- A path segment may contain letters (any language), digits, spaces, `-`, `_` and `.`. It may not start
  with `.` or end with a space or `.`, and is at most 80 characters. Files end in `.md`.
- Folders whose names start with `.` (like `.mdd/`) and the `pictures/` folder at the top are not groups.
- Some hosts use stricter rules, such as only `a-z`, `0-9` and `-`.

## Text

Everything in GitHub-flavoured Markdown: headings, **bold**, *italic*, `code`, links, lists, task lists
(`- [ ]`), tables, block quotes, `---`. Links to web pages open in a new tab.

HTML is limited to these tags: `details`, `summary`, `kbd`, `sub`, `sup`, `mark`, `br`, `abbr`, `ins`,
`del`, `img`. Other tags and every attribute that runs code (`on…=`, `javascript:` links) are removed.
A fold, for an answer to try first:

```text
<details><summary>Answer</summary>

`5 9`: the method swapped copies of the references.

</details>
```

## Code

A fenced block with its language: `java`, `python`, `kotlin`, `typescript`, `javascript`, `sql`, `bash`,
`json`, `yaml`, `html`, `xml`. Aliases: `py`, `ts`, `js`, `node`, `kt`, `sh`, `shell`, `zsh`, `yml`. Other
languages show as plain code.

## Math (KaTeX)

- Inline: `$x^2$` or `` $`x^2`$ ``. The opening `$` must not be followed by a space or a digit, and the closing
  `$` must not be preceded by a space or followed by a letter, digit, `$` or `{`. So `$5 and $6` and
  `$HOME/$USER` stay text.
- Display: a `$$` block (both `$$` on their own lines) or a ```` ```math ```` fence.
- Code never holds math. A formula KaTeX cannot draw shows as its source, marked as an error.

## Diagrams and charts (Mermaid 12)

A ```` ```mermaid ```` fence. The first line names the diagram type. Use the keyword exactly as
written below, including `-beta` and `-v2`. Pick the type by what the idea is:

**Mermaid or a sketch?** When the reader should recognise *things* (a user, a phone, a browser, a service, a
database, a queue, a cloud), draw a [sketch](#sketches-excalidraw): its icons make it quicker to read and
more memorable than labelled boxes. Use Mermaid when the *structure* is the point and icons add nothing: order in
time (sequence), states, schemas, class models, schedules, numbers and charts, trees of ideas. A note may well use
both: a sketch of the system, then a sequence diagram of one request through it. Prefer a sketch to
`architecture-beta`, `C4` and `block-beta` unless you need what only those do.

| The idea | Type | First line |
| --- | --- | --- |
| How a system fits together: users, devices, services, stores, queues | **Sketch** (below) | ```` ```sketch ```` |
| A request's path through real components, a deployment, a cloud layout | **Sketch** (below) | ```` ```sketch ```` |
| Steps and decisions in a process or an algorithm | Flowchart | `flowchart LR` (or `TD`) |
| Calls between services, in time order | Sequence | `sequenceDiagram` |
| Classes, interfaces, patterns | Class | `classDiagram` |
| A lifecycle or state machine | State | `stateDiagram-v2` |
| Tables, keys, cardinality | ER | `erDiagram` |
| Boxes you place in a grid: layers, memory, stacks | Block | `block-beta` |
| Cloud or deployment groups with services | Architecture | `architecture-beta` |
| A system in C4 terms | C4 | `C4Context` or `C4Container` |
| A topic overview, one tree | Mindmap | `mindmap` |
| Events in history or a project's phases | Timeline | `timeline` |
| A schedule with dates and durations | Gantt | `gantt` |
| Branches, merges, tags | Git graph | `gitGraph` |
| Requirements traced to tests | Requirement | `requirementDiagram` |
| A board of tasks by column | Kanban | `kanban` |
| How a person feels through a process | User journey | `journey` |
| Bits of a protocol header | Packet | `packet-beta` |
| Parts of a whole | Pie | `pie` |
| Bar or line values | XY chart | `xychart-beta` |
| Two-axis judgement (effort vs impact) | Quadrant | `quadrantChart` |
| Amounts that split and merge | Sankey | `sankey-beta` |
| Options compared over several qualities | Radar | `radar-beta` |
| Sizes in a hierarchy | Treemap | `treemap-beta` |
| Overlap of sets or concepts | Venn | `venn-beta` |
| Causes of a problem (a postmortem) | Fishbone | `ishikawa-beta` |
| A folder or project layout | Tree view | `treeView-beta` |
| Components by how evolved they are (build or buy) | Wardley map | `wardley-beta` |
| Screens, commands, events and read models in time | Event modeling | `eventmodeling` |
| Problems by kind: clear, complicated, complex, chaotic | Cynefin | `cynefin-beta` |
| A grammar or syntax | Railroad | `railroad-ebnf-beta` |
| A process across teams or systems, who owns each step | Swimlanes | `swimlane-beta LR` |
| Actors and what they do with a system (UML) | Use case | `usecase-beta` |
| An AI agent: steps, tools, decisions, reference docs | Agentflow | `agentflow-beta TB` |

One example per type:

````text
```mermaid
flowchart LR
  client([Client]) -->|POST /orders| api[order-service]
  api --> check{Valid?}
  check -- yes --> db[(PostgreSQL)]
  check -- no --> reject[400 Bad Request]
  subgraph async [Async path]
    relay[Outbox relay] -.-> topic[[orders topic]]
  end
  db -.-> relay
```
````

````text
```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant API as order-service
  participant DB as PostgreSQL
  U->>+API: POST /orders
  API->>DB: INSERT order and outbox row
  alt stock available
    API-->>U: 201 Created
  else out of stock
    API-->>U: 409 Conflict
  end
  deactivate API
  Note over API,DB: one transaction
```
````

````text
```mermaid
classDiagram
  class Repository~T~ {
    <<interface>>
    +findById(id) T
    +save(entity T) void
  }
  Repository <|.. OrderRepository
  OrderRepository ..> Order : loads
  Order "1" *-- "1..*" Line : contains
```
````

````text
```mermaid
stateDiagram-v2
  [*] --> Pending
  Pending --> Paid : payment ok
  Pending --> Cancelled : timeout 15m
  state check <<choice>>
  Paid --> check
  check --> Delivered : signed
  check --> Returned : refused
  Delivered --> [*]
```
````

````text
```mermaid
erDiagram
  CUSTOMER ||--o{ ORDER : places
  ORDER ||--|{ ORDER_LINE : contains
  ORDER {
    uuid id PK
    uuid customer_id FK
    string status
  }
```
````

````text
```mermaid
block-beta
  columns 3
  space lb["Load balancer"] space
  a["api-1"] b["api-2"] c["api-3"]
  space db[("PostgreSQL")] space
  lb --> a
  lb --> b
  lb --> c
  b --> db
```
````

````text
```mermaid
architecture-beta
  group vpc(cloud)[VPC]
  service lb(internet)[Load balancer] in vpc
  service api(server)[Order service] in vpc
  service db(database)[PostgreSQL] in vpc
  lb:R --> L:api
  api:R --> L:db
```
````

````text
```mermaid
C4Context
  title Orders system context
  Person(buyer, "Buyer", "Places orders")
  System(shop, "Web shop", "Spring Boot")
  SystemDb(db, "Orders DB", "PostgreSQL")
  Rel(buyer, shop, "Uses", "HTTPS")
  Rel(shop, db, "Reads and writes", "JDBC")
```
````

````text
```mermaid
mindmap
  root((CAP theorem))
    Consistency
      Linearizable reads
    Availability
      Every request gets an answer
    Partition tolerance
      Network splits happen
```
````

````text
```mermaid
timeline
  title Java LTS releases
  2014 : Java 8 : lambdas and streams
  2021 : Java 17 : records
  2023 : Java 21 : virtual threads
```
````

````text
```mermaid
gantt
  title Release 2.3
  dateFormat YYYY-MM-DD
  excludes weekends
  section Backend
    API design     :done, api, 2025-01-06, 3d
    Implementation :active, impl, after api, 8d
  section Release
    Rollout        :crit, after impl, 2d
```
````

````text
```mermaid
gitGraph
  commit id: "init"
  branch feature
  checkout feature
  commit id: "add form"
  checkout main
  merge feature tag: "v1.1.0"
```
````

````text
```mermaid
requirementDiagram
  performanceRequirement latency_req {
    id: 1
    text: "p99 latency under 200 ms"
    risk: high
    verifymethod: test
  }
  element load_test {
    type: "k6 script"
  }
  load_test - verifies -> latency_req
```
````

````text
```mermaid
kanban
  todo[To do]
    t1[Add rate limiting]@{ priority: 'High' }
  doing[In progress]
    t2[Migrate to Java 21]
  done[Done]
    t3[Remove v1 endpoints]
```
````

````text
```mermaid
journey
  title First deploy
  section Setup
    Clone repo: 5: Dev
    Get DB access: 2: Dev, Ops
  section Ship
    Wait for CI: 1: Dev
```
````

````text
```mermaid
packet-beta
title UDP header
0-15: "Source Port"
16-31: "Destination Port"
32-47: "Length"
48-63: "Checksum"
```
````

````text
```mermaid
pie showData
  title Time per request (ms)
  "DB query" : 42
  "Serialization" : 11
  "Network" : 27
```
````

````text
```mermaid
xychart-beta
  title "Lookups per second"
  x-axis [HashMap, TreeMap, ArrayList]
  y-axis "millions" 0 --> 60
  bar [52, 9, 3]
```
````

````text
```mermaid
quadrantChart
  title Tech debt triage
  x-axis Low effort --> High effort
  y-axis Low impact --> High impact
  quadrant-1 Plan it
  quadrant-2 Do it now
  quadrant-3 Maybe later
  quadrant-4 Skip
  Flaky tests: [0.2, 0.8]
  Monolith split: [0.9, 0.7]
```
````

````text
```mermaid
sankey-beta
Requests,Cache hit,620
Requests,Cache miss,380
Cache miss,DB read,350
Cache miss,Timeout,30
```
````

````text
```mermaid
radar-beta
  title Datastore fit
  axis lat["Latency"], scale["Scale-out"], tx["Transactions"], adhoc["Ad hoc queries"]
  curve pg["PostgreSQL"]{4, 2, 5, 5}
  curve ddb["DynamoDB"]{5, 5, 2, 1}
  max 5
  min 0
```
````

````text
```mermaid
treemap-beta
"JVM memory"
    "Heap"
        "Young gen": 256
        "Old gen": 768
    "Non-heap"
        "Metaspace": 128
        "Thread stacks": 64
```
````

````text
```mermaid
venn-beta
  title "Who owns the API contract"
  set FE["Frontend"]
  set BE["Backend"]
  union FE,BE["OpenAPI spec"]
```
````

````text
```mermaid
ishikawa-beta
    Checkout p99 over 2 s
    Database
        Missing index on orders.customer_id
        Connection pool too small
    Code
        N+1 queries in the cart view
    Infrastructure
        Noisy neighbour on node 3
```
````

````text
```mermaid
treeView-beta
    order-service/
        src/
            OrderController.java ## HTTP only
            OrderService.java ## the rules
            OrderRepository.java
        build.gradle.kts
```
````

````text
```mermaid
wardley-beta
title Online shop
anchor Customer [0.95, 0.60]
component Checkout [0.80, 0.40]
component Payments [0.55, 0.75]
component Hosting [0.20, 0.90]
Customer -> Checkout
Checkout -> Payments
Payments -> Hosting
evolve Checkout 0.65
```
````

````text
```mermaid
eventmodeling
tf 01 ui CartUI
tf 02 cmd AddItem { sku: string }
tf 03 evt ItemAdded { sku: string }
tf 04 rmo CartItems
```
````

````text
```mermaid
cynefin-beta
  title Incident response
  clear
    "Restart a stuck worker"
  complicated
    "Slow query analysis"
  complex
    "Latency spikes nobody can explain"
  chaotic
    "Full outage"
  chaotic --> complex : "Stabilised"
```
````

````text
```mermaid
railroad-ebnf-beta
title "Integer literal"
integer = sign? digit+ ;
sign = "+" | "-" ;
digit = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" ;
```
````

````text
```mermaid
swimlane-beta LR
  subgraph dev [Developer]
    pr[Open PR]
  end
  subgraph ci [CI]
    test[Run tests]
  end
  subgraph ops [Ops]
    deploy[Deploy]
  end
  pr --> test
  test -->|green| deploy
  test -->|red| pr
```
````

````text
```mermaid
usecase-beta
direction LR
actor Customer
actor Clerk("Support clerk")
systemBoundary shop["Web shop"]
  Checkout("Place order")
  Pay("Pay by card")
  Refund("Issue refund")
end
Customer --> Checkout
Checkout ..> : include Pay
Clerk --> Refund
```
````

````text
```mermaid
agentflow-beta TB
  flow reviewer["Review agent"]
    changes["Gather diff"]@{ shape: input }
    analyse["Analyse diff"]@{ shape: task }
    lint["run_linter"]@{ shape: tool }
    ok["Clean?"]@{ shape: decision }
    post["Post review"]@{ shape: action }
    changes --> analyse --> lint --> ok
    ok -- yes --> post
    ok -- no --> analyse
  end
  guide["Style guide"]@{ shape: refdoc }
  analyse -.- guide
```
````

Rules that keep a diagram drawing:

- Quote a label that has `( ) [ ] { } : ;` in it: `id["f(x) [draft]"]`.
- Never write a lowercase `end` as a label in a flowchart or sequence diagram. Write `End`.
- In a sequence message, write `#59;` for `;` and `#quot;` for `"`.
- In a flowchart, a node right after `---` that starts with `o` or `x` turns the edge into a circle or
  a cross. Add a space: `dev--- ops`.
- For bold or italic in a label, use a Markdown string: ``A["`**bold** text`"]``. `<br>` breaks a line.
  Other HTML in labels is cleaned up and may not survive, so don't rely on it.
- `$$x^2$$` inside a quoted label draws math in flowcharts and sequence diagrams.
- Mindmap levels and Kanban tasks under their column go by indentation. Indent with spaces.
- Don't set `theme` in a diagram: MarkDrawDown picks the theme. Colours from `classDef` and `style` must be
  readable on a dark background.
- Links and `click` in diagrams do nothing. Icons (`fa:...`, `logos:...`, `::icon(...)`) don't show.
  Architecture diagrams only have the `cloud`, `database`, `disk`, `internet` and `server` icons.
- C4 draws its relation labels in dark grey, hard to read on the dark background: keep them short, or use
  a flowchart when the labels matter.
- Requirement and ER boxes are narrow: keep `text:` and attribute names short.
- Write the keyword as in the table, `-beta` included: it works in this version and later ones.
- Radar: one value per axis, in axis order. Treemap and fishbone, tree view and mindmap nest by indentation,
  with spaces; quote every treemap name. Wardley coordinates are `[visibility, evolution]`, 0 to 1.
  Railroad rules end with `;`. In a use case diagram, include and extend are `..> : include X`.

A diagram Mermaid cannot draw shows its source and the reason. Search indexes the text of every diagram and
chart, including node labels, titles and axis names.

Not available: `zenuml` (use `sequenceDiagram`), `json` / `yaml` documents and the new `c4-beta` syntax
(Mermaid 13). They show as an error.

## Pictures

`![what it shows](/pictures/<note path without .md>/<name>.png)`: a picture is kept next to its note's path,
in the `pictures/` folder at the top of the notes folder. PNG, JPEG, GIF and WebP. In the editor, paste or drop a picture, or use
🖼 Picture: it is saved there under a free name and the line goes in for you. `http(s)` pictures work too, but an
exported or offline note can't show them. An export takes a note's own pictures with it: inside the `.mdd.html`
file, or as files in the `.zip`.

## Slideshows

A ```` ```slides ```` fence, one slide per line, in order. In the editor, 🎞 Slideshow builds one (pick pictures,
order them, write the captions), or edits the one the cursor is in; several pictures pasted or picked at once make one. The caption is the alt text (`code` allowed), and
a line with no picture is a slide of text. It is shown one slide at a time, with ⏮ ‹ n / N › and the
arrow keys.

````text
```slides
![x and y point to integer objects on the heap](/pictures/java/swap/swap-steps-1.png)
![swap(x, y) gets copies of the references](/pictures/java/swap/swap-steps-2.png)
The objects never moved.
```
````

## Sketches (Excalidraw)

A ```` ```sketch ```` fence of JSON describing **what** to draw, never where. MarkDrawDown lays it out (left to
right by default, groups as nested dashed boxes) and draws it in Excalidraw, giving each node the icon for
its `kind`. Sketches need the internet: offline, their JSON shows instead.

Use one whenever recognisable pictures help: a system overview, how a request travels, what runs where, who
talks to whom. Not only cloud infrastructure: users and clients, apps, caches, queues and stores read just as well
as pictures, and `icon` reaches any item in the icon libraries (product logos, system-design symbols).

````text
```sketch
{
  "title": "Orders on EKS with Kafka",
  "groups": [
    { "id": "aws", "label": "AWS Cloud · eu-west-1", "kind": "cloud" },
    { "id": "vpc", "label": "VPC · 3 AZs", "kind": "vpc", "parent": "aws" },
    { "id": "eks", "label": "EKS cluster", "kind": "eks", "parent": "vpc" }
  ],
  "nodes": [
    { "id": "client", "label": "Client", "kind": "user" },
    { "id": "orders", "label": "order-service\n3 pods", "kind": "spring", "group": "eks" },
    { "id": "db", "label": "RDS PostgreSQL", "kind": "rds", "group": "vpc" }
  ],
  "edges": [
    { "from": "client", "to": "orders", "label": "HTTPS" },
    { "from": "orders", "to": "db", "label": "order + outbox, 1 tx" }
  ]
}
```
````

- `title`. `direction`: `"RIGHT"` (default) or `"DOWN"`.
- `groups` (optional): `id`, `label`, `kind`, `parent` (the id of the group it sits in).
- `nodes`: `id`, `label` (short, with `\n` for a second line), `kind`, `group`, and optionally `icon`, to name
  an icon directly: `"simple: rabbitmq"` (a brand logo from [Simple Icons](https://simpleicons.org/), by its
  slug), `"lucide: shopping-cart"` (a symbol from [Lucide](https://lucide.dev/icons/), by its name),
  `"aws: Step Functions"` (`library: item`, where the library is `aws`, `awsless`, `logos`, `k8s`, `data` or
  `sysdesign`) or `"Step Functions"` (looked for in the libraries, then Simple Icons, then Lucide).
- `edges`: `from`, `to`, `label` (a few words), `dashed: true` (async or failure paths), `both: true` (two-way).
- Kinds with icons:
  - groups: `cloud`, `region`, `vpc`, `subnet`, `az`, `eks`, `ecs`, `cluster`, `namespace`, `msk`
  - messaging: `kafka`, `topic`, `queue`, `rabbitmq`, `sqs`, `sns`, `eventbridge`, `kinesis`, `email`
  - compute: `service`, `server`, `api`, `function`, `spring`, `nodejs`, `python`, `java`, `go`, `graphql`,
    `nginx`, `docker`, `pod`, `deploy`, `k8s-service`, `ingress`, `k8s-node`, `ec2`, `lambda`, `fargate`,
    `github`, `gitlab`
  - data: `db`, `cache`, `storage`, `file`, `postgres`, `mysql`, `mongodb`, `cassandra`, `elasticsearch`,
    `redis`, `rds`, `aurora`, `dynamodb`, `elasticache`, `s3`
  - edge: `lb`, `cdn`, `internet`, `auth`, `alb`, `apigw`, `cloudfront`, `route53`, `cognito`, `cloudwatch`, `iam`
  - people: `user`, `users`, `client`, `browser`, `mobile`, `laptop`
  - other names: `aws` (`cloud`), `elb` (`alb`), `k8s` and `kubernetes` (`cluster`), `postgresql` (`postgres`),
    `database` (`db`), `phone` (`mobile`), `person` (`user`), `bucket` (`storage`), `web` (`browser`)
  - AWS and Kubernetes kinds draw the hand-drawn icons of their Excalidraw libraries, products their logo,
    generic kinds (`user`, `db`, `cache`, `queue`...) a plain symbol.
  - Any other kind is a plain box.
- **A drawing edited by hand** is `{ "title", "file": "/pictures/<note path>/<name>.excalidraw", "contents" }`.
  The file is the drawing. `contents` summarises it for readers and search: `groups`, `boxes`, `arrows`
  (`A → B: label`, `⇢` dashed, `↔` two-way) and loose `text`. MarkDrawDown rewrites `contents` every time the
  drawing is saved. **Keep such a fence exactly as it is.** An edit to it is lost on the next save and is never
  drawn.

## For assistants

- Read the whole note before proposing a change. Propose the whole note, header and tags lines included,
  through `propose_note`. The user accepts or drops it in the editor, and nothing is written until then.
- Keep the header line as it is, and keep fences with `"file"` exactly as they are.
- Put a picture of a process in the note (Mermaid, a sketch or a slideshow) rather than describing it in a
  paragraph. Use one diagram per idea, and pick its type from the table in "Diagrams and charts" by what the
  idea is: a schedule is a gantt, a state machine a state diagram, a table schema an ER diagram, numbers a
  chart. Don't default to a flowchart.
- Systems, components and request paths are a **sketch**, not a flowchart or `architecture-beta`: icons of
  the real things (users, services, databases, queues, clouds) make a note easier to read. Keep Mermaid for what
  icons don't help with: time order, states, schemas, schedules, numbers. Pairing a sketch of the system with a
  sequence diagram of one flow through it often works best.
- Follow the folder's or host's writing rules (returned after this file) where they differ from your own.
