// A night plate carries the clouds. Stars, polar curtains and a sphere
// sampled from LRO colour and height maps share a directional function
// with the sea, so a reflected view doesn't require a second art pass.
import { V, sin, cos, lerp } from './space.js'
import { imageMap } from './stock.js'
import { grain } from './grain.js'
import { routes } from '../race/course.js'
export const moonFiles = ['astronomy/lroc_color_2k.jpg', 'astronomy/ldem_3_8bit.jpg']
export const lunarElevation = 0.2237,
  lunarAzimuth = 1.213
export function nightUniforms() {
  return {
    lunarAtlas: { value: null },
    lunarHeight: { value: null },
    sparks: { value: grain() },
    sidereal: { value: 0 },
    polar: { value: 0 },
    lunarLight: { value: 0 },
    phaseAngle: { value: 0.722 },
    lunarAxis: {
      value: V(
        sin(lunarAzimuth) * cos(lunarElevation),
        sin(lunarElevation),
        -cos(lunarAzimuth) * cos(lunarElevation),
      ),
    },
  }
}
export function useMoon(sky) {
  sky.lunarAtlas.value = imageMap(moonFiles[0], [1, 1], { srgb: true, clampV: true, anisotropy: 4 })
  sky.lunarHeight.value = imageMap(moonFiles[1], [1, 1], { clampV: true, anisotropy: 4 })
}
const heights = routes.map((route) => {
  const id = route.kind
  const light = route.sky === 'stars' ? 1 : id === 'moon' ? 0.918 : route.sky === 'dusk' ? 0.417 : 0
  return {
    light,
    angle: id === 'moon' ? 2.29 : id === 'aurora' ? 1.187 : id === 'lantern' ? 0.587 : 0.819,
    ribbon: id === 'aurora' ? 1 : id === 'dome' ? 0.156 : 0,
  }
})
export function nightOver(sky, t, look) {
  sky.sidereal.value = t
  if (!look?.route) return
  const a = heights[look.route.i]
  const b = heights[look.route.i + 1] || a
  const w = look.change || 0
  sky.lunarLight.value = lerp(a.light, b.light, w)
  sky.phaseAngle.value = lerp(a.angle, b.angle, w)
  sky.polar.value = lerp(a.ribbon, b.ribbon, w)
}
export const nightCode = `
  uniform sampler2D lunarAtlas,lunarHeight,sparks;
  uniform float sidereal,polar,lunarLight,phaseAngle;
  uniform vec3 lunarAxis;

  vec3 pinpricks(vec3 dir,float bearing,float pixel){
    vec2 p=vec2(512.*(bearing*.15915494309+sidereal*.000011605),dir.y*88.);
    vec4 star=textureLod(sparks,(floor(p)+.5)/256.,0.);
    float broad=star.z;
    float power=smoothstep(.809,.998,broad);
    vec2 q=fract(p)-(.212+.576*star.xy);
    float vertical=max(.16,1.-dir.y*dir.y);
    q*=vec2(sqrt(vertical),inversesqrt(vertical));
    float size=clamp(.037+pixel*58.,.04,.221);
    float flux=exp(-2.7*dot(q,q)/(size*size));
    float sharp=.074+2.862*pow(star.w,6.3);
    float twinkle=.962+.091*sin(4.103*sidereal+star.x*28.);
    vec3 tone=mix(vec3(1.141,.911,.672),vec3(.642,.821,1.143),star.x);
    return tone*power*flux*twinkle*sharp*smoothstep(.072,.318,dir.y);
  }
  float elevationAt(vec2 uv,float mip){
    return textureLod(lunarHeight,uv,mip).r;
  }
  vec3 moonAt(vec3 dir,vec3 color,float pixel) {
    vec3 right=normalize(cross(lunarAxis,vec3(0.,1.,0.)));
    vec3 up=normalize(cross(right,lunarAxis));
    const float radius=.01563;
    vec2 p=vec2(dot(dir,right),dot(dir,up))/radius;
    float r=length(p);
    float guard=.549*pixel/radius;
    color+=vec3(.081,.113,.145)*lunarLight*exp(-max(.0,r-1.)*.641);
    if(r>1.+guard || dot(dir,lunarAxis)<.88)return color;
    vec2 local=mat2(.987,.161,-.161,.987)*p;
    vec3 n=normalize(vec3(local,sqrt(max(.00001,1.-dot(local,local)))));
    vec2 uv=vec2(.5+atan(n.x,n.z)*.1591549431,.5-asin(n.y)*.318309886);
    float mip=clamp(log2(max(1.,pixel*158./radius)),0.,4.6);
    vec3 albedo=textureLod(lunarAtlas,uv,mip+.47).rgb;
    float dx=.00097656*exp2(mip*.56);
    vec2 sx=vec2(dx,0.),sy=vec2(0.,2.*dx);
    vec2 slope=vec2(elevationAt(uv-sx,mip)-elevationAt(uv+sx,mip),
                    elevationAt(uv+sy,mip)-elevationAt(uv-sy,mip));
    vec3 lit=normalize(n+vec3(slope,0.)*.927);
    vec3 sun=normalize(vec3(sin(phaseAngle),.177,cos(phaseAngle)));
    float cosine=dot(lit,sun);
    float limb=smoothstep(-.014,.193,cosine);
    float scatter=max(.0,cosine)/(max(.007,n.z)+max(.0,cosine));
    vec3 core=albedo*(.067+limb*(.719+3.731*scatter));
    vec3 light=mix(vec3(.891,.966,1.163),vec3(1.164,.917,.746),smoothstep(.86,2.07,phaseAngle));
    vec3 face=core*light+vec3(.019,.031,.049);
    float cover=1.-smoothstep(1.-guard,1.+guard,r);
    return mix(color,face,cover*lunarLight);
  }

  // Accumulate light along the viewing ray through two moving sheets.
  // Each sample intersects a plane of constant altitude. Thin green
  // bands at the base give way to a broader violet upper atmosphere.
  vec3 auroralLight(vec3 view){
    float h=view.y;
    float fade=polar*smoothstep(.064,.136,h)*(1.-smoothstep(.611,.96,h));
    if(fade<.001)return vec3(0.);
    float t=sidereal*.111;
    vec2 horizontal=view.xz/max(h,.053);
    vec2 q=vec2(dot(horizontal,vec2(.411,.911)),dot(horizontal,vec2(.911,-.411)));
    vec3 acc=vec3(0.);
    #ifdef OCEAN_SKY
      const int samples=12;
    #else
      const int samples=23;
    #endif
    for(int k=0;k<samples;k++){
      float u=(float(k)+.5)/float(samples);
      vec2 point=q*(1.+1.127*u);
      float spin=t+point.x*.631;
      float curl=sin(spin+1.568*sin(point.x*.493-.71*t));
      float a=point.x+.58*sin(.581*point.x+t*.31)+.214*curl;
      float first=4.834+.916*cos(a*.961+.271*t)+.449*curl;
      float second=7.72+1.027*sin(a*1.17-t*.617)+.311*cos(2.71*a+.774*t);
      float gap=min(abs(point.y-first),abs(point.y-second)*.894);
      vec2 source=vec2(a+.136*t,u*.311);
      vec4 wave=textureLod(sparks,source*vec2(.024,.021),.0);
      vec4 threads=textureLod(sparks,source*vec2(.091,.03)+.00373*wave.yw,0.);
      float start=.076+.047*curl+.073*wave.z;
      float z=u-start;
      float fall=smoothstep(-.053,.012,z)*exp(-max(.0,z)*4.521)*(1.-smoothstep(.81,1.,u));
      float width=.18+.274*u;
      float sheet=exp(-gap*gap/(width*width));
      float beam=sheet*fall*(.123+.947*wave.g+.586*threads.b);
      vec3 lights=mix(vec3(.047,.871,.486),vec3(.073,.579,.632),smoothstep(.07,.216,z));
      lights=mix(lights,vec3(.384,.099,.631),smoothstep(.19,.477,z));
      acc+=lights*beam;
    }
    return acc*(fade*3.638/float(samples));
  }
  vec3 heavens(vec3 view,vec3 base,float bearing,float pixel) {
    float darkness=max(nightTime,lunarLight*.341);
    if(darkness<.0001)return base;
    vec3 sky=base+pinpricks(view,bearing,pixel)*darkness;
    if(lunarLight>.0001&&dot(view,lunarAxis)>.91)sky=moonAt(view,sky,pixel);
    if(polar>.001)sky+=auroralLight(view);
    return sky;
  }
`
