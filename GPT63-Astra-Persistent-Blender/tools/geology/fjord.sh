#!/bin/sh
set -eu
cd "$(dirname "$0")"/../..
mkdir -p .work/fjord assets/terrain
node tools/geology/massifs.mjs
node tools/geology/clearance.mjs
g++ -O3 -fopenmp -std=c++17 -Wall -Wextra tools/geology/fjord.cpp -o .work/fjord/erode -lwebp
OMP_NUM_THREADS=2 .work/fjord/erode "$@"
