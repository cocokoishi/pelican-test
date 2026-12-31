// Batched geometry for the islands, machinery and aeronauts.
import {
  BufferGeometry,Float32BufferAttribute,Uint8BufferAttribute,ShaderMaterial,DoubleSide,
  Vector3,Matrix4,Quaternion,InstancedMesh,Sphere,Frustum,Group,DynamicDrawUsage
} from 'three'
import {air} from '../air/common.js'

export const {PI,cos,sin,sqrt,abs}=Math,TAU=2*PI
export const v=(...a)=>new Vector3(...a)
export const Y=v(0,1,0),X=v(1),Z=v(0,0,1)
const point=p=>p.isVector3?p:v(...p)
const diff=v(),t0=v(),t1=v(),t2=v(),t3=v(),q0=new Quaternion()
const xyz=(p,d,r)=>p.clone().addScaledVector(d,r)
const byte=v=>Math.round(Math.min(Math.max(v,0),255))
export function mixColor(a,b,t) {
  const mix=(x,y)=>byte(x+(y-x)*t)
  return (mix(a>>16,b>>16)<<16)+(mix((a>>8)&255,(b>>8)&255)<<8)+mix(a&255,b&255)
}
export const finish={
  stone:0,metal:1,windows:2,wood:3,leaf:4,cloth:5,foam:6,lamp:7,cliff:8,glass:9,
  gold:10,plaster:11,sail:12,tile:13,grass:14,clothShade:15
}
export const colors={
  ivory:0xffedc9,plaster:0xffdfa2,cream:0xfff9e1,white:0xffffff,saffron:0xffac31,amber:0xf5852b,
  vermilion:0xe03822,red:0xb92524,raspberry:0xc72a3e,cranberry:0x86283a,coal:0x192b3e,
  black:0x132637,navy:0x17374d,cobalt:0x245784,peacock:0x11616e,patina:0x299496,foam:0x6cdaba,
  bronze:0x9d5937,gold:0xeaa84d,paleGold:0xffdc87,brass:0xd58c37,
  timber:0x794442,plank:0xa96742,slate:0x525770,slateBlue:0x556984,
  cypress:0x13604e,leaf:0x76a82b,lime:0xb4c432,shadow:0x213643
}

