import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { build } from 'esbuild'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
mkdirSync('checks', { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/chromium' })
try {
  const p = await browser.newPage()
  const html = readFileSync('index.html', 'utf8')
  await p.setContent(html.slice(0, html.indexOf('<script>')) + '</body></html>')
  const script = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {passport} from './src/passport.js'
 import {journey} from './src/journey.js'
 const trip=journey()
 window.printLog=async seconds=>{
  trip.advance(seconds)
  return passport(trip)
 }
 `,
    },
    bundle: true,
    write: false,
  })
  await p.addScriptTag({ content: script.outputFiles[0].text })
  for (const sec of [0, 11520]) {
    const url = await p.evaluate((s) => window.printLog(s), sec)
    assert.ok(url.startsWith('data:image/jpeg;base64,') && url.length > 100000)
    writeFileSync('checks/log-' + sec + '.jpg', Buffer.from(url.split(',')[1], 'base64'))
  }
  console.log('Route posters exported at start and finish')
} finally {
  await browser.close()
}
