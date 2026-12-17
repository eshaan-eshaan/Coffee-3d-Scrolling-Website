#!/bin/sh
# contact sheet:  sh sheet.sh <dir> <columns> <cell width>
cd "$1" && rm -f sheet.jpg && n=$(ls *.png | wc -l) && i=0 && mkdir -p _s && rm -f _s/* && for f in *.png; do i=$((i+1)); cp "$f" "_s/$(printf %03d $i).png"; done && ffmpeg -y -loglevel error -framerate 1 -i _s/%03d.png -vf "scale=$3:-1,pad=iw+8:ih+8:4:4:white,tile=$2x$(( (n + $2 - 1) / $2 ))" -frames:v 1 -update 1 -q:v 3 sheet.jpg && rm -r _s && echo "$n shots"
