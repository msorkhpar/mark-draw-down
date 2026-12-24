// The mDNS announcer: packets by hand, then a real query to an announcer on its own port and group.
const test = require("node:test");
const assert = require("node:assert");
const dgram = require("dgram");
const { node: { mdns } } = require("./helpers.js");

// A query for <name> type A, class IN; `qu` sets the unicast-response bit.
function query(name, { id = 0, qu = false, type = 1 } = {}) {
  const head = Buffer.alloc(12);
  head.writeUInt16BE(id, 0);
  head.writeUInt16BE(1, 4);
  const labels = Buffer.concat([...name.split(".").map(l => Buffer.concat([Buffer.from([l.length]), Buffer.from(l)])), Buffer.from([0])]);
  const tail = Buffer.alloc(4);
  tail.writeUInt16BE(type, 0);
  tail.writeUInt16BE(1 | (qu ? 0x8000 : 0), 2);
  return Buffer.concat([head, labels, tail]);
}
// The A records of an answer: [name, address, ttl, cache-flush].
function answers(buf) {
  const n = buf.readUInt16BE(6), qd = buf.readUInt16BE(4);
  let at = 12;
  const name = () => {
    const parts = [];
    for (let jumped = false, pos = at; ;) {
      const len = buf[pos];
      if (len === 0) { if (!jumped) at = pos + 1; break; }
      if ((len & 0xc0) === 0xc0) { if (!jumped) at = pos + 2; jumped = true; pos = buf.readUInt16BE(pos) & 0x3fff; continue; }
      parts.push(buf.toString("utf8", pos + 1, pos + 1 + len));
      pos += len + 1;
      if (!jumped) at = pos;
    }
    return parts.join(".");
  };
  for (let i = 0; i < qd; i++) { name(); at += 4; }
  const out = [];
  for (let i = 0; i < n; i++) {
    const nm = name(), cls = buf.readUInt16BE(at + 2), ttl = buf.readUInt32BE(at + 4), len = buf.readUInt16BE(at + 8);
    out.push([nm, [...buf.subarray(at + 10, at + 10 + len)].join("."), ttl, !!(cls & 0x8000)]);
    at += 10 + len;
  }
  return out;
}

test("names are one lowercase label", () => {
  for (const ok of ["markdrawdown", "notes-2", "a"]) assert.ok(mdns.validName(ok), ok);
  for (const bad of ["MarkDrawDown", "a.b", "-a", "a-", "", "x".repeat(64), "my notes"]) assert.ok(!mdns.validName(bad), bad);
});

test("decodeQuery reads questions and the QU bit, follows compression, and refuses bad packets", () => {
  const q = mdns.decodeQuery(query("markdrawdown.local", { id: 7, qu: true }));
  assert.deepStrictEqual(q, { id: 7, response: false, questions: [{ name: "markdrawdown.local", type: 1, unicast: true }] });
  // Two questions, the second a pointer to the first's name.
  const a = query("markdrawdown.local");
  a.writeUInt16BE(2, 4);
  const second = Buffer.from([0xc0, 12, 0, 255, 0, 1]);
  assert.deepStrictEqual(mdns.decodeQuery(Buffer.concat([a, second])).questions.map(x => [x.name, x.type]), [["markdrawdown.local", 1], ["markdrawdown.local", 255]]);
  for (const bad of [Buffer.alloc(0), Buffer.alloc(5), Buffer.from([0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0xc0, 12, 0, 1, 0, 1]), query("a.local").subarray(0, 15), Buffer.from("not dns at all, just text")]) {
    assert.doesNotThrow(() => mdns.decodeQuery(bad));
    const r = mdns.decodeQuery(bad);
    assert.ok(r === null || r.questions.length === 0 || typeof r.questions[0].name === "string");
  }
});

test("asked: A or ANY for the name, any case; not other names or types", () => {
  const host = "markdrawdown.local";
  assert.strictEqual(mdns.asked(mdns.decodeQuery(query("MARKDRAWDOWN.local")), host).length, 1);
  assert.strictEqual(mdns.asked(mdns.decodeQuery(query("markdrawdown.local", { type: 255 })), host).length, 1);
  assert.strictEqual(mdns.asked(mdns.decodeQuery(query("markdrawdown.local", { type: 28 })), host).length, 0);
  assert.strictEqual(mdns.asked(mdns.decodeQuery(query("other.local")), host).length, 0);
});

test("encodeAnswer: one A record per address, cache-flush on, TTL as given; 0 for a goodbye", () => {
  const buf = mdns.encodeAnswer("markdrawdown.local", ["192.168.1.20", "10.0.0.5"], 120);
  assert.strictEqual(buf.readUInt16BE(2) & 0x8400, 0x8400);
  assert.deepStrictEqual(answers(buf), [["markdrawdown.local", "192.168.1.20", 120, true], ["markdrawdown.local", "10.0.0.5", 120, true]]);
  assert.strictEqual(answers(mdns.encodeAnswer("markdrawdown.local", ["192.168.1.20"], 0))[0][2], 0);
  // A plain resolver's question is echoed with its id, without cache-flush.
  const legacy = mdns.encodeAnswer("markdrawdown.local", ["192.168.1.20"], 10, { id: 99, question: { name: "markdrawdown.local", type: 1, unicast: false } });
  assert.strictEqual(legacy.readUInt16BE(0), 99);
  assert.deepStrictEqual(answers(legacy), [["markdrawdown.local", "192.168.1.20", 10, false]]);
});

test("a real query is answered, announcements go out, and close says goodbye", async () => {
  const port = 15353 + Math.floor(Math.random() * 1000), group = "224.0.0.251";
  const a = mdns.announcer({ name: "markdrawdowntest", port, group, addresses: () => ["192.0.2.7"] });
  const listener = dgram.createSocket({ type: "udp4", reuseAddr: true });
  const heard = [];
  await new Promise(r => listener.bind(port, r));
  try { listener.addMembership(group); } catch { /* answered to us directly anyway */ }
  listener.setMulticastLoopback(true);
  listener.on("message", m => { if (m.readUInt16BE(2) & 0x8000) heard.push(answers(m)); });
  assert.strictEqual(await a.start(), true);
  // A plain resolver (another port) gets the answer back to it, with its id and a short TTL.
  const asker = dgram.createSocket("udp4");
  const reply = new Promise(r => asker.on("message", m => r(m)));
  asker.send(query("markdrawdowntest.local", { id: 42 }), port, "127.0.0.1");
  const got = await Promise.race([reply, new Promise((_, no) => setTimeout(() => no(new Error("no answer")), 3000))]);
  assert.strictEqual(got.readUInt16BE(0), 42);
  assert.deepStrictEqual(answers(got), [["markdrawdowntest.local", "192.0.2.7", 10, false]]);
  // Garbage does not stop it.
  asker.send(Buffer.from([1, 2, 3]), port, "127.0.0.1");
  asker.send(query("markdrawdowntest.local", { id: 43 }), port, "127.0.0.1");
  assert.strictEqual((await new Promise(r => asker.once("message", r))).readUInt16BE(0), 43);
  await new Promise(r => setTimeout(r, 300));
  await a.close();
  await new Promise(r => setTimeout(r, 200));
  asker.close(); listener.close();
  const flat = heard.flat();
  if (flat.length) {
    // Multicast loops back on this machine: the first announcement and the goodbye were heard.
    assert.ok(flat.some(x => x[1] === "192.0.2.7" && x[2] === 120), "announced");
    assert.ok(flat.some(x => x[2] === 0), "goodbye");
  }
});
