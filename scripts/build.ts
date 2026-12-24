// Builds dist/: markdrawdown.js (the page's classic script, window.MarkDrawDown), markdrawdown.css, vendor/ (the libraries the page
// loads, copied from node_modules: `npm ci` first), node/ (the server and the CLI), and app/index.html.
// build.js compiles this file into node_modules/.cache/, hence the package two folders up.
import { buildSync } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { REPO_URL, VENDOR, VENDOR_LICENSES } from "../src/core/config";
import { pageHtml } from "../src/core/export";

const ROOT = path.resolve(__dirname, "..", "..");
const DIST = path.join(ROOT, "dist");
const version: string = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).version;
const banner = "/*! MarkDrawDown " + version + " | MIT | " + REPO_URL + " */";
const define = { __MDD_VERSION__: JSON.stringify(version) };

const from = (pkg: string, file: string) => {
  const p = path.join(ROOT, "node_modules", pkg, file);
  if (!fs.existsSync(p)) throw new Error("Missing " + pkg + "/" + file + ". Run `npm ci` first.");
  return p;
};
// KaTeX's CSS lists woff2, woff and ttf for each font; every browser MarkDrawDown runs in takes woff2.
const katexCss = (css: string) => css.replace(/src:([^;}]*)/g, (m, list: string) => {
  const w = /url\(fonts\/([^)]+\.woff2)\) format\("woff2"\)/.exec(list);
  return w ? 'src:url(katex/fonts/' + w[1] + ') format("woff2")' : m;
});
function vendor() {
  const out = path.join(DIST, "vendor");
  fs.mkdirSync(path.join(out, "katex", "fonts"), { recursive: true });
  for (const [target, [pkg, ...files]] of Object.entries(VENDOR)) {
    const text = files.map(f => fs.readFileSync(from(pkg, f), "utf8")).join("\n");
    fs.writeFileSync(path.join(out, target), target === "katex.min.css" ? katexCss(text) : text);
  }
  const fonts = path.dirname(from("katex", "dist/fonts/KaTeX_Main-Regular.woff2"));
  for (const f of fs.readdirSync(fonts)) if (f.endsWith(".woff2")) fs.copyFileSync(path.join(fonts, f), path.join(out, "katex", "fonts", f));
  for (const [pkg, file] of Object.entries(VENDOR_LICENSES)) fs.copyFileSync(from(pkg, file), path.join(out, pkg + ".LICENSE"));
}

fs.rmSync(path.join(DIST, "node"), { recursive: true, force: true });
buildSync({
  entryPoints: [path.join(ROOT, "src/browser/index.ts")], outfile: path.join(DIST, "markdrawdown.js"),
  bundle: true, format: "iife", target: "es2020", platform: "browser", define, banner: { js: banner }, logLevel: "warning",
});
buildSync({
  entryPoints: [path.join(ROOT, "src/styles/index.css")], outfile: path.join(DIST, "markdrawdown.css"),
  bundle: true, banner: { css: banner }, logLevel: "warning",
});
buildSync({
  entryPoints: { markdrawdown: path.join(ROOT, "src/server/index.ts"), cli: path.join(ROOT, "src/server/cli.ts") }, outdir: path.join(DIST, "node"),
  bundle: true, format: "cjs", platform: "node", target: "node20", define, banner: { js: banner }, logLevel: "warning",
});
vendor();
fs.writeFileSync(path.join(ROOT, "app", "index.html"), pageHtml({
  assets: "dist/", version, attrs: { "data-mode": "auto" }, head: '<link rel="icon" href="app/favicon.svg" type="image/svg+xml">\n',
}));
// The agent guide carries the full format, so it works with no server: one source, FORMAT.md.
fs.mkdirSync(path.join(ROOT, "agent-guide", "reference"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "agent-guide", "reference", "format.md"), fs.readFileSync(path.join(ROOT, "FORMAT.md"), "utf8"));
console.log("dist/markdrawdown.js", fs.statSync(path.join(DIST, "markdrawdown.js")).size, "bytes, dist/markdrawdown.css, dist/vendor/, dist/node/, app/index.html, agent-guide/reference/format.md");
