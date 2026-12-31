// An offline, resumable sequence renderer. All frames go through the full
// Three.js scene on the GPU or Mesa, never through a 2-D image transform.
import {chromium} from 'playwright-core'
import {renameSync,writeFileSync,appendFileSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {production,validFrame,selected} from './frames.mjs'

const film=production(process.argv[2])
const {path,options,frames,file,done,width,height}=film
const html=resolve(path,'render.html')
const digest=createHash('sha256').update(readFileSync(html)).update(readFileSync(resolve(path,'frames.json')))
  .update(JSON.stringify({options,width,height})).digest('hex')
if(digest!==film.hash)throw Error('Capture page, settings or mechanical poses changed. Take a new snapshot.')
const selectedIds=selected(film.order,process.argv.slice(3))
const work=selectedIds.filter(i=>!done(i))
const report=resolve(path,'timings.jsonl')
const stamp=()=>new Date().toISOString().slice(0,19)
console.log(stamp(),width+'x'+height,'shot',digest.slice(0,12),'remaining',work.length,'of',selectedIds.length)
const timeout=600000
const launchArgs=['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-gpu-watchdog',
  '--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']
if(process.env.ANGLE)launchArgs.push('--use-gl=angle','--use-angle='+process.env.ANGLE,'--ignore-gpu-blocklist','--ozone-platform=headless')

async function timed(job){
  let alarm
  const timer=new Promise((resolve,reject)=>{alarm=setTimeout(()=>reject(Error('Frame timeout')),timeout)})
  try{return await Promise.race([job,timer])}finally{clearTimeout(alarm)}
}

let n=0,attempts=0,slowdowns=0
const started=Date.now()
while(n<work.length){
  let browser
  const errors=[]
  try{
    const begin=Date.now()
    browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',
      timeout,args:launchArgs})
    const page=await browser.newPage({offline:true,viewport:{width,height},deviceScaleFactor:1,reducedMotion:'no-preference'})
    page.on('console',m=>{
      if(m.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY|Shader Error/.test(m.text()))errors.push(m.text().slice(0,1900))
    })
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected network request')})
    await page.goto(pathToFileURL(html).href+'?stage',{timeout})
    await page.waitForFunction(()=>document.body.dataset.ready,undefined,{timeout})
    const gpu=await page.evaluate(()=>{
      if(document.body.dataset.ready!=='yes')throw Error('Scene setup failed')
      const {view}=window.testRig
      const k=view.renderer.getContext()
      const gl=k.getExtension('WEBGL_debug_renderer_info')
      return gl?k.getParameter(gl.UNMASKED_RENDERER_WEBGL):k.getParameter(k.VERSION)
    })
    console.log(stamp(),'ready in',((Date.now()-begin)*.001).toFixed(2),'s',gpu)
    while(n<work.length){
      const id=work[n]
      const now=Date.now()
      const frame=frames[id]
      const [image,calls,triangles]=await timed(page.evaluate(({frame,options})=>{
        const {ride,lens,a,view}=window.testRig
        ride.seek(frame.a.s)
        Object.assign(a,frame.a)
        const c=lens.cam
        c.position.fromArray(frame.eye)
        c.quaternion.fromArray(frame.rotation)
        c.fov=frame.fov
        c.userData.onboard=frame.mount
        c.updateProjectionMatrix()
        c.updateMatrixWorld()
        const {calls,triangles}=view.draw(ride.here,a,c,options)
        const data=view.renderer.domElement.toDataURL('image/jpeg',.982)
        if(view.renderer.getContext().isContextLost())throw Error('Capture context lost')
        return [data,calls,triangles]
      },{frame,options}))
      if(errors.length)throw Error(errors[0])
      const bytes=Buffer.from(image.slice(image.indexOf(',')+1),'base64')
      if(!validFrame(bytes,film)||calls<9||triangles<150000||bytes.length<1800)throw Error('Invalid image at '+id)
      const target=file(id)
      writeFileSync(target+'.partial',bytes)
      renameSync(target+'.partial',target)
      const elapsed=(Date.now()-now)/1000
      ++n
      attempts=0
      const average=(Date.now()-started)/1000/n
      const left=average*(work.length-n)/3600
      const stats={id,label:frame.label,calls,triangles,elapsed,size:bytes.length,at:stamp()}
      appendFileSync(report,JSON.stringify(stats)+'\n')
      console.log(stats.at,id,frame.label,frame.a.s.toFixed(2)+'m',calls,triangles,bytes.length,
        elapsed.toFixed(2)+'s','mean',average.toFixed(2)+'s',n+'/'+work.length,'~'+left.toFixed(2)+'h')
    }
  }catch(e){
    console.error(stamp(),'frame',work[n],String(e).slice(0,2000))
    if(errors.length)console.error(errors.slice(0,3))
    if(errors.some(t=>/Shader Error|Unexpected network/.test(t))||++attempts>5||++slowdowns>180)throw e
    console.warn('Reopening browser after capture failure, attempt',attempts)
  }finally{
    if(browser)await browser.close().catch(()=>{})
  }
}
console.log(stamp(),'all selected frames captured',selectedIds.length)
