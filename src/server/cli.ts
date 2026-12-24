// markdrawdown serve | mcp | mdns | export | site: see `markdrawdown help`.
import path from "node:path";
import { ENV, MDNS, SERVER, VERSION } from "../core/config";
import { announcer, validName } from "./mdns";
import { run as runMcp } from "./mcp";
import { exportFile, site } from "./publish";
import { createServer } from "./server";

const HELP = `MarkDrawDown: Markdown notes with code, math, diagrams, charts, slideshows and sketches.

  markdrawdown serve  [--notes DIR] [--port ${SERVER.port}] [--host 0.0.0.0] [--mdns NAME]   the app and the notes over HTTP
  markdrawdown mcp    [--notes DIR]                                   an MCP server (stdio) for assistants
  markdrawdown mdns   [--name ${MDNS.name}]                                 only announce NAME.local on the home network
  markdrawdown export [--notes DIR] --out FILE [--group G/ | --note PATH] [--zip] [--title T]
                 one .mdd.html file to open anywhere, or the files as a .zip (--zip, or FILE ending in .zip)
  markdrawdown site   [--notes DIR] --out DIR [--title T]             a read-only website of the notes

The notes folder defaults to $${ENV.notes}, else ${SERVER.notes}. The server also reads:
  ${ENV.port}, ${ENV.host}            where to listen (default ${SERVER.host}:${SERVER.port})
  ${ENV.password}    ask for this password (HTTP Basic, any user name)
  ${ENV.assistant}   a command for the in-page chat; it reads the request on stdin, writes the note on stdout
  ${ENV.readOnly}=1  nothing can be changed from the page
  ${ENV.mdns}=NAME   answer for NAME.local on the home network (multicast DNS)
`;

function main(argv: string[]) {
  const args = [...argv];
  const cmd = args[0] && !args[0].startsWith("-") ? args.shift()! : "help";
  const opt = (name: string, fallback = "") => { const i = args.indexOf("--" + name); return i >= 0 && args[i + 1] != null ? args[i + 1] : fallback; };
  const notes = path.resolve(opt("notes", process.env[ENV.notes] || SERVER.notes));
  const onStop = (fn: () => Promise<unknown>) => { for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => fn().then(() => process.exit(0))); };
  const mdnsOf = (name: string) => {
    if (!validName(name)) throw new Error("An mDNS name is one label: lowercase letters, digits and dashes (got \"" + name + "\").");
    return announcer({ name, log: (...a) => console.error(...a) });
  };

  if (cmd === "serve") return (async () => {
    const port = Number(opt("port", process.env[ENV.port] || String(SERVER.port)));
    const host = opt("host", process.env[ENV.host] || SERVER.host);
    const mdnsName = opt("mdns", process.env[ENV.mdns] || "");
    const mdns = mdnsName ? mdnsOf(mdnsName) : null;
    const { server, store, close } = await createServer({ notes, log: (...a) => console.error(...a) });
    server.listen(port, host, async () => {
      console.log("MarkDrawDown " + VERSION + ": " + store.index.size + " notes in " + notes);
      console.log("Open http://" + (host === "0.0.0.0" ? "localhost" : host) + ":" + port + "/");
      if (mdns && await mdns.start()) console.log("Also at http://" + mdns.host + (port === 80 ? "" : ":" + port) + "/");
      if (process.env[ENV.assistant]) console.log("Assistant: " + process.env[ENV.assistant]!.split(" ")[0]);
      if (process.env[ENV.password]) console.log("A password is required.");
    });
    onStop(async () => { await mdns?.close(); await close(); });
  })();
  if (cmd === "mdns") return (async () => {
    const mdns = mdnsOf(opt("name", process.env[ENV.mdns] || MDNS.name));
    if (!(await mdns.start())) process.exit(1);
    console.log("Announcing " + mdns.host + " on the home network.");
    onStop(() => mdns.close());
  })();
  if (cmd === "mcp") return runMcp({ notes });
  if (cmd === "export" || cmd === "site") {
    const out = opt("out");
    if (!out) { console.error("--out is required.\n\n" + HELP); process.exit(2); }
    const o = { notes, out: path.resolve(out), group: opt("group"), note: opt("note"), title: opt("title"), zip: args.includes("--zip") };
    return (cmd === "export" ? exportFile(o) : site(o)).then(r => console.log(r));
  }
  process.stdout.write(HELP);
  process.exit(cmd === "help" || cmd === "--help" ? 0 : 2);
}

Promise.resolve().then(() => main(process.argv.slice(2))).catch(e => { console.error((e as Error).message || e); process.exit(1); });
