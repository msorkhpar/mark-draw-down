#!/usr/bin/env bash
# Runs the MarkDrawDown browser tests against a repository (default: the one this folder is in).
#   ./run.sh [REPO_DIR] [playwright test arguments...]   (REPO_DIR: a folder with bin/markdrawdown.js)
# Starts its own servers on fresh copies of REPO_DIR/examples/notes (ports E2E_PORT_BASE..+3, default 4661-4664),
# runs the tests, and stops only the servers it started. See README.md for the Docker command.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO="$HERE/../.."
if [[ $# -gt 0 && -f "$1/bin/markdrawdown.js" ]]; then REPO="$1"; shift; fi
REPO="$(cd "$REPO" && pwd)"
BASE="${E2E_PORT_BASE:-4661}"
P_MAIN=$BASE P_WRITE=$((BASE + 1)) P_RO=$((BASE + 2)) P_STATIC=$((BASE + 3))

[[ -f "$REPO/bin/markdrawdown.js" && -d "$REPO/examples/notes" ]] || { echo "Not an MarkDrawDown repository: $REPO" >&2; exit 2; }
if [[ ! -f "$REPO/dist/markdrawdown.js" ]]; then echo "Building $REPO/dist"; (cd "$REPO" && node build.js); fi
if [[ ! -d "$HERE/node_modules/@playwright/test" ]]; then (cd "$HERE" && npm install --no-audit --no-fund --loglevel=error); fi

WORK="$(mktemp -d "${E2E_TMP:-${TMPDIR:-/tmp}}/markdrawdown-e2e.XXXXXX")"
PIDS=()
cleanup() {
  for pid in "${PIDS[@]}"; do kill "$pid" 2>/dev/null || true; done
  wait 2>/dev/null || true
  if [[ -z "${E2E_KEEP:-}" ]]; then rm -rf "$WORK"; else echo "Kept $WORK"; fi
}
trap cleanup EXIT

for p in $P_MAIN $P_WRITE $P_RO $P_STATIC; do
  node -e 'const s=require("net").createServer();s.once("error",()=>process.exit(1));s.listen(+process.argv[1],"127.0.0.1",()=>s.close())' "$p" \
    || { echo "Port $p is in use: stop what is on it, or set E2E_PORT_BASE." >&2; exit 2; }
done
for n in main write ro; do cp -r "$REPO/examples/notes" "$WORK/notes-$n"; done

serve() {  # name port [env...]
  local name=$1 port=$2; shift 2
  (cd "$REPO" && exec env MDD_RESCAN_SECONDS=1 "$@" node bin/markdrawdown.js serve --notes "$WORK/notes-$name" --port "$port" --host 127.0.0.1) \
    >"$WORK/$name.log" 2>&1 &
  PIDS+=($!)
}
serve main "$P_MAIN"
serve write "$P_WRITE" MDD_ASSISTANT="node $HERE/fake-assistant.js" FAKE_ASSISTANT_DELAY="${FAKE_ASSISTANT_DELAY:-600}"
serve ro "$P_RO" MDD_READONLY=1
node "$HERE/static-server.js" "$REPO" "$P_STATIC" "$P_MAIN,$P_WRITE" >"$WORK/static.log" 2>&1 &
PIDS+=($!)

for p in $P_MAIN $P_WRITE $P_RO $P_STATIC; do
  for i in $(seq 1 100); do
    node -e 'fetch("http://127.0.0.1:"+process.argv[1]+"/dist/markdrawdown.js").then(r=>process.exit(r.ok?0:1),()=>process.exit(1))' "$p" && break
    [[ $i == 100 ]] && { echo "Server on port $p did not start:" >&2; cat "$WORK"/*.log >&2; exit 1; }
    sleep 0.1
  done
done

export E2E_REPO="$REPO" E2E_WORK="$WORK"
export E2E_MAIN="http://127.0.0.1:$P_MAIN" E2E_WRITE="http://127.0.0.1:$P_WRITE" E2E_RO="http://127.0.0.1:$P_RO" E2E_STATIC="http://127.0.0.1:$P_STATIC"
export E2E_PROXY_WRITE="http://127.0.0.1:$P_STATIC/proxy/$P_WRITE"
export E2E_NOTES_MAIN="$WORK/notes-main" E2E_NOTES_WRITE="$WORK/notes-write" E2E_NOTES_RO="$WORK/notes-ro"
cd "$HERE"
start=$(date +%s)
set +e
npx playwright test "$@"
code=$?
set -e
echo "Suite took $(( $(date +%s) - start )) s (servers on $P_MAIN-$P_STATIC, repo $REPO)."
exit $code
