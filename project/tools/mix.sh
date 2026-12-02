#!/usr/bin/env bash
# Final audio mix + mux.
#   tools/mix.sh <silent_video.mp4> <out.mp4> full      → voice + music + ambience + sfx
#   tools/mix.sh <silent_video.mp4> <out.mp4> nomusic   → ambience + sfx only (no music, no voice)
#   tools/mix.sh <silent_video.mp4> <out.mp4> novoice   → music + ambience + sfx
# Voice = out/audio/voice.wav (ElevenLabs file already placed at VO offset, see tools/place_voice.sh).
# The voice is the lead element: music and ambience are side-chain ducked under it and the music gets a
# 2–4 kHz presence dip so the voice never fights the beat. Loudness: −14 LUFS, true peak −1.5 dBTP.
set -e
cd "$(dirname "$0")/.."
V="$1"; OUT="$2"; MODE="${3:-full}"
A=out/audio
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V")
case "$MODE" in
full)
  ffmpeg -v error -y -i "$V" -i $A/music.wav -i $A/ambience.wav -i $A/sfx.wav -i $A/voice.wav -filter_complex "
    [4:a]aformat=sample_rates=48000:channel_layouts=stereo,highpass=f=70,acompressor=threshold=0.1:ratio=3:attack=5:release=120,volume=1.7,asplit=3[vo][sc1][sc2];
    [1:a]volume=0.34,equalizer=f=3000:width_type=o:w=1.5:g=-5,equalizer=f=250:width_type=o:w=1:g=-2[m0];
    [m0][sc1]sidechaincompress=threshold=0.02:ratio=6:attack=30:release=450[m];
    [2:a]volume=0.6[a0];[a0][sc2]sidechaincompress=threshold=0.02:ratio=3:attack=30:release=500[a];
    [3:a]volume=0.75[s];
    [vo][m][a][s]amix=inputs=4:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[out]" \
    -map 0:v -map "[out]" -c:v copy -c:a aac -b:a 256k -t "$DUR" -movflags +faststart "$OUT" ;;
novoice)
  ffmpeg -v error -y -i "$V" -i $A/music.wav -i $A/ambience.wav -i $A/sfx.wav -filter_complex "
    [1:a]volume=0.5[m];[2:a]volume=0.7[a];[3:a]volume=0.8[s];
    [m][a][s]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[out]" \
    -map 0:v -map "[out]" -c:v copy -c:a aac -b:a 256k -t "$DUR" -movflags +faststart "$OUT" ;;
nomusic)
  ffmpeg -v error -y -i "$V" -i $A/ambience.wav -i $A/sfx.wav -filter_complex "
    [1:a]volume=0.8[a];[2:a]volume=0.8[s];
    [a][s]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[out]" \
    -map 0:v -map "[out]" -c:v copy -c:a aac -b:a 256k -t "$DUR" -movflags +faststart "$OUT" ;;
esac
echo "$OUT"
