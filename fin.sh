#!/bin/bash
cd /home/claude/repo/$1
ffmpeg -y -loglevel error -i karisim.wav -af "volume=5.5dB,alimiter=limit=0.76:level=disabled:attack=2:release=60" lim2.wav
ffmpeg -y -loglevel error -i goruntu.mp4 -i lim2.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest video.mp4
ffmpeg -i video.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,duration -of csv=p=0 video.mp4
