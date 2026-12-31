#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
mkdir -p .work/quarry
c++ -O3 -ffast-math -std=c++17 -fPIC -shared tools/geology/stone.cpp -o .work/quarry/stone.so
OPENBLAS_NUM_THREADS=1 uv run --no-project --with numpy==2.6.0 --with scipy==1.18.1 --with scikit-image==0.26.0 --with fast-simplification==0.2.0 python tools/geology/quarry.py "$@"
if [ "$#" -eq 0 ] || [ "$1" = "--all" ]; then
  node tools/geology/bundle.mjs
fi
