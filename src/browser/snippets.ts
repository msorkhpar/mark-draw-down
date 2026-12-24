// The editor's palette, so a formula, a diagram or a table is picked from what it looks like instead of typed from
// memory. Pure data plus small text helpers; the editor draws the palette. A host can replace or extend `groups`.
//
// An item: `tex` (math, drawn on its button by KaTeX; `block` for display-only layouts) or `text` (inserted as is)
// with a `label`; `pick` is the placeholder selected after inserting, to type over. A diagram with `whole` is a
// complete ```mermaid block (its button shows it drawn); the others are pieces for inside one.
import { fenceOfLine, openFence } from "../core/fences";

export interface Item { tex?: string; text?: string; label?: string; pick?: string; block?: boolean; whole?: boolean }
export interface PaletteGroup { name: string; head?: string; items: Item[] }

const m = (tex: string, pick?: string | null, block?: boolean): Item => ({ tex, pick: pick || undefined, block });
const t = (label: string, text: string, pick: string | null, extra?: Partial<Item>): Item => ({ label, text, pick: pick || undefined, ...extra });

// Formulas for CS, algorithms and basic maths, most used first: the way problem statements write them
// (inline, "F(n) = F(n - 1) + F(n - 2)"), then complexity and the maths behind it.
const math: PaletteGroup[] = [
  { name: "Problem statements", items: [
    m("F(0) = 0"), m("F(1) = 1"), m("F(n) = F(n - 1) + F(n - 2)", "F(n - 1) + F(n - 2)"), m("n > 1"),
    m("n \\ge 0"), m("1 \\le n \\le 10^{5}", "10^{5}"), m("0 \\le i < n", "i < n"), m("-10^{9} \\le nums[i] \\le 10^{9}", "10^{9}"),
    m("nums[i]", "[i]"), m("s[i..j]", "i..j"), m("grid[r][c]", "[r][c]"), m("i < j"), m("i \\ne j"),
    m("a_1, a_2, \\ldots, a_n", "a_1"), m("x \\in [0, n)", "[0, n)"), m("\\text{answer} \\bmod (10^{9} + 7)", "10^{9} + 7"),
    m("\\text{text}", "text"),
  ] },
  { name: "Complexity", items: [
    m("O(1)"), m("O(\\log n)"), m("O(\\sqrt{n})"), m("O(n)"), m("O(n \\log n)"), m("O(n^2)"), m("O(n^3)"), m("O(2^n)"),
    m("O(n!)"), m("O(n \\cdot 2^n)"), m("O(V + E)"), m("O(E \\log V)"), m("O(m \\cdot n)"), m("O(k \\log n)"),
    m("O(\\alpha(n))"), m("O(1) \\text{ amortized}"), m("\\Theta(n)", "n"), m("\\Omega(n)", "n"), m("o(n)", "n"),
    m("1 < \\log n < n < n \\log n < n^2 < 2^n < n!"),
  ] },
  { name: "Recurrences", items: [
    m("T(n) = 2T(n/2) + O(n)", "2T(n/2) + O(n)"), m("T(n) = T(n/2) + O(1)", "T(n/2) + O(1)"),
    m("T(n) = T(n - 1) + O(1)", "T(n - 1) + O(1)"), m("T(n) = aT(n/b) + f(n)", "a"), m("n^{\\log_b a}"),
    m("dp[i] = \\max(dp[i - 1], dp[i - 2] + nums[i])", "dp[i - 1], dp[i - 2] + nums[i]"),
    m("dp[i][j] = dp[i - 1][j] + dp[i][j - 1]", "dp[i - 1][j] + dp[i][j - 1]"),
    m("dp[i][j] = \\min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]) + 1", "dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]"),
    m("\\max_{0 \\le j < i} dp[j]", "dp[j]"), m("\\operatorname{argmin}_{i} f(i)", "f(i)"), m("\\operatorname{argmax}_{i} f(i)", "f(i)"),
    m("F(n) = \\begin{cases} 0 & n = 0 \\\\ 1 & n = 1 \\\\ F(n - 1) + F(n - 2) & n > 1 \\end{cases}", "F(n - 1) + F(n - 2)", true),
    m("T(n) = \\begin{cases} \\Theta(n^{\\log_b a}) & f(n) = O(n^{\\log_b a - \\epsilon}) \\\\ \\Theta(n^{\\log_b a} \\log n) & f(n) = \\Theta(n^{\\log_b a}) \\\\ \\Theta(f(n)) & f(n) = \\Omega(n^{\\log_b a + \\epsilon}) \\end{cases}", null, true),
  ] },
  { name: "Logs and powers", items: [
    m("\\log_2 n", "n"), m("\\lg n", "n"), m("\\ln n", "n"), m("\\log_b a", "b"), m("x^{n}", "n"), m("x_{i}", "i"),
    m("\\sqrt{x}", "x"), m("\\frac{a}{b}", "a"), m("\\log(ab) = \\log a + \\log b"), m("\\log a^{k} = k \\log a"),
    m("\\log_b n = \\frac{\\log n}{\\log b}"), m("a^{\\log_b n} = n^{\\log_b a}"), m("2^{\\log_2 n} = n"),
    m("x^{a} x^{b} = x^{a + b}"), m("(x^{a})^{b} = x^{ab}"), m("2^{10} \\approx 10^{3}"), m("2^{31} - 1"),
  ] },
  { name: "Sums and series", items: [
    m("\\sum_{i=1}^{n} i", "i=1"), m("\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}"), m("\\sum_{i=0}^{n} 2^{i} = 2^{n+1} - 1"),
    m("\\sum_{i=0}^{n} r^{i} = \\frac{r^{n+1} - 1}{r - 1}"), m("\\sum_{i=1}^{n} i^{2} = \\frac{n(n+1)(2n+1)}{6}"),
    m("H_n = \\sum_{i=1}^{n} \\frac{1}{i} \\approx \\ln n"), m("n + \\frac{n}{2} + \\frac{n}{4} + \\cdots \\le 2n"),
    m("\\prod_{i=1}^{n} i", "i=1"), m("\\sum_{i=0}^{n-1} \\sum_{j=i+1}^{n-1} 1 = \\binom{n}{2}"),
    m("\\underbrace{1 + 2 + \\cdots + n}_{n \\text{ terms}}", "1 + 2 + \\cdots + n", true),
  ] },
  { name: "Counting and probability", items: [
    m("n!", "n"), m("\\binom{n}{k}", "n"), m("\\binom{n}{k} = \\frac{n!}{k!(n-k)!}"), m("\\binom{n}{2} = \\frac{n(n-1)}{2}"),
    m("P(n, k) = \\frac{n!}{(n-k)!}"), m("2^{n} \\text{ subsets}"), m("C_n = \\frac{1}{n+1}\\binom{2n}{n}"),
    m("\\Pr[A]", "A"), m("\\Pr[A \\mid B] = \\frac{\\Pr[A \\cap B]}{\\Pr[B]}"), m("\\mathbb{E}[X] = \\sum_{x} x \\Pr[X = x]"),
    m("\\mathbb{E}[X + Y] = \\mathbb{E}[X] + \\mathbb{E}[Y]"),
  ] },
  { name: "Integers and bits", items: [
    m("\\lfloor x \\rfloor", "x"), m("\\lceil x \\rceil", "x"), m("\\lfloor \\frac{lo + hi}{2} \\rfloor", "lo + hi"),
    m("a \\bmod m", "a"), m("a \\equiv b \\pmod{m}"), m("\\gcd(a, b)", "a, b"), m("\\operatorname{lcm}(a, b)", "a, b"),
    m("\\gcd(a, b) = \\gcd(b, a \\bmod b)"), m("a \\mid b"), m("|x|", "x"), m("\\max(a, b)", "a, b"), m("\\min(a, b)", "a, b"),
    m("x \\oplus y"), m("x \\ll k"), m("x \\gg k"), m("x \\,\\&\\, y"), m("x \\,|\\, y"), m("x \\,\\&\\, (x - 1)"),
    m("x \\,\\&\\, (-x)"),
  ] },
  { name: "Sets, logic and graphs", items: [
    m("\\in"), m("\\notin"), m("\\subseteq"), m("\\cup"), m("\\cap"), m("\\setminus"), m("\\emptyset"), m("|S|", "S"),
    m("\\{x \\mid x > 0\\}", "x > 0"), m("\\forall"), m("\\exists"), m("\\neg"), m("\\land"), m("\\lor"), m("\\Rightarrow"),
    m("\\Leftrightarrow"), m("\\mathbb{N}"), m("\\mathbb{Z}"), m("\\mathbb{R}"), m("G = (V, E)"), m("(u, v) \\in E"),
    m("\\deg(v)", "v"), m("u \\to v"), m("u \\rightsquigarrow v"), m("|E| \\le \\frac{|V|(|V| - 1)}{2}"),
    m("d[v] = \\min(d[v], d[u] + w(u, v))"),
  ] },
  { name: "Relations and arrows", items: [
    m("\\le"), m("\\ge"), m("\\ne"), m("\\approx"), m("\\equiv"), m("\\times"), m("\\cdot"), m("\\div"), m("\\pm"),
    m("\\infty"), m("\\to"), m("\\gets"), m("\\mapsto"), m("\\ldots"), m("\\cdots"),
  ] },
  { name: "Greek", items: [
    m("\\alpha"), m("\\beta"), m("\\delta"), m("\\epsilon"), m("\\theta"), m("\\lambda"), m("\\mu"), m("\\pi"),
    m("\\sigma"), m("\\phi"), m("\\varphi"), m("\\Delta"), m("\\Sigma"), m("\\Theta"), m("\\Omega"),
  ] },
  { name: "Layouts (a formula of their own)", items: [
    m("\\begin{aligned} T(n) &= 2T(n/2) + n \\\\ &= O(n \\log n) \\end{aligned}", "2T(n/2) + n", true),
    m("\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}", "a", true),
    m("\\begin{bmatrix} F_{n+1} & F_n \\\\ F_n & F_{n-1} \\end{bmatrix} = \\begin{bmatrix} 1 & 1 \\\\ 1 & 0 \\end{bmatrix}^{n}", null, true),
    m("\\begin{array}{c|ccc} & a & b & c \\\\ \\hline a & 0 & 1 & 2 \\\\ b & 1 & 0 & 1 \\end{array}", null, true),
  ] },
];

