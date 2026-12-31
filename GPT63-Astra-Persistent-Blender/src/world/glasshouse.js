import {BufferGeometry,Float32BufferAttribute,DoubleSide,Mesh,ShaderMaterial} from 'three'
import {air} from '../air/common.js'
import {domes} from '../air/radiance.js'
import {gauze} from '../render/layers.js'
import {v,cos,sin,PI} from './workshop.js'
import {hall,vault} from './wintergarden.js'

const vertexShader=`
varying vec3 point,N;
varying vec2 pane;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  point=p.xyz;
  pane=uv;
  N=mat3(modelMatrix)*normal;
  gl_Position=projectionMatrix*viewMatrix*p;
}
`
const fragmentShader=air+domes+`
varying vec3 point,N;
varying vec2 pane;
void main(){
  vec2 id=floor(pane);
  vec2 edge=abs(fract(pane)-.5);
  float a=hash(id+.84);
  vec3 V=normalize(cameraPosition-point);
  vec3 normal=normalize(N);
  if(dot(normal,V)<0.)normal=-normal;
  // Small changes of plane account for the putty beds. Individual
  // panes reflect a slightly different patch of the HDR sky.
  vec3 twist=vec3(hash(id+.571),hash(id+.971),hash(id.yx+.287))-.5;
  vec3 n=normalize(normal+.044*twist);
  vec3 r=reflect(-V,n);
  vec3 skylight=environment(r,.073+.079*a);
  vec3 color=pow(skylight/(.689+.726*skylight),vec3(.474));
  float reflection=pow(1.-sat(dot(n,V)),4.);
  vec2 alias=max(vec2(.001),fwidth(pane));
  vec2 frame=1.-smoothstep(vec2(.002),.006+.47*alias,.5-edge);
  float strip=max(frame.x,frame.y);
  float sunbeam=pow(sat(dot(r,sun)),411.);
  float nimbus=pow(sat(dot(r,sun)),81.);
  float ice=texture(weather,(point.xz+vec2(.156,.47)*point.y)*.156).r;
  color=mix(color,vec3(.334,.739,.721),.066+.077*a);
  color+=sunColor*(1.748*sunbeam+.255*nimbus);
  color+=vec3(.048,.056,.042)*ice;
  float patina=smoothstep(.757,1.,ice);
  float opacity=.071+.54*reflection+.044*a+.221*nimbus+.281*patina;
  float lead=strip*.473*(1.-smoothstep(.11,.689,length(alias)));
  color=mix(color,vec3(.178,.326,.261),lead);
  opacity=clamp(opacity+lead,.047,.84);
  gl_FragColor=vec4(aerial(color,point),opacity);
}
`
export function glazing(u,anchor){
  const pos=[],norm=[],uv=[],idx=[]
  const {half:L,spring:H,rise:R,width:W,bays}=hall
  function strip(p,n,x,y){
    pos.push(...p.toArray());norm.push(...n.toArray());uv.push(x,y)
  }
  for(let i=0;i<=56;i++){
    const angle=PI*i/56
    const n=v(0,sin(angle)/R,cos(angle)/W).normalize()
    const a=pos.length/3
    for(let j=0;j<2;j++)strip(vault(angle,j?L:-L,.757),n,bays*3*j,i)
    if(i)idx.push(a-2,a-1,a,a,a-1,a+1)
  }
  for(let i=0;i<=64;i++){
    const angle=PI*i/64,n=v(-1,0,0),a=pos.length/3
    for(let j=0;j<2;j++){
      const p=vault(angle,-L)
      if(!j)p.set(-L,H+5.326*sin(angle),5.326*cos(angle))
      strip(p,n,i,7*j)
    }
    if(i)idx.push(a-2,a-1,a,a,a-1,a+1)
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new Float32BufferAttribute(norm,3))
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setIndex(idx)
  geo.computeBoundingSphere()
  const material=new ShaderMaterial({vertexShader,fragmentShader,side:DoubleSide,...gauze,uniforms:u})
  material.forceSinglePass=true
  const mesh=new Mesh(geo,material)
  mesh.applyMatrix4(anchor)
  return mesh
}
