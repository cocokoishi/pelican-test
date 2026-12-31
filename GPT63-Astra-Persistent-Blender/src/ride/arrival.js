import {Matrix4,Vector3} from 'three'

export const arrival=5418
export const hall={width:19.4,spring:24.9,rise:20.2,half:31.5,bays:7}

export function winterFrame(rail){
  const f=rail.at(arrival)
  const axis=f.x.clone().setY(0).normalize()
  const up=new Vector3(0,1,0)
  const right=new Vector3().crossVectors(axis,up)
  return new Matrix4().makeBasis(axis,up,right).setPosition(f.p.x,f.p.y-16.4,f.p.z)
}

// The nave and the viewing galleries share a level datum. Probe a soft
// safety margin all the way along the dolly, so a stationary camera can
// also be dragged around an obstruction without springing through it.
export function insideHall(rail){
  const basis=winterFrame(rail).invert()
  const q=new Vector3(),d=new Vector3()
  return function limit(s,focus,direction,wanted){
    if(Math.abs(s-arrival)>119)return wanted
    q.copy(focus).applyMatrix4(basis)
    d.copy(direction).transformDirection(basis)
    let travel=wanted
    for(let r=0;r<=travel+.42;r+=.42){
      const x=q.x+d.x*r,y=q.y+d.y*r,z=q.z+d.z*r
      const end=Math.abs(x)-35.11
      const wall=13.366-Math.abs(z)
      const roof=39.863-y-.0318*z*z
      const floor=y+3.51
      const area=Math.max(end,Math.min(wall,roof,floor))
      const dial=Math.max(Math.abs(x+32.14)-3.144,17.82-y)
      const gap=Math.min(area,dial)
      const room=Math.max(0,gap-.472)
      travel=Math.min(travel,r+2.38*room+.183*room*room)
    }
    return travel
  }
}
