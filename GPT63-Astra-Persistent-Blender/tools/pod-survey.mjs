import {Vector3} from 'three'
import {makeRail} from '../src/ride/rail.js'
import {director} from '../src/ride/director.js'
import {motor} from '../src/ride/motor.js'
import {passages,swim} from '../src/world/migration.js'
const rail=makeRail()
const d=director(),r=motor(rail)
d.cam.aspect=16/9
const at=(t,cam)=>{
 const p=t.clone().project(cam)
 const clip=p.z>1
 return clip?'-':((1+p.x)*50).toFixed()+'/'+((1-p.y)*50).toFixed()
}
const pts=[]
for(let s=0;s<rail.length;s+=3)pts.push(rail.at(s).p.clone())
for(const c of passages){
 const {keys,size}=c
 let gap=999,when,least=999,nearest,where
 for(let s=keys[0][0];s<=keys.at(-1)[0];s+=1){
   const {p,x}=swim(c,s,s/16.25)
   for(const amt of [-1,-.5,0,.5,1]){
     const q=p.clone().addScaledVector(x,amt*size)
     for(let k=0;k<pts.length;k++){
       const t=q.distanceTo(pts[k])
       if(t<gap){gap=t;when=s;where=k*3}
     }
   }
   const dist=p.distanceTo(rail.at(s).p)
   if(dist<least){least=dist;nearest=s}
 }
 console.log(c.name,'track gap',gap.toFixed(1),'at',where,'during',when,'closest encounter',least.toFixed(1),'at',nearest)
}
console.log('s    ',passages.map(c=>c.name.padEnd(19)).join(''))
for(let s=2460;s<3510;s+=+process.argv[2]||25){
 d.reset()
 r.seek(s)
 const cam=d.update(r.state,r.here,0)
 const row=passages.map(c=>{
  const {keys,size}=c
  const {p,x}=swim(c,s,s/16.25)
  const center=at(p,cam)
  const q=p.clone().addScaledVector(x,1.39*size)
  const distance=cam.position.distanceTo(p)
  const width=size*3/(distance*cam.aspect*2*Math.tan(cam.fov*Math.PI/360))
  const ok=q.clone().project(cam),norm=p.clone().project(cam)
  if((norm.z>1||Math.abs(norm.x)>1.62||Math.abs(norm.y)>1.6)&&(ok.z>1||Math.abs(ok.x)>1.17||Math.abs(ok.y)>1.27))return ''
  return center+'>'+at(q,cam)+' '+Math.round(width*100)+'%'
 })
 console.log(s,row.map(t=>t.padEnd(19)).join(''))
}
