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
export const domes=`
uniform sampler2D daySky,duskSky,nightSky;
uniform vec3 skyWeights,skyAngle;
uniform vec3 secondaryLight,secondaryColor;
vec3 radiance(vec3 logRGB){return (exp2(5.*logRGB)-1.)*(1./3.);}
float alt(float h,float k){return clamp(h*(1.+k)/(1.+h*k),.001,.999);}
vec3 skyLight(vec3 d,float level){
  float angle=atan(d.z,d.x)*.159154943-skyAngle.x;
  float e=asin(clamp(d.y,0.,1.))*.636619772;
  vec3 c=vec3(0.);
  if(skyWeights.x>.0)
    c+=skyWeights.x*radiance(textureLod(daySky,vec2(angle+.5951,alt(e,skyAngle.y)),level).rgb)*vec3(.84,1.051,1.19);
  if(skyWeights.y>.0)
    c+=skyWeights.y*radiance(textureLod(duskSky,vec2(angle+.61194,alt(e,skyAngle.z)),level).rgb)*vec3(1.29,.724,.54);
  if(skyWeights.z>.0)
    c+=skyWeights.z*radiance(textureLod(nightSky,vec2(angle+.43,alt(e,.0)),level).rgb)*vec3(.029,.047,.129);
  return c;
}
vec3 environment(vec3 r,float roughness){
  float mip=clamp(9.1+2.62*log2(max(.042,roughness)),0.,9.);
  vec3 up=skyLight(vec3(r.x,abs(r.y),r.z),mip);
  vec3 ground=mix(vec3(.098,.142,.156),vec3(.061,.11,.137),-r.y);
  ground*=mix(1.,.16,skyWeights.z);
  vec3 seaReflection=mix(ground,up,exp(-6.2*abs(r.y))*.69+.079);
  return mix(seaReflection,up,smoothstep(-.041-roughness*.7,.038+roughness*.45,r.y));
}
`
