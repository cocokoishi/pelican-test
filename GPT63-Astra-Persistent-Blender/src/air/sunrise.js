import {Vector3} from 'three'
import {ease} from '../ride/rail.js'

// The sun clears the lip of the north ridge at the end of the climb.
// Its route is independent of camera direction, including in free orbit.
const keys=[
  [4672,.103,.016,-.994],
  [4800,.091,.051,-.992],
  [4891,.048,.116,-.986],
  [5034,.117,.187,-.967],
  [5190,.496,.214,-.825],
  [5392,.721,.259,-.658],
  [5486,.734,.382,-.622],
  [5604,.678,.786,-.509]
].map(([s,...v])=>[s,new Vector3(...v).normalize()])
const direction=new Vector3()
export function firstLight(s,axis,disc,stars){
  const weight=ease(4546,4693,s)*(1-ease(5550,5647,s))
  const t=ease(4671,4868,s)*(1-ease(5230,5564,s))
  if(weight>0){
    let i=1
    while(i<keys.length-1&&keys[i][0]<s)i++
    const [start,a]=keys[i-1],[end,b]=keys[i]
    direction.lerpVectors(a,b,ease(start,end,s))
    axis.lerp(direction,weight).normalize()
  }
  // Apparent angular radius, luminance envelope, intensity of low-angle
  // scattering. The last two are deliberately independent of the moon.
  disc.set(.014+.0242*t,
    Math.max(1-ease(.183,.48,stars),ease(4707,4834,s)*(1-ease(5540,5668,s))),t)
}

export const corona=`
uniform vec3 solarDisc;
vec3 sunDisk(vec3 d,vec3 sky){
  float r=length(sun-d)/solarDisc.x;
  if(r>16.||solarDisc.y<.0001)return sky;
  float aa=clamp(fwidth(r),.01,.391);
  float glow=exp(-2.311*max(.0,r-.917));
  float band=.31*glow+.209*exp(-.443*r)+.133*exp(-.058*r*r);
  sky+=solarDisc.y*solarDisc.z*sunColor*band;
  float limb=sqrt(max(0.,1.-r*r));
  float cover=(1.-smoothstep(1.-aa,1.+aa,r))*solarDisc.y;
  vec3 plate=mix(vec3(1.39,1.31,1.17),vec3(2.794,1.686,.735),solarDisc.z);
  plate+=solarDisc.z*limb*vec3(1.129,.782,.641);
  return mix(sky,plate,cover);
}
`
