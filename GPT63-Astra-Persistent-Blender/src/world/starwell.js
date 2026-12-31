import {
  BufferGeometry,Float32BufferAttribute,Vector3,Vector4,Mesh,Points,ShaderMaterial,DoubleSide,Group
} from 'three'
import {random} from '../air/noise.js'
import {air} from '../air/common.js'
import {luster} from '../render/layers.js'

export const basin=new Vector3(-797,235,-658)
const motion=`
float bed(float r){
  float depth=62.*exp(-r*.049)+81.*exp(-r*r*.0219);
  float edge=max(.0,r-91.);
  return -depth-.00467*edge*edge+2.84*sin(.161*r);
}
float shear(float r,float t){
  return 2.271*log(1.+.084*r)+.362*sin(.228*t-.037*r)+.094*sin(.578*t+.067*r);
}
vec2 wind(vec2 p,float a){
  return mat2(cos(a),sin(a),-sin(a),cos(a))*p;
}
`
const vertexShader=motion+`
uniform float seconds;
uniform sampler2D weather;
varying vec3 where;
varying vec3 local;
void main(){
  vec2 xz=position.xz;
  float r=length(xz);
  float t=seconds;
  vec2 rolled=wind(xz,shear(r,t)-.183*t);
  float q=textureLod(weather,rolled*.0087,1.82).r;
  float fine=textureLod(weather,wind(rolled,.054*t)*.021,1.51).g;
  float y=bed(r)+(q-.51)*4.81+(fine-.517)*2.11;
  local=vec3(xz.x,y,xz.y);
  vec4 p=modelMatrix*vec4(local,1.);
  where=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
}
`
const fragmentShader=air+motion+`
varying vec3 where;
varying vec3 local;
void main(){
  float t=seconds;
  float r=length(local.xz);
  float mid=exp(-r*.018);
  vec2 p=wind(local.xz,shear(r,t)-.183*t);
  vec2 polar=p/max(.001,r);
  vec2 spread=texture2D(weather,p*.0087).rg;
  vec2 a=wind(p,.617*(spread.y-.473)+.251*(spread.x-.543));
  vec2 rolling=texture2D(weather,a*.017).rg;
  vec2 e=wind(p,spread.x*.131+rolling.x*.048);
  vec2 ridges=texture2D(weather,e*.069).rg;
  vec2 flakes=texture2D(weather,e*.256+rolling*.066).rg;
  float swell=.488*spread.r+.29*rolling.g+.156*ridges.x+.101*flakes.g;
  float twist=polar.x*(4.*polar.x*polar.x-3.);
  float arms=.54+.47*twist;
  float segment=pow(sat(.59*arms+.75*spread.g),2.);
  float quench=smoothstep(.17,.497,swell+.221*segment);
  float tide=smoothstep(.368,.964,swell*.783+segment*.327+.166*ridges.g);
  float surf=abs(.51-ridges.g)*.31+abs(rolling.x-.513)*.39+abs(spread.x-.511)*.44;
  float sparks=smoothstep(.615,.93,swell*.493+.378*flakes.x+.316*flakes.g);
  float crest=1.-smoothstep(.08,.257,surf+.067*(flakes.r-.5));
  float seam=.16*crest+.66*sparks+.34*sq(sat(ridges.x+.236*flakes.g));
  float glow=quench*(.131+seam*.82)*(.457+.543*tide)*segment;
  float bright=(.346+1.481*mid)*glow+.247*tide;
  vec3 violet=mix(vec3(.006,.012,.032),vec3(.231,.085,.396),tide);
  vec3 water=violet+vec3(.017,.304,.532)*swell*.416;
  vec3 fire=mix(vec3(.118,.466,1.147),vec3(.071,1.162,1.074),sat(arms*.691+.351*rolling.x));
  vec3 c=water+bright*fire;
  float ring=exp(-sq((r-11.2+4.*(swell-.52))*.141));
  c+=vec3(.144,.595,.813)*ring*(.32+seam*.921);
  c+=vec3(.274,.586,1.052)*sq(mid)*sat(swell*2.-.33);
  vec3 V=normalize(cameraPosition-where);
  vec3 n=normalize(cross(dFdx(where),dFdy(where)));
  float rim=1.-abs(dot(n,V));
  float reflection=sat(dot(reflect(-V,n),sun));
  c+=(cloudLight*.162*sq(rim)+sunColor*pow(reflection,83.)*.753)*quench;
  c=mix(c,vec3(.005,.008,.022),.932*(1.-smoothstep(3.,10.,r)));
  c=mix(c,deep,smoothstep(74.,164.,r)*.549);
  float cover=fogAt(length(where-cameraPosition));
  c=mix(c,hazeAt(-V),cover*mix(.47,.97,smoothstep(138.,292.,length(where-cameraPosition))));
  gl_FragColor=vec4(c,1.);
}
`

