import {wingPhase} from '../ride/glide.js'
import {Vector3,Quaternion} from 'three'
import {ease} from '../ride/rail.js'
const Y=new Vector3(0,1,0)
const X=new Vector3(1,0,0)
const {sin}=Math

// A folded humerus, radius/ulna and hand. Raise the elbow first, lift the
// hand clear of the brake lever and rotate the primaries out into the stream.
// The four output points are also the live attachment rail of the remiges.
export function pinion(side,bones){
  const s=side==='R'?1:-1
  const v=(x=0,y=0,z=0)=>new Vector3(x,y,z*s)
  const S=v(.046,1.624,.25),E=v(-.346,1.549,.335)
  const W=v(.177,1.471,.367),K=v(.688,1.24,.303)
  const u=E.clone().sub(S).normalize(),a=W.clone().sub(E).normalize(),w=K.clone().sub(W).normalize()
  const upper=bones['humerus'+side],mantle=bones['mantle'+side]
  const secondaries=bones['scapular'+side],fore=bones['wrist'+side],hand=bones['palm'+side]
  const shoulder=v(),elbow=v(),wrist=v(),tip=v()
  const target=v(),center=v(),point=v(),delta=v(),compression=v()
  const rotation=new Quaternion(),goal=new Quaternion(),tilt=new Quaternion()
  const uncurl=new Quaternion(),Z=new Vector3(0,0,1)
  function align(matrix,rest,at,pivot,from,to,t){
    rotation.setFromRotationMatrix(rest)
    if(from)goal.setFromUnitVectors(from,to.normalize())
    rotation.slerp(goal,t)
    point.copy(pivot).applyQuaternion(rotation)
    matrix.makeRotationFromQuaternion(rotation).setPosition(point.subVectors(at,point))
  }
  function flatten(matrix,pivot,amount){
    center.copy(pivot).applyMatrix4(matrix)
    matrix.scale(compression.set(1.+.076*amount,1.-.443*amount,1.+.039*amount))
    point.copy(pivot).applyMatrix4(matrix)
    const offset=matrix.elements
    offset[12]+=center.x-point.x;offset[13]+=center.y-point.y;offset[14]+=center.z-point.z
  }
  const rig={upper,mantle,secondaries,fore,hand,s,shoulder,elbow,wrist,tip,beat:0,lift:0,spread:0,advance,foldIn}
  // The short closed coverts settle under the new rows. Keep the live
  // joint centres above for the leading edge, fan, and shoulder feathers.
  const fingers=['palm','arch','hook','clasp'].map(key=>bones[key+side])
  if(s>0)fingers.push(bones.alula)
  function flattenInto(m,p,amount,ratio){
    if(!amount)return
    const e=m.elements,scale=1-(1-ratio)*amount
    const drift=amount*(1-ratio)
    e[12]=scale*e[12]+drift*p.x
    e[13]=scale*e[13]+drift*p.y
    e[14]=scale*e[14]+drift*p.z
    for(let j=0;j<12;j++)e[j]*=scale
  }
  function foldIn(open){
    if(open<.272)return
    const base=ease(.272,.596,open),joint=ease(.311,.6,open)
    center.lerpVectors(shoulder,elbow,.41)
    center.x-=.063
    flattenInto(upper,center,base,.239)
    center.copy(elbow)
    center.x-=.049
    flattenInto(mantle,center,base,.161)
    center.x-=.158
    flattenInto(secondaries,center,base,.128)
    center.lerpVectors(elbow,wrist,.68)
    center.x-=.154
    flattenInto(fore,center,joint,.146)
    const tuck=ease(.282,.624,open)
    center.lerpVectors(wrist,tip,.612)
    center.x-=.137
    for(const finger of fingers)flattenInto(finger,center,tuck,.108)
  }
  function advance(open,time,turn,stroke){
    shoulder.copy(S).applyMatrix4(bones.chest)
    if(open<=0){
      upper.copy(bones.chest)
      mantle.copy(bones.chest)
      secondaries.copy(bones.tail)
      hand.copy(bones.steer)
      elbow.copy(E).applyMatrix4(upper)
      wrist.copy(W).applyMatrix4(fore)
      tip.copy(K).applyMatrix4(hand)
      rig.spread=0
      return
    }
    const phase=wingPhase(time)
    const beat=.984*stroke+.016
    const lift=.137*sin(phase*.35)+.081*s*turn
    const q1=ease(.041,.89,open),q2=ease(.12,.918,open),q3=ease(.15,1,open)
    const b1=beat*sin(phase+.447),b2=beat*sin(phase),b3=beat*sin(phase-.658)
    const arch=sin(open*Math.PI)
    rig.spread=open
    rig.beat=b3
    rig.lift=lift
    shoulder.y+=q1*.133
    target.set(-.291,.116+.284*b1+lift+.152*arch,s*.955)
    align(upper,bones.chest,shoulder,S,u,target,q1)
    elbow.copy(E).applyMatrix4(upper)
    // Broad trailing coverts swing clear of the flank with the elbow.
    goal.setFromAxisAngle(Y,.113*s)
    goal.premultiply(tilt.setFromAxisAngle(X,-s*(.161+.266*b1)))
    align(mantle,bones.chest,elbow,E,null,null,q1)
    flatten(mantle,E,.987*q1)
    center.copy(E).applyMatrix4(bones.tail)
    delta.copy(E).applyMatrix4(bones.chest)
    center.sub(delta).multiplyScalar(1-q1).add(elbow)
    goal.setFromAxisAngle(Y,.352*s)
    goal.premultiply(tilt.setFromAxisAngle(X,-s*(.271+.4*b1)))
    align(secondaries,bones.tail,center,E,null,null,q1)
    flatten(secondaries,E,.871*q1)
    // Keep the closed hand exactly on the steerable bar. At full extension
    // the neighbouring bone transforms meet at the same wrist pivot.
    center.copy(E).applyMatrix4(fore).sub(delta).multiplyScalar(1-q1).add(elbow)
    delta.copy(W).applyMatrix4(fore)
    target.set(.454,.119+.516*b2+lift+.417*arch,s*.898)
    align(fore,fore,center,E,a,target,q2)
    wrist.copy(W).applyMatrix4(fore)
    center.copy(W).applyMatrix4(bones.steer).sub(delta).multiplyScalar(1-q2).add(wrist)
    target.set(.036,.014+.726*b3+lift+.69*arch,s)
    align(hand,bones.steer,center,W,w,target,q3)
    // Lift clear of the hood before the elbow draws the wing outboard.
    // Rotate about the wrist, retaining the common joint on both sides.
    const rise=ease(.031,.139,open)*(1-ease(.256,.633,open))
    rotation.multiply(uncurl.setFromAxisAngle(Z,.289*rise))
    point.copy(W).applyQuaternion(rotation)
    hand.makeRotationFromQuaternion(rotation).setPosition(point.subVectors(center,point))
    flatten(fore,W,q2*.573)
    tip.copy(K).applyMatrix4(hand)
  }
  return rig
}
