import {Matrix4,Vector3} from 'three'
import {ease} from '../ride/rail.js'

const chord=new Matrix4(),offset=new Vector3()
function pivot(matrix,parent,axis,point,radians){
  matrix.makeRotationAxis(axis,radians)
  offset.copy(point).applyMatrix4(matrix)
  matrix.setPosition(offset.subVectors(point,offset)).premultiply(parent)
  return matrix
}
const x=new Vector3(1,0,0),y=new Vector3(0,1,0),z=new Vector3(0,0,1)
const hammer=new Vector3(.638,1.267,.147)

// Use the same rim tangent, arm length and pivot as the fork model.
// Each arm turns in the plane perpendicular to its mounting bolt.
function caliper(bones,front,s,side){
  const center=new Vector3(front?.775:-.775,.46,0)
  const up=new Vector3(...(front?[.548,.964,0]:[-.338,1.063,0])).sub(center).normalize()
  const tangent=new Vector3(up.y,-up.x,0)
  const axle=center.clone().addScaledVector(up,.514).addScaledVector(tangent,front?.041:-.041)
  axle.z=s*.069
  const jaw=bones[(front?'front':'rear')+'Jaw'+side]
  const parent=front?bones.steer:bones.root
  function move(grip){
    pivot(jaw,parent,tangent,axle,s*.0598*grip)
  }
  return {move,jaw,axle,up,tangent,center}
}

// The long tip follows the lever exactly until the wing opens. As the
// hand leaves the bar the two flexible regions release in succession.
export function controls(side,bones){
  const s=side==='R'?1:-1
  const lever=bones['lever'+side],hand=bones['palm'+side]
  const arch=bones['arch'+side],hook=bones['hook'+side],clasp=bones['clasp'+side]
  const pin=new Vector3(.80,1.197,s*.309)
  const knuckle=new Vector3(.737,1.302,s*.309)
  const second=new Vector3(.842,1.197,s*.309)
  const outer=new Vector3(.702,1.274,s*.323)
  const wings=new Vector3(.512,1.3,s*.294)
  const lift=new Matrix4()
  const thumb=new Vector3(.414,1.33,.277)
  const front=caliper(bones,true,s,side)
  const rear=caliper(bones,false,s,side)
  function move(open,pressure,strike,beat,wind){
    const release=ease(.006,.482,open),spread=ease(.11,.82,open)
    const hold=1-ease(.001,.159,open)
    const bend=-.224*pressure*hold
    pivot(lever,bones.steer,z,pin,bend)
    front.move(pressure*hold)
    rear.move(pressure*hold)
    pivot(arch,hand,z,knuckle,.563*release+.122*beat*spread)
    pivot(chord,arch,z,second,.681*spread+.054*wind*spread)
    pivot(hook,chord,z,pin,bend)
    pivot(clasp,hand,z,outer,1.259*release+.157*beat*spread)
    if(s===1){
      const withdraw=ease(0,.029,open)*(1-ease(.113,.49,open))
      pivot(lift,hand,y,thumb,.389*withdraw)
      const down=ease(0,.008,open)*(1-ease(.027,.085,open))
      pivot(chord,lift,x,wings,-.107*down-.387*spread)
      pivot(bones.alula,chord,z,hammer,strike*hold)
    }
  }
  return {move,lever,pin,front,rear}
}
