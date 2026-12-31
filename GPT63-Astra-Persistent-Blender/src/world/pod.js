import {Group} from 'three'
import {whaleStudio} from '../actor/humpback.js'
import {passages,castaway,swim} from './migration.js'

export async function migration(u){
  const make=await whaleStudio(u)
  const group=new Group(),casters=new Group()
  const whales=passages.map(route=>{
    const {size,seed}=route
    const individual=make(size,seed)
    group.add(individual.mesh)
    casters.add(individual.shadow)
    return {...individual,route,state:castaway()}
  })
  function update(cam,a,detail){
    casters.visible=group.visible=a.s>2270&&a.s<3650
    if(!group.visible)return
    let active=0
    for(const {mesh,shadow,route,state,animate} of whales){
      const {size,keys}=route
      const first=keys[0][0],last=keys[keys.length-1][0]
      if(a.s<first||a.s>last){
        mesh.visible=shadow.visible=false
        continue
      }
      swim(route,a.s,a.time,state)
      const ratio=state.p.distanceTo(cam.position)/size
      shadow.visible=mesh.visible=ratio<32&&state.p.y>105
      if(!mesh.visible)continue
      active++
      mesh.position.copy(state.p)
      mesh.quaternion.copy(state.q)
      state.lod=Math.min(2,Math.max(detail,ratio>12.4?2:ratio>5.6?1:0))
      animate(state)
    }
    casters.visible=group.visible=active>0
  }
  return {group,casters,update}
}
