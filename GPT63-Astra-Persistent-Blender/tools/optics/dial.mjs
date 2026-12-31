// Engraved cyclometer scale and the digits on the five independent drums.
// Print once, in the same Barlow Condensed family as the frame transfers.
import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync} from 'node:fs'

const source=kind=>readFileSync('node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-'+kind+'.woff2').toString('base64')
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']})
try{
  const page=await browser.newPage({offline:true})
  const bytes=await page.evaluate(async sources=>{
    const face=document.createElement('canvas')
    face.width=1024
    face.height=1152
    for(const [name,source] of Object.entries(sources)){
      const type=new FontFace(name,'url(data:font/woff2;base64,'+source+')')
      await type.load()
      document.fonts.add(type)
    }
    const c=face.getContext('2d')
    const ink='#12283b',red='#cc2b13',paper='#fff4d7',gold='#b16a31'
    function text(x,y,m,h,msg,tint=ink,font='Stamp'){
      c.save()
      c.translate(x,y)
      c.fillStyle=tint
      c.font=h+'px '+font
      c.textAlign='center'
      const styles=c.measureText(msg)
      c.scale(Math.min(1,m/styles.width),1)
      c.fillText(msg,0,(styles.actualBoundingBoxAscent-styles.actualBoundingBoxDescent)*.5)
      c.restore()
    }
    function circle(radius,size,tint,a=0,b=Math.PI*2){
      c.beginPath()
      c.arc(0,0,radius,a,b)
      c.lineWidth=size
      c.strokeStyle=tint
      c.stroke()
    }
    c.fillStyle=paper
    c.fillRect(0,0,1024,1024)
    c.save()
    c.translate(512,512)
    circle(486,32,ink)
    circle(468,8,gold)
    circle(416,3,gold)
    circle(173,3,gold)
    circle(78,2,gold)
    const phi=2.33
    for(let i=0;i<=120;i++){
      const a=(i/60-1)*phi,major=i%10===0,mid=i%5===0
      c.save()
      c.rotate(a)
      const shade=i>=90?red:ink
      c.fillStyle=shade
      const w=major?15:mid?10:5
      c.fillRect(-w/2,-464,w,major?74:mid?54:27)
      c.restore()
      if(major)text(337*Math.sin(a),-337*Math.cos(a),103,77,String(i*2),shade)
    }
    circle(453,19,red,phi*.5-Math.PI*.5,phi-Math.PI*.5)
    text(0,-214,198,57,'SWIFT',ink,'Italic')
    text(0,-111,135,41,'KM/H',red)
    text(0,193,145,32,'DIST. KM')
    c.fillStyle=ink
    c.fillRect(-158,212,316,100)
    c.fillStyle=gold
    c.fillRect(-155,216,310,92)
    c.fillStyle=ink
    c.fillRect(-151,220,302,84)
    text(0,388,81,54,'63',ink,'Italic')
    for(const s of [-1,1]){
      c.save();c.scale(s,1)
      for(let i=0;i<3;i++){
        c.fillStyle=i===0?red:gold
        c.fillRect(57,368+15*i,91-i*32,8)
      }
      c.restore()
    }
    c.restore()
    c.fillStyle='#000'
    c.fillRect(0,1024,1024,128)
    for(let i=0;i<=9;i++)text(80+i*96,1088,78,123,String(i),'#fff')
    return face.toDataURL('image/webp',.986).split(',')[1]
  },{Stamp:source('700-normal'),Italic:source('800-italic')})
  writeFileSync('assets/dial.webp',Buffer.from(bytes,'base64'))
}finally{await browser.close()}
