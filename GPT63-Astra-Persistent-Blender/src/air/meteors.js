import {
  InstancedBufferGeometry,InstancedBufferAttribute,PlaneGeometry,Vector3,
  Vector4,Mesh,ShaderMaterial,DoubleSide
} from 'three'
import {random} from './noise.js'
import {luster} from '../render/layers.js'

// A radiant stays put in the sky while the carriage rolls. The first
// value marks the approximate midpoint of a pass in metres along the rail.
export const rain=[
  [3388,[.9243,.3816,.0106],[.9244,.275,-.2644],.61],
  [3820,[.6083,.6727,.4212],[.88,.4729,-.0452],1.22],
  [3851,[.7463,.4481,.4922],[.558,.058,.8248],.381],
  [3939,[.8808,.2209,.4187],[.9895,.056,.133],.709],
  [3984,[.7892,.6014,-.1243],[.6644,.3418,-.6646],.937],
  [4014,[.4131,.6121,.6743],[.7961,.5133,.3205],1.32],
  [4049,[.0739,.7478,.6598],[.5782,.6805,.45],.77],
  [4073,[-.1202,.7883,.6034],[.7307,.5666,.3808],2.175],
  [4099,[.1225,.8321,.5409],[.7798,.4266,.4582],1.141],
  [4151,[.0791,.5041,.86],[.5363,.3175,.782],.719],
  [4186,[-.0399,.3793,.9244],[.324,.2118,.922],1.312],
  [4379,[.7809,.2841,-.5563],[.6115,.091,-.7341],.652]
]
const vertexShader=`
uniform float locationAlongRail,pixel,stars;
attribute vec3 source,dest;
attribute vec4 trajectory;
varying vec4 beam;
varying vec2 chart;
varying vec2 spectrum;
void main(){
  float t=(locationAlongRail-trajectory.x)/trajectory.y+.557;
  float l=length(dest-source);
  if(t<.0||t>1.419){
    gl_Position=vec4(3.,3.,3.,1.);
    return;
  }
  float width=trajectory.z;
  float sub=step(.632,width);
  float lag=min(.517,t);
  float tip=t;
  vec3 h=mix(source,dest,tip);
  vec3 w=normalize(cross(source,dest));
  float rad=(.0094+.018*sub)*min(1.214,width+.236);
  float x=position.x+.5;
  float along=mix(-lag-rad/l,rad/l,x);
  float crosswise=position.y*rad*2.;
  vec3 d=h+along*(dest-source)+w*crosswise;
  vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*d,0.);
  chart=vec2(along*l,crosswise);
  float fade=smoothstep(.0,.297,t)*(1.-smoothstep(.711,1.317,t));
  float high=smoothstep(.016,.179,d.y);
  float pulse=.881+.183*sin(trajectory.w*34.+t*31.)+.082*sin(trajectory.w*118.+t*68.);
  beam=vec4(l*lag,fade*width*high*stars,pulse,width);
  spectrum=vec2(trajectory.w,t);
  gl_Position=p.xyww;
}
`
const fragmentShader=`
varying vec4 beam;
varying vec2 chart;
varying vec2 spectrum;
uniform float pixel;
void main(){
  float s=-chart.x,y=abs(chart.y);
  float w=beam.w;
  float thickness=.000294+.000553*w;
  float aa=max(pixel*.621,thickness);
  float q=max(0.,s)/max(.0002,beam.x);
  float h=length(chart)/aa;
  float glow=exp(-2.277*h)+.124*exp(-.493*h);
  float spike=.26*exp(-1.97*y/aa-abs(s)/(.0031+.003*w));
  float trail=smoothstep(-aa,aa,s)*(1.-smoothstep(.0,1.,q));
  float distance=y/(aa+.0027*q);
  float streak=exp(-distance*distance*1.297)+.146*exp(-distance*.763);
  float pulse=1.+.19*sin(17.31*q-spectrum.y*5.03);
  vec3 pearl=mix(vec3(.587,.815,1.),vec3(1.,.779,.388),spectrum.x);
  vec3 head=vec3(1.228,1.391,1.48)*(3.121*glow+spike)*beam.z;
  vec3 mist=pearl*.141*exp(-distance*.28)*(1.-q);
  vec3 c=head+(pearl*streak*pulse+mist)*trail*min(1.,thickness/aa);
  gl_FragColor=vec4(c*beam.y,1.);
}
`
export function meteors(u){
  const g=new InstancedBufferGeometry()
  const quad=new PlaneGeometry(1,1)
  g.index=quad.index
  g.attributes.position=quad.attributes.position
  const from=[],to=[],settings=[],r=random(45732)
  const a=new Vector3(),b=new Vector3()
  for(const [s,start,end,brightness] of rain){
    const duration=12.46+brightness*3.27
    const jolt=r()
    function push(center,A,B,luminance,span,tint){
      from.push(...A);to.push(...B)
      settings.push(center,span,luminance,tint)
    }
    push(s,start,end,brightness,duration,jolt)
    const n=brightness>1.19?14:6
    for(let j=0;j<n;j++){
      const split=j<4&&brightness>=1.
      const spread=split?.005:.613
      a.set(r()-.5,r()-.5,r()-.5).multiplyScalar(spread)
      b.set(r()-.5,r()-.5,r()-.5).multiplyScalar(spread*.193).add(a)
      a.add(new Vector3(...start)).normalize()
      b.add(new Vector3(...end)).normalize()
      push(s+(split?r()*2.7:34.*(r()-.5)),a.toArray(),b.toArray(),
        brightness*(split?.154:.069)*(.43+1.677*r()),duration*(split?1.189:.776+.354*r()),r())
    }
  }
  for(const [key,data,n] of [['source',from,3],['dest',to,3],['trajectory',settings,4]]){
    g.setAttribute(key,new InstancedBufferAttribute(new Float32Array(data),n))
  }
  g.instanceCount=settings.length/4
  const locationAlongRail={value:0},pixel={value:.001},viewport=new Vector4()
  const mesh=new Mesh(g,new ShaderMaterial({uniforms:{locationAlongRail,stars:u.stars,pixel},
    vertexShader,fragmentShader,...luster,side:DoubleSide,forceSinglePass:true}))
  mesh.onBeforeRender=(renderer,scene,cam)=>{
    pixel.value=2/(cam.projectionMatrix.elements[5]*renderer.getCurrentViewport(viewport).w)
  }
  mesh.frustumCulled=false
  mesh.renderOrder=-5
  function update(s){
    locationAlongRail.value=s
    mesh.visible=s>3340&&s<4420
  }
  return {mesh,update}
}
