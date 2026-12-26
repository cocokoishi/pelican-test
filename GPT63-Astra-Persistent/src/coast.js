import {T,V,group,mesh,egg,rod,box,ring,tube,mat} from './shape.js'
import {batch,round,rand,cone,lighthouse,sailboat} from './scenery.js'
import {atmosphere} from './sky.js'
import {landmarks} from './landmarks.js'
import {wildlife} from './wildlife.js'
const white=0xfff4db,coral=0xff482a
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
export function coast(scene,sun,sky,rim){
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
 const skyTime=atmosphere(scene,sun,sky,rim)
 const features=landmarks(scene),animals=wildlife(scene)
 ground.material=ground.material.clone();ocean.material=ocean.material.clone()
 const hills=distant.children[0];hills.material=hills.material.clone()
 return (d,t,camera,s,light)=>{
  const night=skyTime(s,camera,light,t)
  ocean.material.color.set(s.region.water)
  ground.material.color.set(s.region.road)
  hills.material.color.set(s.region.hill).lerp(new T.Color(0xffffff),.35)
  clouds.rotation.y=t*.006
  tiles.forEach((m,i)=>m.position.x=(i-3)*12-d%12)
  water.visible=![2,3,5].includes(s.route.region)
  features(s,t,night)
  animals(s,t)
 }
}
