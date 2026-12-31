// Hand-set waterslide transfers. Red and green are the two inks in each
// layer and blue is a third accent. The physical colours come from the shader.
import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync} from 'node:fs'
const font=kind=>readFileSync('node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-'+kind+'.woff2').toString('base64')
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',
  args:['--no-sandbox','--disable-dev-shm-usage']})
try{
 const page=await browser.newPage({offline:true})
 const bytes=await page.evaluate(async([bold,italic])=>{
   const sheet=document.createElement('canvas')
   sheet.width=2048;sheet.height=1024
   const ctx=sheet.getContext('2d')
   for(const [name,data] of [['Label',bold],['Italic',italic]]){
     const font=new FontFace(name,'url(data:font/woff2;base64,'+data+')')
     await font.load()
     document.fonts.add(font)
   }
   const ink='#f00',foil='#0f0',shadow='#00f'
   const emblem=(x,y,s)=>{
     ctx.save();ctx.translate(x,y);ctx.scale(s,s)
     ctx.fillStyle=ink
     ctx.fill(new Path2D('M0 2h20c5 0 7 1 10 5l7 9 4-6C44 5 50 5 54 9l3 3H47L34 33 16 25h11L7 15h17Z M9 29l22 8-10 3Z'))
     ctx.fillStyle=foil
     ctx.fill(new Path2D('M47 15h21l-29 12Z'))
     ctx.restore()
   }
   function title(str,x,y,w,h,color=ink,font='Italic'){
     ctx.save()
     ctx.translate(x,y)
     ctx.font=h+'px '+font
     ctx.scale(w/ctx.measureText(str).width,1)
     ctx.fillStyle=color
     ctx.fillText(str,0,0)
     ctx.restore()
   }
   const line=(x,y,w,h=6,color=ink)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
   ctx.fillStyle='black';ctx.fillRect(0,0,2048,1024)
   emblem(128,34,4.59)
   title('VERTIGO',426,211,1293,229)
   for(let i=0;i<2;i++){
     ctx.fillStyle=i?foil:ink
     ctx.fill(new Path2D('M'+(1740+i*91)+' 49l68 0 66 78-78 78h-61l74-78Z'))
   }
   line(52,21,1944,4,foil);line(52,230,1944,4,foil)
   ctx.translate(0,256)
   title('SWIFT',75,201,700,212)
   title('AERO',807,202,456,212,foil)
   line(1298,54,6,149)
   title('HIGH PRESSURE',1341,117,618,89,ink,'Label')
   title('HAND MADE   •   28 C',1346,202,618,79,ink,'Label')
   ctx.translate(0,256)
   line(65,124,392,9,foil);line(1591,124,392,9,foil)
   line(86,92,336,5);line(1626,92,336,5);line(86,158,336,5);line(1626,158,336,5)
   emblem(480,43,4.31)
   title('AERONAUTS',750,190,807,179)
   ctx.translate(0,256)
   for(let i=0;i<8;i++){
     const x=128+i*256
     ctx.fillStyle=foil
     ctx.beginPath();ctx.arc(x,128,108,0,Math.PI*2);ctx.fill()
     ctx.fillStyle='#000';ctx.beginPath();ctx.arc(x,128,96,0,Math.PI*2);ctx.fill()
     if(i%2===0)emblem(x-79,81,2.37)
     else title('63',x-54,174,108,134)
   }
   return sheet.toDataURL('image/webp',.99).split(',')[1]
 },[font('700-normal'),font('800-italic')])
 writeFileSync('assets/coachwork.webp',Buffer.from(bytes,'base64'))
}finally{await browser.close()}
