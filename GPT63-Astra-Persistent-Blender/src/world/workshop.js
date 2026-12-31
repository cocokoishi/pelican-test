// Batched geometry for the islands, machinery and aeronauts.
import {
  BufferGeometry,Float32BufferAttribute,Uint8BufferAttribute,ShaderMaterial,DoubleSide,
  Vector3,Matrix4,Quaternion,InstancedMesh,Sphere,Frustum,Group,DynamicDrawUsage
} from 'three'
import {workshopFinish as fragmentShader} from './finish.js'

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
  if(kind==36||kind==37){
    float seed=dot(basis[3].xz,vec2(.432,.814));
    float luff=uv.x;
    float cloth=luff*(1.-luff)*(1.-uv.y);
    float phase=1.83*seconds+seed-uv.y*1.75;
    float gust=.482*sin(phase)+.172*cos(1.984*phase+.89);
    float ripple=.084*sin(12.13*luff+5.71*uv.y-3.55*phase);
    q.z+=cloth*(gust+ripple);
    q.x-=cloth*.184*gust;
    nn.z+=.084*cloth*gust;
    nn.x+=.223*(1.-2.*luff)*(1.-uv.y)*gust;
  }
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
  if(kind==34||kind==35){
    float seed=dot(basis[3].xz,vec2(.133,.243));
    float t=uv.y;
    float s=uv.x;
    float curl=.513*sin(9.71*t+2.42*s+seed-seconds*5.731)
               +.289*cos(14.68*t-s+seed-seconds*3.29)
               +.174*sin(21.53*t+5.6*s+seed-seconds*10.81);
    float gust=.746+.328*sin(seconds*2.23+seed);
    if(kind==34){
      float sweep=(1.327*gust+.617*curl)*t;
      q.x+=sweep;
      q.z+=.097*t*sin(seconds*4.597+seed);
      q.y+=.227*sweep+.147*t*curl;
    }else{
      float fold=(gust+.71*curl)*t;
      q.z-=fold*.447;
      q.y+=.212*fold;
    }
  }
  vec4 p=basis*vec4(q,1.);
  if(kind==5){
    p.z+=uv.x*(.22*sin(uv.x*5.-seconds*5.5+p.y)+.11*sin(uv.x*3.1-seconds*7.));
    p.y+=uv.x*.097*sin(uv.x*6.32-seconds*5.3+p.x);
  }
  if(kind==20){
    float gust=sin(seconds*1.164+.46*p.z+.169*p.x)+.436*sin(seconds*2.484+p.y+1.52*p.z);
    float wind=.048*gust*fract(uv.y*2.)*(.64+.31*sin(p.x+p.y));
    p.x+=wind;
    p.y+=.561*wind;
  }
  if(kind==4)p.x+=.053*uv.y*sin(2.9*p.y+seconds*2.41+p.z);
  point=p.xyz;
  mat3 axes=mat3(basis);
  vec3 stretch=vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
  N=normalize(axes*(nn/stretch));
  pigment=dye.rgb*(1./255.);
  local=uv;
  if(kind==41)local.x=dot(basis[3].xz,vec2(1.141,.319));
  gl_Position=projectionMatrix*viewMatrix*p;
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
      let geo=make
      if(!make.isBufferGeometry){
        const craft=new Craft()
        make(craft)
        geo=craft.geo()
      }
      catalog.set(key,{geo,items:[]})
    }
    const entry=catalog.get(key)
    const fixed=animate?null:entry.geo.boundingSphere.clone().applyMatrix4(anchor)
    entry.items.push({anchor,far,near,animate,fixed})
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
  function update(cam,s,t,eye=cam.position,bias=1){
    frustum.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    for(const {mesh,sphere,items} of entries){
      let count=0
      for(const {anchor,far,near,animate,fixed} of items){
        const model=animate?animate(m.copy(anchor),t,s):anchor
        if(!model)continue
        const test=fixed||bounds.copy(sphere).applyMatrix4(model)
        const l=Math.max(0,test.center.distanceTo(eye)-test.radius)*bias
        if(l<near||l>=far||!frustum.intersectsSphere(test))continue
        mesh.setMatrixAt(count++,model)
      }
      mesh.count=count
      mesh.visible=count>0
      if(count)mesh.instanceMatrix.needsUpdate=true
    }
  }
  return {group,place,build,update,material,shader:vertexShader}
}