function vortex(){
  const rings=131,around=211,vertices=[],indices=[]
  for(let j=0;j<=rings;j++){
    const radius=.02+164*Math.pow(j/rings,1.361)
    for(let k=0;k<around;k++){
      const a=k*Math.PI*2/around
      vertices.push(radius*Math.cos(a),0,radius*Math.sin(a))
      if(j){
        const i=j*around+k,n=j*around+((k+1)%around)
        indices.push(i-around,n-around,n,n,i,i-around)
      }
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(vertices,3))
  g.setIndex(indices)
  return g
}

const sprayVertex=motion+`
uniform float heightPx,seconds;
attribute float seed;
varying vec3 glow;
void main(){
  float t=seconds;
  float q=fract(position.x-t*.031);
  float r=7.7+q*114.;
  float offset=position.y;
  float arm=3.14159265*.6666667*floor(3.*position.z);
  float a=.183*t-shear(r,t)+arm+offset*(.194+.071*sin(14.*q+.764));
  vec2 h=vec2(cos(a),sin(a));
  float high=pow(seed,5.)*21.+1.1;
  vec3 p=vec3(r*h.x,bed(r)+high+1.652*sin(a*6.+t+q*14.),r*h.y);
  vec4 camera=modelViewMatrix*vec4(p,1.);
  float d=-camera.z;
  if(d<6.||d>394.){gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=1.;return;}
  float fade=smoothstep(.0,.119,q)*(1.-smoothstep(.58,1.,q));
  float shine=pow(.5+.5*cos(4.8*t+offset*7.19+628.*seed),16.);
  float spark=pow(position.z,5.);
  float reach=heightPx*projectionMatrix[1][1]/max(4.,d);
  gl_PointSize=clamp((.183+.511*shine+.715*spark)*reach,1.38,22.);
  float energy=fade*(.431+.69*shine+.661*spark)*(1.-smoothstep(206.,391.,d));
  glow=mix(vec3(.086,.731,1.126),vec3(.921,1.076,1.184),pow(seed,2.31))*energy;
  gl_Position=projectionMatrix*camera;
}
`
const sprayFragment=`
varying vec3 glow;
void main(){
  vec2 q=gl_PointCoord-.5;
  float r=dot(q,q);
  gl_FragColor=vec4(glow*(exp(-r*37.)+.105*exp(-r*9.)),1.);
}
`
function lights(u){
  const n=26744,rand=random(5139)
  const g=new BufferGeometry(),pts=[],seeds=[]
  for(let i=0;i<n;i++){
    const deviation=(rand()+rand()+rand()-1.5)*2.371
    pts.push(rand(),deviation,rand())
    seeds.push(rand())
  }
  g.setAttribute('position',new Float32BufferAttribute(pts,3))
  g.setAttribute('seed',new Float32BufferAttribute(seeds,1))
  const heightPx={value:800},viewport=new Vector4()
  const points=new Points(g,new ShaderMaterial({
    vertexShader:sprayVertex,fragmentShader:sprayFragment,uniforms:{...u,heightPx},...luster
  }))
  points.onBeforeRender=renderer=>{heightPx.value=renderer.getCurrentViewport(viewport).w}
  points.frustumCulled=false
  points.renderOrder=2
  return points
}

export function starwell(u){
  const mesh=new Mesh(vortex(),new ShaderMaterial({vertexShader,fragmentShader,uniforms:u,side:DoubleSide}))
  mesh.frustumCulled=false
  const spray=lights(u)
  const group=new Group()
  group.add(mesh,spray)
  group.position.copy(basin)
  function update(cam,lod){
    const distance=cam.position.distanceTo(basin)
    group.visible=distance<731
    spray.visible=distance<526
    spray.geometry.setDrawRange(0,lod?11663:26744)
  }
  return {group,update}
}
