#!/bin/sh
set -eu
cd "$(dirname "$0")"/..
mkdir -p .work
python3 - <<'PY'
from pathlib import Path
texts=''.join(p.read_text() for p in Path('src').rglob('*') if p.suffix in ['.js','.html'])
Path('.work/characters.txt').write_text(''.join(sorted({c for c in texts if ord(c)>255})))
PY
uv run --no-project --with fonttools --with brotli pyftsubset \
  /usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc --font-number=2 \
  --text-file=.work/characters.txt --output-file=assets/display.woff2 --flavor=woff2 --no-hinting
