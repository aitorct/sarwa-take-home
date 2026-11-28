#!/bin/zsh
# Extracts a recording's frames as recorded, with their presentation times in ms.
# Usage: extract-frames.sh <video> <out dir>
# screenrecord and simctl write a frame only when the screen changes, so times.txt keeps their own
# times; removal-frames.py reads it from the frames' directory.
set -e
video=$1; out=$2
rm -rf "$out"; mkdir -p "$out"
ffmpeg -v error -i "$video" -fps_mode passthrough "$out/f%04d.png"
ffprobe -v error -select_streams v:0 -show_entries frame=pts_time -of csv=p=0 "$video" \
  | awk '{ printf "%.1f\n", $1 * 1000 }' > "$out/times.txt"
echo "$(ls "$out" | grep -c png) frames, $(wc -l < "$out/times.txt" | tr -d ' ') times"
