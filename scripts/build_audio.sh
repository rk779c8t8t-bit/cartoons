#!/usr/bin/env bash
# Builds public/audio/music/music_bed.wav — the background music bed, synced to the voiceover timeline
# and automatically ducked (sidechain compression) wherever the narrator speaks.
# The voiceover itself is NOT processed here: it is played untouched by Remotion at volume 1.0.
set -euo pipefail
cd "$(dirname "$0")/.."
M=public/audio/music
VO=public/audio/voiceover.mp3
TOTAL=168            # composition length in seconds (voiceover 164.75 s + visual ending)

# "Instrumental-ish" filter: bass from the mid channel + stereo side channel (centre-panned rap vocals cancel out)
instr() { echo "asplit[$1m][$1s];[$1m]pan=stereo|c0=0.5*c0+0.5*c1|c1=0.5*c0+0.5*c1,lowpass=f=160[$1lo];[$1s]pan=stereo|c0=0.6*c0-0.6*c1|c1=0.6*c1-0.6*c0,highpass=f=160[$1hi];[$1lo][$1hi]amix=inputs=2:normalize=0"; }

# section: file  src_offset  timeline_start  duration  gain  extra-filter
seg() { # $1 label  $2 src_offset  $3 timeline_start  $4 duration  $5 gain  $6 extra filter
  local d; d=$(echo "$3*1000/1"|bc)
  echo "[$1in]atrim=start=$2:duration=$4,asetpts=PTS-STARTPTS,$(instr $1),volume=$5${6:+,$6},afade=t=in:d=1.2,afade=t=out:st=$(echo "$4-1.4"|bc):d=1.4,adelay=$d|$d[$1]"
}
#      label src  start  dur   gain  extra
FC="$(seg a 0    0     58.3  1.0);$(seg b 2 56.9 35.0 0.55);$(seg c 1 90.6 11.6 0.9 'lowpass=f=1800');$(seg d 0 100.6 41.6 0.6);$(seg e 47 141.0 27 0.6 'afade=t=out:st=23:d=4')"
# map inputs
FC="${FC//\[ain\]/[0:a]}"; FC="${FC//\[bin\]/[1:a]}"; FC="${FC//\[cin\]/[2:a]}"; FC="${FC//\[din\]/[3:a]}"; FC="${FC//\[ein\]/[4:a]}"
FC="$FC;[a][b][c][d][e]amix=inputs=5:normalize=0:duration=longest,apad=whole_dur=$TOTAL,atrim=duration=$TOTAL[mus]"
# sidechain ducking: voiceover drives the compressor on the music
FC="$FC;[5:a]aformat=channel_layouts=stereo,apad=whole_dur=$TOTAL[sc];[mus][sc]sidechaincompress=threshold=0.015:ratio=10:attack=15:release=450:makeup=1[duck];[duck]volume=0.5,alimiter=limit=0.6[out]"

ffmpeg -v error -y \
  -i $M/lose_yourself.mp3 -i $M/without_me.mp3 -i $M/lose_yourself.mp3 -i $M/not_afraid.mp3 -i $M/till_i_collapse.mp3 \
  -i $VO -filter_complex "$FC" -map "[out]" -ar 48000 -ac 2 $M/music_bed.wav
echo "music bed -> $M/music_bed.wav"