export class Craft{
  constructor(){
    this.points=[];this.dye=[];this.norm=[];this.indices=[];this.uv=[]
    this.transforms=[]
    this.local=new Matrix4()
    this.rotation=new Matrix4()
  }
  // Child coordinates are always local to the mounting point. Scaling here
  // is uniform so a transformed normal only needs renormalisation.
  scope(p,yaw,scale,fn){
    const old=this.local,oldR=this.rotation
    const m=yaw?.isMatrix4?yaw.clone():new Matrix4().makeRotationY(yaw)
    this.rotation=oldR.clone().multiply(m)
    m.setPosition(point(p))
    this.local=old.clone().multiply(m.scale(v(scale,scale,scale)))
    fn(this)
    this.local=old;this.rotation=oldR
    return this
  }
  vert(p,n,c,m=0,u=0,l=0,ao=1){
    const i=this.points.length/3
    t0.copy(p).applyMatrix4(this.local)
    t1.copy(n).transformDirection(this.rotation)
    this.points.push(t0.x,t0.y,t0.z)
    this.norm.push(t1.x,t1.y,t1.z)
    this.dye.push(byte((c>>16)*ao),byte(((c>>8)&255)*ao),byte((c&255)*ao),m)
    this.uv.push(u,l)
    return i
  }
  quad(A,B,C,D,c,m=0,ao=.96,uv=[1,1]){
    const a=point(A),b=point(B),f=point(C),d=D&&point(D)
    const n=t2.subVectors(b,a).cross(diff.subVectors(f,a)).normalize()
    const i=this.vert(a,n,c,m,0,0,ao)
    this.vert(b,n,c,m,uv[0],0,ao)
    this.vert(f,n,c,m,uv[0],uv[1])
    this.indices.push(i,i+1,i+2)
    if(d){
      this.vert(d,n,c,m,0,uv[1])
      this.indices.push(i,i+2,i+3)
    }
    return this
  }
  box(p,w,h,d,c,m=0,ao=.85){
    const {x,y,z}=point(p)
    w/=2;h/=2;d/=2
    const a=v(x-w,y-h,z-d),b=v(x+w,y-h,z-d),f=v(x+w,y-h,z+d),g=v(x-w,y-h,z+d)
    const A=v(x-w,y+h,z-d),B=v(x+w,y+h,z-d),F=v(x+w,y+h,z+d),G=v(x-w,y+h,z+d)
    this.quad(b,a,A,B,c,m,ao,[w*2,h*2]).quad(g,f,F,G,c,m,ao,[w*2,h*2])
    this.quad(a,g,G,A,c,m,ao,[d*2,h*2]).quad(f,b,B,F,c,m,ao,[d*2,h*2])
    this.quad(A,G,F,B,c,m,1,[w*2,d*2]).quad(a,b,f,g,c,m,ao,[w*2,d*2])
    return this
  }
  // Join equally sampled section profiles. The normal points toward the
  // outside of the section. Rings can be open, as for pennants and fins.
  link(a,b,n,open=false){
    for(let i=0;i<(open?n-1:n);i++){
      const j=(i+1)%n
      this.indices.push(a+i,a+j,b+j,a+i,b+j,b+i)
    }
  }
  rod(A,B,r,c,m=0,n=8,caps=true,ao=.76){
    const a=point(A),b=point(B),d=b.clone().sub(a)
    const L=d.length()
    if(L<1e-6)return this
    d.divideScalar(L)
    const e=(abs(d.z)>.92?X:Z).clone().projectOnPlane(d).normalize(),f=v().crossVectors(d,e)
    const R=Array.isArray(r)?r:[r,r]
    const i=this.points.length/3
    for(let k=0;k<2;k++){
      for(let j=0;j<n;j++){
        const t=TAU*j/n
        const h=t2.copy(e).multiplyScalar(cos(t)).addScaledVector(f,sin(t))
        const p=t3.copy(k?b:a).addScaledVector(h,R[k])
        this.vert(p,h.addScaledVector(d,(R[0]-R[1])/L).normalize(),c,m,t/TAU,k*L,k?1:ao)
      }
    }
    this.link(i,i+n,n)
    if(caps)for(let j=0;j<2;j++){
      if(R[j]<=.0001)continue
      const start=this.points.length/3
      for(let k=0;k<n;k++){
        const t=TAU*k/n
        const P=t3.copy(j?b:a).addScaledVector(e,R[j]*cos(t)).addScaledVector(f,R[j]*sin(t))
        this.vert(P,t2.copy(d).multiplyScalar(j?1:-1),c,m,.5+.5*cos(t),.5+.5*sin(t),j?1:ao)
      }
      for(let k=1;k<n-1;k++)this.indices.push(start,start+k,start+k+1)
    }
    return this
  }
  drum(x,y,z,r,h,c,m=0,n=12,ao=.83){
    return this.rod(v(x,y-h*.5,z),v(x,y+h*.5,z),r,c,m,n,true,ao)
  }
  ellipsoid(p,rx,ry,rz,c,m=0,n=12,h=7,ao=.69,noise=0,rng=null){
    const center=point(p)
    let prev
    for(let j=0;j<=h;j++){
      const t=j/h,phi=PI*(t-.5),base=this.points.length/3
      for(let i=0;i<n;i++){
        const a=i*TAU/n,x=cos(a)*cos(phi),y=sin(phi),z=sin(a)*cos(phi)
        const f=noise?1+noise*(rng()-.5):1
        const pos=t2.set(x*rx*f,y*ry*f,z*rz*f).add(center)
        const normal=t3.set(x/rx,y/ry,z/rz).normalize()
        this.vert(pos,normal,c,m,i/n,t,(ao+(1-ao)*t)*f)
      }
      if(j)this.link(prev,base,n)
      prev=base
    }
    return this
  }
  sphere(p,r,c,m=0,n=8){
    return this.ellipsoid(p,r,r,r,c,m,n,Math.ceil(n*.56))
  }
  ring(center,axis,r,rim,c,m=1,k=32,n=6,start=0,end=TAU){
    const p=point(center),w=point(axis).clone().normalize()
    const a=(abs(w.x)<.9?X:Z).clone().projectOnPlane(w).normalize()
    const b=v().crossVectors(w,a)
    let prev
    for(let j=0;j<=k;j++){
      const t=start+(end-start)*j/k,h=a.clone().multiplyScalar(cos(t)).addScaledVector(b,sin(t))
      const base=this.points.length/3
      for(let i=0;i<n;i++){
        const v0=i/n*TAU
        const N=t3.copy(h).multiplyScalar(cos(v0)).addScaledVector(w,sin(v0))
        this.vert(t2.copy(p).addScaledVector(h,r).addScaledVector(N,rim),N,c,m,j/k,i/n)
      }
      if(j)this.link(prev,base,n)
      prev=base
    }
    return this
  }
  path(points,width,c,m=0,n=6){
    for(let i=1;i<points.length;i++)this.rod(points[i-1],points[i],width,c,m,n,false,1)
    return this
  }
  geo(){
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(this.points,3))
    g.setAttribute('normal',new Float32BufferAttribute(this.norm,3))
    g.setAttribute('uv',new Float32BufferAttribute(this.uv,2))
    g.setAttribute('dye',new Uint8BufferAttribute(this.dye,4,false))
    g.setIndex(this.indices)
    g.computeBoundingSphere()
    return g
  }
}

