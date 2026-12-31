import {TextureLoader,RepeatWrapping,Vector3} from 'three'
import day from '../../assets/natural/sound.webp'
import amber from '../../assets/sky/amber.webp'
import inlet from '../../assets/natural/strand.webp'
import fields from './irradiance.json'

// Radiance of the two complete coastal light probes, plus a low sun.
// Their cosine-weighted irradiance was preconvolved offline. Rotate the
// basis instead of rotating the harmonic coefficients for each keyframe.
export async function loadDomes(){
  const loader=new TextureLoader()
  const maps=await Promise.all([day,amber,inlet].map(src=>loader.loadAsync(src)))
  for(const map of maps){
    map.wrapS=RepeatWrapping
    map.anisotropy=4
  }
  return {
    daySky:{value:maps[0]},duskSky:{value:maps[1]},nightSky:{value:maps[2]},
    skyWeights:{value:new Vector3(1,0,0)},skyAngle:{value:new Vector3()},
    fieldOrder:{value:Array.from({length:9},()=>new Vector3())},
    secondaryLight:{value:new Vector3()},secondaryColor:{value:new Vector3()}
  }
}
const sample=new Vector3()
export function aimSky(light){
  const d=light.sun.value
  const h=Math.max(.064,Math.asin(d.y)*.636619772)
  const bend=H=>(H-h)/(h*(1-H))
  light.skyAngle.value.set(Math.atan2(d.z,d.x)*.159154943,
    bend(.18652)*.29,bend(.05127))
  const w=light.skyWeights.value
  for(const [i,p] of light.fieldOrder.value.entries()){
    p.fromArray(fields[0][i]).multiplyScalar(w.x)
    p.addScaledVector(sample.fromArray(fields[1][i]),w.y)
    p.addScaledVector(sample.fromArray(fields[2][i]),w.z)
  }
}
export {domes} from './radiance.js'
