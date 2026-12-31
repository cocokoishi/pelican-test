// Generate four cutouts for the layered, curved boughs in the grove.
// Tone, leaf curl, and response of the underside occupy RGB respectively.
import {writeFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']})
try{
  const page=await browser.newPage({offline:true})
  const data=await page.evaluate(()=>{
    const c=document.createElement('canvas')
    c.width=c.height=1536
    const ctx=c.getContext('2d')
    const W=768
    let seed=813051
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const {cos,sin,PI,sqrt}=Math
    const rgb=(r,g,b)=>'rgb('+[r,g,b].map(Math.round).join(',')+')'
    function stem(x,y,u,v,w){
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.lineTo(u,v)
      ctx.strokeStyle=rgb(67+rand()*17,117,4)
      ctx.lineWidth=w
      ctx.lineCap='round'
      ctx.stroke()
    }
    function blade(x,y,a,w,h,brightness,age){
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(a)
      ctx.beginPath()
      ctx.moveTo(0,0)
      ctx.bezierCurveTo(w*.29,-h*.693,w*.664,-h*.491,w,0)
      ctx.bezierCurveTo(w*.73,h*.382,w*.306,h*.755,0,0)
      const bend=184+64*rand()
      const gradient=ctx.createLinearGradient(0,-h*.41,0,h*.41)
      gradient.addColorStop(0,rgb(brightness*.749,73,age))
      gradient.addColorStop(.467,rgb(brightness,124,age))
      gradient.addColorStop(.515,rgb(brightness*1.183,bend,age))
      gradient.addColorStop(1,rgb(brightness*.892,165,age))
      ctx.fillStyle=gradient
      ctx.fill()
      ctx.restore()
    }
    function cluster(x,y,a,l,side,width,dense,light){
      const r0=(rand()-.5)*.91
      let from=[x,y]
      for(let i=1;i<=dense;i++){
        const f=i/dense,h=l*f
        const dir=a+r0*f*.41
        const u=x+h*cos(dir),v=y+h*sin(dir)
        stem(...from,u,v,(1.4-.91*f)*1.68)
        from=[u,v]
        for(const j of [-1,1]){
          const pitch=.44+(.5+rand()*.5)*.779*(1.-f)
          const w=side*(.52+.59*rand())*(1.-f*.25)
          blade(u,v,dir+j*(pitch+rand()*.622-.261),w,
            w*width*(.65+.78*rand()),light*(.546+.479*rand()+.276*f),101+rand()*125)
        }
      }
    }
    function bough(x,y,a,l,r,n,type,front){
      let prev=[x,y]
      const arc=rand()-.54
      for(let i=0;i<n;i++){
        const t=(i+1)/n
        const d=a+arc*t
        const u=x+cos(d)*t*l,v=y+sin(d)*t*l
        stem(...prev,u,v,(.043-.031*t)*l)
        prev=[u,v]
        const count=type===1?3:2
        for(let j=0;j<count;j++){
          const sign=j===0?-1:j===1?1:rand()-.5
          const q=d+sign*(rand()*.519+.986-.463*t)
          const f=(.72+.38*rand())*(1.-.43*t)
          const L=[49,25,24,44][type]*f
          const w=[.48,.157,.08,.604][type]
          cluster(u,v,q,r*f,L,w,[5,7,9,5][type],(104+front*41+48*t)*(.815+.329*rand()))
        }
      }
    }
    for(let k=0;k<4;k++){
      ctx.save()
      ctx.translate((k%2)*W,(k>>1)*W)
      ctx.beginPath()
      ctx.rect(8,8,W-16,W-16)
      ctx.clip()
      // Olive bough, cypress spray, umbrella pine and a leafy cascade.
      for(let i=0;i<2;i++){
        const n=[9,12,17,9][k]
        for(let j=0;j<n;j++){
          const x=W*.5+rand()*43-22,y=W*(.983-.057*i)
          const turn=(2*(j+rand())/n-1)*[.481,.521,.999,.773][k]
          const elevation=[.071,.019,.06,.09][k]*Math.sin(2.4*j)
          const len=W*(.751-.095*i-.19*Math.abs(turn))*(.82+.209*rand())
          const width=[115,104,115,140][k]*(1-.12*i)
          const a=-PI*.5+turn+elevation
          bough(x,y,a,len,width,[9,16,12,11][k],k,i)
        }
      }
      ctx.restore()
    }
    return c.toDataURL('image/webp',.91).split(',')[1]
  })
  writeFileSync('assets/sprigs.webp',Buffer.from(data,'base64'))
}finally{await browser.close()}
