#!/bin/bash
# preview.sh "t1,t2,..." out.jpg [cols] [w] : renders stills with 4 workers and tiles them
cd "$(dirname "$0")/.."; T=$1; O=$2; COL=${3:-8}; TW=${4:-250}; D=$(mktemp -d "$WORK/pv.XXXX")
for i in 0 1 2 3; do L=$(python3 -c "import sys;print(','.join(sys.argv[1].split(',')[$i::4]))" "$T"); [ -n "$L" ] && W=${RW:-360} H=${RH:-640} node tools/render.mjs times "$L" $D & done; wait
ffmpeg -v error -y -pattern_type glob -i "$D/t*.jpg" -vf "scale=$TW:-1,tile=${COL}x${ROWS:-3}" "$O"
