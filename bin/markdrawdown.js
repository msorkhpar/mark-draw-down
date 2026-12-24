#!/usr/bin/env node
// The CLI runs from the build (`npm run build`): dist/node/cli.js.
try { require.resolve("../dist/node/cli.js"); } catch (e) { console.error("MarkDrawDown is not built yet: run `npm ci && npm run build`."); process.exit(1); }
require("../dist/node/cli.js");
