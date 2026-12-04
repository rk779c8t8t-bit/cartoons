#!/usr/bin/env bash
# Проверка готового MP4: параметры, длительность, чёрные/застывшие кадры, громкость, синхронизация.
set -euo pipefail
F="${1:-out/navi-trailer.mp4}"
echo "== Поток =="
ffprobe -v error -show_entries stream=codec_type,codec_name,width,height,r_frame_rate,pix_fmt,sample_rate,channels -show_entries format=duration -of default=nw=1 "$F"
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$F")
awk -v d="$DUR" 'BEGIN{ if (d>90.0) {print "FAIL: длительность " d " > 90 c"; exit 1} else print "OK: длительность " d " c" }'
echo "== Декодирование без ошибок =="
ERR=$(ffmpeg -v error -i "$F" -f null - 2>&1 | wc -l); echo "ошибок декодера: $ERR"
echo "== Чёрные участки (ожидаются только начало 0–~0.3 c и финальное затухание) =="
ffmpeg -hide_banner -i "$F" -vf "blackdetect=d=0.3:pic_th=0.98:pix_th=0.06" -an -f null - 2>&1 | grep -o "black_start.*" || echo "нет"
echo "== Застывшие кадры > 2 c =="
ffmpeg -hide_banner -i "$F" -vf "freezedetect=n=0.001:d=2" -an -f null - 2>&1 | grep -o "freeze_.*" || echo "нет"
echo "== Громкость (EBU R128) =="
ffmpeg -hide_banner -i "$F" -af ebur128 -vn -f null - 2>&1 | grep -E "^\s+(I|LRA|Peak):" || true
ffmpeg -hide_banner -i "$F" -af "ebur128=peak=true" -vn -f null - 2>&1 | grep -A1 "True peak" | tail -1
echo "== Синхронизация: начало первой реплики (ожидается ≈ 1.2 c) =="
ffmpeg -hide_banner -i public/audio/voiceover.wav -af silencedetect=noise=-40dB:d=0.5 -f null - 2>&1 | grep -m1 silence_end
