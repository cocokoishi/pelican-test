import {chromium} from 'playwright-core'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
execFileSync(process.execPath,['tools/build.mjs','--dev'],{stdio:'inherit'})
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',
 args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage',
   ...(process.env.ANGLE?['--ozone-platform=headless','--use-gl=angle','--ignore-gpu-blocklist','--use-angle='+process.env.ANGLE]:[])]})
const errors=[]
async function check(mobile=false){
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1024,height:620},
   offline:true,isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference'})
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
 page.on('request',request=>{if(/^https?:/.test(request.url()))errors.push('non-local request')})
 const state=async()=>page.evaluate(()=>{
  const {a,lens,sound,options}=testRig
  return {...a,subject:lens.input.subject,mode:lens.input.mode,yaw:lens.input.yaw,sound:sound.enabled,
    loaded:sound.loaded,playing:sound.song&&!sound.song.paused,options}
 })
 const tap=async q=>mobile?page.tap(q):page.click(q)
 page.setDefaultTimeout(240000)
 page.setDefaultNavigationTimeout(360000)
 await page.goto('file://'+process.cwd()+'/.work/dev.html?stage')
 await page.waitForFunction(()=>document.body.dataset.ready,undefined,{timeout:300000})
 assert.equal(await page.evaluate(()=>document.body.dataset.ready),'yes')
 assert.equal((await state()).mild,mobile)
 await tap('#pause')
 assert.ok((await state()).paused)
 await tap('#next-part')
 assert.equal((await state()).subject,1)
 await page.selectOption('#subject','2')
 assert.equal((await state()).subject,2)
 await page.keyboard.press('Z')
 assert.equal((await state()).subject,3)
 const within=await page.evaluate(()=>{
   const bounds=id=>document.getElementById(id).getBoundingClientRect()
   const bar=bounds('inspection'),play=bounds('burst')
   return play.left>=bounds('location').right-1&&bar.right<innerWidth+1&&bar.top>5&&bar.bottom<innerHeight
 })
 assert.ok(within,'the paused transport overlaps the chapter or viewport')
 await page.screenshot({path:'.work/'+(mobile?'phone':'desktop')+'-photo.png'})
 await tap('#burst')
 assert.ok(!(await state()).paused)
 assert.equal((await state()).subject,0)
 await tap('#view')
 assert.equal((await state()).mode,1)
 await tap('#location')
 assert.ok((await state()).paused)
 await tap('#routes button:nth-child(5)')
 await page.waitForFunction(()=>!testRig.a.paused)
 assert.ok((await state()).s>3400)
 await tap('#settings')
 await tap('#stable')
 assert.equal((await state()).mild,true)
 await page.selectOption('#quality','low')
 await tap('#options .dismiss')
 await page.waitForFunction(()=>!testRig.a.paused)
 await page.screenshot({path:'.work/'+(mobile?'phone':'desktop')+'-controls.png'})
 if(!mobile){
   await page.keyboard.down('Space')
   assert.ok((await state()).boost)
   await page.keyboard.up('Space')
   assert.ok(!(await state()).boost)
   await page.keyboard.press('P')
   await page.keyboard.press('2')
   assert.ok((await state()).s<740)
   const box=await page.locator('#track').boundingBox()
   await page.mouse.click(box.x+box.width*.77,box.y+.5*box.height)
   assert.ok((await state()).s>4200)
   assert.ok((await state()).paused)
   await page.mouse.move(306,240)
   await page.mouse.down()
   await page.mouse.move(441,281,{steps:4})
   await page.mouse.up()
   assert.ok(Math.abs((await state()).yaw)>.5)
   await page.keyboard.press('P')
   await tap('#audio')
   await page.waitForFunction(()=>testRig.sound.loaded&&!testRig.sound.song.paused)
   assert.ok((await state()).playing)
   await page.keyboard.press('B')
   await page.keyboard.press('P')
   assert.ok(!(await state()).playing)
   await tap('#audio')
   assert.ok(!(await state()).sound)
   await page.keyboard.press('H')
   assert.ok(await page.evaluate(()=>document.body.classList.contains('hide')))
   await page.mouse.click(494,242)
   assert.ok(await page.evaluate(()=>!document.body.classList.contains('hide')))
 }
 assert.ok(await page.evaluate(()=>document.fonts.check('italic 800 30px Slipstream')))
 await page.close()
 console.log(mobile?'touch OK':'desktop OK')
}
try{
 await check()
 await check(true)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
