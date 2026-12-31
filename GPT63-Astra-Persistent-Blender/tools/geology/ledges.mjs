// Find continuous, exposed cliff contours on either side of the course.
// At every sample along a candidate, rays must cross from solid ground
// to open space over the whole height of the intended rock patch.
import {execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {heightField,reliefFrame} from '../../src/world/fjord.js'
import {makeRail} from '../../src/ride/rail.js'
const grid=heightField(execFileSync('ffmpeg',['-v','error','-i','assets/terrain/fjord.webp',
    '-pix_fmt','rgba','-f','rawvideo','-'],{maxBuffer:20e6}))
const {at}=grid
const rail=makeRail(),route=[]
for(let s=0;s<rail.length;s+=16){
  const {p}=rail.at(s)
  route.push([p.x,p.y,p.z,s])
}
const candidates=[]
for(let x=-1120;x<635;x+=5.17)for(let z=-1222;z<297;z+=5.17){
  const h=at(x,z)
  if(h<.521)continue
  const dx=at(x-6,z)-at(x+6,z),dz=at(x,z-6)-at(x,z+6)
  const steep=Math.hypot(dx,dz)
  if(steep<12.7)continue
  const ax=dx/steep,az=dz/steep
  let distance=1e5,visible=0,station=0
  for(const [u,y,v,s] of route){
    const d2=(u-x)**2+(y-h)**2+(v-z)**2
    if(d2<distance){
      distance=d2
      visible=((u-x)*ax+(v-z)*az)/Math.sqrt(distance)
      station=s
    }
  }
  distance=Math.sqrt(distance)
  if(visible<.101||distance>277)continue
  const base=h<20?-2.7:h-13
  const cross=(t,r)=>at(x+t*az+r*ax,z-t*ax+r*az)
  for(const [scan,width,height] of [[0,110,20],[1,74,23],[0,69,13],[1,41,12]]){
    let min=1000,max=-100
    for(let j=-7;j<=7;j++){
      const x=j*width/14
      min=Math.min(min,cross(x,-16))
      max=Math.max(max,cross(x,16))
    }
    const low=Math.max(base,max+1)
    if(min<low+height+.77)continue
    const merit=width*height*(1.189+steep/48)*(1.595+visible)*(low<1?1.64:1)/(.526+distance/56)**1.94
    candidates.push({x,y:low,z,nx:ax,nz:az,width,height,scan,station,distance,merit})
    break
  }
}
candidates.sort((a,b)=>b.merit-a.merit)
const ledger=[]
for(const c of candidates){
  if(ledger.some(a=>Math.hypot(a.x-c.x,a.z-c.z,1.45*(a.y-c.y))<.42*(a.width+c.width)+16))continue
  if(ledger.filter(a=>Math.abs(a.station-c.station)<138).length>1)continue
  if(ledger.length>=23)break
  ledger.push(c)
}
const placements=ledger.map(({x,y,z,nx,nz,width,height,scan,distance})=>
  [scan,x,y,z,nx,nz,width,height,distance].map(a=>+a.toFixed(5)))
writeFileSync('src/world/ledges.json',JSON.stringify(placements)+'\n')
console.log(candidates.length,'candidate surfaces',ledger.length,'patches')
console.table(ledger.map(({station,width,height,x,y,z,distance})=>[station,width,height,x,y,z,distance].map(Math.round)))
