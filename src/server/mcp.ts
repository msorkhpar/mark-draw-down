// `markdrawdown mcp`: the notes folder as an MCP server over stdio (JSON-RPC 2.0, one message per line). An assistant
// can list, read and search notes, read the note format, and propose a note: a draft the user reviews in the app,
// never a write to the note itself.
import readline from "node:readline";
import { MCP_PROTOCOL, VERSION } from "../core/config";
import { notesStore, type NotesStore } from "../core/notes-store";
import { fsBackend } from "./fs-backend";
import { formatGuide } from "./root";

type Json = Record<string, unknown>;
interface Tool { name: string; description: string; inputSchema: Json; run(args: Json): Promise<string> }
class RpcError extends Error { constructor(public code: number, message: string) { super(message); } }

const str = (description: string) => ({ type: "string", description });
const int = (description: string) => ({ type: "integer", minimum: 1, description });
const schema = (properties: Json, required: string[] = []) => ({ type: "object", properties, required, additionalProperties: false });
const need = (args: Json, key: string) => {
  if (typeof args[key] !== "string" || !args[key]) throw new RpcError(-32602, "\"" + key + "\" is required.");
  return args[key] as string;
};
const shape = (n: { path: string; title: string; tags: string[]; updated: string; has: string[] }) => ({ path: n.path, title: n.title, tags: n.tags, updated: n.updated, has: n.has });
const PROMPTS: Record<string, { description: string; ask: string }> = {
  summarize: { description: "A note that summarises the content", ask: "Write a note that summarises the content below: the main points, in the reader's order." },
  explain: { description: "A note that explains the content step by step", ask: "Write a note that explains the content below step by step, with an example and, where it helps, a diagram." },
  outline: { description: "A note that outlines the content", ask: "Write a note that outlines the content below as headings and short bullet points." },
  flashcards: { description: "A note of questions and answers to review the content", ask: "Write a note of flashcards for the content below: each question as a heading, its answer in a fold (<details>)." },
};

