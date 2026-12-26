import {T,V,mesh,group,box,rod,egg,tube} from './shape.js'
import {batch,round,cone} from './scenery.js'
export const pilots=[
 ['海鹦','泡泡','每天把一条小鱼藏在左翼下面，当作紧急午餐。'],
 ['橘猫','蜜柑','在蓝屋顶上学会起飞，依然不会降落。'],
 ['蜜蜂','嗡嗡','认识原野上的每朵花，连它们几点起床也知道。'],
 ['耳廓狐','沙沙','耳朵太大，一不小心就会听见明天的风。'],
 ['松鼠','栗子','画了一张藏宝图，标出了整个山谷的松果。'],
 ['熊猫','团子','轻轻推开一朵云，就能找到它的午睡吊床。'],
 ['海豹','雪球','在冰面上滑得比飞得快，每次起飞都舍不得刹车。'],
 ['月兔','糯米','爱把星屑撒在船灯上，给晚归的人指路。']
]
// Courier flights come between bell challenges and never overlap them.
const flybys=[398,1118,1834,2537]
export function flightAt(s){
 const k=flybys.findIndex(x=>Math.abs(x-s.local)<86)
 return k<0?null:{k,offset:(s.local-flybys[k])/86}
}
const ink=0x16263d,white=0xfffcf0,pink=0xff8c85
const colors=[0x1f3954,0xff9323,0xffce1e,0xf1a34a,0xb45523,white,0xbad8e4,white]
function plane(p,c){
 const geometry=new T.BufferGeometry()
 const points=[]
 for(let d of [-1,1]){
  const tip=[1.22,0,0],edge=[-.95,.297,d*.993],inside=[-.57,.08,.11*d],keel=[-.68,-.392,0]
  points.push(...tip,...edge,...inside,...inside,...keel,...tip)
  rod(p,c,edge,tip,.015)
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geometry.computeVertexNormals()
 mesh(p,geometry,white)
}
export function model(parent,type){
 const g=group(parent),pilot=group(g),h=group(pilot,-.101,.704,0)
 const fur=colors[type]
 const trim=[0xff4e29,0x127c93,0x221e33,0x009886,0xffcc40,0xf43d4f,0x1c70ba,0xef5077][type]
 plane(pilot,trim)
 round(pilot,fur,-.13,.306,0,.318,.345,.29)
 round(pilot,white,.089,.278,0,.146,.251,.228)
 round(h,fur,0,0,0,.424,.41,.45)
 for(let s of [-1,1]){
  if(type===0){
   round(h,white,.272,0,.178*s,.161,.285,.24)
   round(h,0xff7621,.459,-.033,0,.187,.112,.169)
  }else if(type===2){
   rod(h,ink,[0,.298,.13*s],[-.084,.581,.265*s],.019)
   round(h,ink,-.084,.581,.265*s,.063,.069,.065)
   round(h,0xfcfaff,-.379,-.212,.26*s,.25,.094,.152,-.563)
  }else if(type===5){
   round(h,ink,-.102,.311,.337*s,.142,.155,.156)
   round(h,ink,.368,.036,.216*s,.078,.142,.126)
  }else if(type===7){
   round(h,white,-.104,.501,.198*s,.143,.378,.13,.197)
   round(h,pink,.018,.551,.198*s,.061,.248,.072,.198)
  }else if(type!==6){
   const a=type===3?.53:.334
   cone(h,fur,-.056,.252+a*.33,.283*s,.018,.186,a,10).rotation.x=.347*s
   round(h,pink,.032,.325+a*.298,.291*s,.055,a*.286,.077)
   round(h,white,.313,-.138,.096*s,.149,.116,.144)
  }
  const px=type===0||type===5?.432:.368
  round(h,ink,px,.041,.2*s,.046,.062,.049)
  round(h,white,px+.029,.064,.228*s,.015,.021,.016)
  round(h,pink,.316,-.049,.29*s,.031,.035,.061)
  round(pilot,fur,.158,.274,.245*s,.137,.113,.093)
  if(type===1||type===6)for(let j=-1;j<=1;j++)rod(h,ink,[.382,-.132,.205*s],[.38,-.14+.061*j,.47*s],.006)
 }
 if(type!==0&&type!==2)round(h,type===1?pink:ink,.451,-.081,0,.056,.043,.059)
 if(type===4)tube(pilot,fur,[[-.295,.23,0],[-.68,.419,0],[-.73,.844,0],[-.576,.768,0]],.119)
 if(type===2)for(let j=0;j<2;j++)round(pilot,ink,-.13,.181+j*.112,0,.327,.045,.301)
 round(pilot,trim,-.094,.388,0,.375,.073,.349)
 round(pilot,trim,-.48,.353,.056,.284,.057,.094,.147)
 batch(pilot)
 return g
}
export function visitors(scene){
 const cache=new Map(),head=V(0,0,0),body=V(0,0,0)
 return (s,t,camera)=>{
  for(const m of cache.values())m.visible=false
  const f=flightAt(s)
  if(!f)return false
  const i=s.route.region
  if(!cache.has(i))cache.set(i,model(scene,i))
  const m=cache.get(i);m.visible=true
  const mobile=camera.aspect<.82
  const z=mobile?-1.31:-2.42
  const x=mobile?-1.39:-4.516
  const arc=.171*Math.sin(t*1.616)
  const edge=9*Math.pow(f.offset,5)
  m.position.set(x+edge,mobile?Math.min(5.88,2.18+1.91/camera.aspect)+arc:3.079+arc+.382*Math.sin(t*.709+f.k),z)
  m.rotation.y=-.76+.169*Math.sin(t*.983)
  m.rotation.z=.109*Math.cos(t*1.616)
  m.rotation.x=.164*Math.sin(t*.685)
  m.scale.setScalar(mobile?.83:1.058)
  camera.updateMatrixWorld()
  m.updateMatrixWorld()
  head.set(-.101,.704,0).applyMatrix4(m.matrixWorld).project(camera)
  body.set(0,2.4,0).project(camera)
  return head.z<1&&head.z>-1&&Math.abs(head.x)<.91&&Math.abs(head.y)<.88&&
    (Math.abs(head.x-body.x)*camera.aspect>.43||Math.abs(head.y-body.y)>(mobile?.28:.54))
 }
}
