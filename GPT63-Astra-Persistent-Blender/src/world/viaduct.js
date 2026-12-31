import {shadow} from '../render/shade.js'
import {BufferGeometry,Float32BufferAttribute,ShaderMaterial,Mesh,Group,DoubleSide,Vector3} from 'three'
import {air} from '../air/common.js'
import {wrap,frame} from '../ride/rail.js'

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
const fragmentShader=air+shadow+`
varying vec3 point;
varying vec3 N;
varying vec2 coord;
flat varying float kind;
uniform float riderS,lap;
uniform vec3 fillTint,keyTint,bounceTint;
float band(float x,float lo,float hi,float aa){
  return smoothstep(lo-aa,lo+aa,x)*(1.-smoothstep(hi-aa,hi+aa,x));
}
void main(){
  vec3 eye=cameraPosition-point;
  float z=length(eye);
  vec3 V=eye/z,n=normalize(N);
  float nl=dot(n,sun),sky=n.y*.5+.5;
  float gloss=.014;
  vec3 c;
  float occ=1.;
  float s=coord.x,h=coord.y;
  float x=abs(h);
  float d=mod(s-riderS+.5*lap,lap)-.5*lap;
  float w=max(fwidth(s),.001),e=max(fwidth(h),.001);
  vec3 cream=vec3(1.,.858,.595),paint=vec3(.91,.175,.095);
  vec3 dark=vec3(.097,.153,.207),gold=vec3(.93,.618,.286);
  if(kind<.5){
    // Every plank is sawn on the workshop lattice. The grain follows its
    // long axis, with individual end grain, filled nail heads and wear.
    float pitch=lap/round(lap/.272);
    float index=floor(s/pitch);
    vec2 g=texture2D(weather,vec2(s*.81,h*.31+index*.692)).rg;
    float grain=texture2D(weather,vec2(s*5.3,h*.31+index*.13)+.042*g.y).r;
    float id=hash(vec2(index,4.));
    c=mix(vec3(.538,.273,.193),vec3(.919,.583,.306),
         clamp(.056+.36*id+.49*g.r+.21*grain,0.,1.));
    c=mix(c,vec3(.721,.41,.252),smoothstep(.03,.22,w));
    float stripe=band(x,.265,.348,e);
    c=mix(c,cream,.92*stripe);
    c=mix(c,paint,band(x,.281,.342,e));
    float seam=abs(fract(s/pitch+.5)-.5)*pitch;
    c=mix(c,dark,(1.-smoothstep(.001,.006+w*.62,seam))*(1.-smoothstep(.015,.092,w)));
    c+=.083*band(seam,.006,.011,w)*max(0.,1.-w*20.);
    float gap=abs(fract(s/pitch)-.5)*pitch;
    float bolt=length(vec2(x-.231,gap));
    c=mix(c,dark,(1.-smoothstep(.01,.013+w,bolt))*(1.-smoothstep(.01,.063,w)));
    c+=vec3(.4,.29,.19)*(1.-smoothstep(.005,.009+w,bolt))*(1.-smoothstep(.006,.025,w));
    float arrow=mod(s+x*.91,12.);
    float mark=band(arrow,1.,1.135,w)+band(arrow,1.31,1.445,w)+band(arrow,1.62,1.755,w);
    c=mix(c,cream,.95*mark*(1.-smoothstep(.145-e,.146+e,x)));
    float contact=exp(-sq(x*9.)-sq((abs(d)-.775)*6.));
    float shade=exp(-sq(h*3.)-sq(d*.84));
    occ=.98-.38*shade-.73*contact;
    gloss=.08;
  }else if(kind<1.5){
    c=gold;
    gloss=.72;
  }else if(kind<2.5){
    c=dark;
    float plate=abs(fract(s/1.8)-.5);
    c=mix(c,paint,band(-h,.034,.138,e));
    c=mix(c,cream,band(-h,.109,.125,e));
    c=mix(c,gold,band(plate,.484,.5,w));
    occ=.71+.264*smoothstep(.03,.14,-h);
    gloss=.18;
  }else if(kind<3.5){
    c=dark;
    occ=.75;
    gloss=.14;
  }else if(kind<4.5){
    c=cream;
    occ=.88;
    gloss=.23;
  }else if(kind<5.5){
    c=paint;
    gloss=.43;
  }else{
    c=dark;
    occ=.72;
  }
  vec3 irradiance=mix(mix(bounceTint,fillTint,sky),keyTint,smoothstep(-.43,.96,nl));
  if(abs(d)<4.8){
    float mask=cover(point,n)*smoothstep(-.07,.43,nl);
    irradiance=mix(irradiance,fillTint*vec3(.65,.708,.856),mask);
    gloss*=1.-mask;
  }
  float F=1.-sat(dot(V,n));
  float shine=pow(max(0.,dot(n,normalize(sun+V))),97.)+.19*pow(F,3.);
  c=(c*irradiance+sunColor*shine*gloss)*max(.093,occ);
  if(kind>5.5) c=mix(c,cloudShade,.22);
  gl_FragColor=vec4(aerial(c,point),kind>5.5?1.-smoothstep(180.,430.,z):1.);
}
`

