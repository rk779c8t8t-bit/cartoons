#!/bin/bash
# assemble.sh framesdir song.mp3 out.mp4 : H.264 master, 1080x1920, 30 fps, original audio
set -e
ffmpeg -v error -y -framerate 30 -start_number 0 -i "$1/f%05d.jpg" -i "$2" -map 0:v -map 1:a -map_metadata -1 \
 -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset medium -crf "${CRF:-18}" -maxrate 24M -bufsize 48M -profile:v high -tune grain \
 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 320k -movflags +faststart -shortest "$3"
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,duration -of compact "$3"
