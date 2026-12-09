#!/usr/bin/env bash
# Final master: renders the film in chunks (video only), concatenates them losslessly,
# then muxes the ORIGINAL audio excerpt (00:44.000–01:25.000) once — no resampling of the
# timeline, no tempo/pitch change, sample-accurate sync.
#   scripts/render-final.sh [comp] [chunks]       e.g. scripts/render-final.sh LastDecember 3
#   CHUNK=2 scripts/render-final.sh               (render only chunk 2, e.g. to resume)
#   CONCAT_ONLY=1 scripts/render-final.sh         (just concat + mux existing chunks)
set -euo pipefail
cd "$(dirname "$0")/.."
COMP=${1:-LastDecember}
N=${2:-3}
TOTAL=1230
OUT=out/chunks/$COMP; mkdir -p "$OUT"
NAME=$([ "$COMP" = LastDecember ] && echo the-last-december_9x16 || echo "the-last-december_${COMP#LastDecember-}")
node scripts/render.mjs --bundle-only >/dev/null
per=$(( (TOTAL + N - 1) / N ))
if [ -z "${CONCAT_ONLY:-}" ]; then
  for ((i=0;i<N;i++)); do
    [ -n "${CHUNK:-}" ] && [ "$CHUNK" != "$i" ] && continue
    a=$(( i * per )); b=$(( (i+1) * per - 1 )); [ $b -ge $TOTAL ] && b=$(( TOTAL - 1 ))
    echo "chunk $i: frames $a-$b"
    node scripts/render.mjs --bundle out/bundle --comp "$COMP" --frames "$a-$b" --muted --out "$OUT/part_$i.mp4" --concurrency "${CONCURRENCY:-4}"
  done
fi
ls "$OUT"/part_*.mp4 | sort -V | sed "s|^|file '$PWD/|; s|$|'|" > "$OUT/list.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$OUT/list.txt" -c copy "$OUT/video.mp4"
ffmpeg -v error -y -i "$OUT/video.mp4" -ss 44 -t 41 -i assets/audio/back-to-friends.mp3 \
  -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 320k -ar 44100 -movflags +faststart -shortest "out/$NAME.mp4"
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate,bit_rate -of compact "out/$NAME.mp4"
echo "-> out/$NAME.mp4"
