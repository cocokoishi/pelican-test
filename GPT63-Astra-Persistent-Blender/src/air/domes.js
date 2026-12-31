import {TextureLoader,RepeatWrapping,Vector3,Vector2} from 'three'
import day from '../../assets/sky/day.webp'
import amber from '../../assets/sky/amber.webp'
import blue from '../../assets/sky/blue.webp'

// Poly Haven's three CC0 pure skies are decoded to scene-linear radiance.
// Heights are warped continuously to meet the authored solar trajectory.
export async function loadDomes(){
  const loader=new TextureLoader()
  const maps=await Promise.all([day,amber,blue].map(src=>loader.loadAsync(src)))
  for(const map of maps){
    map.wrapS=RepeatWrapping
    map.anisotropy=4
  }
  return {
    daySky:{value:maps[0]},duskSky:{value:maps[1]},nightSky:{value:maps[2]},
    skyWeights:{value:new Vector3(1,0,0)},skyAngle:{value:new Vector3()},
    secondaryLight:{value:new Vector3(0,0,0)},secondaryColor:{value:new Vector3(0,0,0)}
  }
}
export function aimSky(light){
  const d=light.sun.value
  const h=Math.max(.064,Math.asin(d.y)*.636619772)
  const bend=H=>(H-h)/(h*(1-H))
  light.skyAngle.value.set(Math.atan2(d.z,d.x)*.159154943,
    bend(.531739),bend(.05127))
}
export {domes} from "./radiance.js"
