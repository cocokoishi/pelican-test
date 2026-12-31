import {DoubleSide,PlaneGeometry,Mesh,ShaderMaterial} from 'three'
import {air,medium} from '../air/common.js'
import {gauze} from '../render/layers.js'
import {materialLight} from './pbr.js'
import {ensemble} from './ensemble.js'
import {articulatePlane} from './aerofoil.js'
import aircraft from '../../assets/cirrus.wing'

const fragmentShader=materialLight+medium+`
uniform float livery,unitLength,spinning;
centroid varying vec3 rest,normalAt,localNormal,world;
centroid varying vec4 dye;
centroid varying vec2 grain;
flat varying int part;
float mark(float x,float width,float px){
  return 1.-smoothstep(width-.51*px,width+.51*px,abs(x));
}
float stroke(vec2 p,vec2 a,vec2 b){
  vec2 d=b-a;
  return length(p-a-d*sat(dot(p-a,d)/dot(d,d)));
}
// Hand-painted route numbers follow the fuselage on both sides.
float numerals(vec2 q,float px){
  q.x-=q.y*.126;
  vec2 p=q+vec2(.386,0.);
  float a=abs(length(p-vec2(0.,-.18))-.251);
  a=min(a,stroke(p,vec2(-.239,-.113),vec2(-.113,.268)));
  a=min(a,stroke(p,vec2(-.113,.268),vec2(.058,.428)));
  a=min(a,stroke(p,vec2(.058,.428),vec2(.212,.419)));
  p=q-vec2(.323,0.);
  float b=abs(length(p-vec2(.034,.236))-.199);
  b=min(b,abs(length(p-vec2(.012,-.206))-.221));
  b=max(b,.012-p.x);
  b=min(b,stroke(p,vec2(.037,.436),vec2(-.181,.436)));
  b=min(b,stroke(p,vec2(.061,.04),vec2(-.059,.04)));
  b=min(b,stroke(p,vec2(.036,-.429),vec2(-.194,-.407)));
  return mark(min(a,b),.079,px);
}
void main(){
  if(part==13&&spinning>.5)discard;
  vec3 N=normalize(normalAt),V=normalize(cameraPosition-world);
  if(!gl_FrontFacing)N=-N;
  vec3 P=rest;
  float aa=max(.00013,max(length(dFdx(P)),length(dFdy(P))));
  float close=1.-smoothstep(.0046,.041,aa);
  float c=1.-smoothstep(.007,.034,aa);
  float ao=.096+.904*dye.a;
  vec3 base=dye.rgb;
  vec3 red=mix(vec3(.553,.212,.148),vec3(.816,.804,.758),livery);
  vec3 ink=mix(vec3(.133,.094,.121),vec3(.045,.145,.221),livery);
  vec3 cream=mix(vec3(.921,.894,.813),vec3(.113,.21,.264),livery);
  vec3 gold=mix(vec3(.712,.549,.292),vec3(.839,.835,.784),livery);
  if(part==0||part==1||part==2||part==11||part==12){
    float burgundy=smoothstep(.092,.461,base.r-base.g);
    float eggshell=smoothstep(.633,.855,base.g)*(1.-burgundy);
    base=mix(mix(base,red,burgundy),cream,eggshell);
  }
  float n=noise(P*148.);
  float wear=noise(P*21.);
  float rough=.361+.087*n;
  float metal=.135;
  float clear=.204;
  float bump=.000118*n*close;
  float wax=0.;
  if(part==0){
    float stripe=P.y-.003+.016*P.x;
    float ramp=.0115+.0225*smoothstep(-1.41,.236,P.x);
    float hull=1.-smoothstep(.427,.433,P.x);
    float band=mark(stripe,ramp,aa);
    float fillet=mark(abs(stripe)-ramp-.0091,.00268,aa);
    base=mix(base,cream,hull*band);
    base=mix(base,gold,fillet*hull);
    vec2 st=vec2((P.x+.729)*sign(P.z),P.y-.03);
    float r=length(st);
    float disk=1.-smoothstep(.101-aa*.47,.101+aa*.47,r);
    vec3 decal=mix(cream,ink,mark(r,.086,aa));
    decal=mix(decal,gold,mark(r-.096,.003,aa));
    decal=mix(decal,vec3(1.,.936,.788),numerals(st/.108,aa/.108)*c);
    base=mix(base,decal,disk);
    float seam=mark(abs(fract(P.x*7.946+.49)-.5),.008,aa*7.946)*close;
    bump-=seam*.00076;
    base*=1.-seam*.135;
    rough=.298+.132*wear;
  }else if(part==2){
    float span=abs(P.z)/(P.y>0.?1.863:1.592);
    float q=span+.0437*grain.y;
    float trim=mark(q-.788,.019,aa);
    float pin=mark(q-.747,.0046,aa)+mark(q-.831,.0046,aa);
    float leading=1.-smoothstep(.015,.051,grain.y);
    base=mix(red,cream,smoothstep(.848,.851,q));
    base=mix(base,cream,trim);
    base=mix(base,gold,sat(pin+.63*leading));
    vec2 p=vec2(abs(P.z)-1.121,P.x-(P.y>0.?.306:.039));
    float r=length(p);
    float disk=mark(r,.161,aa);
    float side=sign(localNormal.y);
    vec2 q0=vec2(p.x*sign(P.z)*side,p.y);
    vec3 signet=mix(cream,ink,mark(r,.139,aa));
    signet=mix(signet,gold,mark(r-.152,.003,aa));
    float numeral=numerals(q0/.169,aa/.169)*c;
    base=mix(base,mix(signet,vec3(1.,.926,.791),numeral),disk);
    float rib=abs(fract(span*19.+.5)-.5);
    float tape=mark(rib,.036,aa*11.);
    base*=1.-.094*(1.-tape)*close;
    float fabric=(noise(P*vec3(39.,44.,988.))-.5)*close;
    bump+=.00043*tape*close+.00023*fabric;
    rough=.402+.139*n;
    metal=.04;
    clear=.124;
    wax=.147;
  }else if(part==4||part==5){
    metal=.885;
    rough=.196+.215*n;
    clear=.146;
  }else if(part==6||part==8||part==9){
    metal=0.;
    rough=.588;
    clear=.04;
  }else if(part==7){
    metal=.55;
    rough=.086;
    clear=.68;
  }else if(part==11){
    float line=mark(P.x+1.377,.009,aa);
    base=mix(base,gold,line);
  }else if(part==12){
    metal=.57;
    rough=.337+.13*wear;
    clear=.17;
  }else if(part==13){
    metal=.03;
    rough=.232;
    clear=.28;
  }
  base*=.927+.094*wear+.028*n;
  N=emboss(world,N,unitLength*bump,.694);
  float shade=1.-skylit(world,N);
  vec3 light=pbr(linearize(base),N,V,ao,shade,metal,rough,wax,clear);
  if(part==10)light+=base*(1.1+3.756*lamp);
  gl_FragColor=vec4(aerial(encode(light),world),1.);
}
`