const vertexShader=`
attribute vec4 dye;
varying vec3 pigment;
varying vec3 point;
varying vec3 N;
varying vec2 local;
flat varying int kind;
uniform float seconds;
void main(){
  mat4 basis=modelMatrix*instanceMatrix;
  kind=int(dye.a);
  vec3 q=position;
  vec3 nn=normal;
  if(kind==16){
    float phase=seconds*7.28+dot(basis[3].xz,vec2(.028,.059));
    float beat=.063+sin(phase-uv.x*.83)*(.44+.33*uv.x)*(.55+.45*sin(.31*phase));
    float a=uv.y*beat;
    mat2 flap=mat2(cos(a),-sin(a),sin(a),cos(a));
    q.yz=flap*q.yz;
    nn.yz=flap*nn.yz;
  }
  if(kind==17){
    float arc=smoothstep(.0,1.31,-position.x);
    q.y+=arc*(.146*sin(8.411*seconds+position.x)+position.x*.107);
  }
  vec4 p=basis*vec4(q,1.);
  if(kind==5){
    p.z+=uv.x*(.22*sin(uv.x*5.-seconds*5.5+p.y)+.11*sin(uv.x*3.1-seconds*7.));
    p.y+=uv.x*.097*sin(uv.x*6.32-seconds*5.3+p.x);
  }
  if(kind==4)p.x+=.053*uv.y*sin(2.9*p.y+seconds*2.41+p.z);
  point=p.xyz;
  N=normalize(mat3(basis)*nn);
  pigment=dye.rgb*(1./255.);
  local=uv;
  gl_Position=projectionMatrix*viewMatrix*p;
}
`
const fragmentShader=air+`
varying vec3 pigment;
varying vec3 point;
varying vec3 N;
varying vec2 local;
flat varying int kind;
uniform vec3 fillTint,keyTint,bounceTint;
uniform float lamp;
void main(){
  if(point.y<-.055)discard;
  vec3 n=normalize(N),d=cameraPosition-point;
  vec3 V=normalize(d);
  float nl=dot(n,sun);
  vec3 p=pigment;
  float shine=.0;
  float env=n.y*.5+.5;
  float glow=0.;
  float floorOcclusion=1.;
  float near=1.-smoothstep(130.,420.,length(d));
  if(kind==18){
    vec2 uv=local+seconds*vec2(.016,-.021);
    vec2 flow=texture2D(weather,uv).rg;
    float hot=texture2D(weather,uv*2.917+flow*.241).r;
    float limb=1.-sat(dot(n,V));
    vec3 gas=mix(vec3(1.74,.413,.037),vec3(2.9,1.946,.628),smoothstep(.2,.927,hot+flow.x*.283));
    gas+=vec3(1.18,1.28,.794)*pow(limb,3.);
    gl_FragColor=vec4(aerial(gas,point),1.);
    return;
  }
  if(kind==17)shine=.89;
  if(kind==1 || kind==10)shine=kind==1?.46:.76;
  if(kind==2){
    float flash=hash(floor(point.xz*.24)+floor(point.y*.37));
    glow=lamp*(.5+.9*smoothstep(.11,.72,flash));
    p=mix(p,vec3(1.,.72,.36),min(1.,glow*1.49));
    shine=.37;
  }
  if(kind==3){
    vec2 m=texture2D(weather,point.xy*vec2(.27,2.17)+point.z*.15).rg;
    p*=.89+.193*m.x;
  }
  if(kind==4) {
    float edge=pow(1.-sat(dot(n,V)),2.);
    p+=vec3(.17,.13,.0)*edge*sat(nl+.28);
  }
  if(kind==6)glow=.58;
  if(kind==7)glow=1.16+lamp;
  if(kind==8||kind==14){
    vec2 uv=(point.xz+point.y*vec2(.21,.36))*.033;
    vec2 bump=texture2D(weather,uv).rg;
    vec2 detail=texture2D(weather,uv*6.41+vec2(.01,point.y*.27)).rg;
    p*=.764+.29*bump.x+.18*detail.y;
    if(kind==8){
      vec2 strata=texture2D(weather,uv*vec2(.881,1.1)+vec2(point.x*.014,point.y*.214)).rg;
      float weathered=texture2D(weather,uv*vec2(10.,6.)+point.y*.04).r;
      p*=.906+.143*strata.r+.063*weathered;
      float lichen=smoothstep(.56,.75,bump.y*.79+detail.x*.28)*smoothstep(.09,.87,n.y);
      p=mix(p,vec3(.32,.48,.218),lichen*.54);
      p+=vec3(.063,.048,.038)*smoothstep(.57,.63,detail.x)*near;
    }
  }
  if(kind==9){shine=.77;p+=vec3(.11,.16,.14)*sat(n.y);}
  if(kind==11)p*=.95+.091*texture2D(weather,point.xy*.388+point.z*.38).r;
  if(kind==12){
    float a=abs(fract(local.x*24.)-.5);
    p*=mix(.83,1.,smoothstep(.0,.083,a));
  }
  if(kind==13){
    float roof=abs(fract(local.y*4.)-.5);
    p*=1.-.15*(1.-smoothstep(0.,.11,roof))*near;
  }
  vec3 daylight=mix(mix(bounceTint*.88,fillTint,env),keyTint,smoothstep(-.39,.96,nl));
  if(kind==5||kind==12)daylight+=.155*keyTint*max(0.,-nl);
  vec3 c=daylight*p;
  float edge=pow(1.-sat(dot(n,V)),3.);
  c+=shine*sunColor*(.74*pow(sat(dot(n,normalize(sun+V))),83.)+.17*edge);
  if(glow>0.)c=mix(c,p*max(1.,glow),min(glow,1.));
  gl_FragColor=vec4(aerial(c,point),1.);
}
`

