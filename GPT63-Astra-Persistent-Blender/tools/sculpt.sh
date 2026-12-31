#!/bin/sh
set -eu
cd "$(dirname "$0")"/..
blender -b -t 2 --factory-startup --python-exit-code 1 --python tools/sculpt/export.py -- "$@"
node tools/pack.mjs "$@"
