import {Matrix4,Quaternion,Vector3} from 'three'
import {hinge} from './cetacean.js'

const {sin,cos,exp}=Math
const spin=new Quaternion(),up=new Vector3(0,1,0)
const across=new Vector3(0,0,1),length=new Vector3(1,0,0)

export function leapFrame(){
  return {p:new Vector3(),q:new Quaternion(),matrix:new Matrix4(),t:0,phase:0}
}

export function rise(pass,s,out=leapFrame()){
  const {center,middle,duration,direction,length:travel,height,yaw,size}=pass
  const t=(s-middle)*2/duration
  const phase=5.61*t+middle*2.4142
  const angle=Math.atan(-4*height*t/travel)
  const arch=exp(-1.641*t*t)
  const pitch=angle-.203*arch-.023*sin(phase)
  const bank=(.36*sin(middle*2.3)+.139*t)*arch+.059*sin(phase*.762)
  out.t=t
  out.phase=phase
  out.p.copy(center).addScaledVector(direction,t*.5*travel)
  out.p.y=height*(1-t*t)
  out.q.setFromAxisAngle(up,yaw)
    .multiply(spin.setFromAxisAngle(across,pitch))
    .multiply(spin.setFromAxisAngle(length,bank))
  out.matrix.makeRotationFromQuaternion(out.q).scale(unit.setScalar(size)).setPosition(out.p)
  return out
}
const unit=new Vector3()

export function undulate(bone,{phase,t}){
  const arch=exp(-1.26*t*t)
  const beat=.638-.36*arch
  let parent=bone.root
  for(let j=1;j<=14;j++){
    const h=j/14
    const angle=h*(.802*arch+.166)+beat*h*h*sin(phase-h*2.284)
    const lift=.079-.132*h
    const link=bone['lumbar'+j]
    hinge(link,parent,.213-j*.11,lift,0,angle,h*.057*sin(phase*.736),0)
    parent=link
  }
  hinge(bone.fluke,parent,-1.336,-.054,0,
    .511*arch+beat*.847*sin(phase-2.864),.041*sin(phase*.76),.071*sin(phase))
  for(const side of [-1,1]){
    const delta=.104*cos(phase+side*.689)
    const tuck=.616*(1-arch)
    hinge(bone['pectoral'+side],null,.571,-.099,.238*side,
      delta+.141*arch,-side*tuck*.86,side*(.312*arch-.291*tuck+delta))
  }
}
