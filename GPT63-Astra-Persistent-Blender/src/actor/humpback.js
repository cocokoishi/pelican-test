import {BufferGeometry,DoubleSide,Matrix4,Mesh,ShaderMaterial} from 'three'
import {medium} from '../air/common.js'
import {materialLight} from './pbr.js'
import {unpack} from './load.js'
import {stroke} from './cetacean.js'
import pod from '../../assets/humpback.wing'

const pose=`
attribute vec4 binding;
uniform mat4 joints[JOINT_COUNT];
mat4 skin(){
  mat4 a=joints[int(binding.x)],b=joints[int(binding.y)];
  return a+(b-a)*(binding.z/255.);
}
`
const vertexShader=pose+`
attribute vec4 pigment;
varying vec3 rest,normalAt,localNormal,world;
varying vec4 dye;
varying vec2 grain;
flat varying int part;
void main(){
  mat4 s=modelMatrix*skin();
  rest=position;
  localNormal=normal;
  normalAt=mat3(s)*normal;
  dye=pigment;
  grain=uv;
  part=int(binding.w);
  vec4 p=s*vec4(position,1.);
  world=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
}
`

const fragmentShader=materialLight+medium+`
uniform float markings,unitLength;
varying vec3 rest,normalAt,localNormal,world;
varying vec4 dye;
varying vec2 grain;
flat varying int part;
void main(){
  vec3 N=normalize(normalAt),V=normalize(cameraPosition-world);
  vec3 q=rest+markings*vec3(.503,2.435,.273);
  float ao=.12+.88*dye.a;
  float pen=max(length(dFdx(q)),length(dFdy(q)));
  float fine=1.-smoothstep(.0029,.021,pen);
  float rough=.335;
  float coat=.17;
  vec3 base=dye.rgb;
  if(part<=4){
    // Pigmentation belongs to rest space. The ventral white field has
    // high-frequency speckled shores, unlike the satin skin over the back.
    float wash=noise(q*8.8);
    float bloom=noise(q*23.6);
    float fleck=noise(q*63.);
    float stipple=noise(q*174.);
    float grainy=noise(q*369.);
    float cloud=wash*.372+.326*bloom+.223*fleck+.144*stipple;
    float freckles=(fleck*.53+stipple*.71-.692)*fine;
    float mottle=0.;
    if(part==0){
      float swatch=.774-.081*smoothstep(-.1,.869,rest.x);
      swatch+=.076*cos(rest.x*3.62+.49)-.146*exp(-104.*sq(rest.x+.532));
      swatch+=.195*smoothstep(1.219,1.448,rest.x);
      mottle=grain.y-swatch+.262*(cloud-.48)+freckles*.099;
      mottle-=.44*(1.-smoothstep(-1.071,-.694,rest.x));
    }else if(part==2){
      float edge=1.-smoothstep(.029,.244,grain.y);
      mottle=-localNormal.y*.381-.095-.467*edge+.545*(cloud-.543)+.35*freckles;
      mottle-=.28*sq(1.-grain.x);
    }else if(part==3){
      mottle=.53*(grain.x-.289)+.64*(cloud-.477)+.141*freckles-localNormal.y*.083;
      mottle+=.12*smoothstep(.72,.94,grain.y);
    }else mottle=-1.;
    float white=smoothstep(-.019,.023,mottle);
    float bright=smoothstep(.697,.88,cloud+freckles*.312);
    float stray=smoothstep(.85,.974,stipple)*smoothstep(.613,.78,bloom)*fine;
    float scuff=noise(q*vec3(8.71,142.,147.)+vec3(0.,q.x*57.,0.));
    float scar=smoothstep(.74,.918,scuff)*smoothstep(.514,.824,bloom)*fine;
    float incision=part==0?grain.x:0.;
    base*=.786+.27*wash+.156*bloom+.117*freckles;
    base=mix(base,vec3(.852,.864,.825)*(.796+.314*cloud-.27*incision),white);
    base=mix(base,vec3(.682,.7,.687),.361*bright+stray*.324+.318*scar);
    base*=.918+.117*bloom+.057*stipple;
    float height=.00145*bloom+.000716*fleck+.000358*stipple+.000161*grainy-.000391*scar;
    N=emboss(world,N,height*unitLength,.734*fine+.296);
    rough=.216+.162*wash+.039*stipple+.047*white;
    coat=.127+.126*wash;
  }else if(part==5){
    rough=.596;
    coat=.093;
  }else if(part==6){
    rough=.079;
    coat=.47;
  }
  float shade=1.-skylit(world,N);
  vec3 light=pbr(linearize(base),N,V,ao,shade,.0,rough,.064,coat);
  light+=linearize(cloudLight)*.073*ao*sq(sat(1.-dot(N,V)))*sat(dot(N,sun)+.2);
  gl_FragColor=vec4(aerial(encode(light),world),1.);
}
`

export async function whaleStudio(u){
  const pack=await unpack(pod)
  const levels=[0,1,2].map(i=>{
    pack.detail(i)
    const g=new BufferGeometry()
    g.attributes={...pack.geometry.attributes}
    g.setIndex(pack.geometry.index)
    g.computeBoundingSphere()
    g.boundingSphere.radius=1.94
    return g
  })
  const defines={JOINT_COUNT:pack.palette.length}
  const names=Object.keys(pack.bone)
  return function individual(size,seed){
    const joints=names.map(()=>new Matrix4())
    const bone=Object.fromEntries(names.map((name,i)=>[name,joints[i]]))
    const uniforms={...u,joints:{value:joints},markings:{value:seed},unitLength:{value:size}}
    const material=new ShaderMaterial({uniforms,defines,vertexShader,fragmentShader})
    const mesh=new Mesh(levels[0],material)
    mesh.scale.setScalar(size)
    const depth=new ShaderMaterial({defines,uniforms:{joints:uniforms.joints},
      vertexShader:pose+`
        void main(){gl_Position=projectionMatrix*modelViewMatrix*skin()*vec4(position,1.);}`,
      fragmentShader:'void main(){gl_FragColor=vec4(1.);}',colorWrite:false,side:DoubleSide})
    const shadow=new Mesh(levels[2],depth)
    shadow.matrixAutoUpdate=false
    shadow.matrix=mesh.matrix
    function animate({phase=0,power=1,bank=0,fan=1,lod=0}={}){
      stroke(bone,phase,power,bank,fan)
      mesh.geometry=levels[lod]
      mesh.updateMatrix()
      shadow.matrixWorldNeedsUpdate=true
    }
    return {mesh,shadow,animate,bone}
  }
}
