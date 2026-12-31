import {chromium} from 'playwright-core'
import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync,writeFileSync,renameSync} from 'node:fs'
import {performance} from 'node:perf_hooks'

const dev=process.env.RELEASE!=='1'
const frames=JSON.parse(process.argv[2]||'[0]')
const viewport={width:Number(process.env.W)||1280,height:Number(process.env.H)||720}
const files=frames.map((_,i)=>'.work/'+(process.env.PREFIX||'shot')+(i+Number(process.env.OFFSET||0))+'.png')
const errors=[]
if(!process.env.SKIP_BUILD)execFileSync(process.execPath,['tools/build.mjs',...(dev?['--dev']:[])],{stdio:'inherit'})

function complete(file){
  if(!existsSync(file))return false
  const bytes=readFileSync(file)
  return bytes.length>50&&bytes.readUInt32BE(0)===0x89504e47&&
    bytes.readUInt32BE(16)===viewport.width&&bytes.readUInt32BE(20)===viewport.height&&
    bytes.toString('ascii',bytes.length-8,bytes.length-4)==='IEND'
}
let i=0,restarts=0
const skip=()=>{if(process.env.RESUME)while(i<files.length&&complete(files[i]))i++}
skip()
while(i<frames.length){
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',
    args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage',
      ...(process.env.ANGLE?['--ozone-platform=headless','--use-gl=angle','--ignore-gpu-blocklist','--use-angle='+process.env.ANGLE]:[])]})
  try{
    const page=await browser.newPage({viewport,offline:true})
    page.on('pageerror',e=>{errors.push(e);console.error(e)})
    page.on('console',m=>{
      if(m.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY|Shader Error/.test(m.text()))errors.push(m.text())
      if(errors.length<5&&!/GPU stall/.test(m.text()))console.log(m.text())
    })
    const start=performance.now()
    page.setDefaultNavigationTimeout(360000)
 await page.goto('file://'+process.cwd()+'/'+(dev?'.work/dev.html?stage':'index.html'))
    await page.waitForFunction(()=>document.body.dataset.ready,undefined,{timeout:360000})
    if(await page.evaluate(()=>document.body.dataset.ready!=='yes'))throw Error('Scene setup failed')
    console.log('ready',((performance.now()-start)/1000).toFixed(2))
    if(process.env.CLEAN)await page.addStyleTag({content:'main{display:none!important}'})
    while(i<frames.length){
      const q=frames[i]
      const now=performance.now()
      const stats=dev?await page.evaluate(q=>window.shot(q),typeof q==='number'?{s:q}:q):{}
      const png=await page.screenshot({timeout:360000})
      if(errors.length)throw Error('Frame rendered with a WebGL or page error')
      const file=files[i]
      writeFileSync(file+'.partial',png)
      renameSync(file+'.partial',file)
      console.log(file,JSON.stringify(stats),((performance.now()-now)*.001).toFixed(2)+'s')
      i++
      skip()
    }
  }catch(e){
    if(errors.length||!/closed|crashed|disconnected/i.test(e.message)||restarts++>=3)throw e
    console.warn('Browser interrupted. Reopening at',files[i])
  }finally{await browser.close()}
}
