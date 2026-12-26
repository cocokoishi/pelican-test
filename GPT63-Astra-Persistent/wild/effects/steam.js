import { T, seed } from '../lib/space.js'
import { grain } from '../lib/grain.js'

// Each billow keeps its own parcel of air as the engine moves on. Use
// view-facing quads only for the volume samples, never for the locomotive.
export function plume(parent) {
  const base = new T.PlaneGeometry(1, 1)
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', base.attributes.position)
  g.setAttribute('uv', base.attributes.uv)
  g.setIndex(base.index)
  const rng = seed(68257)
  const count = 96,
    phase = []
  for (let i = 0; i < count; i++) phase.push((i + 0.45 * rng()) / count, rng(), rng(), rng())
  g.instanceCount = count
  g.setAttribute('whistle', new T.InstancedBufferAttribute(new Float32Array(phase), 4))
  const uniforms = {
    elapsedSteam: { value: 0 },
    speedRail: { value: 26 },
    vaporMap: { value: grain() },
    dusk: { value: 0 },
  }
  const v = new T.ShaderMaterial({
    name: 'Stack exhaust',
    transparent: true,
    premultipliedAlpha: false,
    depthWrite: false,
    uniforms,
    side: T.DoubleSide,
    vertexShader: `
    attribute vec4 whistle;
    uniform float elapsedSteam,speedRail;
    varying vec3 eddy;
    varying vec3 positionInPlume;
    varying float opacity;
    void main(){
      float a=fract(whistle.x+elapsedSteam*.283);
      float age=a*3.534;
      float pulse=.728+.271*sin(23.84*(elapsedSteam-age));
      float w=age*(.948+whistle.z*.179);
      float height=4.45+4.86*sqrt(w)+.57*w+sin(w*2.13)*.471;
      float breadth=.964+4.87*sqrt(age)+w*1.241;
      vec3 seat=vec3(-.919-age*(speedRail+2.071*whistle.w),height+(whistle.y-.5)*breadth*.441,w*(3.42+whistle.z*1.17));
      vec4 p=modelViewMatrix*vec4(seat,1.);
      float yaw=whistle.y*6.283+w*.774;
      vec2 st=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*position.xy;
      p.xy+=st*breadth;
      eddy=vec3(whistle.zw,age);
      positionInPlume=vec3(position.xy*2.,a);
      opacity=pulse*pow(1.-a,1.61)*(.343+.228*whistle.z)*(1.-smoothstep(112.,497.,-p.z))*smoothstep(.001,.019,a);
      gl_Position=projectionMatrix*p;
    }
  `,
    fragmentShader: `
    varying vec3 positionInPlume,eddy;
    varying float opacity;
    uniform float dusk;
    uniform sampler2D vaporMap;
    void main(){
      vec2 st=positionInPlume.xy;
      vec2 base=eddy.xy+st*.008+eddy.z*vec2(.001,-.002);
      float a=texture2D(vaporMap,base).x;
      float b=texture2D(vaporMap,base*2.118+.003*a).y;
      float c=texture2D(vaporMap,base*5.831+.003*b).z;
      float t=.482*a+.331*b+.187*c;
      float weight=length(st)-.67*t;
      float smoke=(1.-smoothstep(.034,.584,weight))*smoothstep(.093,.677,t)*opacity;
      if(smoke<.003)discard;
      vec3 soot=mix(vec3(.116,.101,.073),vec3(.614,.618,.606),.52*positionInPlume.z+.381*t);
      gl_FragColor=vec4(soot*(1.-.78*dusk),smoke);
      #include <colorspace_fragment>
    }`,
  })
  const jet = new T.Mesh(g, v)
  jet.frustumCulled = false
  jet.renderOrder = 3
  jet.name = 'Coal smoke and steam'
  parent.add(jet)
  return (t, speed, dark) => {
    uniforms.elapsedSteam.value = t % 16384
    uniforms.speedRail.value = speed
    uniforms.dusk.value = dark
  }
}