export function mcpServer(store: NotesStore, guide: () => string) {
  let client = "assistant";
  const tools: Tool[] = [
    {
      name: "list_notes", description: "List the notes, newest first, optionally filtered. Returns paths, titles, tags, and the folder's groups and tags.",
      inputSchema: schema({ query: str("Search query (same syntax as search_notes); optional"), group: str("Only notes in this group (folder), e.g. java/"), tag: str("Only notes with this tag"), limit: int("At most this many notes (default 100)") }),
      async run(a) {
        const r = await store.list({ q: a.query as string, group: a.group as string, tag: a.tag as string, limit: Number(a.limit) || 100 });
        return JSON.stringify({ total: r.total, notes: r.notes.map(shape), groups: r.groups, tags: r.tags }, null, 2);
      },
    },
    {
      name: "read_note", description: "Read a note's whole Markdown file.",
      inputSchema: schema({ path: str("The note's path, e.g. java/streams.md") }, ["path"]),
      async run(a) {
        const n = await store.read(need(a, "path"));
        if (!n) throw new RpcError(-32602, "No note at " + a.path + ".");
        return n.text;
      },
    },
    {
      name: "search_notes",
      description: "Full-text search. Words match by prefix and with typos; \"exact phrase\", -word, and filters group:x/ tag:x has:mermaid|sketch|math|slides|pictures lang:java updated:<7d. Returns the best notes with the lines that match.",
      inputSchema: schema({ query: str("The query"), limit: int("At most this many notes (default 20)") }, ["query"]),
      async run(a) {
        const r = await store.list({ q: need(a, "query"), limit: Number(a.limit) || 20 });
        return JSON.stringify({ total: r.total, notes: r.notes.map(n => ({ ...shape(n), score: n.score, snippets: (n.snippets || []).map(s => ({ line: s.line, text: s.text })) })) }, null, 2);
      },
    },
    {
      name: "format_guide", description: "The note format (FORMAT.md): how to write a note MarkDrawDown draws well, then the folder's own instructions. Read it before proposing a note.",
      inputSchema: schema({}),
      async run() {
        const own = await store.instructions();
        return guide() + (own ? "\n\n# This folder's instructions\n\n" + own : "");
      },
    },
    {
      name: "propose_note",
      description: "Propose the whole text of a note, new or existing. It is saved as a draft beside the note; the user reviews it in MarkDrawDown and uses or drops it. The note itself is never written.",
      inputSchema: schema({ path: str("The note's path, e.g. java/streams.md"), text: str("The whole note, in Markdown, following format_guide"), request: str("What was asked, in one line") }, ["path", "text"]),
      async run(a) {
        const path = need(a, "path");
        const { id } = await store.proposeDraft(path, need(a, "text"), { by: client, request: a.request as string });
        return "Proposed a draft (" + id + ") for " + path + ". The user sees \"A draft is waiting\" on the note in MarkDrawDown.";
      },
    },
    {
      name: "list_drafts", description: "Drafts waiting for the user: of one note, or of every note.",
      inputSchema: schema({ path: str("Only this note's drafts") }),
      async run(a) { return JSON.stringify(a.path ? await store.drafts(String(a.path)) : await store.allDrafts(), null, 2); },
    },
  ];

  async function call(method: string, p: Json): Promise<unknown> {
    switch (method) {
      case "initialize":
        client = String((p.clientInfo as Json | undefined)?.name || client);
        return {
          protocolVersion: MCP_PROTOCOL, capabilities: { tools: {}, prompts: {} }, serverInfo: { name: "markdrawdown", version: VERSION },
          instructions: "Notes in Markdown. Read format_guide before writing; propose notes with propose_note (the user reviews them as drafts).",
        };
      case "ping": return {};
      case "tools/list": return { tools: tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) };
      case "tools/call": {
        const tool = tools.find(t => t.name === p.name);
        if (!tool) throw new RpcError(-32602, "No tool named " + p.name + ".");
        await store.refresh();
        try { return { content: [{ type: "text", text: await tool.run((p.arguments as Json) || {}) }] }; }
        catch (e) { if (e instanceof RpcError) throw e; return { content: [{ type: "text", text: (e as Error).message }], isError: true }; }
      }
      case "prompts/list":
        return { prompts: Object.entries(PROMPTS).map(([name, x]) => ({ name, description: x.description, arguments: [{ name: "content", description: "The text, code or notes to work from", required: true }] })) };
      case "prompts/get": {
        const x = PROMPTS[String(p.name)];
        if (!x) throw new RpcError(-32602, "No prompt named " + p.name + ".");
        const content = String((p.arguments as Json | undefined)?.content || "");
        const text = x.ask + " Read format_guide first and follow it. Pick a path that fits the folder's groups (list_notes), " +
          "then propose the note with propose_note; do not write it anywhere else.\n\n<content>\n" + content + "\n</content>";
        return { description: x.description, messages: [{ role: "user", content: { type: "text", text } }] };
      }
    }
    throw new RpcError(-32601, "Unknown method: " + method);
  }

  /** One message in, the answer out (null for a notification). */
  async function handle(line: string): Promise<Json | null> {
    let msg: Json;
    try { msg = JSON.parse(line); } catch { return { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }; }
    const id = msg.id;
    if (typeof msg.method !== "string") return id == null ? null : { jsonrpc: "2.0", id, error: { code: -32600, message: "Invalid request" } };
    try {
      const result = await call(msg.method, (msg.params as Json) || {});
      return id == null ? null : { jsonrpc: "2.0", id, result };
    } catch (e) {
      if (id == null) return null;
      return { jsonrpc: "2.0", id, error: e instanceof RpcError ? { code: e.code, message: e.message } : { code: -32603, message: (e as Error).message } };
    }
  }
  return { handle, tools };
}

/** Serves MCP on stdin/stdout until stdin ends. Logs go to stderr: stdout is the protocol's. */
export async function run({ notes }: { notes: string }) {
  const store = await notesStore(fsBackend(notes)).ready();
  const server = mcpServer(store, formatGuide);
  const rl = readline.createInterface({ input: process.stdin });
  for await (const line of rl) {
    if (!line.trim()) continue;
    const out = await server.handle(line);
    if (out) process.stdout.write(JSON.stringify(out) + "\n");
  }
}
