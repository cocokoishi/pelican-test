#!/bin/sh
# Optional accelerated backend. Pass the same flags as to tools/sculpt.sh.
set -eu
cd "$(dirname "$0")"/../..
mkdir -p .work
base=${EMBREE_PREFIX:-/usr}
libs=${EMBREE_LIB:-$base/lib/$(c++ -dumpmachine)}
c++ -O3 -std=c++17 -fPIC -fopenmp -shared tools/sculpt/occlusion.cpp \
  -I"$base/include" -L"$libs" -Wl,-rpath,"$libs" -lembree4 -o .work/libvertigo-ao.so
export VERTIGO_EMBREE="$PWD/.work/libvertigo-ao.so"
exec tools/sculpt.sh "$@"
