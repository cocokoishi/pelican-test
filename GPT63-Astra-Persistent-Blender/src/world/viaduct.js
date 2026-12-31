import {
  BufferGeometry,Float32BufferAttribute,ShaderMaterial,Mesh,Group,DoubleSide,Vector3
} from 'three'
import {medium} from '../air/common.js'
import {materialLight} from '../actor/pbr.js'
import {materials} from '../render/laminate.js'
import {lampVolume} from '../render/headlamp.js'
import {wrap,frame} from '../ride/rail.js'
import {gap,crossings} from '../ride/glide.js'
import {paving} from './paving.js'

// Cross section of a narrow coastal cycle viaduct. Shared dimensions
// also place the bearing pads, drain scuppers and flanges in trestle.js.
export const section={width:1.46,curb:1.304,web:.847,bearing:-1.084}
const vertexShader=`
attribute float section;
varying vec3 point;
varying vec3 N;
varying vec2 coord;
flat varying float kind;
void main(){
  point=position;
  N=normal;
  kind=section;
  coord=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}
`
const lightCone=lampVolume.replace('uniform vec3 headlight,beam,transverse;','')
const fragmentShader=materialLight+medium+lightCone+materials+paving+`
varying vec3 point;
varying vec3 N;
varying vec2 coord;
flat varying float kind;
uniform float riderS,lap;
void main(){
  if(point.y<-.17)discard;
  vec3 ray=cameraPosition-point;
  float distanceEye=length(ray);
  vec3 V=ray/distanceEye,n=normalize(N);
  float s=coord.x,h=coord.y;
  float d=mod(s-riderS+.5*lap,lap)-.5*lap;
  float z=max(.0001,fwidth(s));
  float e=max(.0001,fwidth(h));
  float close=1.-smoothstep(45.,127.,distanceEye);
  float roughness=.651,wet=0.,metal=0.,ao=1.;
  vec3 surface=vec3(.368,.352,.325);
  float sunlit=skylit(point,n);
  if(kind>8.5){
    vec3 light=projectedLight(n)+directTint()*sunlit*sat(dot(n,sun));
    vec3 c=vec3(.461,.449,.432)*encode(light)*(.74+.26*abs(n.y));
    gl_FragColor=vec4(aerial(c,point),1.);
    return;
  }
  if(kind<.5){
    surface=pavement(point,n,coord,1.304,lap,d,ao,roughness);
    surface*=vec3(.744,.732,.734);
    float sheen=smoothstep(.53,.971,texture(weather,coord*vec2(.081,.264)).r+.286*eyeCloud);
    wet=.52*sheen*(.18+eyeCloud+1.-smoothstep(3.,14.,point.y));
    roughness=mix(roughness,.221,wet);
    surface*=1.-.266*wet;
  }else if(kind<3.5){
    vec2 uv=vec2(s/1.59,h/.94+.67);
    vec3 cement=samplePaint(uv,7.);
    vec3 bump=sampleDetail(uv,7.);
    vec2 salt=texture(weather,uv*vec2(.16,.51)).rg;
    float chips=texture(weather,uv*vec2(3.113,1.323)).r;
    float pitch=lap/round(lap/1.64);
    float line=abs(fract(s/pitch+.5)-.5)*pitch;
    float crack=(1.-smoothstep(.002,.005+z,line))*(1.-smoothstep(.021,.137,z));
    float worn=smoothstep(.643,.897,.544*chips+.421*salt.x+.11*cement.g);
    vec3 tone=kind<1.5?vec3(.753,.728,.679):vec3(.612,.595,.543);
    surface=tone*(.266+cement*1.153)*(.841+.124*salt.y+.25*salt.x);
    surface=mix(surface,vec3(.269,.241,.192),.627*worn);
    surface*=1.-.414*crack;
    ao=kind<1.5?.951:kind<2.5?.827:.566;
    roughness=.462+.427*bump.z;
    n=surfaceNormal(n,point,uv,bump.xy*close);
    if(kind>1.5&&kind<2.5){
      float reach=lap/round(lap/8.);
      float u=abs(fract((s+.574)/reach)-.5)*reach;
      float reflector=stripeMask(u,.067,z)*stripeMask(h+.022,.026,e);
      surface=mix(surface,vec3(.803,.518,.227),reflector*.874);
      roughness*=1.-.691*reflector;
    }
  }else{
    vec2 uv=vec2(s*.481,.489+1.102*h);
    vec3 corrosion=samplePaint(uv,5.);
    vec3 bump=sampleDetail(uv,5.);
    float stains=texture(weather,uv*vec2(.336,.057)).g;
    float flaking=smoothstep(.164,.517,corrosion.r-corrosion.b+.226*stains);
    vec3 enamel=kind>5.5?vec3(.491,.494,.483):vec3(.284,.315,.303);
    vec3 oxidized=mix(vec3(.441,.276,.158),vec3(.211,.119,.059),stains);
    surface=mix(enamel,oxidized,.866*flaking)*(.71+.531*corrosion.b+.286*stains);
    roughness=.277+.458*bump.z;
    metal=.52-.266*flaking;
    ao=kind>4.5?.741:.639;
    n=surfaceNormal(n,point,uv,bump.xy*close*.634);
    float joint=abs(fract(s*round(lap/3.05)/lap)-.5);
    surface*=1.-.249*stripeMask(joint,.003,.25*z)*close;
  }
  float visibility=sunlit;
  if(abs(d)<5.1)visibility*=1.-cover(point,N);
  vec3 albedo=linearize(surface);
  vec3 rgb=pbr(albedo,n,V,ao,1.-visibility,metal,roughness,.0,.131*wet);
  if(d>.612&&d<14.&&lamp>.015){
    vec3 path=point-headlight;
    vec3 local=beamSpace(path);
    if(local.z>.0){
      vec3 L=-normalize(path);
      float incidence=sat(dot(n,L));
      float cone=density(local)*lamp*lamp*38.46/(1.+dot(path,path));
      float shine=pow(sat(dot(n,normalize(V+L))),119.)*(.13+.464*metal);
      rgb+=vec3(1.,.779,.512)*(albedo*(.07+incidence)+shine)*cone;
    }
  }
  gl_FragColor=vec4(aerial(encode(rgb),point),1.);
}
`

