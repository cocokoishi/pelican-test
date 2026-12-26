import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'

const js = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  loader: { '.webp': 'dataurl', '.mp3': 'dataurl' },
  write: false,
  legalComments: 'inline',
})
const template = readFileSync('src/page.html', 'utf8')
const icon = template
  .match(/<svg viewBox="0 0 52 52"[\s\S]*?<\/svg>/)[0]
  .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
const base64 = (name) => readFileSync(name).toString('base64')
const licenses = ['THREE-LICENSE.txt', 'FONT-LICENSE.txt']
  .map((name) => readFileSync(name, 'utf8'))
  .join('\n')
const page = template
  .replace(
    '</head>',
    '<link rel="icon" href="data:image/svg+xml;base64,' +
      Buffer.from(icon).toString('base64') +
      '"></head>',
  )
  .replace(
    '</style>',
    () =>
      readFileSync('src/flight/flight.css', 'utf8') +
      '\n' +
      readFileSync('src/encounters/gallery.css', 'utf8') +
      '\n' +
      readFileSync('src/encounters/cinema.css', 'utf8') +
      '\n' +
      readFileSync('src/folio/book.css', 'utf8') +
      '\n' +
      readFileSync('src/planet/planet.css', 'utf8') +
      '\n' +
      readFileSync('src/ridge/ridge.css', 'utf8') +
      '\n' +
      readFileSync('src/viewfinder.css', 'utf8') +
      '\n</style>',
  )
  .replace('COVERDATA', base64('src/cover.webp'))
  .replace('FONTDATA', base64('node_modules/@fontsource/nunito/files/nunito-latin-900-italic.woff2'))
  .replace(
    '<!--scene-->',
    () =>
      '<script>' +
      js.outputFiles[0].text +
      '</script>\n<script type="text/plain" id="third-party-notices">\n' +
      licenses +
      '</script>',
  )

if (!page.includes('third-party-notices') || /COVERDATA|FONTDATA/.test(page)) {
  throw new Error('Incomplete HTML bundle')
}
writeFileSync('index.html', page)
