import {T,V,group,mesh,egg,rod,box,ring,tube} from './shape.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
let seed=139
export const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const stone=0xd09a73,leaf=0x5aa457,dark=0x163956,white=0xfff4db,coral=0xff482a
const puff=new T.SphereGeometry(1,12,8),small=new T.IcosahedronGeometry(1,0)
export function round(p,c,x,y,z,w,h,d,a=0){
 const m=mesh(p,w<.2?small:puff,c,x,y,z);m.scale.set(w,h,d);m.rotation.z=a;return m
}
// Collapse scenery primitives into a single vertex-coloured draw call per moving tile.
const surface=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
export function batch(g,material=surface){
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
export function cone(p,c,x,y,z,a,b,h,n=20){
 return mesh(p,new T.CylinderGeometry(a,b,h,n),c,x,y,z)
}
export function lighthouse(p,x,z){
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
export function sailboat(p,x,z,size,color){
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
