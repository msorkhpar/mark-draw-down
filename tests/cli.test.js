// The command line: help, the default port, flags that are checked.
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const { spawnSync } = require("child_process");
const { ROOT, node: { SERVER } } = require("./helpers.js");
const run = (...args) => spawnSync(process.execPath, [path.join(ROOT, "bin", "markdrawdown.js"), ...args], { encoding: "utf8", env: { ...process.env, MDD_MDNS: "" } });

test("help lists every command, with the default port 4655", () => {
  const r = run("help");
  assert.strictEqual(r.status, 0);
  assert.strictEqual(SERVER.port, 4655);
  for (const c of ["serve", "mcp", "mdns", "export", "site"]) assert.match(r.stdout, new RegExp("markdrawdown " + c + "\\b"), c);
  assert.match(r.stdout, /--port 4655/);
  assert.match(r.stdout, /MDD_MDNS/);
  assert.notStrictEqual(run("nonsense").status, 0);
});

test("a bad mDNS name is refused, by the mdns command and by serve", () => {
  for (const args of [["mdns", "--name", "My Notes"], ["serve", "--mdns", "a.b", "--port", "0"]]) {
    const r = run(...args);
    assert.strictEqual(r.status, 1, args.join(" "));
    assert.match(r.stderr, /one label/);
  }
});

test("export needs --out", () => {
  const r = run("export", "--notes", path.join(ROOT, "examples", "notes"));
  assert.strictEqual(r.status, 2);
  assert.match(r.stderr, /--out is required/);
});
