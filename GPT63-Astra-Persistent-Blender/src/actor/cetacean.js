import {Matrix4,Vector3,Euler} from 'three'

// Progressively pitch each vertebra about the joint shared with its
// predecessor. The centreline keeps the same length in the power stroke
// and the recovery. Both flippers have a separate, delayed feathering wave.
const axis=new Vector3(),euler=new Euler(),spin=new Matrix4()
export function hinge(m,parent,x,y,z,bend,lateral,roll){
  axis.set(x,y,z)
  if(parent)axis.applyMatrix4(parent)
  m.makeRotationFromEuler(euler.set(roll,lateral,bend,'YZX'))
  m.multiply(spin.makeTranslation(-x,-y,-z))
  m.elements[12]+=axis.x
  m.elements[13]+=axis.y
  m.elements[14]+=axis.z
}

export function stroke(bone,phase,effort=1,turn=0,fan=1){
  const {sin,cos}=Math
  let prev=bone.root
  for(let i=1;i<=14;i++){
    const u=i/14
    const m=bone['back'+i]
    const pitch=(.17*u+.591*u*u)*sin(phase-1.484*u)*effort
    const yaw=u*(turn+.083*u*sin(phase*.56-u))
    hinge(m,prev,.34-.1*i,0,0,pitch,yaw,.039*u*sin(phase-.7))
    prev=m
  }
  hinge(bone.fluke,prev,-1.16,-.025,0,
    (.674*sin(phase-1.497)+.49*sin(phase-3.043))*effort,turn+.082*sin(phase*.56-1),
    .126*sin(phase-.83)+turn*.4)
  for(let s=-1;s<=1;s+=2){
    let prev=bone.root
    for(let j=0;j<=5;j++){
      const u=j*.2
      const t=phase*.51-.837*u+.22*s
      const q=bone['fan'+s+'.'+j]
      const spread=s*(.056+.063*cos(t)-.018*effort)+turn*.36
      const twist=.113+.104*sin(t+.35)+u*(.138+.091*sin(t))
      const bank=s*(.21+u*.137)*sin(t+u*.37)*fan+.24*turn
      hinge(q,prev,.506-.528*u,-.088-.124*u,s*(.207+u*.833333),twist,spread,bank)
      prev=q
    }
  }
}
