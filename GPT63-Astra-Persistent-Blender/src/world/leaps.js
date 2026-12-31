import {Vector3} from 'three'

// Choreography is shared by the animal rig, wake simulation, spray and
// positional audio. Each animal has one launch and one re-entry.
export function dolphinPasses(rail){
  const leaps=[]
  function jump(middle,center,direction,length,height,duration,size){
    direction.y=0
    center.y=0
    direction.normalize()
    const yaw=Math.atan2(-direction.z,direction.x)
    const index=leaps.length
    const contacts=[-1,1].map(sign=>{
      const origin=center.clone().addScaledVector(direction,length*.5*sign)
      return {s:middle+sign*duration*.5,sign,origin,x:origin.x,z:origin.z,direction,size,index}
    })
    leaps.push({middle,center,direction,length,height,duration,size,yaw,contacts})
  }
  for(const [s,x,z,scale] of [[779,389,-320,.814],[801,376,-361,1.136],[810,375,-363,.912],
    [827,364,-368,1.018],[847,349,-385,.79]]){
    jump(s,new Vector3(x,0,z),rail.at(s).x,13.8*scale,2.433*scale,35,scale)
  }
  for(let i=0;i<3;i++){
    const frame=rail.at(1224+i*5.535)
    jump(1206+i*7,frame.p,frame.z.multiplyScalar(i===2?-1:1),26+3*i,7.48+.831*i,47.5,1.26-.086*i)
  }
  return leaps
}
