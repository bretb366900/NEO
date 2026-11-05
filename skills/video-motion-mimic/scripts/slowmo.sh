#!/usr/bin/env bash
# 生成慢放插帧（90fps）：slowmo.sh <项目目录> <新目录名如 slow1> <开始秒> <时长秒>
# 用新目录名（目录里不要有旧帧）。时长要覆盖慢放段用到的全部原片时间（包括一直播到球进网的部分）。
set -e
mkdir -p "$1/$2"
ffmpeg -v error -y -ss "$3" -t "$4" -i "$1/match.mp4" -vf "minterpolate=fps=90:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1" -q:v 3 "$1/$2/s%04d.jpg"
echo "$2: start=$3 count=$(ls "$1/$2" | wc -l)"
