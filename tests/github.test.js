// Notes kept in a GitHub repository: clone, commit, pull, against an in-memory GitHub (tests/fake-github.js).
const test = require("node:test");
const assert = require("node:assert");
const { node } = require("./helpers");
const { fakeGitHub } = require("./fake-github");

const G = node.github;
const repo = { owner: "octo", name: "notes", branch: "main" };
function setup(files = { "welcome.md": "# Welcome\n", "pictures/welcome/a.png": "PNG", ".github/workflows/ci.yml": "on: push", "README.txt": "hi" }) {
  const gh = fakeGitHub();
  gh.addRepo("octo/notes", files);
  const api = G.githubApi("user-token", { fetch: (u, i) => gh.fetch(u, i) });
  return { gh, api, backend: node.memoryBackend({}) };
}

test("blobSha is git's id for a file", async () => {
  // `printf 'hello\n' | git hash-object --stdin`
  assert.strictEqual(await G.blobSha("hello\n"), "ce013625030ba8dba906f756967f9e9ca394464a");
});

test("tracked: notes, pictures and the library's files, not other files of the repository", () => {
  for (const p of ["a.md", "dir/b.md", "pictures/a/x.png", ".mdd/pins.json", ".mdd-order.json", "dir/.mdd-order.json", ".mdd/instructions.md"]) assert.ok(G.tracked(p), p);
  for (const p of [".github/workflows/ci.yml", ".mdd/drafts/a/1.md", "README.txt", "package.json", "a.from-github.md", ".hidden.md"]) assert.ok(!G.tracked(p), p);
});

test("repos lists only the repositories the user gave the app", async () => {
  const { gh, api } = setup();
  gh.addRepo("octo/private-stuff", { "x.md": "secret" }, { granted: false });
  assert.deepStrictEqual((await api.repos()).map(r => r.full), ["octo/notes"]);
  await assert.rejects(api.head({ owner: "octo", name: "private-stuff", branch: "main" }).then(h => { if (h === null) throw new G.GitHubError(404, "Not Found"); }), /Not Found/);
});

test("clone copies the notes and their pictures, nothing else", async () => {
  const { api, backend } = setup();
  const base = await G.clone(api, repo, backend);
  assert.deepStrictEqual((await backend.files()).map(f => f.path).sort(), ["pictures/welcome/a.png", "welcome.md"]);
  assert.strictEqual(await backend.read("welcome.md"), "# Welcome\n");
  assert.strictEqual(Buffer.from(await backend.read("pictures/welcome/a.png", "bytes")).toString(), "PNG");
  assert.ok(base.commit);
  assert.deepStrictEqual(G.changeCount(await G.status(backend, base)), 0);
});

test("commit: every change as one commit, files outside the notes left alone", async () => {
  const { gh, api, backend } = setup();
  let base = await G.clone(api, repo, backend);
  await backend.write("welcome.md", "# Welcome\n\nEdited.\n");
  await backend.write("new/idea.md", "# Idea\n");
  await backend.remove("pictures/welcome/a.png");
  const s = await G.status(backend, base);
  assert.deepStrictEqual(s, { added: ["new/idea.md"], changed: ["welcome.md"], removed: ["pictures/welcome/a.png"] });
  assert.strictEqual(G.defaultMessage(s), "Update notes: idea.md, welcome.md");
  const r = await G.commit(api, repo, backend, base, "Edit notes");
  base = r.base;
  assert.deepStrictEqual(gh.log("octo/notes"), ["Edit notes", "First"]);
  assert.deepStrictEqual(gh.filesAt("octo/notes"), { "welcome.md": "# Welcome\n\nEdited.\n", "new/idea.md": "# Idea\n", ".github/workflows/ci.yml": "on: push", "README.txt": "hi" });
  assert.strictEqual(G.changeCount(await G.status(backend, base)), 0);
  const again = await G.commit(api, repo, backend, base, "Nothing");
  assert.strictEqual(again.commit, null, "no empty commits");
});

test("commit refuses when GitHub has newer commits, and never forces", async () => {
  const { gh, api, backend } = setup();
  const base = await G.clone(api, repo, backend);
  gh.pushElsewhere("octo/notes", { "other.md": "# From the laptop\n" });
  await backend.write("welcome.md", "# Mine\n");
  await assert.rejects(G.commit(api, repo, backend, base, "Mine"), G.BehindError);
  assert.ok(!gh.calls.some(c => c.startsWith("PATCH") || c.startsWith("DELETE")), "no ref moved");
  assert.strictEqual(gh.filesAt("octo/notes")["welcome.md"], "# Welcome\n");
});

