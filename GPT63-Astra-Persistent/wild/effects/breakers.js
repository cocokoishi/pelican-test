import { T, V, seed } from '../lib/space.js'

// The ejected water is carried by two concentric families of ballistic
// sheets and a much lower-velocity cloud of fine marine aerosol.
const wave = `
attribute vec4 impulse;
attribute vec4 phase;
uniform float age;
uniform float scatter;
varying vec2 st;
varying float opacity;
varying float cloud;
varying float bias;
void main(){
 st=uv*2.-1.;
 float k=phase.z*6.28318531;
 vec2 direction=vec2(cos(k),sin(k));
 float fine=step(.746,phase.w);
 float t=age-.51*impulse.x-.26*fine;
 float ttl=.419+1.672*phase.y+.57*fine;
 float u=clamp(t/ttl,.0,1.);
 float train=.843+.206*sin(7.*k)+.241*cos(3.*k+2.);
 float spray=2.348+8.03*impulse.y;
 float initial=(1.31+5.282*impulse.z)*scatter;
 float radius=(1.232+.466*phase.x)+max(0.,t)*initial*train;
 vec3 p=vec3(direction.x*radius+.37*t,0.,direction.y*radius);
 float y=(spray*t*train-4.905*t*t)*scatter;
 p.y+=mix(y,(2.91+3.12*impulse.y)*t-1.372*t*t,fine);
 p.y+=.423+.416*phase.w;
 float mixIn=smoothstep(-.21,.298,t);
 opacity=(1.-smoothstep(.47,1.,u))*mixIn*smoothstep(-.36,.516,p.y)*(.304+.454*phase.w);
 opacity*=mix(1.,.116,fine);
 cloud=fine;
 bias=phase.x;
 vec4 center=modelViewMatrix*vec4(p,1.);
 float a=(.017+.059*impulse.w*impulse.w);
 float size=mix(a,.184+.67*u+impulse.w*.253,fine);
 vec2 v=(mat3(modelViewMatrix)*vec3(direction.x*initial*train,spray*train-9.81*t,direction.y*initial*train)).xy;
 vec2 axis=normalize(v+.0001);
 center.xy+=axis*st.x*(size+min(.154,length(v)*.013))+
              vec2(-axis.y,axis.x)*size*st.y;
 gl_Position=projectionMatrix*center;
}`
const mist = `
uniform vec3 light;
varying vec2 st;
varying float opacity;
varying float cloud;
varying float bias;
void main(){
 float r=dot(st,st);
 if(r>1.||opacity<.001)discard;
 float scatter=pow(max(0.,1.-r),1.05+1.72*cloud);
 vec3 color=light*(.681+.68*bias+.196*scatter);
 gl_FragColor=vec4(color,opacity*scatter);
 #include <colorspace_fragment>
}`
function plume(parent, source, c) {
  const n = 3156
  const quad = new T.PlaneGeometry(1, 1)
  const geometry = new T.InstancedBufferGeometry()
  for (const item of ['position', 'uv']) geometry.setAttribute(item, quad.getAttribute(item))
  geometry.setIndex(quad.getIndex())
  for (const label of ['impulse', 'phase']) {
    geometry.setAttribute(
      label,
      new T.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, source), 4),
    )
  }
  geometry.instanceCount = n
  const uniforms = { age: { value: 0 }, scatter: { value: c }, light: { value: V() } }
  const m = new T.ShaderMaterial({
    name: 'Breaking sea',
    vertexShader: wave,
    fragmentShader: mist,
    uniforms,
    side: T.DoubleSide,
    depthWrite: false,
    transparent: true,
    forceSinglePass: true,
  })
  const wavelets = new T.Mesh(geometry, m)
  parent.add(wavelets)
  wavelets.renderOrder = 4
  wavelets.frustumCulled = false
  return (age, x, dark) => {
    wavelets.visible = age > -0.06 && age < 2.859
    wavelets.position.x = x
    uniforms.age.value = age
    uniforms.light.value.set(0.936, 1.071, 1.14).multiplyScalar(1.237 - 0.866 * dark)
  }
}
export function breakers(root) {
  const random = seed(8812)
  const rise = plume(root, random, 0.86),
    fall = plume(root, random, 1.161)
  return (age, dark) => {
    rise(age + 1.12, -6.29, dark)
    fall(age - 0.739, 6.81, dark)
  }
}
