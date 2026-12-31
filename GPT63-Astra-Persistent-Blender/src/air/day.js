import {firstLight} from './sunrise.js'
import {distantWaves} from './glitter.js'
import {moonCentre} from './luna.js'
import {aimSky} from './domes.js'
import {Vector3} from 'three'
import {smooth,clamp,wrap,ease} from '../ride/rail.js'

function rgb(v){return new Vector3((v>>16)/255,((v>>8)&255)/255,(v&255)/255)}
// Values here and in the shaders are in display-referred colour space.
const climate=[
  // solar direction, high sky, low sky, horizon, sunlight, shadow cloud, lit cloud,
  // open water, shallow water, haze, stars, mist range
  [[.68,.84,-.49],0x123e79,0x337eb6,0xe9edf4,0xffdfbb,0x708da8,0xfff3df,0x0d3452,0x43a2ab,0x9bbaca,0,730],
  [[.78,.79,.19],0x104498,0x3a9bcc,0xf6ead6,0xffefc7,0x6f83a1,0xfff5df,0x072f4a,0x25a4a3,0x9bbad5,0,810],
  [[-.31,.29,.79],0x125899,0x78b6cb,0xffbf78,0xffb454,0x736e9c,0xffecd0,0x123d65,0x26919d,0xfde4c9,0,940],
  [[.75,.115,.56],0x39236d,0x985899,0xff996a,0xff8260,0x5a498d,0xffc992,0x231e54,0x9c5f96,0xf6b394,.076,820],
  [moonCentre,0x030b2c,0x0e2860,0x6c80a6,0x91efff,0x192252,0x6fa6c4,0x061535,0x087f94,0x46558b,1,985],
  [[-.52,.27,-.64],0x142150,0x444c8d,0xf99282,0xffb682,0x4b4980,0xffc491,0x0e2541,0x046e83,0xbb8da0,.54,920]
].map(v=>[new Vector3(...v[0]).normalize(),...v.slice(1,10).map(rgb),...v.slice(10)])
const names=['sun','high','low','horizon','sunColor','cloudShade','cloudLight',
  'deep','lagoon','haze','stars','rangeFog']
export function climateClock(rail,light,texture){
  const u={...light,solarDisc:{value:new Vector3()},windSea:{value:distantWaves()},seconds:{value:0},weather:{value:texture},eyeCloud:{value:0}}
  names.forEach((key,i)=>{if(!u[key])u[key]={value:i<10?new Vector3():0}})
  const warm=rgb(0xffae54),rim=rgb(0xffddab),indigo=rgb(0x565386)
  const C=climate
  const keys=[[0,0],[.77,0],[1.08,1],[1.72,1],[2.14,2],[2.76,2],[3.15,3],[3.67,3],[4,4],[4.84,4],[5.19,5],[5.51,5],[5.90,0],[6,0]]
  function update(s,t){
    s=wrap(s,rail.length)
    const i=rail.actAt(s),act=rail.acts[i],f=(s-act.start)/(act.end-act.start)
    const d=i+f
    const k=keys.findIndex(key=>key[0]>d)
    const a=keys[k-1],b=keys[k],w=smooth(clamp((d-a[0])/(b[0]-a[0])))
    for(let j=0;j<names.length;j++){
      const A=C[a[1]][j],B=C[b[1]][j],uniform=u[names[j]]
      if(j<10)uniform.value.lerpVectors(A,B,w)
      else uniform.value=A+(B-A)*w
    }
    u.sun.value.normalize()
    firstLight(s,u.sun.value,u.solarDisc.value,u.stars.value)
    const dawn=u.solarDisc.value.z
    u.stars.value*=1-.598*dawn
    if(dawn>0){
      u.sunColor.value.lerp(warm,dawn*.671)
      u.cloudLight.value.lerp(rim,dawn*.463)
      u.cloudShade.value.lerp(indigo,dawn*.327)
    }
    u.seconds.value=t
    const golden=clamp((d-1.48)/1.08)*(1-clamp((d-5.41)/.438))
    const blue=u.stars.value
    light.skyWeights.value.set((1.-blue)*(1.-golden),(1.-blue)*golden,blue)
    aimSky(light)
    const night=u.stars.value,rise=u.sun.value.y
    light.keyTint.value.copy(u.cloudLight.value).multiplyScalar(1.09+.09*night).addScalar(.045)
    light.zenithTint.value.copy(u.low.value)
    light.fillTint.value.copy(u.cloudShade.value).multiplyScalar(.67).addScalar(.32)
    light.bounceTint.value.set(.49,.455,.55).lerp(u.deep.value,.56*night)
    light.lamp.value=clamp(night*1.45+.52-rise)
    // Two local sources cast light on the rider, the clouds and the
    // underside of the bridge independently of the sun.
    const mechanical=ease(1340,1619,s)*(1.-ease(2111,2387,s))
    const bioluminescence=ease(3283,3506,s)*(1.-ease(3758,3978,s))
    if(mechanical>0){
      u.secondaryLight.value.set(62,135,-982)
      u.secondaryColor.value.set(1.311,.506,.068).multiplyScalar(mechanical)
    }else if(s>4077&&s<4671){
      const warmth=ease(4077,4255,s)*ease(4671,4464,s)
      const strand=rail.at(s+9.4)
      u.secondaryLight.value.copy(strand.p).addScaledVector(strand.z,-26.86)
      u.secondaryLight.value.y-=8.31
      const pulse=.372+.073*Math.sin(.64*t)+.026*Math.sin(2.411*t)
      u.secondaryColor.value.set(.957,.342,.074).multiplyScalar(warmth*pulse)
    }else{
      const flash=1.064+.11*Math.sin(.89*t)+.046*Math.sin(3.651*t)
      u.secondaryLight.value.set(-797,218,-658)
      u.secondaryColor.value.set(.069,1.879,3.873).multiplyScalar(bioluminescence*flash)
    }
    const y=rail.at(s).p.y
    u.eyeCloud.value=Math.exp(-Math.pow((y-173)/33,2))*(i===0?.72:.12)
    return {i,f}
  }
  return {u,update}
}
