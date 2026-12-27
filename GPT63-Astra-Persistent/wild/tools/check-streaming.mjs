// Exercise the real Blob worker from a local offline HTML document.
// Compare every transferred byte to the original procedural geometry.
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { strict as assert } from 'node:assert'
import { surveySource } from './survey-bundle.mjs'
const worker = await surveySource()
const code = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
 import {backgroundSurvey,asphaltReach,landReach} from './wild/coast/survey.js'
 import {stripGeometry,sectionLength} from './wild/coast/asphalt.js'
 import {bedrock} from './wild/coast/terrain.js'
 import {centre} from './wild/coast/track.js'
 const pause=ms=>new Promise(r=>setTimeout(r,ms))
 window.verify=async function(){
   const first=8391
   const start=first*sectionLength
   const queue=backgroundSurvey(start)
   if(!queue)throw Error('Missing worker')
   const wait=async n=>{
     const time=performance.now()
     while(queue.ready!==n){
       if(!queue.size||performance.now()-time>120000)throw Error('Worker timeout: '+queue.size+' expected '+n)
       await pause(5)
     }
   }
   let transferMs=0,buildMs=0,bytes=0,cells=0
   centre(start)
   function verify(a,b,label){
     if(!a||a.itemSize!==b.itemSize||a.normalized!==b.normalized||a.array.constructor!==b.array.constructor||a.count!==b.count)throw Error('Layout: '+label)
     const x=new Uint8Array(a.array.buffer),y=new Uint8Array(b.array.buffer)
     bytes+=x.length
     for(let k=0;k<x.length;k++)if(x[k]!==y[k])throw Error('Vertex: '+label+' '+k)
   }
   function compare(tile,side){
     const x=tile*sectionLength,anchor=centre(x)
     let t=performance.now()
     const g=queue.take(tile,side)
     transferMs+=performance.now()-t
     t=performance.now()
     const direct=side===0?stripGeometry(x,anchor):bedrock(x,side,anchor)
     direct.computeBoundingSphere()
     buildMs+=performance.now()-t
     if(!g||!g.boundingSphere.equals(direct.boundingSphere))throw Error('Bounds: '+tile)
     verify(g.index,direct.index,'index')
     for(const [id,attr] of Object.entries(direct.attributes))verify(g.attributes[id],attr,id)
     cells++
   }
   await wait((2*asphaltReach+1)+2*(2*landReach+1))
   for(let k=-landReach;k<=landReach;k++){
     if(Math.abs(k)<=asphaltReach)compare(first+k,0)
     compare(first+k,-1)
     compare(first+k,1)
   }
   for(const current of [first,first+1,first+2,first+3,0,1,2,3,4,5]){
     queue.advance(current*sectionLength)
     await wait(6)
     compare(current+1+asphaltReach,0)
     compare(current+1+landReach,-1)
     compare(current+1+landReach,1)
   }
   const metrics={cells,bytes,buildMs,transferMs,...queue.stats}
   queue.close()
   return metrics
 }
 `,
  },
  bundle: true,
  minify: true,
  write: false,
  target: 'es2022',
  define: { __ASTRA_SURVEY__: JSON.stringify(worker) },
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--disable-dev-shm-usage'],
})
const dir = await mkdtemp(join(tmpdir(), 'astra-tiles-'))
try {
  const page = await browser.newPage({ offline: true })
  const issues = []
  page.on('request', (r) => {
    if (!/^(file:|blob:)/.test(r.url())) issues.push(r.url())
  })
  page.on('pageerror', (e) => issues.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') issues.push(e.text())
  })
  const file = join(dir, 'coast.html')
  await writeFile(
    file,
    '<!doctype html><meta charset="utf-8"><script>' +
      code.outputFiles[0].text.replaceAll('</script', '<\\/script') +
      '</script>',
  )
  await page.goto(pathToFileURL(file).href)
  const stats = await page.evaluate(() => window.verify())
  console.log({ workerBytes: worker.length, ...stats, issues })
  assert.deepEqual(issues, [])
  assert.equal(stats.cells, 91)
  assert.equal(stats.used, stats.cells)
  assert.equal(stats.missed, 0)
  assert.ok(stats.bytes > 1000000)
} finally {
  await browser.close()
  await rm(dir, { recursive: true, force: true })
}
