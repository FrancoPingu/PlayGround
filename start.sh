#!/usr/bin/env bash
set -euo pipefail
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DIST_DIR="$PROJECT_DIR/dist"
PORT="${PORT:-3000}"
OUTPUT_DIR="/home/runner/work/_temp/omgithub-web"
cd "$PROJECT_DIR"

/usr/bin/time -p mkdir -p "$OUTPUT_DIR"
/usr/bin/time -p npm install --ignore-scripts --no-audit --no-fund
/usr/bin/time -p rm -rf "$DIST_DIR"
/usr/bin/time -p mkdir -p "$DIST_DIR"
/usr/bin/time -p cp index.html franco.jpg "$DIST_DIR/"
/usr/bin/time -p node -e 'const fs=require("node:fs"); const p=process.argv[1]; const d=process.argv[2]; fs.writeFileSync(p, JSON.stringify({project:d,directory:`${d}/dist`}, null, 2)+"\n")' "$OUTPUT_DIR/deployment-output.json" "$PROJECT_DIR"
cd "$DIST_DIR"
exec /usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0
