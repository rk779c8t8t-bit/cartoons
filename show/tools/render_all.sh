#!/bin/bash
# render_all.sh outdir [first last] : 4 interleaved workers; resumable (existing frames are skipped)
cd "$(dirname "$0")/.."; for i in 0 1 2 3; do node tools/render.mjs frames $(( ${2:-0} + i )) ${3:-2942} 4 "$1" & done; wait
