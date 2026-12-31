import {Group,Scene,WebGLRenderer,TextureLoader} from 'three'
import {traces} from '../air/glints.js'
import {detailCamera} from '../ride/closeup.js'
import {reflector} from './reflector.js'
import fjord from '../../assets/terrain/fjord.webp'
import {loadRidges,glacialShore} from '../world/fjord.js'
import {headlamp} from './headlamp.js'
import {layerUniforms} from './layers.js'
import sprigs from '../../assets/sprigs.webp'
import {gardens} from '../world/groves.js'
import {atmosphere} from '../air/volume.js'
import reefData from '../../assets/natural/reefs.wing'
import {littoral,decodeSurveys,installReefs} from '../world/scans.js'
import {survey} from '../world/strata.js'
import {trestle} from '../world/trestle.js'
import {terrainLight} from './terrain-shade.js'
import {airMail} from '../world/squadron.js'
import {dolphins} from '../world/dolphins.js'
import {ternFlocks} from '../world/flight.js'
import {coast} from '../world/coast.js'
import {oceanSurface} from '../world/water.js'
import {actor,articulate} from '../actor/surface.js'
import {makeRig} from '../actor/rig.js'
import {sky} from '../air/sky.js'
import {climateClock} from '../air/day.js'
import {viaduct} from '../world/viaduct.js'
import {workshop} from '../world/workshop.js'
import {film} from './film.js'
import {shadowRig} from './shade.js'

export async function createScene(canvas,rail,renderOptions={}){
  const renderer=new WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
  const scene=new Scene()
  const [pip,rock,leaves,summits,surface]=await Promise.all([
    actor(),decodeSurveys(reefData),new TextureLoader().loadAsync(sprigs),loadRidges(fjord),survey()
  ])
  const cast=shadowRig(pip,articulate)
  const rig=makeRig(pip.bone,pip.light,pip.remiges)
  const clock=climateClock(rail,pip.light,pip.light.weather.value)
  const u=clock.u
  const effects=new Scene()
  Object.assign(u,layerUniforms(),surface.maps)
  leaves.anisotropy=4
  u.leaves={value:leaves}
  u.mountainData={value:summits.map}
  u.fjordChart={value:summits.shore}
  const work=workshop(u)
  installReefs(work,rock)
  gardens(work)
  glacialShore(work,summits)
  littoral(work,summits,surface.scans)
  trestle(work,rail,summits)
  const sea=oceanSurface(u,coast(work,rail),work.tidelands)
  ternFlocks(work,rail)
  work.build()
  const [squad,surf,vapour]=await Promise.all([airMail(u),dolphins(u,work,rail,sea.waves),
    atmosphere(u,[],rail,[],renderer.extensions.has('EXT_color_buffer_float'))])
  const casters=new Group()
  casters.add(surf.casters,squad.casters)
  const sunlight=terrainLight(u,work,casters)
  const deck=viaduct(rail,u)
  const glints=traces(rail,u)
  const lamp=headlamp(u)
  effects.add(glints.group,surf.spray,lamp.group,squad.trails)
  const print=film(renderer,u,pip,vapour,effects,renderOptions)
  scene.add(work.group,squad.group,surf.group,sea.mesh,pip.mesh,deck.mesh,sky(u))
  const glass=reflector(renderer,pip,scene,work,null,sea)
  renderer.info.autoReset=false
  function resize(w,h){
    renderer.setSize(Math.round(w),Math.round(h),false)
    print.resize(canvas.width,canvas.height)
  }
  function draw(f,a,cam,{lod=0,shadow=1,graded=true,volume=shadow>1&&graded,frozen=a.paused,inspection=null}={}){
    clock.update(a.s,a.time)
    glints.update(a,f,frozen||!graded,canvas.width,canvas.height)
    rig.animate(a)
    detailCamera(cam,pip.bone,f,inspection)
    lamp.update(f,pip.bone.steer,graded)
    pip.mesh.position.copy(f.p)
    pip.mesh.quaternion.copy(f.q)
    pip.detail(lod,a.speed,frozen||a.mild)
    squad.update(cam,a,lod)
    surf.update(cam,a,lod,canvas.height)
    deck.update(cam,a.s)
    renderer.info.reset()
    cast(renderer,f,shadow)
    sunlight(renderer,f,a,shadow)
    sea.update(renderer,cam,scene,work,null,a,graded,pip)
    glass.update(cam,a,graded&&lod===0,canvas.height)
    work.update(cam,a.s,a.time)
    print.draw(scene,cam,a,f,graded,frozen,volume)
    return renderer.info.render
  }
  return {draw,resize,renderer}
}
