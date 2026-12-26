import {T,V,group,mesh,egg,rod,box,ring,tube} from './shape.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
let seed=139
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const stone=0xd09a73,leaf=0x5aa457,dark=0x163956,white=0xfff4db,coral=0xff482a
const puff=new T.SphereGeometry(1,12,8),small=new T.IcosahedronGeometry(1,0)
function round(p,c,x,y,z,w,h,d,a=0){
 const m=mesh(p,w<.2?small:puff,c,x,y,z);m.scale.set(w,h,d);m.rotation.z=a;return m
}
// Collapse scenery primitives into a single vertex-coloured draw call per moving tile.
const surface=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
function batch(g,material=surface){
 const parts=[]
 g.updateWorldMatrix(true,true);const inverse=g.matrixWorld.clone().invert()
 g.traverse(m=>{
  if(!m.isMesh)return
  const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
  geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld));geo.deleteAttribute('uv')
  const colors=new Float32Array(geo.attributes.position.count*3)
  for(let i=0;i<colors.length;i+=3)m.material.color.toArray(colors,i)
  geo.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(geo)
 })
 g.clear()
 const merged=mesh(g,mergeGeometries(parts),material)
 merged.castShadow=merged.receiveShadow=false
 return merged
}
function cone(p,c,x,y,z,a,b,h,n=20){
 return mesh(p,new T.CylinderGeometry(a,b,h,n),c,x,y,z)
}
function lighthouse(p,x,z){
 const g=group(p,x,-1.12,z)
 for(let i=0;i<35;i++){
  const a=i*2.4,r=rand()*3.45
  const rock=mesh(g,new T.DodecahedronGeometry(1),[0xb77d62,0xdfa480,0xe9b789,0xc69078][i%4],Math.sin(a)*r,.02,Math.cos(a)*r*.55)
  rock.scale.set(.61+rand()*.62,(4-r)*.31+.38,.82);rock.rotation.y=i
 }
 round(g,0x83b93c,0,1,0,2.42,.56,1.44)
 for(let i=0;i<9;i++){
  let dx=(i%2?-1:1)*(.81+rand()*1.42)
  round(g,i%2?leaf:0x267966,dx,1.38,rand()-.5,.255,.21+rand()*.7,.29)
 }
 const tower=group(g,0,1.4)
 for(let i=0;i<5;i++){
  cone(tower,i%2?coral:white,0,.38+.76*i,0,.699-.055*i,.754-.055*i,.761,32)
  if(i%2===0)for(let j=0;j<4;j++){
   const bay=group(tower);bay.rotation.y=j*Math.PI/2+.22
   box(bay,dark,0,.355+.76*i,.72-.055*i,.151,.304,.044)
  }
 }
 cone(tower,dark,0,3.83,0,.741,.565,.167)
 cone(tower,0xffce68,0,4.24,0,.381,.381,.68)
 for(let j=0;j<12;j++){
  const bay=group(tower);bay.rotation.y=j*Math.PI/6
  box(bay,dark,0,4.08,.677,.033,.37,.033)
  if(j%2===0)box(bay,dark,0,4.251,.378,.056,.681,.056)
 }
 ring(tower,dark,0,4.267,0,.679,.028).rotation.x=Math.PI/2
 cone(tower,coral,0,4.77,0,.044,.62,.506)
 cone(tower,dark,0,5.12,0,.022,.038,.34)
 round(tower,coral,0,5.33,0,.087,.087,.087)
 for(let i=0;i<6;i++)round(g,0xfffbea,(rand()-.5)*7,.01,2.1+rand()*.76,rand()+.28,.045,.105)
}
function sailboat(p,x,z,size,color){
 const g=group(p,x,-1.12,z);g.scale.setScalar(size)
 round(g,white,0,.13,0,1.11,.25,.29)
 round(g,color,0,.22,0,1.17,.12,.29)
 rod(g,stone,[0,.26,0],[0,2.76,0],.031)
 function sail(c,verts){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals()
  mesh(g,geo,c)
 }
 sail(white,[-.96,.49,0,-.074,.49,0,-.074,2.67,0])
 sail(color,[.079,.47,0,1.027,.47,0,.079,2.26,0])
 sail(color,[0,2.58,0,0,2.9,0,-.65,2.75,0])
 round(g,white,-.7,.03,0,1.39,.035,.48)
}
function roadTile(){
 const g=new T.Group()
 for(let j=0;j<12;j++){
  for(const s of [-1,1]){
   box(g,j%2?0xffebc6:0xf9d6ac,j-5.5,.061,2.41*s,.994,.132,.303)
   box(g,0xfff3cd,j-5.5,.004,2.047*s,1,.009,.061)
  }
  for(let k=0;k<14;k++){
   const shade=k%2?0xf5ce9f:0xe8ae7b
   round(g,shade,j-6+rand(),.002,rand()*4-2,.012+rand()*.061,.003,.012+rand()*.022)
  }
  if(j%3===0)box(g,0xfff9d8,j-5.18,.005,1.33,1.61,.009,.095)
  if(j%4===1){
   const x=j-5.47
   cone(g,white,x,.336,-2.41,.084,.122,.516,10)
   cone(g,coral,x,.475,-2.41,.094,.101,.112,10)
   round(g,white,x,.587,-2.41,.086,.051,.086)
  }
  if(j%3===0){
   for(let i=0;i<8;i++){
    const x=j-5.5+rand()*.66
    round(g,[0x71b44f,0x308866,0xb3cd52][i%3],x,.14,2.46,.075,.11+.26*rand(),.069,rand()*2-1)
    if(i%2===1)round(g,i%3?0xffbc1f:0xff5934,x,.29+rand()*.16,2.46,.052,.048,.052)
   }
  }
 }
 batch(g);return g
}
export function coast(scene){
 scene.fog=new T.FogExp2(0xc2edf7,.018)
 const ground=box(scene,0xeeb68d,0,-.71,0,220,1.42,5.12)
 ground.castShadow=false
 const ocean=box(scene,0x0dbdc9,0,-1.24,0,230,.2,230)
 ocean.castShadow=ocean.receiveShadow=false
 const tiles=[],tile=roadTile()
 for(let i=-3;i<=3;i++){let m=tile.clone();scene.add(m);tiles.push(m)}
 const distant=group(scene)
 for(let i=0;i<55;i++){
  const a=i*2.4,r=57+rand()*17
  round(distant,i%2?0x6ebbbc:0x639fbe,Math.cos(a)*r,-3,Math.sin(a)*r,5+rand()*10,3+rand()*4.6,6)
 }
 batch(distant)
 const clouds=group(scene)
 for(let i=0;i<24;i++){
  let a=i*2.4
  const f=group(clouds,Math.sin(a)*45,1.7+rand()*7.5,Math.cos(a)*45)
  f.rotation.y=a
  const h=rand()*1.35+.85
  for(let j=-3;j<=3;j++){const k=(1-Math.abs(j)/3)*h*(rand()+.66)+.59;round(f,0xfffdf4,j*1.25,k*.68,rand(),1.69,k,1.49)}
  round(f,0xfffdf4,0,.17,0,5.15,.52,1.8)
 }
 batch(clouds)
 const water=group(scene)
 for(let i=0;i<490;i++){
  let x=rand()*52-26,z=(rand()*30+2.63)*(i%2?1:-1)
  box(water,[0x6ce7df,0x28ced3,0xfffcea,0x0caebe][i%4],x,-1.131,z,rand()*1.76+.07,.013,rand()*.157+.023)
 }
 batch(water)
 const islands=[],boats=[]
 for(let s of [-1,1]){
  let g=group(scene)
  lighthouse(g,0,19*s);batch(g);islands.push(g)
  for(let i=0;i<3;i++){
   const boat=group(scene);sailboat(boat,0,s*(11+5*i),.69+rand()*.45,i===1?coral:0xffb830)
   batch(boat);boats.push(boat)
  }
 }
 const dome=new T.Mesh(new T.SphereGeometry(142,36,20),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{top:{value:new T.Color(0x39b9fa)},bottom:{value:new T.Color(0xfffce2)}},
  vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 top,bottom;varying vec3 ray;
  void main(){float k=clamp(normalize(ray).y*4.3,0.,1.);
   gl_FragColor=vec4(mix(bottom,top,pow(k,.54)),1.);
   #include <colorspace_fragment>
  }`
 }))
 scene.add(dome)
 return (d,t,camera)=>{
  dome.position.copy(camera.position)
  clouds.rotation.y=t*.006
  tiles.forEach((m,i)=>m.position.x=(i-3)*12-d%12)
  water.position.x=-d%8
  islands.forEach((m,i)=>m.position.x=24-(d*.094+(i?13:41.8))%52)
  boats.forEach((m,i)=>{m.position.x=27-(d*.206+[24,52,7,30,10,45][i])%54;m.position.y=.039*Math.sin(t*2+i);m.rotation.z=.03*Math.sin(t*1.7+i)})
 }
}