const diagram: PaletteGroup[] = [
  { name: "Start a diagram", items: [
    t("Flowchart", "```mermaid\nflowchart TD\n    A[Start] --> B{Condition?}\n    B -->|yes| C[Do this]\n    B -->|no| D[Do that]\n    C --> E[End]\n    D --> E\n```", "Start", { whole: true }),
    t("Sequence", "```mermaid\nsequenceDiagram\n    participant C as Client\n    participant S as Server\n    C->>S: Request\n    S-->>C: Response\n```", "Request", { whole: true }),
    t("Class", "```mermaid\nclassDiagram\n    class Animal {\n        +String name\n        +speak() String\n    }\n    class Dog\n    Animal <|-- Dog\n```", "Animal", { whole: true }),
    t("State", "```mermaid\nstateDiagram-v2\n    [*] --> Idle\n    Idle --> Running: start\n    Running --> Idle: stop\n    Running --> [*]\n```", "Idle", { whole: true }),
    t("Entities", "```mermaid\nerDiagram\n    USER ||--o{ ORDER : places\n    ORDER ||--|{ ITEM : contains\n```", "USER", { whole: true }),
    t("Binary tree", "```mermaid\nflowchart TD\n    n8((8)) --> n3((3))\n    n8 --> n10((10))\n    n3 --> n1((1))\n    n3 --> n6((6))\n```", "8", { whole: true }),
    t("Graph", "```mermaid\nflowchart LR\n    A((A)) ---|4| B((B))\n    A ---|1| C((C))\n    C ---|2| B\n    B ---|5| D((D))\n```", "4", { whole: true }),
    t("Linked list", "```mermaid\nflowchart LR\n    a[\"1\"] --> b[\"2\"] --> c[\"3\"] --> nil((null))\n```", "1", { whole: true }),
    t("Recursion tree", "```mermaid\nflowchart TD\n    f4[\"fib(4)\"] --> f3[\"fib(3)\"]\n    f4 --> f2[\"fib(2)\"]\n    f3 --> f2b[\"fib(2)\"]\n    f3 --> f1[\"fib(1)\"]\n```", "fib(4)", { whole: true }),
    t("Pie", "```mermaid\npie title Time spent\n    \"Arrays\" : 40\n    \"Graphs\" : 35\n    \"DP\" : 25\n```", "Time spent", { whole: true }),
  ] },
  { name: "Flowchart pieces", head: "flowchart TD", items: [
    t("Box", "A[Text]", "Text"), t("Rounded", "A(Text)", "Text"), t("Circle", "A((Text))", "Text"),
    t("Decision", "A{Question?}", "Question?"), t("Database", "A[(Database)]", "Database"),
    t("Arrow", "A --> B", "B"), t("Labelled arrow", "A -->|label| B", "label"), t("Dotted", "A -.-> B", "B"),
    t("Thick", "A ==> B", "B"), t("Line", "A --- B", "B"), t("Group", "subgraph Name\n    A --> B\nend", "Name"),
  ] },
  { name: "Sequence pieces", head: "sequenceDiagram", items: [
    t("Call", "A->>B: message", "message"), t("Reply", "B-->>A: reply", "reply"), t("Note", "Note over A,B: text", "text"),
    t("Loop", "loop Every minute\n    A->>B: ping\nend", "Every minute"), t("If / else", "alt ok\n    B-->>A: 200\nelse error\n    B-->>A: 500\nend", "ok"),
  ] },
  { name: "Class pieces", head: "classDiagram", items: [
    t("Inherits", "Parent <|-- Child", "Child"), t("Implements", "Interface <|.. Impl", "Impl"),
    t("Has (owns)", "Car *-- Engine", "Engine"), t("Has (shared)", "Team o-- Player", "Player"),
    t("Uses", "Client --> Service", "Service"), t("Field and method", "+Type field\n+method(arg) Return", "field"),
  ] },
];