test("pull takes what changed on GitHub, keeps local edits, and a conflict keeps both texts", async () => {
  const { gh, api, backend } = setup({ "a.md": "A\n", "b.md": "B\n", "c.md": "C\n" });
  const base = await G.clone(api, repo, backend);
  await backend.write("b.md", "B mine\n");
  await backend.write("c.md", "C mine\n");
  gh.pushElsewhere("octo/notes", { "a.md": "A theirs\n", "c.md": "C theirs\n", "d.md": "D\n" });
  const r = await G.pull(api, repo, backend, base);
  assert.deepStrictEqual(r.taken, ["a.md", "d.md"]);
  assert.deepStrictEqual(r.conflicts, ["c.md"]);
  assert.strictEqual(await backend.read("a.md"), "A theirs\n");
  assert.strictEqual(await backend.read("b.md"), "B mine\n");
  assert.strictEqual(await backend.read("c.md"), "C mine\n");
  assert.strictEqual(await backend.read("c.from-github.md"), "C theirs\n");
  // The local edits are now changes on top of GitHub's commit, and commit as such: no force needed.
  assert.deepStrictEqual(await G.status(backend, r.base), { added: [], changed: ["b.md", "c.md"], removed: [] });
  await G.commit(api, repo, backend, r.base, "Merge mine");
  const files = gh.filesAt("octo/notes");
  assert.strictEqual(files["c.md"], "C mine\n");
  assert.strictEqual(files["a.md"], "A theirs\n");
  assert.ok(!("c.from-github.md" in files), "the copy to compare is never committed");
});

test("pull removes a note deleted on GitHub when it was not edited here", async () => {
  const { gh, api, backend } = setup({ "a.md": "A\n", "b.md": "B\n" });
  const base = await G.clone(api, repo, backend);
  gh.pushElsewhere("octo/notes", { "a.md": null });
  const r = await G.pull(api, repo, backend, base);
  assert.deepStrictEqual(r.taken, ["a.md"]);
  assert.strictEqual(await backend.read("a.md"), null);
});

test("an empty repository: the first commit makes it, the next ones add to it", async () => {
  const gh = fakeGitHub();
  gh.addRepo("octo/notes", null);
  const api = G.githubApi("user-token", { fetch: (u, i) => gh.fetch(u, i) });
  const backend = node.memoryBackend({});
  let base = await G.clone(api, repo, backend);
  assert.deepStrictEqual(base, { commit: null, files: {} });
  await backend.write("first.md", "# First\n");
  await backend.write("second.md", "# Second\n");
  base = (await G.commit(api, repo, backend, base, "Start my notes")).base;
  assert.deepStrictEqual(Object.keys(gh.filesAt("octo/notes")).sort(), ["first.md", "second.md"]);
  await backend.write("third.md", "# Third\n");
  await G.commit(api, repo, backend, base, "More");
  assert.deepStrictEqual(gh.log("octo/notes"), ["More", "Start my notes", "Start my notes"]);
});

test("the module never calls an endpoint that deletes a repository or changes its settings", () => {
  const src = require("fs").readFileSync(require("path").join(__dirname, "..", "src", "core", "github.ts"), "utf8");
  assert.ok(!/"DELETE"/.test(src), "no DELETE requests");
  assert.ok(!/force:\s*true/.test(src), "never force");
  assert.ok(!/\/user\/repos|\/orgs\/|\/collaborators|\/hooks|\/keys|\/actions/.test(src), "no repository creation or settings");
});

test("commit only the picked changes; the others stay waiting", async () => {
  const { gh, api, backend } = setup({ "a.md": "A\n", "b.md": "B\n" });
  let base = await G.clone(api, repo, backend);
  await backend.write("a.md", "A edited\n");
  await backend.write("b.md", "B edited\n");
  await backend.write("pictures/a/shot.png", new Uint8Array([0x89, 0x50, 0x4e, 0x47]));
  base = (await G.commit(api, repo, backend, base, "Only a", ["a.md"])).base;
  assert.strictEqual(gh.filesAt("octo/notes")["a.md"], "A edited\n");
  assert.strictEqual(gh.filesAt("octo/notes")["b.md"], "B\n");
  assert.deepStrictEqual(await G.status(backend, base), { added: ["pictures/a/shot.png"], changed: ["b.md"], removed: [] });
  base = (await G.commit(api, repo, backend, base, "The rest")).base;
  assert.strictEqual(G.changeCount(await G.status(backend, base)), 0);
  assert.deepStrictEqual(gh.log("octo/notes"), ["The rest", "Only a", "First"]);
});

test("discard puts back GitHub's version: a new file goes, an edited or removed one returns", async () => {
  const { api, backend } = setup({ "a.md": "A\n", "b.md": "B\n" });
  const base = await G.clone(api, repo, backend);
  await backend.write("a.md", "A edited\n");
  await backend.remove("b.md");
  await backend.write("pictures/a/x.png", new Uint8Array([1, 2, 3]));
  await G.discard(api, repo, backend, base, ["a.md", "b.md", "pictures/a/x.png"]);
  assert.strictEqual(await backend.read("a.md"), "A\n");
  assert.strictEqual(await backend.read("b.md"), "B\n");
  assert.strictEqual(await backend.read("pictures/a/x.png", "bytes"), null);
  assert.strictEqual(G.changeCount(await G.status(backend, base)), 0);
});

test("unusedPictures: added pictures no note shows", async () => {
  const { api, backend } = setup({ "a.md": "A\n" });
  const base = await G.clone(api, repo, backend);
  await backend.write("a.md", "![kept](/pictures/a/kept.png)\n");
  await backend.write("pictures/a/kept.png", new Uint8Array([1]));
  await backend.write("pictures/a/dropped.png", new Uint8Array([2]));
  assert.deepStrictEqual(await G.unusedPictures(backend, await G.status(backend, base)), ["pictures/a/dropped.png"]);
  // Shown by another note: in use, so it stays ticked.
  await backend.write("b.md", "![again](/pictures/a/dropped.png)\n");
  assert.deepStrictEqual(await G.unusedPictures(backend, await G.status(backend, base)), []);
});
