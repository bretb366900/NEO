#!/usr/bin/env bash
# 准备项目目录：比赛帧、口播音频、页面模板
# 用法：prepare.sh <项目目录> <比赛视频> <口播文件(音频或白屏视频)>
set -e
P=$1; MATCH=$2; VO=$3
HERE=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$P/frames" "$P/lib"
cp "$HERE"/lib/*.js "$P/lib/"
cp "$HERE/../assets/index.html" "$P/index.html"
cp "$MATCH" "$P/match.mp4"
ffmpeg -v error -y -i "$P/match.mp4" -vf fps=30 -q:v 3 "$P/frames/f%05d.jpg"
ffmpeg -v error -y -i "$VO" -vn -ac 1 -ar 48000 "$P/voice48.wav"
ffmpeg -v error -y -i "$P/voice48.wav" -c:a aac -b:a 192k "$P/voice.m4a"
echo "frames: $(ls "$P/frames" | wc -l)  (写进 edit-script.js 的 frameCount)"
ffprobe -v error -show_entries stream=width,height -of csv=p=0 -select_streams v "$P/match.mp4"
echo "voice seconds: $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$P/voice48.wav")"
