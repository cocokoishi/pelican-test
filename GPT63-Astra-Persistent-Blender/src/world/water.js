import {landscapeShade} from '../render/terrain-shade.js'
import {
  BufferGeometry,Float32BufferAttribute,Mesh,ShaderMaterial,PerspectiveCamera,WebGLRenderTarget,
  DoubleSide,Matrix4,Vector3,DataTexture,RedFormat,UnsignedByteType,LinearFilter
} from 'three'
import {air} from '../air/common.js'
import {clamp,ease} from '../ride/rail.js'

// The shoreline texture stores horizontal distance to the nearest sea stack,
// measured in metres. It is independent of the view and of the wave phase.
function coastMask(shoals){
  const size=768,m=new Uint8Array(size*size)
  m.fill(255)
  for(const [x,z,r] of shoals){
    const cx=x+128,cz=z+890
    const reach=r+51
    for(let y=Math.max(0,Math.floor(cz-reach));y<=Math.min(size-1,cz+reach);y++){
      for(let i=Math.max(0,Math.floor(cx-reach));i<=Math.min(size-1,cx+reach);i++){
        const d=Math.hypot(i-cx,y-cz)
        m[i+y*size]=Math.min(m[i+y*size],Math.max(0,Math.round((d-r)*5)))
      }
    }
  }
  const tex=new DataTexture(m,size,size,RedFormat,UnsignedByteType)
  tex.minFilter=tex.magFilter=LinearFilter
  tex.needsUpdate=true
  return tex
}
function grid(n){
  const vertices=[],ids=[]
  const nonlinear=t=>t*(14+331*t*t+2048*t**8)
  for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
    vertices.push(nonlinear(i/n*2-1),0,nonlinear(j/n*2-1))
    const a=i*(n+1)+j
    if(i*j!==0)ids.push(a,a-1,a-n-1,a-1,a-n-2,a-n-1)
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(vertices,3))
  geo.setIndex(ids)
  return geo
}
const vertexShader=`
uniform mat4 reflection;
uniform float seconds;
varying vec3 point;
varying vec3 face;
varying float foam;
varying vec4 source;
void wave(vec2 d,float k,float a,float r,vec2 p,float t){
  float angle=dot(d,p)*k+t*sqrt(9.81*k);
  float s=sin(angle),c=cos(angle);
  point.y+=a*s;
  point.xz+=d*(c*a*r);
  face.xz-=d*(a*c*k);
  foam+=a*s*k;
}
void main(){
  vec2 p=position.xz+cameraPosition.xz;
  float l=length(position.xz);
  vec2 w=p;
  point=vec3(p.x,0.,p.y);
  face=vec3(0.,1.,0.);
  foam=0.;
  float f=1.-smoothstep(43.,128.,l);
  float h=1.-smoothstep(13.,49.,l);
  float b=1.-smoothstep(9.,21.,l);
  wave(vec2(.799,.60),.421,.209*f,.64,p,seconds);
  wave(vec2(.996,-.085),.679,.14*f,.617,p,seconds);
  wave(vec2(-.491,.87),.91,.085*h,.678,p,seconds);
  wave(vec2(.97,.236),1.479,.051*h,.67,p,seconds);
  wave(vec2(-.61,-.79),2.39,.044*b,.62,p,seconds);
  wave(vec2(.25,-.968),3.114,.024*b,.6,p,seconds);
  source=reflection*vec4(point.x,0.,point.z,1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}
`
const fragmentShader=air+landscapeShade+`
uniform sampler2D mirror,shore;
uniform float reflected;
varying vec3 point;
varying vec3 face;
varying float foam;
varying vec4 source;
vec2 ripple(vec2 p){
  return vec2(texture2D(weather,p).r,texture2D(weather,p.yx+.167).r)-.5;
}
void main(){
  vec3 V=cameraPosition-point;
  float l=length(V);
  V/=l;
  vec2 p=point.xz;
  vec2 flow=seconds*vec2(.62,.25);
  vec2 uv=(p+vec2(128.5,890.5))/768.;
  vec2 broad=texture2D(weather,(p+flow)/360.).rg;
  vec2 wind=ripple(p*vec2(.017,.031)+flow*.034);
  float near=1.-smoothstep(118.,387.,l);
  float close=1.-smoothstep(8.,57.,l);
  vec2 r1=ripple((p-flow)*vec2(.073,.131)+wind*.11);
  vec2 r2=ripple((p+flow*.49)*vec2(.31,.84)+r1*.13);
  vec2 r3=ripple((p-flow*.613)*vec2(.87,1.72)+r2*.15);
  vec2 delta=(wind*.33+r1*.32+r2*.25+r3*.176*close)*(.57+.43*near);
  vec3 normal=normalize(face+vec3(delta.x,0.,delta.y));
  float nv=sat(dot(normal,V));
  float shoreDist=texture2D(shore,uv).r*51.;
  if(min(uv.x,uv.y)<0.||max(uv.x,uv.y)>1.)shoreDist=51.;
  float shallow=1.-smoothstep(3.,39.,shoreDist+wind.x*14.);
  float depth=sat(.074+.371*broad.x+.344*broad.y+.32*shallow+.39*wind.x+.26*foam-.14);
  vec3 c=mix(deep,lagoon,depth);
  c+=vec3(.01,.091,.041)*near*(1.+r1.x);
  vec3 ray=reflect(-V,normal);
  vec3 m=mix(horizon,low,.95*smoothstep(.0,.33,ray.y));
  float light=skylit(point,vec3(0.,1.,0.));
  c*=mix(vec3(.456,.556,.726),vec3(1.),light);
  float brilliance=sat(dot(ray,sun));
  if(reflected>.0){
    vec2 q=source.xy/source.w*.5+.5;
    q+=vec2(normal.x,normal.z)*(.0093+.068*close+.029*near);
    float bound=max(abs(q.x-.5),abs(q.y-.5));
    vec3 picture=texture2D(mirror,q).rgb;
    m=mix(m,picture,reflected*(1.-smoothstep(.42,.499,bound)));
  }
  float f=pow(1.-nv,3.5);
  c=mix(c,m*(.936+.076*r2.y),.21+.704*f);
  float fleck=pow(brilliance,1751.)*1.68+pow(brilliance,483.)*.72;
  c+=light*sunColor*(fleck+.21*pow(brilliance,34.));
  // Wind streaks and broken scallops of beach foam.
  vec2 f0=texture2D(weather,(p-flow)*.124+.163*r1).rg;
  float crest=smoothstep(.295,.453,foam+.162*wind.y+.085*r2.y);
  float surge=.72*cos(seconds*2.64+shoreDist*1.782)+1.5*wind.y;
  float shoal=(1.-smoothstep(1.,7.68,shoreDist+surge+3.1*r1.x));
  float lace=smoothstep(.31,.70,.51*f0.g+.411*r2.x+.39*f0.r+.148*shoal);
  float white=sat(near*(crest*lace+.056*smoothstep(.6,.75,f0.g)*r2.y)+shoal*(.22+.613*lace));
  c*=.812+.188*smoothstep(1.,12.,shoreDist);
  c=mix(c,mix(haze*.71,cloudLight,.12+.66*light),white);
  c=mix(c,horizon,1.-exp2(-l/(1.22*rangeFog)));
  c=mix(c,hazeAt(-V),eyeCloud*.86);
  gl_FragColor=vec4(c,1.);
}
`

