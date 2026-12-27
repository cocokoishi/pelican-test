import { readFileSync } from 'node:fs'
import { build, transform } from 'esbuild'
import { surveySource } from './survey-bundle.mjs'
import { assetTable } from './assets.mjs'

const text = (file) => readFileSync(file, 'utf8')
const escape = (code) => code.replaceAll('</script', '<\\/script')
const cssFiles = ['page']
const families = [
  ['Astra Heavy', 700, 'heading'],
  ['Astra Sans', 400, 'interface'],
]
const parts = (key) => /^(type|mount)\//.test(key)
export async function bundle({ entry = 'wild/main.js', production = true } = {}) {
  const source = text('wild/page.html')
  const extras = assetTable('wild/assets', parts)
  const media = production ? assetTable('wild/assets', (key) => !parts(key)) : {}
  const fonts = families
    .map(
      ([name, weight, id]) =>
        '@font-face{font-family:"' +
        name +
        '";font-style:normal;font-weight:' +
        weight +
        ';font-display:swap;src:url("' +
        extras['type/' + id + '.woff2'] +
        '") format("woff2")}',
    )
    .join('\n')
  const css = cssFiles
    .map((n) => text('wild/ui/' + n + '.css'))
    .join('\n')
    .replace('/* POSTER */', () => 'url("' + extras['mount/enter.jpg'] + '")')
    .replace('/* VERTICAL */', () =>
      extras['mount/portrait.jpg']
        ? 'background-image:url("' + extras['mount/portrait.jpg'] + '");background-position:50% 38%;'
        : '',
    )
  if (fonts.includes('undefined') || css.includes('url("undefined'))
    throw Error('Incomplete type or loading plate')
  const result = await build({
    entryPoints: [entry],
    define: { __ASTRA_SURVEY__: JSON.stringify(production ? await surveySource() : '') },
    write: false,
    bundle: true,
    minify: true,
    target: 'es2022',
    legalComments: 'inline',
    loader: { '.mp3': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl' },
  })
  const style = await transform(css, {
    loader: 'css',
    minify: true,
    target: ['chrome110', 'firefox113', 'safari16.4'],
  })
  const notices = ['THREE-LICENSE.txt', 'wild/MESH-LICENSE.txt', 'wild/FONT-LICENSE.txt', 'wild/ASSETS.md']
    .map(text)
    .join('\n\n')
  const page = source
    .replace('/* TYPE */', () => fonts)
    .replace('/* APP */', () => style.code)
    .replace('/* BUNDLE */', () => escape(result.outputFiles[0].text))
    .replace(
      '</body>',
      () => '<script type="text/plain" id="third-party-notices">' + escape(notices) + '</script></body>',
    )
    .replace('__ASSETS__', () => JSON.stringify(media))
  if (!page.includes('third-party-notices') || /\/\* (APP|TYPE|BUNDLE) \*\/|__ASSETS__/.test(page))
    throw Error('Incomplete HTML')
  return page
}
