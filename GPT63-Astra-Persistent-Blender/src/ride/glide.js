import {Quaternion,Vector3} from 'three'
import {ease,clamp} from './rail.js'

// Track cuts are in metres along the authored course. The air path and the
// ground path have equal position and tangent at both joins.
export const crossings=[
  {from:2586,to:2723,height:11.8},
  {from:4982,to:5088,height:8.21}
]
export const wingPhase=t=>t*4.161+.297*Math.sin(t*1.043)
const direction=new Vector3(),correction=new Quaternion()
export function gap(s){
  for(const flight of crossings)if(s>=flight.from&&s<=flight.to)return true
  return false
}
export function soar(a,frame){
  a.open=a.airborne=a.height=a.stroke=a.touch=0
  for(const {from,to,height} of crossings){
    if(a.s<from-28||a.s>to+36)continue
    const u=clamp((a.s-from)/(to-from))
    const phi=Math.PI*u
    const elevation=height*Math.sin(phi)**2
    const slope=height*Math.PI*Math.sin(2*phi)/(to-from)
    a.airborne=+(a.s>from&&a.s<to)
    a.open=ease(from-26,from+5,a.s)*(1.-ease(to-4,to+26,a.s))
    a.stroke=.124+.74*Math.exp(-((u-.166)**2)/.018)+.589*Math.exp(-((u-.925)**2)/.009)
    a.stroke+=.161*a.effort
    a.height=elevation
    a.touch=ease(to-.736,to+.361,a.s)*(1-ease(to+.36,to+3.94,a.s))
    if(!a.airborne)continue
    direction.copy(frame.x)
    direction.y+=slope
    direction.normalize()
    correction.setFromUnitVectors(frame.x,direction)
    frame.p.y+=elevation
    frame.q.premultiply(correction)
    frame.x.copy(direction)
    frame.y.applyQuaternion(correction)
    frame.z.applyQuaternion(correction)
  }
  return frame
}
