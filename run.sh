#!/bin/sh
# Local preview. The page fetches dialogos.yaml, so it needs a real HTTP
# server: opening index.html directly with file:// will not work.
set -e
cd "$(dirname "$0")"
echo "→ http://localhost:8000"
exec python3 -m http.server 8000