export function oceanSurface(uniforms,shoals){
  const rt=new WebGLRenderTarget(512,288)
  const mirror=new PerspectiveCamera()
  const reflected={value:0},reflection={value:new Matrix4()}
  const u={...uniforms,mirror:{value:rt.texture},shore:{value:coastMask(shoals)},reflected,reflection}
  const material=new ShaderMaterial({uniforms:u,vertexShader,fragmentShader,side:DoubleSide})
  const sea=new Mesh(grid(130),material)
  sea.frustumCulled=false
  sea.renderOrder=125
  const look=new Vector3()
  function update(renderer,cam,scene,world,cloud,state,quality,pip){
    const h=cam.position.y
    // The distant water in the sky pass takes over above the cloud layer.
    sea.visible=h>0&&h<184
    reflected.value=0
    if(!quality||!sea.visible||h>79)return
    mirror.copy(cam,false)
    mirror.position.y=-h
    cam.getWorldDirection(look)
    look.y*=-1
    mirror.up.set(0,1,0).applyQuaternion(cam.quaternion)
    mirror.up.y*=-1
    mirror.lookAt(look.add(mirror.position))
    mirror.updateMatrixWorld()
    reflection.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    const target=renderer.getRenderTarget()
    sea.visible=false
    world.update(mirror,state.s,state.time)
    cloud.update(mirror)
    pip.mesh.visible=h<8.4
    const base=pip.geometry.index
    pip.plumes.mesh.visible=false
    renderer.setRenderTarget(rt)
    renderer.render(scene,mirror)
    renderer.setRenderTarget(target)
    pip.mesh.visible=true
    pip.plumes.mesh.visible=true
    pip.geometry.setIndex(base)
    sea.visible=true
    reflected.value=1-ease(42,79,h)
  }
  return {mesh:sea,update}
}
