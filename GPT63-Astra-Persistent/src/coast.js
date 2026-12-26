import {weather} from './weather.js'
import {T,V,group,mesh,egg,rod,box,ring,tube,mat} from './shape.js'
import {batch,round,rand,cone,lighthouse,sailboat} from './scenery.js'
import {atmosphere} from './sky.js'
import {landmarks} from './landmarks.js'
import {wildlife} from './wildlife.js'
import {terrain} from './terrain.js'
export function coast(scene,sun,sky,rim){
 scene.fog=new T.FogExp2(0xc2edf7,.018)
 const ground=box(scene,0xeeb68d,0,-.71,0,220,1.42,5.12)
 ground.castShadow=false
 const ocean=box(scene,0x0dbdc9,0,-1.24,0,230,.2,230)
 ocean.castShadow=ocean.receiveShadow=false
 const surroundings=terrain(scene)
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
  const h=rand()*1.39+.69
  for(let j=-3;j<=3;j++){const k=(1-Math.abs(j)/3)*h*(rand()+.66)+.59;round(f,0xfffdf4,j*1.39,k*.64,rand(),1.31+.21*k,k,1.54)}
  round(f,0xfffdf4,0,.226,.6,3.837,.73,1.54)
 }
 batch(clouds)
 const water=group(scene)
 for(let i=0;i<490;i++){
  let x=rand()*52-26,z=(rand()*30+2.63)*(i%2?1:-1)
  box(water,[0x6ce7df,0x28ced3,0xfffcea,0x0caebe][i%4],x,-1.131,z,rand()*1.76+.07,.013,rand()*.157+.023)
 }
 batch(water)
 const skyTime=atmosphere(scene,sun,sky,rim)
 const features=landmarks(scene),animals=wildlife(scene),season=weather(scene)
 ground.material=ground.material.clone();ocean.material=ocean.material.clone()
 const hills=distant.children[0];hills.material=hills.material.clone()
 return (d,t,camera,s,light)=>{
  const night=skyTime(s,camera,light,t)
  ocean.material.color.set(s.region.water)
  ground.material.color.set(s.region.road)
  hills.material.color.set(s.region.hill).lerp(new T.Color(0xffffff),.35)
  clouds.rotation.y=t*.006+.026
  surroundings(s.route.region,d)
  water.visible=![2,3,5].includes(s.route.region)
  features(s,t,night)
  animals(s,t);season(s,t,night);return night
 }
}
