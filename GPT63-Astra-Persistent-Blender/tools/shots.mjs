import {chromium} from 'playwright-core'
import {execFileSync} from 'node:child_process'
import {performance} from 'node:perf_hooks'
const dev=process.env.RELEASE!=='1'
if(!process.env.SKIP_BUILD)execFileSync(process.execPath,['tools/build.mjs',...(dev?['--dev']:[])],{stdio:'inherit'})
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',
 args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage',
   ...(process.env.ANGLE?['--ozone-platform=headless','--use-gl=angle','--ignore-gpu-blocklist','--use-angle='+process.env.ANGLE]:[])]})
const page=await browser.newPage({viewport:{width:Number(process.env.W)||1280,height:Number(process.env.H)||720},offline:true})
const errors=[]
page.on('pageerror',e=>{errors.push(e);console.error(e)})
page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY|Shader Error/.test(m.text()))errors.push(m.text()); if(errors.length<5&&!/GPU stall/.test(m.text()))console.log(m.text())})
try{
 const start=performance.now()
 await page.goto('file://'+process.cwd()+'/'+(dev?'.work/dev.html?stage':'index.html'))
 await page.waitForFunction(()=>document.body.dataset.ready,undefined,{timeout:180000})
 console.log('ready',((performance.now()-start)/1000).toFixed(2))
 if(process.env.CLEAN)await page.addStyleTag({content:'main{display:none!important}'})
 for(let [i,q] of JSON.parse(process.argv[2]||'[0]').entries()){
   const now=performance.now()
   const stats=dev?await page.evaluate(q=>window.shot(q),typeof q==='number'?{s:q}:q):{}
   const file='.work/'+(process.env.PREFIX||'shot')+i+'.png'
   await page.screenshot({path:file,timeout:180000})
   console.log(file,JSON.stringify(stats),((performance.now()-now)*.001).toFixed(2)+'s')
 }
 if(errors.length)process.exitCode=1
}finally{await browser.close()}
