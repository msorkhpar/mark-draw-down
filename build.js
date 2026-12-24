// `npm run build`: compiles the build script (scripts/build.ts) and runs it.
const path = require("path");
const out = path.join(__dirname, "node_modules", ".cache", "markdrawdown-build.js");
require("esbuild").buildSync({ entryPoints: [path.join(__dirname, "scripts", "build.ts")], bundle: true, platform: "node", format: "cjs", packages: "external", outfile: out, logLevel: "warning" });
require(out);
