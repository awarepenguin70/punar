#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ -s demo/Punar-Live.mp4 ]]; then export VITE_DEMO=1; fi
(cd frontend && npx --no-install tsc && npx --no-install vite build)
python -m hosted.build --pages
node hosted/test.mjs
node backend/sarvam_proxy/worker/stream.test.mjs
node --experimental-strip-types hosted/learner.test.mjs
if [[ -s demo/Punar-Live.mp4 ]]; then cp demo/Punar-Live.mp4 frontend/dist/demo.mp4; fi
cp cloudflare/pages.js frontend/dist/_worker.js
printf '%s' '{"version":1,"include":["/api/*","/health"],"exclude":[]}' > frontend/dist/_routes.json
printf '%s\n' '/*' '  Permissions-Policy: microphone=(self), camera=()' '  X-Content-Type-Options: nosniff' '  Referrer-Policy: strict-origin-when-cross-origin' '  X-Frame-Options: DENY' > frontend/dist/_headers
