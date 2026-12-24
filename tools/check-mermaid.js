// Draws every ```mermaid example in FORMAT.md with dist/vendor/mermaid.min.js, using MarkDrawDown's own settings
// (MarkDrawDown.md.mermaidSettings: dark, strict, classic layout), and saves one picture each in tools/mermaid-shots/. Run it after `npm run build` and after upgrading Mermaid,
// with Playwright installed (`npm i playwright`), or in its image:
//   docker run --rm --network none -u "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD:/ik" -w /ik \
//     mcr.microsoft.com/playwright:v1.49.1-noble node tools/check-mermaid.js
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.join(__dirname, "..");
const format = fs.readFileSync(path.join(ROOT, "FORMAT.md"), "utf8");
const cases = [...format.matchAll(/^````text\n```mermaid\n([\s\S]*?)\n```\n````$/gm)].map(m => m[1]);
const out = path.join(__dirname, "mermaid-shots");
fs.mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
  await page.setContent('<body style="background:#0f1226;color:#eceefb;font-family:sans-serif"><div id="out"></div></body>');
  for (const f of ["dist/vendor/marked.umd.js", "dist/vendor/prism.js", "dist/vendor/katex.min.js", "dist/vendor/mermaid.min.js", "dist/markdrawdown.js"]) {
    await page.addScriptTag({ path: path.join(ROOT, f) });
  }
  const results = await page.evaluate(async cases => {
    mermaid.initialize(MarkDrawDown.md.mermaidSettings());
    const res = [];
    for (let i = 0; i < cases.length; i++) {
      const name = cases[i].split("\n")[0].trim().split(/\s/)[0];
      try {
        const box = document.createElement("div");
        box.innerHTML = (await mermaid.render("m" + i, cases[i])).svg;
        document.getElementById("out").append(box);
        res.push({ name, ok: true });
      } catch (e) {
        document.getElementById("out").append(document.createElement("div"));
        res.push({ name, ok: false, error: String((e && e.message) || e).split("\n")[0] });
      }
    }
    return res;
  }, cases);
  const boxes = await page.$$("#out > div");
  let failed = 0;
  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    if (r.ok) await boxes[i].screenshot({ path: path.join(out, String(i + 1).padStart(2, "0") + "-" + r.name + ".png") });
    else failed++;
    console.log(r.ok ? "ok  " : "FAIL", r.name, r.ok ? "" : r.error);
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
