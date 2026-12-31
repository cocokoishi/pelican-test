import {Vector3} from 'three'
import {clamp,rad} from './rail.js'

const aim=new Vector3()
// The mount lives just above the steering stem. Follow the full bank of
// the rail, including the two vertical tangents, without any world-up mix.
export function onboard(cam,f,a,input){
  const {effort,wind,angle,turn,time,touch=0,open=0}=a
  const cycle=Math.sin(angle+.98)
  const bob=Math.sin(angle*2+.283)*.003+Math.sin(time*4.9)*.002
  const swing=turn*.018+cycle*.005
  const portrait=clamp((1.-cam.aspect)*1.89)
  const x=.418+.056*effort+.043*touch
  const h=1.497-.047*effort+bob-.035*touch+.108*portrait
  const yaw=clamp(input.yaw,-.86,.86)+turn*.041+cycle*.004
  const tilt=-.319-.214*portrait-.041*effort+.058*open+.006*Math.sin(time*1.64)+clamp(input.elevation,-.574,.511)
  const tall=clamp((1.57-cam.aspect)*.991)
  cam.fov=clamp((83+6*wind+27*tall+6*portrait)*Math.pow(input.zoom,.61),43,124)
  cam.position.copy(f.p).addScaledVector(f.x,x).addScaledVector(f.y,h).addScaledVector(f.z,swing)
  aim.copy(cam.position)
    .addScaledVector(f.x,Math.cos(yaw)*Math.cos(tilt))
    .addScaledVector(f.z,Math.sin(yaw)*Math.cos(tilt))
    .addScaledVector(f.y,Math.sin(tilt))
  cam.up.copy(f.y)
  cam.lookAt(aim)
  cam.rotateZ(turn*.027+rad*cycle*.36)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  return cam
}
