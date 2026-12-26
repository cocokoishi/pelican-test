import {T,V,group,mesh,egg,rod,box,ring,tube,loft} from './shape.js'
import {batch,round,cone} from './scenery.js'
const white=0xfffcf2,navy=0x173553
function gull(scene,mail){
 const g=group(scene),f=group(g)
 round(f,white,0,0,0,.431,.165,.147)
 round(f,white,.268,.084,0,.182,.166,.164)
 round(f,0xffad20,.468,.058,0,.155,.05,.079)
 for(let s of [-1,1])round(f,navy,.337,.109,.141*s,.036,.043,.024)
 round(f,white,-.415,.032,0,.225,.043,.166,-.238)
 if(mail){
  box(f,0xff6432,0,-.204,0,.464,.309,.069)
  box(f,0xfff3dc,0,-.204,0,.431,.266,.083)
  for(let d of [-1,1])for(let s of [-1,1])rod(f,0xff6432,[.221*s,-.069,.045*d],[0,-.236,.045*d],.014)
 }
 batch(f)
 const wings=[]
 for(let s of [-1,1]){
  const w=group(g,-.046,.047,.067*s)
  round(w,white,0,.138,.38*s,.186,.085,.483).rotation.x=-s*.282
  round(w,navy,-.083,.194,.953*s,.126,.056,.392).rotation.x=s*.29
  batch(w);wings.push(w)
 }
 return {g,flap(t){wings.forEach((w,i)=>w.rotation.x=(i?1:-1)*(.37*Math.sin(t*4.1)-.19))}}
}
export function wildlife(scene){
 const flock=Array.from({length:6},()=>gull(scene,false)),courier=gull(scene,true)
 return (s,t)=>{
  flock.forEach(({g,flap},i)=>{
   const a=i%3,j=Math.floor(i/3)
   g.position.set(17-(t*.894+8+26*j+a*1.922)%46,5.186+.382*a+.19*Math.sin(t*1.3+a),-21-j*6+Math.cos(i*3.2)*.28)
   g.rotation.y=Math.PI
   g.scale.setScalar(.694)
   flap(t+1.7*i)
  })
  courier.g.visible=!!s.event&&(!s.preview||s.retry)
  if(courier.g.visible){
   const {offset,collected,golden}=s.event
   courier.g.position.set(2.49-.000025*offset**3,3.913+(golden?1.8:0)+.227*Math.sin(t*2)+.00094*offset**2,-4.38)
   courier.g.rotation.z=collected?.327:0
   courier.flap(t*1.66)
  }
 }
}
