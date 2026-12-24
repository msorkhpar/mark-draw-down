#!/usr/bin/env node
// Two things on one port (the suite may use only four):
//  - the browser-only build, as GitHub Pages would serve it: <repo>/app/index.html at "/", plus /app/ and /dist/
//    (also the stand-in for the CDN that exported files load the app from);
//    no notes API, so the page shows its start screen;
//  - /proxy/<port>/...: the MarkDrawDown server on 127.0.0.1:<port>, with the prefix taken off, as code-server's proxy
//    does (an app served under a sub-path). Streams (events, the assistant) pass through as they come.
//   node static-server.js <repo> <port> [allowed proxy ports, comma separated]
const http = require("http");
const fs = require("fs");
const path = require("path");
const repo = path.resolve(process.argv[2] || "../..");
const port = Number(process.argv[3] || 4664);
const proxied = new Set(String(process.argv[4] || "").split(",").filter(Boolean).map(Number));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml", ".woff2": "font/woff2", ".json": "application/json", ".png": "image/png" };

function proxy(req, res, target, rest) {
  const up = http.request({ host: "127.0.0.1", port: target, method: req.method, path: rest, headers: { ...req.headers, host: "127.0.0.1:" + target } }, r => {
    res.writeHead(r.statusCode, r.headers);
    r.pipe(res);
  });
  up.on("error", e => { if (!res.headersSent) res.writeHead(502); res.end("proxy: " + e.message); });
  req.pipe(up);
  res.on("close", () => up.destroy());
}

http.createServer((req, res) => {
  const m = /^\/proxy\/(\d+)(\/.*)?$/.exec(req.url);
  if (m) {
    if (!proxied.has(Number(m[1]))) { res.writeHead(403); return res.end("Not proxied"); }
    if (!m[2]) { res.writeHead(301, { Location: "/proxy/" + m[1] + "/" }); return res.end(); }
    return proxy(req, res, Number(m[1]), m[2]);
  }
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const rel = p === "/" || p === "/index.html" ? "app/index.html" : p.replace(/^\/+/, "");
  const file = path.join(repo, path.normalize(rel));
  if (!/^(app|dist)\//.test(rel) || !file.startsWith(repo + path.sep)) { res.writeHead(404); return res.end("Not found"); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end("Not found"); }
    // CORS like the CDN (jsDelivr) that exported files load from: fonts from a file:// page need it.
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Content-Length": st.size, "Access-Control-Allow-Origin": "*" });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(file).pipe(res);
  });
}).listen(port, "127.0.0.1", () => console.log("static " + repo + " on " + port + (proxied.size ? ", proxying " + [...proxied].join(", ") : "")));