const markdown: PaletteGroup[] = [
  { name: "Blocks", items: [
    t("Checklist", "- [ ] To do\n- [x] Done", "To do"),
    t("Key insight", "> **Key insight:** the idea that makes it work.", "the idea that makes it work."),
    t("Pitfall", "> **Pitfall:** what went wrong the first time.", "what went wrong the first time."),
    t("Slideshow", "```slides\n![What step 1 shows](/pictures/folder/step-1.png)\n![What step 2 shows](/pictures/folder/step-2.png)\nA slide of text only\n```", "What step 1 shows"),
    t("Picture", "![What it shows](/pictures/folder/name.png)", "What it shows"),
    t("Fold (click to open)", "<details>\n<summary>Show the answer</summary>\n\nHidden until opened.\n\n</details>", "Show the answer"),
    t("Divider", "---", null),
    t("Link", "[text](https://)", "text"),
  ] },
  { name: "Tables", items: [
    t("Complexity table", "| Approach | Time | Space |\n|---|---|---|\n| Brute force | $O(n^2)$ | $O(1)$ |\n| Hash map | $O(n)$ | $O(n)$ |", "Brute force"),
    t("Java vs Python", "| | Java | Python |\n|---|---|---|\n| Map | `new HashMap<>()` | `{}` |\n| Sort | `Collections.sort(list)` | `list.sort()` |", "Map"),
    t("Pros and cons", "| Pros | Cons |\n|---|---|\n| Simple | Slow on big input |", "Simple"),
  ] },
];

