// A small GitHub for tests: an in-memory git store behind the REST calls src/core/github.ts makes, so the sync can be
// tested without the network. fake.fetch is a fetch(); fake.handle(req, res) serves the same over Node's http.
const crypto = require("crypto");

function fakeGitHub(o = {}) {
  const token = o.token || "user-token";
  const blobs = new Map(), trees = new Map(), commits = new Map();
  const repos = new Map();   // "owner/name" -> { ref: sha|null, branch, private, granted }
  const calls = [];
  let n = 0;
  const id = () => crypto.createHash("sha1").update(String(++n) + Math.random()).digest("hex");
  const blobSha = buf => crypto.createHash("sha1").update(Buffer.concat([Buffer.from("blob " + buf.length + "\0"), buf])).digest("hex");
  function putBlob(buf) { const sha = blobSha(buf); blobs.set(sha, buf); return sha; }
  function putTree(files) { const sha = id(); trees.set(sha, { ...files }); return sha; }
  function putCommit(tree, parent, message) { const sha = id(); commits.set(sha, { tree, parent, message }); return sha; }

  /** A repository, with files { path: text|Buffer } in its first commit (none: an empty repository). */
  function addRepo(full, files, opts = {}) {
    const r = { ref: null, branch: opts.branch || "main", private: opts.private !== false, granted: opts.granted !== false };
    if (files) {
      const t = {};
      for (const [p, data] of Object.entries(files)) t[p] = putBlob(Buffer.from(data));
      r.ref = putCommit(putTree(t), null, "First");
    }
    repos.set(full, r);
    return r;
  }
  /** A commit made elsewhere (another device): changes { path: text|null }. */
  function pushElsewhere(full, changes, message = "Elsewhere") {
    const r = repos.get(full), t = { ...trees.get(commits.get(r.ref).tree) };
    for (const [p, data] of Object.entries(changes)) if (data == null) delete t[p]; else t[p] = putBlob(Buffer.isBuffer(data) ? data : Buffer.from(data));
    r.ref = putCommit(putTree(t), r.ref, message);
  }
  function filesAt(full) {
    const r = repos.get(full);
    if (!r.ref) return {};
    const out = {};
    for (const [p, sha] of Object.entries(trees.get(commits.get(r.ref).tree))) out[p] = blobs.get(sha).toString("utf8");
    return out;
  }
  const rawAt = (full, path) => { const r = repos.get(full); const sha = r.ref && trees.get(commits.get(r.ref).tree)[path]; return sha ? blobs.get(sha) : null; };
  const log = full => { const out = []; for (let c = repos.get(full).ref; c; c = commits.get(c).parent) out.push(commits.get(c).message); return out; };

  async function respond(method, url, headers, bodyText) {
    const u = new URL(url, "https://api.github.com"), p = decodeURIComponent(u.pathname);
    calls.push(method + " " + u.pathname + u.search);
    const json = (status, body) => ({ status, body });
    const auth = headers.authorization || headers.Authorization;
    if (auth !== "Bearer " + token && !(o.renewed && auth === "Bearer " + o.renewed())) return json(401, { message: "Bad credentials" });
    const body = bodyText ? JSON.parse(bodyText) : null;
    if (method === "GET" && p === "/user") return json(200, { login: "octo" });
    if (method === "GET" && p === "/user/installations") return json(200, { installations: [{ id: 7 }] });
    if (method === "GET" && p === "/user/installations/7/repositories") {
      const list = [...repos].filter(([, r]) => r.granted).map(([full, r]) => ({ name: full.split("/")[1], owner: { login: full.split("/")[0] }, full_name: full, default_branch: r.branch, private: r.private }));
      return json(200, { total_count: list.length, repositories: u.searchParams.get("page") === "1" ? list : [] });
    }
    const m = /^\/repos\/([^/]+)\/([^/]+)(\/.*)$/.exec(p);
    if (!m) return json(404, { message: "Not Found" });
    const full = m[1] + "/" + m[2], r = repos.get(full), rest = m[3];
    if (!r || !r.granted) return json(404, { message: "Not Found" });   // what GitHub answers for a repository the token cannot see
    if (method === "DELETE" && rest === "") return json(403, { message: "Resource not accessible by integration" });
    if (method === "GET" && rest === "/git/ref/heads/" + r.branch) return r.ref ? json(200, { object: { sha: r.ref } }) : json(409, { message: "Git Repository is empty." });
    if (!r.ref && rest.startsWith("/git/")) return json(409, { message: "Git Repository is empty." });
    let x;
    if (method === "GET" && (x = /^\/git\/commits\/(\w+)$/.exec(rest))) { const c = commits.get(x[1]); return c ? json(200, { sha: x[1], tree: { sha: c.tree } }) : json(404, { message: "Not Found" }); }
    if (method === "GET" && (x = /^\/git\/trees\/(\w+)$/.exec(rest))) {
      const t = trees.get(x[1]);
      return json(200, { sha: x[1], truncated: false, tree: Object.entries(t).map(([path, sha]) => ({ path, type: "blob", sha, size: blobs.get(sha).length })) });
    }
    if (method === "GET" && (x = /^\/git\/blobs\/(\w+)$/.exec(rest))) return json(200, { sha: x[1], content: blobs.get(x[1]).toString("base64"), encoding: "base64" });
    if (method === "POST" && rest === "/git/blobs") return json(201, { sha: putBlob(Buffer.from(body.content, "base64")) });
    if (method === "POST" && rest === "/git/trees") {
      const t = { ...(body.base_tree ? trees.get(body.base_tree) : {}) };
      for (const e of body.tree) if (e.sha === null) delete t[e.path]; else t[e.path] = e.sha;
      return json(201, { sha: putTree(t) });
    }
    if (method === "POST" && rest === "/git/commits") return json(201, { sha: putCommit(body.tree, body.parents[0] || null, body.message) });
    if (method === "PATCH" && rest === "/git/refs/heads/" + r.branch) {
      let ok = false;
      for (let c = body.sha; c; c = commits.get(c).parent) if (c === r.ref) { ok = true; break; }
      if (!ok && !body.force) return json(422, { message: "Update is not a fast forward" });
      r.ref = body.sha;
      return json(200, { object: { sha: body.sha } });
    }
    if (method === "PUT" && rest.startsWith("/contents/")) {
      const path = rest.slice("/contents/".length), t = r.ref ? { ...trees.get(commits.get(r.ref).tree) } : {};
      t[path] = putBlob(Buffer.from(body.content, "base64"));
      r.ref = putCommit(putTree(t), r.ref, body.message);
      return json(201, { commit: { sha: r.ref } });
    }
    return json(404, { message: "Not Found" });
  }

  return {
    addRepo, pushElsewhere, filesAt, rawAt, log, calls, repos,
    async fetch(url, init = {}) {
      const { status, body } = await respond(init.method || "GET", url, init.headers || {}, init.body);
      return new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
    },
    handle(req, res) {
      const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Authorization, Content-Type, X-GitHub-Api-Version", "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE" };
      if (req.method === "OPTIONS") { res.writeHead(204, cors); return res.end(); }
      let data = "";
      req.on("data", c => { data += c; });
      req.on("end", async () => {
        const { status, body } = await respond(req.method, req.url, req.headers, data);
        res.writeHead(status, { "Content-Type": "application/json", ...cors });
        res.end(JSON.stringify(body));
      });
    },
  };
}
module.exports = { fakeGitHub };
