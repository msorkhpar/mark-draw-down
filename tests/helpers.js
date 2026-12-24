// What the tests load: the built browser script (in a vm, after the libraries it uses) and the Node module.
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const VENDOR = ["dist/vendor/marked.umd.js", "dist/vendor/prism.js", "dist/vendor/katex.min.js"];

/** A fresh window.MarkDrawDown from dist/markdrawdown.js, with no DOM; `ctx` becomes its window (ctx.katex and so on). */
function browser(ctx = {}) {
  ctx.console = console;
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of [...VENDOR, "dist/markdrawdown.js"]) vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), ctx, { filename: f });
  return ctx.MarkDrawDown;
}
module.exports = { ROOT, browser, node: require("../dist/node/markdrawdown.js") };
