import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const source=`
import {WebGLRenderer,DataUtils} from 'three'
import {swell,seedSpectrum,size,bands} from './src/world/swell.js'
const r=new WebGLRenderer()
r.setSize(16,16)
const sea=swell()
const data=seedSpectrum()
const results=[]
for(const t of [0,2.781,113.482]){
 const {resolved}=sea.update(r,t,true)
 for(let band=0;band<3;band++){
   const out=new Uint16Array(size*size*4)
   r.readRenderTargetPixels(resolved,0,0,size,size,out,undefined,band)
   let energy=0,maxError=0,fold=0
   for(let i=0;i<out.length;i+=4) {
     energy+=DataUtils.fromHalfFloat(out[i])**2
     fold=Math.max(fold,DataUtils.fromHalfFloat(out[i+3]))
   }
   for(const [i,j] of [[13,17],[6,92],[122,13],[40,1]]){
     let sum=0
     for(let y=0;y<size;y++)for(let x=0;x<size;x++){
       const a=((band*size+y)*size+x)*4
       const phase=2*Math.PI*(x*i+y*j)/size+t*data[a+2]
       sum+=data[a]*Math.cos(phase)-data[a+1]*Math.sin(phase)
     }
     const h=DataUtils.fromHalfFloat(out[(i+j*size)*4])
     maxError=Math.max(maxError,Math.abs(h-sum))
   }
   results.push({t,band,rms:Math.sqrt(energy)/size,fold,error:maxError/bands[band][2]})
 }
}
window.results=results
`
const code=await build({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,format:'iife',write:false})
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',
 args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage',
   ...(process.env.ANGLE?['--ozone-platform=headless','--use-gl=angle','--ignore-gpu-blocklist','--use-angle='+process.env.ANGLE]:[])]})
try{
 const page=await browser.newPage({offline:true})
 const errors=[]
 page.on('console',m=>{if(/GL_INVALID|GL_OUT_OF_MEMORY/.test(m.text())||m.type()==='error'){
   errors.push(m.text());if(errors.length<6)console.log(m.text().slice(0,1357))
 }})
 page.on('pageerror',e=>{errors.push(e);console.log(e.message)})
 await page.addScriptTag({content:code.outputFiles[0].text})
 const results=await page.evaluate(()=>window.results)
 console.table(results)
 assert.ok(!errors.length)
 assert.equal(results.length,9)
 for(const {error,fold} of results){
   assert.ok(error<.024)
   assert.ok(fold>.04&&fold<1.85)
 }
}finally{await browser.close()}
