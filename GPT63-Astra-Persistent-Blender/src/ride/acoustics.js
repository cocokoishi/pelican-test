import {Vector3} from 'three'
import {routes} from '../world/airmail.js'
import {castaway,passage} from '../world/migration.js'
import {crossings,wingPhase} from './glide.js'
import {clamp,ease} from './rail.js'

export function playbackSpeed(a){
  return Math.max(.1,a.speed*(a.rate??1)*(a.mild?.54:1)*(a.playbackRate??1))
}

// Positions of the two axles on the bicycle. Schedule them separately
// so a fast crossing can still be heard even on one long display frame.
export function landing(a,lastS,emit){
  const speed=playbackSpeed(a)
  for(const {to} of crossings){
    const front=to-.775
    if(lastS>=front||a.s<front)continue
    const level=.206+.213*clamp(a.speed/41)
    const pitch=.904+.236*clamp(a.speed/46)
    emit('front',level,pitch,.098,0)
    emit('rear',level*1.051,pitch*.966,-.117,1.55/speed)
  }
}

const beat=t=>Math.floor((wingPhase(t)-Math.PI+.337)/(Math.PI*2))
export function featherBeat(a,previousTime,emit){
  if(a.open>.313&&beat(previousTime)!==beat(a.time)){
    const even=beat(a.time)%2===0
    emit(even?'wing':'wing2',a.open*(.095+.39*a.stroke),.836+.179*a.stroke,even?.214:-.214)
  }
}

// A moving source is panned in the listener's right axis, not the
// orientation of the route. Compute range rate along the actual path.
export function mixFlights(){
  const past=castaway(),here=castaway(),next=castaway()
  const relative=new Vector3(),axis=new Vector3(),velocity=new Vector3()
  const mix=routes.map(({paint})=>({gain:0,pan:0,pitch:paint?1.033:.936}))
  return function engines(a,listener,frame){
    if(listener)axis.setFromMatrixColumn(listener.matrixWorld,0)
    else if(frame)axis.copy(frame.z)
    const eye=listener?.position??frame?.p
    for(let i=0;i<routes.length;i++){
      const r=routes[i],m=mix[i]
      m.gain=0
      if(!eye||a.s<=r.keys[0][0]||a.s>=r.keys.at(-1)[0])continue
      passage(r,a.s,here)
      relative.subVectors(here.p,eye)
      const distance=relative.length()
      if(distance>=193)continue
      relative.divideScalar(Math.max(.001,distance))
      passage(r,a.s-.5,past)
      passage(r,a.s+.5,next)
      velocity.subVectors(next.p,past.p)
      if(frame)velocity.sub(frame.x)
      const closing=clamp(-velocity.dot(relative)*playbackSpeed(a),-82,82)
      const speedRatio=343/(343-closing)
      m.pan=clamp(1.314*relative.dot(axis),-.926,.926)
      m.pitch=(i===0?.921:1.035)*speedRatio
      m.gain=.447*(1-ease(103,193,distance))/(1+(distance/39)**2)
    }
    return mix
  }
}

export function stationReturn(s){
  return ease(5348,5390,s)*(1-ease(5458,5491,s))
}

const splashes=['plunge','bow','slap','plunge','bow','crash','plunge','slap']
const right=new Vector3(),direction=new Vector3()
export function waterImpact(contact,cam,frame,emit){
  const {sign,index,size,origin}=contact
  const eye=cam?.position??frame?.p
  if(!eye)return
  const distance=direction.subVectors(origin,eye).length()
  direction.divideScalar(Math.max(.01,distance))
  if(cam)right.setFromMatrixColumn(cam.matrixWorld,0)
  else right.copy(frame.z)
  const pan=clamp(1.35*direction.dot(right),-.83,.83)
  const intensity=.281*size/(1+(distance/29)**2)
  if(sign===1){
    emit(splashes[index],intensity,1.264-.237*size+.083*Math.cos(index*3.913),pan)
  }else{
    emit(index%2?'spray':'bow',intensity*.438,1.21+.115*Math.sin(2.221*index),pan)
  }
}