// Each pair is a flat strip with an explicit exterior normal in the deck
// frame. Three mesh levels have identical sampling at chunk boundaries.
function profile(level){
  const {curb,width,web,bearing}=section
  const bands=[]
  function strip(code,y,z,v,w){
    if(y===v&&z===w)throw Error('Invalid deck strip')
    bands.push([code,y,z,v,w])
  }
  strip(0,0,-curb,0,curb)
  strip(3,-.347,width,-.347,-width)
  for(const side of [-1,1]){
    const segment=(m,y,z,v,w)=>side>0?strip(m,y,z,v,w):strip(m,v,-w,y,-z)
    if(level===2){
      segment(2,0,curb,-.347,width)
      segment(4,-.347,web,bearing,web)
      continue
    }
    segment(1,0,curb,.062,curb)
    segment(1,.062,curb,.089,curb+.026)
    segment(1,.089,curb+.026,.089,width-.013)
    segment(1,.089,width-.013,.074,width)
    segment(2,.074,width,-.306,width)
    segment(2,-.306,width,-.347,width-.026)
    const r=level?.094:.043
    segment(4,-.347,web+r,bearing,web+r)
    segment(4,bearing,web-r,-.347,web-r)
    segment(5,bearing,web+r,bearing,web-r)
    if(level)continue
    for(const k of [-.364,bearing+.034]){
      segment(5,k+.028,web-.133,k+.028,web+.133)
      segment(5,k+.028,web+.133,k-.028,web+.133)
      segment(5,k-.028,web+.133,k-.028,web-.133)
      segment(5,k-.028,web-.133,k+.028,web-.133)
    }
    const n=8
    for(let j=0;j<n;j++){
      const a=j*Math.PI*2/n,b=(j+1)*Math.PI*2/n
      segment(6,-.418+.042*Math.cos(a),1.262+.042*Math.sin(a),
        -.418+.042*Math.cos(b),1.262+.042*Math.sin(b))
    }
  }
  return bands
}
const sections=[0,1,2].map(profile)
export function viaduct(rail,u){
  const group=new Group()
  const riderS={value:0},lap={value:rail.length}
  const material=new ShaderMaterial({vertexShader,fragmentShader,
    uniforms:{...u,riderS,lap},side:DoubleSide})
  const steps=Math.ceil(rail.length/.822)
  const cuts=crossings.flatMap(({from,to})=>[from,to])
  const stations=Array.from({length:steps+1},(_,i)=>i*rail.length/steps)
    .filter(s=>!cuts.some(boundary=>Math.abs(s-boundary)<.311))
  stations.push(...cuts)
  stations.sort((a,b)=>a-b)
  const chunks=[]
  const f=frame(),n=new Vector3(),p=new Vector3()
  function sweep(start,end,level){
    const bands=sections[level]
    const stride=bands.length*2
    const rows=[]
    const step=[1,2,5][level]
    for(let i=start;i<=end;i++)if(i===start||i===end||i%step===0||cuts.includes(stations[i]))rows.push(stations[i])
    const total=stride*rows.length
    const position=new Float32Array(total*3),normals=new Float32Array(total*3)
    const uv=new Float32Array(total*2),kind=new Float32Array(total)
    const triangle=[]
    let vertex=0
    function emit(y,z,m,s,axis){
      p.copy(f.p).addScaledVector(f.y,y).addScaledVector(f.z,z)
      p.toArray(position,vertex*3)
      n.toArray(normals,vertex*3)
      kind[vertex]=level===2?9:m
      uv[vertex*2]=s;uv[vertex*2+1]=axis?z:y
      vertex++
    }
    for(const [i,s] of rows.entries()){
      rail.at(s,f)
      const join=i&&!gap((s+rows[i-1])*.5)
      for(const [m,ay,az,by,bz] of bands){
        n.copy(f.y).multiplyScalar(bz-az).addScaledVector(f.z,ay-by).normalize()
        const a=vertex-stride
        if(join)triangle.push(a,a+1,vertex+1,a,vertex+1,vertex)
        const lateral=m===0||Math.abs(az-bz)>Math.abs(ay-by)
        emit(ay,az,m,s,lateral);emit(by,bz,m,s,lateral)
      }
    }
    const geo=new BufferGeometry()
    for(const [name,values,size] of [['position',position,3],['normal',normals,3],['section',kind,1],['uv',uv,2]])
      geo.setAttribute(name,new Float32BufferAttribute(values,size))
    geo.setIndex(triangle)
    geo.computeBoundingSphere()
    const mesh=new Mesh(geo,material)
    group.add(mesh)
    return mesh
  }
  for(let start=0;start+1<stations.length;start+=80){
    const end=Math.min(stations.length-1,start+80)
    const meshes=sections.map((_,level)=>sweep(start,end,level))
    chunks.push({meshes,bounds:meshes[0].geometry.boundingSphere})
  }
  function update(cam,s){
    riderS.value=wrap(s,rail.length)
    for(const {meshes,bounds} of chunks){
      const d=bounds.center.distanceTo(cam.position)-bounds.radius
      meshes[0].visible=d<91
      meshes[1].visible=d>=91&&d<309
      meshes[2].visible=d>=309&&d<1560
    }
  }
  return {mesh:group,update}
}