const bands=[
 // [height, lateral distance]
 [0,[0,-.347],[0,.347]],
 [2,[-.17,-.384],[-.17,.384]],
 [3,[-.17,-.065],[-.52,-.065]],
 [3,[-.52,.065],[-.17,.065]],
 [5,[-.52,-.097],[-.52,.097]]
]
for(const s of [-1,1]) {
  const strip=(m,y,z,v,w)=>bands.push([m,[y,z*s],[v,w*s]])
  strip(1,0,.347,.012,.353)
  strip(1,.012,.353,.012,.384)
  strip(1,.012,.384,-.013,.401)
  strip(2,-.013,.401,-.143,.401)
  strip(1,-.143,.401,-.166,.388)
  strip(3,-.17,.348,-.208,.348)
  strip(5,-.484,.096,-.54,.096)
}
const P=new Vector3()
export function viaduct(rail,u){
  const g=new Group()
  const riderS={value:0},lap={value:rail.length}
  const material=new ShaderMaterial({vertexShader,fragmentShader,
    uniforms:{...u,riderS,lap},side:DoubleSide})
  const distant=new ShaderMaterial({vertexShader,fragmentShader,uniforms:material.uniforms,side:DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true})
  const count=Math.round(rail.length/.661)
  const f=frame(),v=new Vector3(),n=new Vector3()
  // Build chunks with shared end samples. A distant ribbon is cheap enough
  // to keep all the other bends, even on the far side of the loop.
  const chunks=[]
  for(let start=0;start<count;start+=147){
    const end=Math.min(count,start+147)
    const positions=[],normals=[],uv=[],kind=[],ids=[]
    function emit(p,n,m,d,h){
      positions.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z)
      kind.push(m);uv.push(d,h)
    }
    function quad(a,b,c,d){
      ids.push(a,b,c,a,c,d)
    }
    function place(d,y,z,frame=f){
      return P.copy(frame.p).addScaledVector(frame.y,y).addScaledVector(frame.z,z)
    }
    function tube(a,b,r,m,w=5){
      const t=v.subVectors(b,a).normalize()
      const u=new Vector3(0,1,0)
      if(Math.abs(t.y)>.9)u.set(1,0,0)
      u.projectOnPlane(t).normalize()
      const w0=new Vector3().crossVectors(t,u)
      const j=kind.length
      for(let i=0;i<w;i++){
        const phi=2*Math.PI*i/w
        n.copy(u).multiplyScalar(Math.cos(phi)).addScaledVector(w0,Math.sin(phi))
        emit(P.copy(a).addScaledVector(n,r),n,m,0,0)
        emit(P.copy(b).addScaledVector(n,r),n,m,1,0)
        const k=j+i*2,l=j+((i+1)%w)*2
        quad(k,k+1,l+1,l)
      }
    }
    const far=[],farUv=[]
    for(let i=start;i<=end;i++){
      const d=i*rail.length/count
      rail.at(d,f)
      if(i===start||i===end||i%5===0){
        for(const side of [-1,1]){
          place(d,-.084,.39*side)
          far.push(P.x,P.y,P.z)
          farUv.push(d,.39*side)
        }
      }
      for(let k=0;k<bands.length;k++){
        const [m,[ay,az],[by,bz]]=bands[k]
        n.copy(f.y).multiplyScalar(bz-az).addScaledVector(f.z,ay-by).normalize()
        if((ay===0&&by===0&&n.dot(f.y)<0)||(az*bz>0&&n.dot(f.z)*az<0))n.negate()
        if(ay===by&&ay<0)n.copy(f.y).negate()
        const j=kind.length
        emit(place(d,ay,az),n,m,d,m===0?az:ay)
        emit(place(d,by,bz),n,m,d,m===0?bz:by)
        const prev=j-2*bands.length
        if(i!==start)quad(prev,prev+1,j+1,j)
      }
    }
    const surface=ids.length
    for(let i=start;i<end;i++){
      const d=i*rail.length/count
      rail.at(d,f)
      const a=place(d,-.193,-.431).clone(),b=place(d,-.193,.431).clone()
      const c=place(d,-.484,0).clone()
      tube(a,b,.036,3,6)
      tube(a,c,.024,4,5)
      tube(b,c,.024,4,5)
      if(i%2===0){
        const e=rail.at((i+1)*rail.length/count,frame())
        tube(c,place(d,-.192,.312,e).clone(),.024,3)
        tube(c,place(d,-.192,-.312,e).clone(),.024,3)
      }
    }
    function mesh(pos,norms,kinds,uv,id){
      const geo=new BufferGeometry()
      for(const [name,values,size] of [['position',pos,3],['normal',norms,3],['section',kinds,1],['uv',uv,2]])
        geo.setAttribute(name,new Float32BufferAttribute(values,size))
      geo.setIndex(id)
      geo.computeBoundingSphere()
      const mesh=new Mesh(geo,material)
      g.add(mesh)
      return mesh
    }
    const full=mesh(positions,normals,kind,uv,ids),id=[]
    for(let i=0;i<far.length/3-2;i+=2)id.push(i,i+1,i+2,i+2,i+1,i+3)
    const line=mesh(far,far.map((_,i)=>Number(i%3===1)),new Array(far.length/3).fill(6),farUv,id)
    line.material=distant
    chunks.push({full,line,surface,all:ids.length,bounds:full.geometry.boundingSphere})
  }
  function update(cam,s){
    riderS.value=wrap(s,rail.length)
    for(const {full,line,surface,all,bounds} of chunks){
      const d=bounds.center.distanceTo(cam.position)-bounds.radius
      full.visible=d<175
      full.geometry.setDrawRange(0,d<51?all:surface)
      line.visible=!full.visible&&d<430
    }
  }
  return {mesh:g,update}
}
