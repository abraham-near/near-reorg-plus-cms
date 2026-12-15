#!/usr/bin/env bash
# Encodes one film for the site in three codecs, same frames, size and rate as the source (scenes that draw over a film, like Analytics' lift,
# stay registered frame for frame): AV1 (10-bit, the smallest), HEVC (Apple's hardware decoder) and H.264 (plays everywhere).
# Measured on Analytics' rise.mp4 (Dec 15, 2026): 2.36 MB -> AV1 348 KB (VMAF 96.3), HEVC 312 KB (95.5), H.264 836 KB (95.8).
#
#   scripts/encode-film.sh <source.mp4> <out-base> [keyint]
#   scripts/encode-film.sh ~/films/rise-master.mp4 public/analytics/lift/rise-v2     -> rise-v2-av1.mp4, rise-v2-hevc.mp4, rise-v2-h264.mp4
#
# keyint (frames between keyframes) defaults to one per second. Check each output against the source before committing:
#   ffmpeg -i out.mp4 -i source.mp4 -lavfi "[0:v]format=yuv420p[a];[1:v]format=yuv420p[b];[a][b]libvmaf" -f null -   (aim for VMAF >= 95)
# A changed film gets a new name (-v2, -v3…): public/ files are cached for a day.
set -euo pipefail
src="$1"; out="$2"
fps=$(ffprobe -v error -select_streams v:0 -show_entries stream=r_frame_rate -of csv=p=0 "$src" | awk -F/ '{ printf "%d", ($2 ? $1/$2 : $1) + 0.5 }')
key="${3:-$fps}"
ffmpeg -hide_banner -loglevel error -y -i "$src" -map 0:v:0 -an -c:v libsvtav1 -preset 4 -crf 30 -pix_fmt yuv420p10le -g "$key" -svtav1-params tune=0 -movflags +faststart "$out-av1.mp4"
ffmpeg -hide_banner -loglevel error -y -i "$src" -map 0:v:0 -an -c:v libx265 -preset slow -crf 22 -pix_fmt yuv420p -tag:v hvc1 -x265-params "log-level=error:keyint=$key" -movflags +faststart "$out-hevc.mp4"
ffmpeg -hide_banner -loglevel error -y -i "$src" -map 0:v:0 -an -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -g "$key" -movflags +faststart "$out-h264.mp4"
ls -l "$out"-av1.mp4 "$out"-hevc.mp4 "$out"-h264.mp4