// Integrate a two-bladed shutter sector. The exposed angle covers most
// of the revolution during flight. The tips describe a thin yellow ring.
function shutterDisk(u){
  const geometry=new PlaneGeometry(.849,.849)
  const spin={value:0}
  const material=new ShaderMaterial({...gauze,uniforms:{...u,spin},side:DoubleSide,
    vertexShader:`
      varying vec2 blade;
      varying vec3 point;
      void main(){
        blade=2.*uv-1.;
        vec4 p=modelMatrix*vec4(position,1.);
        point=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }
    `,fragmentShader:air+`
      varying vec2 blade;
      varying vec3 point;
      uniform float spin;
      void main(){
        float r=length(blade);
        float w=max(fwidth(r),.006);
        if(r>1.+w||r<.097)discard;
        float a=atan(blade.y,blade.x)-spin;
        float radius=(1.-smoothstep(.975-w,1.+w,r))*smoothstep(.089,.148,r);
        float mark=smoothstep(.803-w,.812+w,r)*(1.-smoothstep(.854-w,.859+w,r))+smoothstep(.918-w,.927+w,r);
        float streak=1.-smoothstep(.137,.97,abs(sin(a))+.203*(1.-r));
        float intensity=radius*(.061+.173*streak+.071*mark)*(.56+.24/r);
        vec3 color=mix(vec3(.262,.157,.118),vec3(1.,.783,.293),mark);
        float glint=exp(-52.*sq(sin(a+spin+.56)));
        color+=vec3(.741,.647,.549)*glint;
        gl_FragColor=vec4(aerial(color,point),intensity);
      }
    `})
  const mesh=new Mesh(geometry,material)
  mesh.position.x=1.046
  mesh.rotation.y=Math.PI*.5
  return {mesh,spin}
}

export async function hangar(u){
  const make=await ensemble(u,aircraft,fragmentShader,2.28,true)
  return (scale=3.1,livery=0)=>{
    const {mesh,shadow,bone,detail,uniforms}=make(scale,{livery:{value:livery},spinning:{value:0}})
    const disk=shutterDisk(u)
    mesh.add(disk.mesh)
    function animate(state={}){
      const {phase=0,rotating=false,lod=0}=state
      articulatePlane(bone,state)
      uniforms.spinning.value=rotating?1:0
      disk.mesh.visible=rotating
      disk.spin.value=phase
      detail(lod)
    }
    return {mesh,shadow,bone,uniforms,animate}
  }
}
