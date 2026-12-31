import {traces} from '../air/glints.js'
import {detailCamera} from '../ride/closeup.js'
import {reflector} from './reflector.js'
import {glazing} from '../world/glasshouse.js'
import {conservatory} from '../world/wintergarden.js'
import {airMail} from '../world/squadron.js'
import fjord from '../../assets/terrain/fjord.webp'
import {loadRidges,glacialShore} from '../world/fjord.js'
import {festival} from '../world/lanterns.js'
import {tidalBridge} from '../world/arcade.js'
import {meteors} from '../air/meteors.js'
import {caldera} from '../world/caldera.js'
import {starwell} from '../world/starwell.js'
import {headlamp} from './headlamp.js'
import {polarLights} from '../air/aurora.js'
import {cosmos} from '../air/cosmos.js'
import {cataracts} from '../world/cataracts.js'
import {layerUniforms} from './layers.js'
import {migration} from '../world/pod.js'
import {launchPoints} from '../world/takeoff.js'
import sprigs from '../../assets/sprigs.webp'
import {gardens} from '../world/groves.js'
import {atmosphere} from '../air/volume.js'
import terrain from '../../assets/landforms.wing'
import {quarry,landforms} from '../world/geology.js'
import {terrainLight} from './terrain-shade.js'
import {solar} from '../world/solar.js'
import {dolphins} from '../world/dolphins.js'
import {ternFlocks} from '../world/flight.js'
import {coast} from '../world/coast.js'
import {oceanSurface} from '../world/water.js'
import {Group,Scene,WebGLRenderer,TextureLoader} from 'three'
import {actor,articulate} from '../actor/surface.js'
import {makeRig} from '../actor/rig.js'
import {sky} from '../air/sky.js'
import {climateClock} from '../air/day.js'
import {clouds} from '../air/clouds.js'
import {viaduct} from '../world/viaduct.js'
import {workshop} from '../world/workshop.js'
import {port,ports} from '../world/port.js'
import {aviation} from '../world/aeronauts.js'
import {film} from './film.js'
import {shadowRig} from './shade.js'

export async function createScene(canvas,rail,renderOptions={}){
  const renderer=new WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
  const scene=new Scene()
  const [pip,rock,leaves,summits]=await Promise.all([
    actor(),quarry(terrain),new TextureLoader().loadAsync(sprigs),loadRidges(fjord)
  ])
  const cast=shadowRig(pip,articulate)
  const rig=makeRig(pip.bone,pip.light,pip.remiges)
  const clock=climateClock(rail,pip.light,pip.light.weather.value)
  const u=clock.u
  const effects=new Scene()
  Object.assign(u,layerUniforms())
  leaves.anisotropy=4
  u.leaves={value:leaves}
  u.mountainData={value:summits.map}
  u.fjordChart={value:summits.shore}
  const work=workshop(u)
  landforms(work,rock)
  gardens(work)
  glacialShore(work,summits)
  port(work)
  aviation(work)
  const windows=glazing(u,conservatory(work,rail))
  const sea=oceanSurface(u,coast(work,rail),work.tidelands)
  ternFlocks(work,rail)
  solar(work,rail)
  const falls=cataracts(work,u,effects)
  effects.add(caldera(work,u),tidalBridge(work,rail,u))
  const signals=launchPoints(work,rail,u)
  work.build()
  const [pod,squad,surf]=await Promise.all([migration(u),airMail(u),dolphins(u,work,rail,sea.waves)])
  const casters=new Group()
  casters.add(pod.casters,squad.casters,surf.casters)
  const sunlight=terrainLight(u,work,casters)
  const well=starwell(u)
  const lanterns=festival(u,rail)
  const deck=viaduct(rail,u)
  const [cloud,stars]=await Promise.all([clouds(u),cosmos(u)])
  const curtains=polarLights(u)
  const shower=meteors(u)
  const vapour=await atmosphere(u,cloud.list,rail,ports,renderer.extensions.has('EXT_color_buffer_float'))
  const glints=traces(rail,u)
  effects.add(glints.group)
  const lamp=headlamp(u)
  effects.add(signals,squad.trails,surf.spray,pod.spray,lamp.group)
  const print=film(renderer,u,pip,vapour,effects,renderOptions)
  scene.add(work.group,windows,squad.group,surf.group,pod.group,falls,well.group,sea.mesh,pip.mesh,deck.mesh,cloud.mesh,stars,curtains,shower.mesh,lanterns.group,sky(u))
  const glass=reflector(renderer,pip,scene,work,cloud,sea)
  renderer.info.autoReset=false
  function resize(w,h){
    renderer.setSize(Math.round(w),Math.round(h),false)
    print.resize(canvas.width,canvas.height)
  }
  function draw(f,a,cam,{lod=0,shadow=1,graded=true,volume=shadow>1&&graded,frozen=a.paused,inspection=null}={}){
    clock.update(a.s,a.time)
    stars.visible=u.stars.value>.046
    shower.update(a.s)
    glints.update(a,f,frozen||!graded,canvas.width,canvas.height)
    lanterns.update(cam,a)
    curtains.visible=u.stars.value>.442
    rig.animate(a)
    detailCamera(cam,pip.bone,f,inspection)
    lamp.update(f,pip.bone.steer,graded)
    pip.mesh.position.copy(f.p)
    pip.mesh.quaternion.copy(f.q)
    pip.detail(lod,a.speed,frozen||a.mild)
    pod.update(cam,a,lod)
    squad.update(cam,a,lod)
    surf.update(cam,a,lod,canvas.height)
    falls.update(cam)
    well.update(cam,lod)
    deck.update(cam,a.s)
    renderer.info.reset()
    cast(renderer,f,shadow)
    sunlight(renderer,f,a,shadow)
    sea.update(renderer,cam,scene,work,cloud,a,graded,pip)
    glass.update(cam,a,graded&&lod===0,canvas.height)
    work.update(cam,a.s,a.time)
    cloud.update(cam,volume)
    print.draw(scene,cam,a,f,graded,frozen,volume)
    return renderer.info.render
  }
  return {draw,resize,renderer}
}
