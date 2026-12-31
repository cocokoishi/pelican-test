import {Group} from 'three'
import {dolphinStudio} from '../actor/tursiops.js'
import {rise,leapFrame} from '../actor/breach.js'
import {dolphinPasses} from './leaps.js'
import {whitewater} from './whitewater.js'

export async function dolphins(u,world,rail,sea){
  const group=new Group(),casters=new Group()
  const generate=await dolphinStudio(u,true)
  const passes=dolphinPasses(rail)
  world.whitewater=passes.flatMap(p=>p.contacts)
  const plume=whitewater(u,sea,passes)
  const swimmers=passes.map((pass,index)=>{
    const animal=generate(pass.size,14.871*index+1.281)
    group.add(animal.mesh)
    casters.add(animal.shadow)
    return {pass,pose:leapFrame(),...animal}
  })
  function update(cam,a,lod,h){
    plume.update(a.s,lod,h)
    group.visible=casters.visible=plume.group.visible
    if(!group.visible)return
    for(const {pass,mesh,shadow,animate,pose} of swimmers){
      const t=(a.s-pass.middle)*2/pass.duration
      mesh.visible=shadow.visible=Math.abs(t)<1.392
      if(!mesh.visible)continue
      rise(pass,a.s,pose)
      mesh.position.copy(pose.p)
      mesh.quaternion.copy(pose.q)
      const distance=cam.position.distanceTo(pose.p)/pass.size
      pose.lod=Math.max(lod,distance>59?2:distance>27?1:0)
      animate(pose)
    }
  }
  return {group,casters,spray:plume.group,update}
}