export function mount(p,yaw=0,scale=1){
  const m=new Matrix4().makeRotationY(yaw)
  return m.scale(v(scale,scale,scale)).setPosition(point(p))
}

// Register a prototype once, then submit only copies whose transformed
// bounding sphere intersects the shot. Individual copies have LOD ranges.
export function workshop(uniforms){
  const group=new Group(),catalog=new Map(),entries=[]
  const material=new ShaderMaterial({vertexShader,fragmentShader,uniforms,side:DoubleSide})
  function place(key,make,anchor,far=1200,near=0,animate=null){
    if(!catalog.has(key)){
      const craft=new Craft()
      make(craft)
      catalog.set(key,{geo:craft.geo(),items:[]})
    }
    catalog.get(key).items.push({anchor,far,near,animate})
  }
  function build(){
    for(const {geo,items} of catalog.values()){
      const mesh=new InstancedMesh(geo,material,items.length)
      mesh.frustumCulled=false
      mesh.instanceMatrix.setUsage(DynamicDrawUsage)
      group.add(mesh)
      entries.push({mesh,sphere:geo.boundingSphere,items})
    }
  }
  const frustum=new Frustum(),pv=new Matrix4(),m=new Matrix4(),bounds=new Sphere()
  function update(cam,s,t){
    frustum.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    for(const {mesh,sphere,items} of entries){
      let count=0
      for(const {anchor,far,near,animate} of items){
        const model=animate?animate(m.copy(anchor),t,s):anchor
        if(!model)continue
        bounds.copy(sphere).applyMatrix4(model)
        const l=Math.max(0,bounds.center.distanceTo(cam.position)-bounds.radius)
        if(l<near||l>far||!frustum.intersectsSphere(bounds))continue
        mesh.setMatrixAt(count++,model)
      }
      mesh.count=count
      mesh.visible=count>0
      if(count)mesh.instanceMatrix.needsUpdate=true
    }
  }
  return {group,place,build,update}
}
