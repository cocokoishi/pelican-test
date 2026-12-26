import { T } from './shape.js'
const C = (c) => new T.Color(c)
const times = [
  0, 0, 0.2, 0, 0.1, 0.78, 0, 0.25, 0.84, 0.05, 0.2, 0.84, 0, 0.36, 0.21, 0.16, 0.58, 1.55, 0, 0.36, 2, 2,
  1.83, 0.7,
]
const skyVert = `
varying vec3 ray;
void main(){
 ray=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const skyFrag = `
uniform vec3 top,bottom;
uniform float night,daylight,t,aurora;
varying vec3 ray;
float hash(vec2 p){return fract(sin(dot(p,vec2(93.97,689.41)))*43861.964);}
void main(){
 vec3 d=normalize(ray);
 float k=clamp(d.y*4.5,0.,1.);
 vec3 c=mix(bottom,top,pow(k,.45));
 float r=length(d-normalize(vec3(-.117,.073,-1.)));
 float glow=exp(-r*14.)*.65+exp(-r*5.)*.17;
 vec3 disc=mix(vec3(1.,.73,.32),vec3(.84,.98,1.),night);
 c+=disc*glow*(1.-daylight*.84);
 c=mix(c,disc*1.35,1.-smoothstep(.034,.035,r));
 if(night>.001){
  vec2 pos=vec2(atan(d.x,d.z),asin(d.y));
  vec2 tile=pos*144.;
  float f=hash(floor(tile));
  float a=length(fract(tile)-.5);
  c+=night*step(.935,f)*(1.-smoothstep(.018,.155,a))*(.74+.26*sin(t*2.+f*151.));
  if(aurora>.0){
   for(int i=0;i<3;i++){
    float fi=float(i);
    float wobble=.049*sin(pos.x*6.+t*.21+fi)+.03*sin(pos.x*14.+t*.33);
    float dy=pos.y-.115-fi*.055-wobble;
    float streak=.7+.14*cos(141.*pos.x+t)+.11*cos(299.*pos.x+t*2.);
    c+=mix(vec3(.015,.62,.34),vec3(.25,.05,.56),fi*.47)*aurora*streak*smoothstep(-.02,.015,dy)*exp(-abs(dy)*14.);
   }
  }
 }
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`
export function atmosphere(scene, sun, sky, rim) {
  const uniforms = {
    top: { value: C(0) },
    bottom: { value: C(0) },
    night: { value: 0 },
    daylight: { value: 0 },
    t: { value: 0 },
    aurora: { value: 0 },
  }
  const dome = new T.Mesh(
    new T.SphereGeometry(144, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: skyVert,
      fragmentShader: skyFrag,
    }),
  )
  scene.add(dome)
  return (s, camera, light, t) => {
    dome.position.copy(camera.position)
    dome.rotation.y = s.flight ? -1.26 : 0
    let phase = light
      ? light - 1
      : Math.min(2, Math.max(0, times[s.route.i] + 0.34 * Math.sin(s.ratio * Math.PI * 2)))
    if (!light && s.encounter?.id >= 20) phase += (2 - phase) * s.encounter.focus
    const a = Math.min(1, phase),
      b = Math.max(0, phase - 1)
    const gradient = (dst, day, dusk, night) => dst.set(day).lerp(C(dusk), a).lerp(C(night), b)
    gradient(uniforms.top.value, s.region.sky, 0x827bdb, 0x0a1645)
    gradient(uniforms.bottom.value, s.region.haze, 0xffac60, 0x345a9e)
    uniforms.t.value = t
    uniforms.night.value = b
    uniforms.daylight.value = 1 - a
    uniforms.aurora.value = s.route.kind === 'aurora' ? b : 0
    gradient(scene.fog.color, 0xc2edf7, 0xffc097, 0x293867)
    gradient(sun.color, 0xffecd1, 0xffb064, 0xc8e5ff)
    gradient(rim.color, 0xfff9cf, 0xff9852, 0x6cfbff)
    gradient(sky.color, 0xe4faff, 0xffd2e5, 0x9aaff2)
    gradient(sky.groundColor, 0xffe1db, 0xe1979b, 0x8c7cb8)
    sun.intensity = 2.12 - 0.31 * a - 0.12 * b
    rim.intensity = 1.21 + 1.18 * a
    return b
  }
}
