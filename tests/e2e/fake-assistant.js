#!/usr/bin/env node
// A stand-in for MDD_ASSISTANT in the e2e tests: reads the whole request on stdin (as a real command must), then
// prints a fixed note in chunks, slowly, so the page's streaming can be watched. No AI is called.
//   FAKE_ASSISTANT_DELAY  ms between chunks (default 600)
const delay = Number(process.env.FAKE_ASSISTANT_DELAY || 600);
const CHUNKS = [
  "# Streamed answer\n\n",
  "First paragraph of the fake draft, ",
  "written in several pieces.\n\n",
  "## Second section\n\n",
  "- one point\n- another point\n\n",
  "Last line: FAKE-ASSISTANT-DONE.\n",
];
let input = "";
process.stdin.on("data", d => { input += d; });
process.stdin.on("end", async () => {
  process.stderr.write("Reading the request (" + input.length + " characters)\n");
  for (const c of CHUNKS) {
    await new Promise(r => setTimeout(r, delay));
    process.stdout.write(c);
  }
});
