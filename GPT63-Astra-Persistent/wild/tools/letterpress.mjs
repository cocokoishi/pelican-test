import { readFileSync, writeFileSync, readdirSync, rmSync, mkdtempSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const source = process.env.NOTO_DIR || '/usr/share/fonts/opentype/noto'
const marks = new Set(
  ' ！。，：；？、…「」邮局号第单环岛骑行信件来自收件人七十二零壹贰叁肆伍陆柒捌玖–—·°×№↵→←“”‘’（）《》%　★',
)
for (let cp = 32; cp < 127; cp++) marks.add(String.fromCodePoint(cp))
function crawl(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, e.name)
    if (e.name === 'assets' || e.name === 'tools' || e.name === 'test') continue
    if (e.isDirectory()) {
      crawl(path)
      continue
    }
    if (!/\.(html|js|css)$/.test(e.name)) continue
    for (const c of readFileSync(path, 'utf8')) if (c.codePointAt(0) >= 128) marks.add(c)
  }
}
crawl('wild')
const stage = mkdtempSync(join(tmpdir(), 'tide-ink-'))
try {
  const text = join(stage, 'text.txt')
  writeFileSync(text, Array.from(marks).sort().join(''))
  console.log(marks.size, 'characters')
  for (const [save, from] of [
    ['title', 'SerifCJK-Bold'],
    ['interface', 'SansCJK-Regular'],
    ['letter', 'SerifCJK-Regular'],
  ]) {
    const out = 'wild/assets/type/' + save + '.woff2'
    const temp = join(stage, save + '.woff2')
    execFileSync(
      process.env.SUBSET || 'pyftsubset',
      [
        join(source, 'Noto' + from + '.ttc'),
        '--font-number=2',
        '--text-file=' + text,
        '--flavor=woff2',
        '--output-file=' + temp,
        '--layout-features=kern,liga,locl,ccmp',
        '--name-IDs=0,1,2,3,4,5,6,7,8,13,14',
        '--no-recalc-timestamp',
      ],
      { stdio: 'inherit' },
    )
    const data = readFileSync(temp)
    writeFileSync(out, data)
    console.log(out, data.length)
  }
} finally {
  rmSync(stage, { force: true, recursive: true })
}
