import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {writeFileSync} from 'node:fs'
const bundle=await build({entryPoints:[process.env.FIELD?'tools/field-stage.js':process.env.VESSEL?'tools/vessel-stage.js':process.env.DOLPHIN?'tools/dolphin-stage.js':process.env.PLANE?'tools/plane-stage.js':process.env.STARS?'tools/sky-stage.js':process.env.WHALE?'tools/whale-stage.js':'tools/stage.js'],bundle:true,format:'iife',target:'es2022',
 loader:{'.wing':'binary','.webp':'dataurl'},write:false})
writeFileSync('.work/stage.html','<!doctype html><style>body{margin:0;background:linear-gradient(156deg,#107cb1,#9ad8e1 68%,#ffeccc)}</style><body><script>'+bundle.outputFiles[0].text+'</script>')
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',
 args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage',
   ...(process.env.ANGLE?['--ozone-platform=headless','--use-gl=angle','--ignore-gpu-blocklist','--use-angle='+process.env.ANGLE]:[])]})
const page=await browser.newPage({viewport:{width:Number(process.env.W)||1280,height:Number(process.env.H)||960}})
const errors=[]
page.on('pageerror',e=>{errors.push(e);console.error(e)})
page.on('console',m=>{
 if(m.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY|Shader Error/.test(m.text()))errors.push(m.text())
 if(!/GPU stall/.test(m.text())&&errors.length<4)console.log(m.text())
})
try{
 page.setDefaultNavigationTimeout(360000)
 await page.goto('file://'+process.cwd()+'/.work/stage.html')
 await page.waitForFunction(()=>window.ready,undefined,{timeout:300000})
 for(let [i,q] of JSON.parse(process.argv[2]||'[{},{"a":0.54,"y":0.6}]').entries()){
   await page.evaluate(q=>window.shot(q),q)
   if(errors.length)throw new Error('Model viewer rendering failed')
   await page.screenshot({path:'.work/'+(process.env.PREFIX||'stage')+i+'.png',timeout:360000})
 }
 if(errors.length)process.exitCode=1
}finally{await browser.close()}
