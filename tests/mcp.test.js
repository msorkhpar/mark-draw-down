// `markdrawdown mcp`: an MCP server on stdio (JSON-RPC 2.0, one message a line), spawned as an assistant would.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
const { ROOT } = require("./helpers.js");

function start(notes) {
  const child = spawn(process.execPath, [path.join(ROOT, "bin", "markdrawdown.js"), "mcp", "--notes", notes], { stdio: ["pipe", "pipe", "pipe"] });
  const waiting = new Map();
  let buf = "", next = 1;
  child.stdout.on("data", d => {
    buf += d;
    for (let nl; (nl = buf.indexOf("\n")) >= 0;) {
      const msg = JSON.parse(buf.slice(0, nl));
      buf = buf.slice(nl + 1);
      waiting.get(msg.id)?.(msg);
      waiting.delete(msg.id);
    }
  });
  const send = msg => child.stdin.write((typeof msg === "string" ? msg : JSON.stringify(msg)) + "\n");
  const rpc = (method, params) => new Promise(resolve => { const id = next++; waiting.set(id, resolve); send({ jsonrpc: "2.0", id, method, params }); });
  const raw = (line, id) => new Promise(resolve => { waiting.set(id, resolve); send(line); });
  const call = async (name, args) => (await rpc("tools/call", { name, arguments: args })).result;
  return { rpc, raw, call, send, stop: () => new Promise(r => { child.on("close", r); child.stdin.end(); }) };
}

test("MCP: initialize, tools, prompts; propose_note writes a draft, never the note", async () => {
  const notes = fs.mkdtempSync(path.join(os.tmpdir(), "markdrawdown-mcp-"));
  fs.mkdirSync(path.join(notes, "java"));
  fs.writeFileSync(path.join(notes, "java", "streams.md"), "<!-- tags: java -->\n# Java streams\n\nA stream pipeline is lazy.\n");
  fs.mkdirSync(path.join(notes, ".mdd"));
  fs.writeFileSync(path.join(notes, ".mdd", "instructions.md"), "Write short notes.\n");
  const s = start(notes);
  try {
    const init = await s.rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test-client", version: "1" } });
    assert.strictEqual(init.result.protocolVersion, "2025-06-18");
    assert.ok(init.result.capabilities.tools && init.result.capabilities.prompts);
    s.send({ jsonrpc: "2.0", method: "notifications/initialized" });
    assert.deepStrictEqual((await s.rpc("ping")).result, {});

    const names = (await s.rpc("tools/list")).result.tools.map(t => t.name).sort();
    assert.deepStrictEqual(names, ["format_guide", "list_drafts", "list_notes", "propose_note", "read_note", "search_notes"]);

    assert.match((await s.call("list_notes", {})).content[0].text, /java\/streams\.md/);
    assert.match((await s.call("read_note", { path: "java/streams.md" })).content[0].text, /pipeline is lazy/);
    const found = (await s.call("search_notes", { query: "lazy" })).content[0].text;
    assert.match(found, /java\/streams\.md/);
    assert.match(found, /pipeline is lazy/);
    const guide = (await s.call("format_guide", {})).content[0].text;
    assert.ok(guide.indexOf("Write short notes.") > guide.indexOf("```mermaid"), "the folder's instructions come after FORMAT.md");

    const proposed = await s.call("propose_note", { path: "java/collectors.md", text: "# Collectors\n\nGrouping.\n", request: "explain collectors" });
    assert.ok(!proposed.isError, proposed.content[0].text);
    assert.ok(!fs.existsSync(path.join(notes, "java", "collectors.md")), "the note itself is not written");
    const drafts = JSON.parse((await s.call("list_drafts", { path: "java/collectors.md" })).content[0].text);
    assert.strictEqual(drafts.length, 1);
    assert.strictEqual(drafts[0].by, "test-client");

    const bad = await s.call("read_note", { path: "../outside.md" });
    assert.ok(bad.isError);

    const prompts = (await s.rpc("prompts/list")).result.prompts.map(p => p.name).sort();
    assert.deepStrictEqual(prompts, ["explain", "flashcards", "outline", "summarize"]);
    const p = (await s.rpc("prompts/get", { name: "flashcards", arguments: { content: "Binary search" } })).result;
    assert.match(p.messages[0].content.text, /Binary search/);

    assert.strictEqual((await s.rpc("nope/method")).error.code, -32601);
    assert.strictEqual((await s.rpc("tools/call", { name: "nope" })).error.code, -32602);
    assert.strictEqual((await s.raw("{not json", null)).error.code, -32700);
  } finally { await s.stop(); }
});
