#!/bin/sh
set -eu
cd "$(dirname "$0")"/../..
mkdir -p .work assets/cloud
g++ -O3 -ffast-math -std=c++17 -fopenmp tools/weather/clouds.cpp -lwebp -o .work/clouds
for seed in 4 5 6 7 12 17 10 15; do
  width=1080
  case "$seed" in
    4|5|7) width=1536 ;;
    6|10) width=896 ;;
  esac
  .work/clouds "$seed" "$width" "assets/cloud/$seed.webp" ".work/proof-$seed.webp"
done
g++ -std=c++17 -O3 -ffast-math -fopenmp tools/weather/vapour.cpp -lwebp -o .work/vapour
.work/vapour
