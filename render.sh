#!/bin/bash
# kullanım: render.sh <klasör>
set -e
D=/home/claude/repo/$1; M=/home/claude/stil/paket/stil/motor; cd $D
TOP=$(python3 -c "import json;print(round(sum(c['sure'] for c in json.load(open('sinema.json'))['cekimler']),2))")
ranges=(); a=0; while python3 -c "import sys;sys.exit(0 if $a<$TOP else 1)"; do b=$((a+12)); ranges+=("$a,$b"); a=$b; done
i=0; pids=()
for r in "${ranges[@]}"; do
  i=$((i+1)); node $M/kapsul-render.js sinema.json p$i.mp4 --sayfa sinema.html --aralik $r > p$i.log 2>&1 &
  pids+=($!)
  if [ $((i%2)) -eq 0 ]; then wait ${pids[@]}; pids=(); fi
done
wait
: > liste.txt; for j in $(seq 1 $i); do echo "file 'p$j.mp4'" >> liste.txt; done
ffmpeg -y -loglevel error -f concat -safe 0 -i liste.txt -c copy goruntu.mp4
ffmpeg -y -loglevel error -i karisim.wav -af "volume=8dB,alimiter=limit=0.85:level=disabled" lim.wav
ffmpeg -y -loglevel error -i goruntu.mp4 -i lim.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest final.mp4
ffmpeg -i final.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2 > olcum.txt
echo BITTI >> olcum.txt
