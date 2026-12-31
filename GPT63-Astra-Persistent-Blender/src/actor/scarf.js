import {Vector3,Euler} from 'three'
import pattern from './silk.json' with {type:'json'}
import {ease} from '../ride/rail.js'
const {sin,cos,exp}=Math
const n=pattern.links

// Use a tangent angle, never a vertex offset. Neighbouring tangents give
// the direction of each inextensible segment. The two tails encounter
// the same gust at the same distance from the knot, then flutter out of
// phase at their free ends. Seeking is independent of frame history.
export function bindScarf(bones){
  const strips=pattern.tails.map(({anchor,length},j)=>{
    const root=new Vector3(...anchor),step=length/n
    const points=Array.from({length:n+1},(_,i)=>{
      const bone=bones['silk'+j+'_'+String(i).padStart(2,'0')]
      const rest=root.clone()
      rest.x-=step*i
      return {bone,rest,center:new Vector3(),x:new Vector3()}
    })
    return {points,root,step}
  })
  const at=new Vector3(),delta=new Vector3(),euler=new Euler()
  function flow(time,wind,turn,bank,pitch,tuck,open,pressure){
    const gravity=cos(pitch)*cos(bank)
    const gust=sin(1.623*time)+.551*sin(2.761*time+1.162)
    const stream=6.22*time+.391*sin(1.493*time)
    for(let j=0;j<2;j++){
      const {root,step,points}=strips[j]
      for(let i=0;i<=n;i++){
        const u=i/n,d=i*step
        const {bone,rest,center,x}=points[i]
        const phase=6.317*d-stream+1.71+.582*j
        const flutter=12.26*d-11.93*time+2.318*j+.42*gust
        const fan=ease(0,.53,d)
        const rootBend=exp(-3.41*d)
        const flex=fan*(.47+.53*u)
        const drag=.31+.69*wind
        const sweep=(j?.057:.164)+(.359+.127*open)*rootBend
        const lift=(j?.047:.082)*open+.057*sin(1.473*time)*fan
        const rise=sweep+lift-.082*d*gravity*(1-.576*wind)-.486*tuck*fan
        const angle=rise+(.206+.22*drag)*sin(phase)*flex+(.094+.107*drag)*cos(flutter)*flex
          +.069*gust*u+.097*pressure*u
        const drift=(j?-.158:.174)+(.168+.047*j)*rootBend+.372*turn*fan+.138*sin(bank)*u
        const yaw=drift+.103*sin(2.811*d-time*3.896)*fan+.206*drag*cos(phase+1.191)*flex
          +.082*sin(.781*flutter)*u
        const twist=(j?-.483:.236)*rootBend+.226*sin(d*5.68+j*2.16)
          +(.436+.298*wind)*cos(phase+.651)*flex+.251*sin(flutter-.219)*u+.467*turn*u
        bone.makeRotationFromEuler(euler.set(twist,yaw,-angle,'YZX'))
        x.setFromMatrixColumn(bone,0)
        if(i===0)center.copy(root)
        else{
          const prev=points[i-1]
          delta.addVectors(prev.x,x).normalize()
          center.copy(prev.center).addScaledVector(delta,-step)
        }
        at.copy(rest).applyMatrix4(bone)
        bone.setPosition(at.subVectors(center,at))
        bone.premultiply(bones.chest)
      }
    }
  }
  return {flow,strips}
}
