import {Vector3,Matrix4} from 'three'
import {skullPoint} from '../actor/skull.js'
import {clamp} from './rail.js'

// Values are expressed in the rest frame of the sculpture. In particular,
// the camera for the foot follows its pedal instead of the moving shin.
export const portraits=[
  {title:'整车'},
  {title:'鹈鹕',joint:'head',point:skullPoint([.562,2.348,.026]),yaw:.285,tilt:.11,span:.931,wide:1.737,fov:24,minimum:.976},
  {title:'长喙与喉囊',joint:'head',point:skullPoint([.809,2.352,.061]),yaw:.187,tilt:.303,span:.476,wide:1.28,fov:19,minimum:.481},
  {title:'眼睛',joint:'head',point:skullPoint([.226,2.557,.174]),yaw:.431,tilt:.078,span:.137,wide:.211,fov:26,minimum:.118},
  {title:'覆羽',joint:'mantleR',point:[-.392,1.585,.399],yaw:-.366,tilt:.292,span:.506,wide:.979,fov:24,minimum:.38},
  {title:'翼尖与车铃',joint:'steer',point:[.674,1.265,.191],yaw:.888,tilt:.447,span:.384,wide:.612,fov:34,minimum:.356},
  {title:'车灯',joint:'steer',point:[.754,1.036,.016],yaw:1.052,tilt:.067,span:.432,wide:.579,fov:33,minimum:.333},
  {title:'脚蹼',joint:'pedalR',point:[.072,.382,.188],yaw:.593,tilt:.427,span:.382,wide:.597,fov:33,minimum:.29},
  {title:'传动',joint:'root',point:[-.425,.424,.117],yaw:.181,tilt:.063,span:.818,wide:1.35,fov:29,minimum:.543},
  {title:'机械表',joint:'steer',point:[.636,1.322,-.108],yaw:-1.116,tilt:.781,span:.189,wide:.238,fov:33,minimum:.15}
]

const focus=new Vector3(),offset=new Vector3(),up=new Vector3()
const frame=new Matrix4()
export function detailCamera(cam,bones,f,input){
  const place=portraits[input?.subject||0]
  cam.userData.detailDistance=0
  cam.userData.instrument=place?.joint==='steer'?input.subject:0
  if(!place?.joint)return false
  const {joint,point,tilt,yaw,span,wide,fov,minimum}=place
  const az=yaw+clamp(input.yaw||0,-1.254,1.157)
  const el=clamp(tilt+(input.elevation||0),-.512,1.334)
  frame.makeRotationFromQuaternion(f.q).setPosition(f.p).multiply(bones[joint])
  up.set(0,1,0).transformDirection(frame)
  focus.fromArray(point).applyMatrix4(frame)
  offset.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el))
  offset.transformDirection(frame)
  const height=Math.max(span,wide/cam.aspect)
  const distance=Math.max(minimum,height*(input.zoom||1)/2/Math.tan(fov*Math.PI/360))
  cam.position.copy(focus).addScaledVector(offset,distance)
  cam.up.copy(up)
  // The curved reflective surface or iris is just in front of its pivot.
  const bias=[0,.061,.035,.008,.061,.016,.065,.01,.034,.001][input.subject]
  const iris=[0,.0094,.0118,.016,.015,.013,.015,.012,.014,.011][input.subject]
  cam.userData.detailDistance=Math.max(.076,distance-bias)
  cam.userData.aperture=clamp(iris/Math.sqrt(input.zoom||1),.006,.029)
  cam.fov=fov
  cam.lookAt(focus)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  return true
}
