// Builds dist/: markdrawdown.js (the page's classic script, window.MarkDrawDown), markdrawdown.css, vendor/ (the libraries the page
// loads, copied from node_modules: `npm ci` first), node/ (the server and the CLI), and app/index.html.
// build.js compiles this file into node_modules/.cache/, hence the package two folders up.
import { buildSync } from "esbuild";
import crypto from "node:crypto";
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
// Notes in a GitHub repository, when this copy is set up for it (README, "Notes in a GitHub repository"): the app's
// settings on the page, and a policy that lets the page send data only to the hosts it needs.
const env = process.env;
const github = env.MDD_GITHUB_CLIENT_ID && env.MDD_GITHUB_APP && env.MDD_GITHUB_AUTH && env.MDD_GITHUB_TURNSTILE
  ? { clientId: env.MDD_GITHUB_CLIENT_ID, app: env.MDD_GITHUB_APP, auth: env.MDD_GITHUB_AUTH, turnstile: env.MDD_GITHUB_TURNSTILE } : null;
const policy = github ? '<meta http-equiv="Content-Security-Policy" content="' + [
  "connect-src 'self' https://api.github.com " + new URL(github.auth).origin + " https://challenges.cloudflare.com https://esm.sh https://cdn.jsdelivr.net https://raw.githubusercontent.com https://libraries.excalidraw.com data: blob:",
  "frame-src https://challenges.cloudflare.com", "object-src 'none'", "base-uri 'self'", "form-action 'self'",
].join("; ") + '">\n' : "";
// A hash of what the page loads, on its addresses: each deploy is new to browsers, whatever they cached.
const stamp = crypto.createHash("sha256")
  .update(fs.readFileSync(path.join(DIST, "markdrawdown.js"))).update(fs.readFileSync(path.join(DIST, "markdrawdown.css")))
  .digest("hex").slice(0, 10);
fs.writeFileSync(path.join(ROOT, "app", "index.html"), pageHtml({
  assets: "dist/", version, stamp, attrs: { "data-mode": "auto", ...(github ? { "data-github": JSON.stringify(github) } : {}) },
  head: policy + '<link rel="icon" href="app/favicon.svg" type="image/svg+xml">\n',
}));
if (github) console.log("GitHub repositories: on (app " + github.app + ", sign-in helper " + github.auth + ")");
// The agent guide carries the full format, so it works with no server: one source, FORMAT.md.
fs.mkdirSync(path.join(ROOT, "agent-guide", "reference"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "agent-guide", "reference", "format.md"), fs.readFileSync(path.join(ROOT, "FORMAT.md"), "utf8"));
console.log("dist/markdrawdown.js", fs.statSync(path.join(DIST, "markdrawdown.js")).size, "bytes, dist/markdrawdown.css, dist/vendor/, dist/node/, app/index.html, agent-guide/reference/format.md");
