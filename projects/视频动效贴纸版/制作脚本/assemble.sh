#!/bin/bash
# Joins the rendered segments into the 4:3 final cut with subtitles and audio.
set -e
cd "$(dirname "$0")"
OUT=${1:-final.mp4}
NAMES=$(node -e "console.log(require('./segments.js').map(s=>s.name+':'+s.cropX).join(' '))")
IN=""; F=""; i=0
for nc in $NAMES; do n=${nc%%:*}; x=${nc##*:}
  IN="$IN -i seg/$n.mp4"
  if [ "$x" = "undefined" ]; then F="$F[$i:v]scale=1440:1080,setsar=1,fps=30[v$i];"; else F="$F[$i:v]crop=1450:1088:$((x*2)):0,scale=1440:1080:flags=lanczos,setsar=1,fps=30[v$i];"; fi
  i=$((i+1))
done
CAT=""; for j in $(seq 0 $((i-1))); do CAT="$CAT[v$j]"; done
A=$i; B=$((i+1)); C=$((i+2))
ffmpeg -v error -y $IN -i vo.wav -i bsrc.wav -i sfx_track.wav -filter_complex "$F${CAT}concat=n=$i:v=1:a=0[vc];[vc]ass=subs.ass:fontsdir=fonts[v];\
[$A:a]aformat=channel_layouts=stereo,volume=1.0[vo];\
[$B:a]atrim=7.6:12.6,asetpts=PTS-STARTPTS,volume=0.22,afade=t=in:d=0.4,afade=t=out:st=3.4:d=1.6,adelay=50200|50200[amb];\
[$B:a]atrim=0.4:10.5,asetpts=PTS-STARTPTS,volume=0.32,afade=t=in:d=0.5,afade=t=out:st=8.6:d=1.5,adelay=58680|58680[amb2];\
[$C:a]volume=1.0[sfx];[vo][amb][amb2][sfx]amix=inputs=4:normalize=0:duration=longest,alimiter=limit=0.95[a]" \
  -map "[v]" -map "[a]" -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -t 68.78 "$OUT"
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height -of compact "$OUT"
