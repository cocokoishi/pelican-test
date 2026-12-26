import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
const js = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  write: false,
  legalComments: 'inline',
})
writeFileSync(
  'index.html',
  readFileSync('src/page.html', 'utf8')
    .replace('COVERDATA', readFileSync('src/cover.webp').toString('base64'))
    .replace(
      'FONTDATA',
      readFileSync('node_modules/@fontsource/nunito/files/nunito-latin-900-italic.woff2').toString(
        'base64',
      ),
    )
    .replace('<!--scene-->', () => '<script>' + js.outputFiles[0].text + '</script>'),
)
