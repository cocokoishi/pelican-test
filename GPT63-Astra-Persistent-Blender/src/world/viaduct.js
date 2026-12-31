import {lampVolume} from '../render/headlamp.js'
import {gap,crossings} from '../ride/glide.js'
import {landscapeShade} from '../render/terrain-shade.js'
import {domes} from '../air/radiance.js'
import {materials} from '../render/laminate.js'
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
const fragmentShader=air+domes+shadow+lampVolume+materials+landscapeShade+`
varying vec3 point;
varying vec3 N;
varying vec2 coord;
flat varying float kind;
uniform float riderS,lap,lamp;
uniform vec3 fillTint,keyTint,bounceTint;
float band(float x,float lo,float hi,float aa){
  return smoothstep(lo-aa,lo+aa,x)*(1.-smoothstep(hi-aa,hi+aa,x));
}
void main(){
  vec3 eye=cameraPosition-point;
  float z=length(eye);
  vec3 V=eye/z,n=normalize(N);
  vec3 c;
  if(kind>5.5){
    float fade=1.-smoothstep(156.,389.,z);
    float top=abs(dot(n,V));
    vec3 wood=vec3(.307,.194,.107),iron=vec3(.183,.113,.083);
    c=mix(iron,wood,top)*(.41*fillTint+.701*keyTint*sat(dot(n,sun)));
    c+=vec3(.116,.049,.012)*lamp;
    gl_FragColor=vec4(aerial(c,point),fade);
    return;
  }
  float occ=1.,metal=.0,rough=.64;
  float s=coord.x,h=coord.y;
  float x=abs(h);
  float d=mod(s-riderS+.5*lap,lap)-.5*lap;
  float w=max(fwidth(s),.0002),e=max(fwidth(h),.0002);
  vec3 cream=vec3(.945,.856,.634),paint=vec3(.654,.133,.074);
  vec3 dark=vec3(.084,.116,.132),gold=vec3(.871,.604,.317);
  float detail=1.-smoothstep(18.,75.,z);
  float glint=0.;
  if(kind<.5){
    float pitch=lap/round(lap/.224);
    float index=floor(s/pitch);
    float id=hash(vec2(index,4.));
    float id2=hash(vec2(index,1.3));
    vec2 q=vec2(.671*s+id,.831*h+id2);
    vec3 relief=sampleDetail(q,4.);
    vec3 wood=samplePaint(q,4.);
    vec3 stains=samplePaint(vec2(s*.457,h*.943),5.);
    float mass=dot(wood,vec3(.32,.51,.17));
    vec2 dust=texture2D(weather,vec2(s*.224,h*1.42)).rg;
    c=mix(wood,wood*vec3(1.39,1.071,.853),.681+.19*id);
    c*=.856+.207*id2+.086*dust.y;
    float wear=1.-smoothstep(-.016,.127,x-.019*dust.g);
    c*=1.-.183*wear;
    rough=relief.z*.62+.251-.116*wear;
    float edge=fract(s/pitch+.5)-.5;
    float seam=abs(edge)*pitch;
    float width=.0026+.001*id;
    float line=(1.-smoothstep(width-.0008,width+.001+w*.57,seam))*(1.-smoothstep(.011,.08,w));
    vec2 tangent=relief.xy*.684;
    tangent.x+=sign(-edge)*band(seam,.002,.0062,w)*.68;
    n=surfaceNormal(n,point,q,tangent*detail);
    float paintMask=smoothstep(.086,.67,.61*mass+.53*stains.g-.186*dust.y);
    float stripe=band(x,.278,.312,e)+band(x,.324,.331,e);
    c=mix(c,vec3(.927,.699,.298)*(.774+.51*mass),min(1.,stripe)*paintMask*.987);
    c=mix(c,vec3(.093,.063,.046),line);
    float gap=abs(fract(s/pitch)-.5)*pitch;
    float bolt=length(vec2(x-.229,gap));
    float hide=1.-smoothstep(.011,.039,w);
    c=mix(c,dark,(1.-smoothstep(.013,.021+w,bolt))*hide*.91);
    float screw=(1.-smoothstep(.009,.011+w,bolt))*hide;
    c=mix(c,vec3(.411,.394,.377),screw);
    metal=screw*.834;
    rough=mix(rough,.263,screw);
    n=normalize(n+screw*vec3((x-.229)*24.,0.,gap*12.));
    float arrow=mod(s+x*.79,24.);
    float mark=band(arrow,1.,1.076,w)+band(arrow,1.253,1.329,w)+band(arrow,1.505,1.581,w);
    c=mix(c,cream*(.694+.591*mass),.811*paintMask*mark*(1.-smoothstep(.146-e,.146+e,x)));
    float contact=exp(-sq(x*9.)-sq((abs(d)-.775)*6.));
    float shade=exp(-sq(h*3.)-sq(d*.84));
    occ=.991-.347*shade-.73*contact;
  }else{
    vec2 q=kind<2.5?vec2(s*.83,h*1.09):point.xy*.53+point.z*.34;
    vec3 patina=samplePaint(q,5.);
    vec3 detailMap=sampleDetail(q,5.);
    float oxide=smoothstep(.065,.58,patina.r-patina.b);
    float stains=texture2D(weather,q*.65).g;
    float mixin=oxide*.7+.259*stains;
    vec3 steel=mix(vec3(.309,.326,.345),vec3(.525,.237,.116),mixin);
    rough=.245+.46*detailMap.z;
    metal=.771-mixin*.268;
    if(kind<1.5){
      c=mix(gold,steel,mixin);
      metal=.93;
      rough=.169+.4*oxide;
      float caps=abs(fract(s/4.)-.5);
      float edge=1.-smoothstep(.0,.042+w,caps);
      glint=lamp*(edge*.451+.104);
    }else if(kind<2.5){
      float plate=abs(fract(s/1.814)-.5);
      c=mix(vec3(.295,.107,.053),paint,band(-h,.029,.131,e));
      c=mix(c,cream,.682*band(-h,.115,.121,e));
      c=mix(c,steel,band(plate,.464,.5,w));
      c=mix(c,steel,mixin*.717);
      float rivet=length(vec2(plate*.526-.241,abs(h+.079)-.042));
      c=mix(c,gold,(1.-smoothstep(.004,.009+e,rivet))*(1.-smoothstep(.018,.061,w)));
      occ=.61+.32*smoothstep(.022,.145,-h);
    }else if(kind<3.5){
      c=mix(dark,steel,.4);
      occ=.684;
    }else if(kind<4.5){
      c=mix(steel,vec3(.494,.449,.373),.368);
      occ=.848;
    }else if(kind<5.5){
      c=mix(vec3(.336,.126,.061),steel,mixin);
    }else{
      c=dark;occ=.72;
    }
    c*=.74+.35*patina.r;
    if(kind<2.5)n=surfaceNormal(n,point,q,.49*detailMap.xy*detail);
  }
  float nl=dot(n,sun);
  float sunlightMask=skylit(point,n);
  if(abs(d)<4.8) sunlightMask*=1.-cover(point,n)*smoothstep(-.07,.43,nl);
  float fres=pow(1.-sat(dot(V,n)),4.);
  vec3 base=pow(max(c,vec3(0.)),vec3(2.13));
  vec3 direct=keyTint*keyTint*.795;
  vec3 diffuse=mix(bounceTint*bounceTint,fillTint*fillTint,n.y*.5+.5)*.757;
  diffuse+=direct*sunlightMask*sat(nl*.864+.136);
  vec3 outLight=base*diffuse;
  float spec=pow(sat(dot(n,normalize(sun+V))),mix(207.,24.,rough));
  outLight+=direct*spec*sunlightMask*(.084+.49*metal)*(.86-.41*rough);
  if(kind<5.5){
    vec3 env=environment(reflect(-V,n),rough);
    outLight+=env*(mix(vec3(.016),base*.48,metal)+fres*(.13+.36*metal));
  }
  vec3 rgb=outLight*max(.067,occ);
  vec3 localRay=secondaryLight-point;
  vec3 S=normalize(localRay);
  float glisten=pow(sat(dot(n,normalize(V+S))),mix(63.,18.,rough));
  rgb+=secondaryColor*(base*(.22+.78*sat(dot(S,n)))+.347*metal*glisten)/(1.+dot(localRay,localRay)*.000427);
  rgb+=vec3(.98,.813,.461)*glint;
  if(d>.719&&d<14.&&lamp>.016){
    vec3 path=point-headlight;
    vec3 local=beamSpace(path);
    if(local.z>.0){
      vec3 L=-normalize(path);
      float incidence=sat(dot(n,L));
      float beamStrength=density(local)*lamp*lamp*68.4/(1.+dot(path,path));
      float gloss=pow(sat(dot(n,normalize(V+L))),78.)*(.137+.566*metal);
      rgb+=vec3(1.,.607,.273)*(base*(.12+incidence)+gloss)*beamStrength;
    }
  }
  rgb=pow(max(rgb,vec3(.0)),vec3(.454545));
  gl_FragColor=vec4(aerial(rgb,point),1.);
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
  const steps=Math.round(rail.length/.661)
  const cuts=crossings.flatMap(({from,to})=>[from,to])
  const stations=Array.from({length:steps+1},(_,i)=>i*rail.length/steps)
    .filter(s=>!cuts.some(boundary=>Math.abs(s-boundary)<.189))
  stations.push(...cuts)
  stations.sort((a,b)=>a-b)
  const count=stations.length-1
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
    const far=[],farUv=[],farNormals=[]
    for(let i=start;i<=end;i++){
      const d=stations[i]
      rail.at(d,f)
      if(i===start||i===end||i%5===0||cuts.includes(d)){
        for(const [height,lateral] of [[.0,-.39],[.0,.39],[-.201,.39],[-.201,-.39]]){
          place(d,height,lateral)
          far.push(P.x,P.y,P.z)
          farNormals.push(f.y.x,f.y.y,f.y.z)
          farUv.push(d,lateral)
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
        if(i!==start&&!gap((d+stations[i-1])*.5))quad(prev,prev+1,j+1,j)
      }
    }
    const surface=ids.length
    for(let i=start;i<end;i++){
      const d=stations[i]
      if(gap((d+stations[i+1])*.5))continue
      rail.at(d,f)
      const a=place(d,-.193,-.431).clone(),b=place(d,-.193,.431).clone()
      const c=place(d,-.484,0).clone()
      tube(a,b,.036,3,6)
      tube(a,c,.028,4,6)
      tube(b,c,.028,4,6)
      if(i%2===0){
        const e=rail.at(stations[i+1],frame())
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
    for(let i=0;i<far.length/3-4;i+=4){
      if(gap((farUv[i*2]+farUv[i*2+8])*.5))continue
      for(let j=0;j<4;j++){
        const a=i+j,b=i+(j+1)%4
        id.push(a,b,a+4,a+4,b,b+4)
      }
    }
    const line=mesh(far,farNormals,new Array(far.length/3).fill(6),farUv,id)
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
