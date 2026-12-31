#!/bin/sh
set -eu
cd "$(dirname "$0")"/..
# Debian builds link against the system Python. Keep uv shims from
# supplying an incompatible _ctypes binary to the embedded interpreter.
if [ "$(command -v blender)" = /usr/bin/blender ] && [ -d /usr/share/blender/scripts ]; then
  export PYTHONHOME=/usr
fi
blender -b -t 2 --factory-startup --python-exit-code 1 --python tools/sculpt/export.py -- "$@"
node tools/pack.mjs "$@"
