import { T } from './shape.js'
// Long broken bands of reflected light with a finer sparkle below the sun.
export function waves(scene) {
  const uniforms = {
    air: { value: 0 },
    t: { value: 0 },
    base: { value: new T.Color() },
    tint: { value: new T.Color() },
    fog: { value: scene.fog.color },
    night: { value: 0 },
  }
  const sheet = new T.Mesh(
    new T.PlaneGeometry(230, 230),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
  varying vec3 point;
  void main(){
   vec4 p=modelMatrix*vec4(position,1.);
   point=p.xyz;
   gl_Position=projectionMatrix*viewMatrix*p;
  }`,
      fragmentShader: `
  varying vec3 point;
  uniform float t,night,air;
  uniform vec3 base,tint,fog;
  float rnd(vec2 a){
   vec3 p=fract(vec3(a.xyx)*vec3(.1031,.103,.0973));
   p+=dot(p,p.yzx+33.33);
   return fract((p.x+p.y)*p.z);
  }
  float fleck(vec2 uv,float speed,float chance){
   uv.x+=speed*t;
   uv.x+=floor(uv.y)*.715;
   vec2 id=floor(uv);
   float r=rnd(id);
   vec2 f=fract(uv)-.5;
   float lens=length(f*vec2(2.42+1.2*sin(r*8.+t*1.2),5.6));
   float w=max(.03,fwidth(lens));
   return smoothstep(1.-chance,1.,r)*(1.-smoothstep(.58-w,.58+w,lens));
  }
  void main(){
   vec2 p=air>0.?vec2(point.z,-point.x-air*.4):point.xz;
   vec3 ray=point-cameraPosition;
   float dist=length(ray);
   float glint=pow(max(0.,dot(normalize(ray.xz),normalize(air>0.?vec2(.92,-.417):vec2(-.117,-1.)))),85.);
   float k=smoothstep(1.,33.,abs(point.z));
   float swell=sin(.5*p.x+1.49*p.y+t*.93)*.016;
   vec3 c=mix(base*vec3(1.,1.24,1.05)+vec3(.016,.055,.01),base*vec3(.62,.71,1.13),k);
   c*=tint*(.9+swell);
   float a=fleck(p*vec2(.37,1.32),.42,.53);
   float b=fleck(p*vec2(.8,2.07),.68,.43);
   float shimmer=fleck(p*vec2(1.28,3.92),.61,.55);
   c+=vec3(.73,.93,1.)*(a*.57+b*.54+shimmer*.23)*(1.-.58*night);
   c+=mix(vec3(1.,.83,.41),vec3(.54,.84,1.),night)*glint*(.092+1.23*shimmer+.68*a);
   c=mix(c,fog,1.-exp(-.000314*dist*dist));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`,
    }),
  )
  sheet.rotation.x = -Math.PI / 2
  sheet.position.y = -1.136
  scene.add(sheet)
  return (s, t, sky, night) => {
    sheet.visible = ![2, 3, 5].includes(s.route.region)
    uniforms.base.value.set(s.region.water)
    uniforms.tint.value.copy(sky.color).multiplyScalar(1.02 - 0.413 * night)
    uniforms.night.value = night
    uniforms.t.value = t
    uniforms.air.value = s.flight ? s.d : 0
  }
}
