import {
  Vector3,PlaneGeometry,InstancedBufferGeometry,InstancedBufferAttribute,Mesh,
  ShaderMaterial,DynamicDrawUsage,TextureLoader,Frustum,Matrix4,Sphere
} from 'three'
import {air} from './common.js'
import {random} from './noise.js'
import fields from 'baked:cloud'

const vertexShader=`
attribute vec4 cloud;
attribute vec4 adjust;
varying vec2 tex;
varying vec3 d;
varying vec4 parms;
flat varying int bank;
void main(){
  vec3 center=cloud.xyz;
  vec3 q=normalize(cameraPosition-center);
  vec3 a=normalize(vec3(q.z,.000001,-q.x));
  vec3 b=cross(q,a);
  vec3 p=center+cloud.w*(a*position.x+b*position.y*adjust.x);
  tex=vec2(.5+(uv.x-.5)*adjust.y,uv.y);
  d=p-cameraPosition;
  parms=vec4(adjust.z,adjust.y,dot(a,vec3(1.,0.,0.)),a.z);
  bank=int(adjust.w);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`
const fragmentShader=air+`
varying vec2 tex;
varying vec3 d;
varying vec4 parms;
flat varying int bank;
`+fields.map((_,i)=>'uniform sampler2D cloud'+i+';').join('\n')+`
void main(){
  vec4 m;
`+fields.map((_,i)=> (i===fields.length-1?'':'if(bank=='+i+')')+'m=texture2D(cloud'+i+',tex);'+(i===fields.length-1?'':'else ')).join('\n')+`
  if(m.a<.005)discard;
  vec3 dir=normalize(d);
  float distanceSun=max(0.,dot(sun,dir));
  float u=.5+.48*parms.y*dot(parms.zw,sun.xz);
  float key=mix(m.r,m.g,u);
  float through=1.-m.a;
  float f=sat(.014+key*.685+.53*m.b-.085*through);
  vec3 c=mix(cloudShade,cloudLight,smoothstep(.025,1.16,f));
  c+=key*max(0.,f-.81)*.37*sunColor;
  c+=vec3(.076,.08,.116)*m.b*(1.-stars*.73);
  c+=pow(distanceSun,13.)*(.115+.31*through)*sunColor;
  float a=fogAt(length(d));
  c=mix(c,hazeAt(dir),a*.67);
  float clearSea=smoothstep(.4,44.,d.y+cameraPosition.y);
  gl_FragColor=vec4(c,m.a*parms.x*(1.-.31*a)*clearSea);
}
`
export async function clouds(u){
  const loader=new TextureLoader()
  const tex=await Promise.all(fields.map(src=>loader.loadAsync(src)))
  const uniforms={...u}
  tex.forEach((texture,i)=>uniforms['cloud'+i]={value:texture})
  const r=random(444),list=[]
  const add=(x,y,z,width,height,opacity=1,id=Math.floor(r()*32))=>{
    const proximity=Math.hypot(x-62,z+982)
    if(proximity<243) {
      y=Math.min(y,11+proximity*.126)
      height=Math.min(height,67)
    }
    list.push({center:new Vector3(x,y,z),width,height,opacity,id:id%tex.length,
      flip:r()>.5?1:-1,l:0})
  }
  // A distant convective horizon. Lower, faster cloud decks break up the
  // outlines of the towers and give strong vertical parallax on the dive.
  for(let i=0;i<53;i++){
    const t=6.2832*i/53,l=1350+r()*475
    const h=250+440*r()**2
    add(-200+l*Math.sin(t),h*.43-65+r()*185,-502+l*Math.cos(t),427+r()*621,h,.98)
  }
  for(let i=0;i<115;i++){
    const x=r()*2800-1580,z=r()*2340-1600
    if(x>-420&&x<430&&z>-510&&z<140)continue
    const w=133+r()**2*526
    add(x,28+r()**2*243,z,w,w*(.22+r()*.39),.88)
  }
  for(let i=0;i<146;i++){
    const w=70+r()**2*241
    add(r()*2154-1340,97+69*r(),r()*1910-1510,w,w*(.103+r()*.203),.97)
  }
  add(-164,272,-142,214,154,.95,0)
  add(-77,234,-154,249,102,.91,1)
  add(115,304,-304,249,208,1,3)
  add(216,253,-239,216,171,1,0)
  add(-45,206,-75,168,45,.955,2)
  add(58,159,-43,129,42,.91,3)
  add(167,187,-86,132,52,.93,1)
  add(299,189,-64,116,73,.91,2)
  add(315,126,-13,167,83,.96,0)
  add(376,204,-353,264,396,.96,0)
  add(473,119,-342,221,97,.96,1)
  const geo=new InstancedBufferGeometry()
  const source=new PlaneGeometry(1,1)
  geo.index=source.index
  geo.attributes=source.attributes
  const field=()=>new InstancedBufferAttribute(new Float32Array(4*list.length),4).setUsage(DynamicDrawUsage)
  const data=field(),adjust=field()
  geo.setAttribute('cloud',data)
  geo.setAttribute('adjust',adjust)
  const mesh=new Mesh(geo,new ShaderMaterial({uniforms,vertexShader,fragmentShader,
     transparent:true,depthWrite:false}))
  mesh.frustumCulled=false
  mesh.renderOrder=1
  const frustum=new Frustum(),m=new Matrix4(),bounds=new Sphere(),visible=[]
  function update(cam,volume=false){
    frustum.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    visible.length=0
    for(const cloud of list){
      bounds.center.copy(cloud.center)
      bounds.radius=(cloud.width+cloud.height*.5)*.47
      if(!frustum.intersectsSphere(bounds))continue
      cloud.l=cloud.center.distanceTo(cam.position)
      if(cloud.l<cloud.width*.108 || cloud.l>2600 || (volume&&cloud.l<846))continue
      visible.push(cloud)
    }
    visible.sort((a,b)=>b.l-a.l)
    for(let i=0;i<visible.length;i++){
      const {center:c,width:w,height:h,flip,id,opacity,l}=visible[i]
      const viewY=Math.abs(c.y-cam.position.y)/l
      const dissolve=volume?Math.min(1,(l-846)/454):1.-Math.max(0,viewY-.41)*.98
      const alpha=Math.min(1,(l/w-.108)*3.6,(2600-l)/570)*dissolve
      data.setXYZW(i,c.x,c.y,c.z,w)
      adjust.setXYZW(i,h/w,flip,alpha*opacity,id)
    }
    data.needsUpdate=adjust.needsUpdate=true
    geo.instanceCount=visible.length
  }
  return {mesh,update,list}
}