/** The tag of the fenced block the cursor is in ("" for an untagged one), or null outside any. `above`: every line
 * above the cursor's. */
export const fenceAt = (above: string) => openFence(above);
/** Whether the cursor is inside a formula: `before` is its line up to the cursor, `above` every line above it. */
export function insideMath(before: string, above: string): boolean {
  const lines = String(above || "").split("\n"), inFence = fenceOfLine(lines);
  const fence = openFence(above);
  if (fence !== null) return fence === "math";
  if (lines.filter((l, i) => !inFence[i] && /^\s*\$\$\s*$/.test(l)).length % 2) return true;
  const line = String(before || "");
  if ((line.match(/`/g) || []).length % 2) return false;
  const bare = line.replace(/`[^`]*`/g, "").replace(/\\\$/g, "").replace(/\$\$/g, "");
  return (bare.match(/\$/g) || []).length % 2 === 1;
}

// An empty table: a header row named "Column 1"... and `rows` body rows of `cols` cells.
export function tableText(rows: number, cols: number): string {
  const line = (cells: string[]) => "| " + cells.join(" | ") + " |";
  const head = Array.from({ length: cols }, (_, i) => "Column " + (i + 1));
  return [line(head), "|" + head.map(() => "---").join("|") + "|", ...Array.from({ length: rows }, () => line(head.map(() => "")))].join("\n");
}

// Mermaid lines from plain words, so a diagram grows without knowing its syntax. A node's id comes from its text
// (the same text is the same node); words Mermaid keeps for itself get a "_".
const RESERVED = new Set(["end", "graph", "subgraph", "flowchart", "style", "class", "classdef", "click", "default", "linkstyle", "direction"]);
function nodeId(text: string): string {
  const id = String(text).replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "n";
  return (/^\d/.test(id) ? "n" + id : id) + (RESERVED.has(id.toLowerCase()) ? "_" : "");
}
const quote = (text: string) => '"' + String(text).replace(/"/g, "#quot;") + '"';
const SHAPES: Record<string, [string, string]> = { box: ["[", "]"], round: ["(", ")"], circle: ["((", "))"], decision: ["{", "}"], database: ["[(", ")]"] };
const ARROWS: Record<string, string> = { arrow: "-->", dotted: "-.->", thick: "==>", line: "---" };
// `known`: the diagram so far; a node already in it is named by its id alone, so its shape and text stay.
export function edgeText({ from, to, label, arrow, shape, known }: { from?: string; to?: string; label?: string; arrow?: string; shape?: string; known?: string }): string | null {
  if (!String(from || "").trim() || !String(to || "").trim()) return null;
  const [open, close] = SHAPES[shape || "box"] || SHAPES.box;
  const has = (id: string) => new RegExp("(^|[^\\w])" + id + "(?![\\w])").test(String(known || "").replace(/"[^"]*"/g, '""'));
  const node = (t: string) => { const id = nodeId(t.trim()); return has(id) ? id : id + open + quote(t.trim()) + close; };
  const link = (ARROWS[arrow || "arrow"] || ARROWS.arrow) + (String(label || "").trim() ? "|" + quote(label!.trim()) + "|" : "");
  return node(from!) + " " + link + " " + node(to!);
}
export function messageText({ from, to, text, reply }: { from?: string; to?: string; text?: string; reply?: boolean }): string | null {
  if (!String(from || "").trim() || !String(to || "").trim()) return null;
  return nodeId(from!.trim()) + (reply ? "-->>" : "->>") + nodeId(to!.trim()) + ": " + String(text || "").trim();
}

// Where a placeholder sits in a snippet: its first occurrence that is not part of a command's name ("a" in
// "\\frac{a}{b}" is the one in braces, not the one in "frac").
export function pickAt(text: string, pick: string): number {
  for (let i = text.indexOf(pick); i >= 0; i = text.indexOf(pick, i + 1)) {
    if (!/\\[A-Za-z]*$/.test(text.slice(0, i))) return i;
  }
  return -1;
}

export const snippets = { groups: { math, diagram, markdown } as Record<string, PaletteGroup[]>, insideMath, fenceAt, tableText, pickAt, edgeText, messageText };
