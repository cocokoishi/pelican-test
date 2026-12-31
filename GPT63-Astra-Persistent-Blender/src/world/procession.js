import {Vector3} from 'three'
import {random} from '../air/noise.js'
import {ease} from '../ride/rail.js'

const TAU=Math.PI*2
const {cos,sin}=Math
// A paper lamp drifts upward at a constant rate, with slower transverse
// oscillation. Its position at any given time is independent of frame rate.
export function lift(l,t,out){
  const u=t*l.speed+l.phase
  const age=u-Math.floor(u)
  const y=(age-.5)*l.travel
  const dx=1.771*sin(l.yaw+t*.163)+.89*cos(.291*t+l.phase*71)
  const dz=.921*cos(l.yaw+t*.299)+1.665*sin(.164*t+l.phase*63)
  out.set(l.x+dx,l.y+y,l.z+dz)
  return ease(0,.128,age)*ease(1,.829,age)
}
export function procession(rail){
  const lamps=[],r=random(721247)
  const track=[]
  for(let s=0;s<rail.length;s+=2.5)track.push(rail.at(s).p.clone())
  function release(x,y,z,size,travel,check=true){
    const l={x,y,z,size,travel,phase:r(),speed:(1.34+.63*r())/travel,yaw:r()*TAU,
      tone:r(),tilt:.077+.106*r(),glow:.731+.268*r()}
    if(check){
      for(const p of track){
        if(Math.abs(p.y-y)>travel*.5+15)continue
        const dx=p.x-x,dz=p.z-z
        if(dx*dx+dz*dz<(15.136+.6*size)**2)return
      }
    }
    lamps.push(l)
    return l
  }
  // Far-off families spanning a large range of depths.
  for(let j=0;j<675;j++){
    const s=4112+462*r()
    const f=rail.at(s)
    const side=new Vector3(-f.x.z,0,f.x.x).normalize()
    const p=f.p.clone().addScaledVector(side,-37-183*r()**2)
    release(p.x,p.y-75+160*r(),p.z,.713+r()*.99,52+r()*79)
  }
  for(let j=0;j<174;j++){
    const p=rail.at(4176+312*r()).p.clone()
    const theta=TAU*r(),d=19+58*r()
    release(p.x+d*cos(theta),p.y+r()*81-32,p.z+d*sin(theta),.889+.841*r(),72)
  }
  // Keep the nearest lamps on the far side of the bicycle. Space them
  // along the concave shore, leaving holes through to the light below.
  for(let s=4200;s<4502;s+=16.79){
    const f=rail.at(s)
    const a=new Vector3(-f.x.z,0,f.x.x).normalize()
    const p=f.p.clone().addScaledVector(a,-(15.432+6.9*r()))
    const l=release(p.x,p.y+r()*9-5,p.z,1.667+r()*.597,33.6)
    if(l)l.phase=.396+r()*.198-s*l.speed/16.25
  }
  return lamps
}
