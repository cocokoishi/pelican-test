import {v,PI,TAU,sin,cos,colors as C,mixColor} from './workshop.js'
import {random} from '../air/noise.js'

const walls=[0xe3cda3,0xf0dcb1,0xe2c4a0,0xe1ae66,0xf2ceb2,0xd58e5a,0x9dad9b,0xefcc7c,0xb9614e,0xf1e4c8]
const tiles=[0xa85031,0xba6144,0x854632,0xd4774d,0x925141,0xc9724a]
const shutters=[0x306452,0x82432d,0x223d43,0x326861,0x406879,0x404f3f]
const chalk=0xe6d6b7,iron=0x263436
const pick=(list,r)=>list[Math.floor(r()*list.length)]
const face=(b,x,y,z,w,h,c,m=0,ao=.87)=>b.quad([x-w*.5,y,z],[x+w*.5,y,z],[x+w*.5,y+h,z],[x-w*.5,y+h,z],c,m,ao)

function terrace(b,y,w,c,r){
  b.box([0,y-.088,.486],w+.172,.154,1.079,chalk,22)
  for(const s of [-1,1]){
    const x=(w*.5-.152)*s
    b.rod([x,y-.681,.017],[x,y-.145,.856],.056,iron,1,4,false)
    b.rod([x,y,.996],[x,y+.896,.996],.046,iron,1,5,false)
    b.rod([x,y+.872,.021],[x,y+.872,.997],.034,iron,1,4,false)
  }
  b.box([0,y+.886,.995],w,.066,.093,c,3)
  for(let j=-5;j<=5;j++){
    const x=j*w*.083
    b.rod([x,y,.993],[x,y+.879,.993],.022,iron,1,4,false)
  }
  b.box([-.26*w,y+.791,1.071],.866,.266,.279,0xac5839,13)
  for(let j=0;j<6;j++){
    b.ellipsoid([-.26*w+(j-2.5)*.126,y+.96+r()*.161,1.142],.16,.145,.16,
      [0x4b7028,C.cypress,0xa02947,0xe25c4d][j%4],4,5,3,.64,.396,r)
  }
}
function canopy(b,y,w,c){
  const y0=y-.687
  b.quad([-w*.5,y0,1.662],[w*.5,y0,1.662],[w*.5,y,.04],[-w*.5,y,.04],c,28,.854)
  face(b,0,y0-.249,1.66,w,.26,c,28)
  for(const s of [-1,1]){
    b.rod([s*w*.47,y-1.64,.023],[s*w*.47,y0,1.623],.038,iron,1,5,false)
  }
}
function opening(b,detail,y,w,c,pane=24){
  if(detail){
    face(b,0,y-.082,.027,w+.192,1.581,chalk,11,.691)
    for(const s of [-1,1]){
      const x=s*w*.73
      face(b,x,y,.073,w*.412,1.423,c,25)
    }
    b.box([0,y-.037,.085],w+.287,.119,.263,chalk,22)
  }
  face(b,0,y,.056,w,1.39,C.navy,pane)
}

function facade(b,r,detail,w,floors,c,street){
  const cols=w>=4.497?3:2
  const deck=street&&r()>.42&&detail
  for(let j=0;j<floors;j++){
    const y=.16+j*2.371
    for(let k=0;k<cols;k++){
      const x=(k-(cols-1)*.5)*w/cols
      b.scope([x,y,0],0,1,()=>{
        if(street&&j===0&&k===0){
          if(detail){
            face(b,0,-.123,.03,1.206,2.226,chalk,22)
            face(b,0,-.093,.052,1.003,2.056,mixColor(c,iron,.386),3)
            face(b,0,1.59,.061,.861,.3,0x23393b,24)
            b.box([0,2.14,.132],1.424,.164,.298,chalk,22)
            b.sphere([.318,.892,.112],.058,C.gold,1,6)
          }else face(b,0,-.094,.076,1.049,2.114,c,3)
        }else opening(b,detail,.498,Math.min(.859,w/cols*.492),c)
      })
    }
    if(detail&&j>0&&j<floors-1)b.box([0,y-.116,.048],w+.036,.092,.126,chalk,22)
  }
  if(deck&&floors>1)terrace(b,2.59,w*.85,c,r)
  if(street&&detail&&r()>.552)canopy(b,2.219,w*.93,pick([0xac2b1c,0xc05c20,0x25746a,0x9d412f],r))
}

export function house(b,seed,detail,w,d,floors){
  const r=random(seed)
  const color=pick(walls,r),roof=pick(tiles,r),shutter=pick(shutters,r)
  const h=floors*2.371+.314
  const raised=w*(.207+.091*r())
  const half=w*.5,depth=d*.5
  const gable=r()>.177
  // Extended plinths sit below the irregular plateau.
  b.box([0,-.643,0],w+.042,1.52,d+.047,0x948470,22,.541)
  b.box([0,.491*h,0],w,h*1.02,d,color,11,.669)
  for(let side=0;side<4;side++){
    const front=side%2===0
    const a=side*PI*.5,z=front?depth:half,W=front?w:d
    b.scope([z*sin(a),0,z*cos(a)],a,1,()=>{
      if(gable&&front)b.quad([-half,h,0],[half,h,0],[0,h+raised,0],null,color,11,.99)
      if(detail||side===0||side===2)facade(b,random(seed*771+side),detail,W,floors,shutter,side===0)
      if(detail){
        b.box([W*.5-.084,h*.5,.027],.16,h,.099,mixColor(chalk,color,.511),11)
        b.rod([-.425*W,h-.071,.169],[-.425*W,.194,.169],.048,0x77684e,1,5,false)
        b.box([0,h-.124,.088],W+.186,.158,.214,mixColor(chalk,color,.37),11)
      }
    })
  }
  if(gable){
    const cap=h+raised
    for(const s of [-1,1]){
      const x=s*(half+.211),edge=s*(depth+.235)
      b.quad([x,h-.087,-edge],[0,cap,-edge],[0,cap,edge],[x,h-.087,edge],roof,13,.796,[w*.664,d])
      if(detail){
        b.rod([x,h-.087,-edge],[x,h-.087,edge],.088,0x786056,3,5,false)
        b.rod([x,h-.057,edge],[0,cap,edge],.108,roof,13,6,false)
      }
    }
    if(detail){
      b.rod([0,cap,-depth-.27],[0,cap,depth+.27],.126,mixColor(roof,0xb7825a,.41),13,8)
      const q=depth*(r()-.522)
      b.box([-.48*half,cap-.249,q],.581,1.897,.647,color,11)
      b.box([-.48*half,cap+.711,q],.77,.168,.853,chalk,22)
      b.drum(-.48*half,cap+.96,q,.169,.394,0x904130,13,8)
    }
  }else{
    b.box([0,h+.063,0],w+.354,.22,d+.339,chalk,22)
    if(detail)for(const s of [-1,1]){
      b.box([s*half,h+.442,0],.171,.72,d+.132,color,11)
      b.box([0,h+.442,s*depth],w,.72,.156,color,11)
    }
  }
}

function overlaps(a,b){
  const width=(q,u,v)=>.5*(q.w*Math.abs(u*q.u-v*q.v)+q.d*Math.abs(u*q.v+v*q.u))
  for(const f of [a,b]){
    for(const [u,v] of [[f.u,-f.v],[f.v,f.u]]){
      if(Math.abs(u*(b.x-a.x)+v*(b.z-a.z))>width(a,u,v)+width(b,u,v)+.128)return false
    }
  }
  return true
}
export function plan(seed,landmark){
  const r=random(3161*seed+126113),lots=[]
  const chapel=landmark==='church'
  for(let j=0;j<446;j++){
    const wharf=landmark==='coast',outer=!wharf&&j>=97
    const t=TAU*r()
    // The mill keeps its seaward approach clear for the sweeping blades.
    if(landmark==='mill'&&cos(t)>.894)continue
    if(!wharf&&sin(2*t+seed)>.973)continue
    const R=wharf?Math.sqrt(r())*11:outer?14.62+2.36*r():chapel?10.878+1.392*r():9.213+2.428*r()
    const pad=outer?.783:wharf?.826:1
    const w=(3.782+1.657*r())*pad,d=(3.742+1.347*r())*pad
    const yaw=t+(r()-.5)*.61
    const q={x:R*sin(t),z:R*cos(t),yaw,w,d,u:cos(yaw),v:sin(yaw)}
    if(lots.some(a=>overlaps(q,a)))continue
    q.floors=outer?1+Math.floor(r()*1.893):2+Math.floor(r()*2.519)
    q.seed=Math.trunc(r()*316132)
    q.y=wharf?-.211:outer?-.29:r()*.978
    lots.push(q)
    if(lots.length>=(wharf?24:25))break
  }
  return lots
}
export function plaza(b,seed,detail,landmark){
  if(landmark==='rock')return
  if(landmark!=='coast'){
    b.drum(0,.169,0,[15.937,15.2],.457,0xc4ae89,22,detail?53:28)
    b.drum(0,.585,0,[9.36,8.97],.672,0x897464,22,detail?46:24)
    b.drum(0,.946,0,9.077,.177,0xd0ac76,22,detail?46:24)
    b.drum(0,1.141,0,[8.838,8.64],.248,0xb5ada1,22,detail?46:24)
    if(detail)for(let j=0;j<6;j++)b.scope([0,0,0],j*PI/3+.15,1,()=>{
      for(let i=0;i<5;i++)b.box([0,.478+i*.154,9.912-i*.291],1.762,.173,.396,0xbfb3a1,22)
    })
  }
  for(const lot of plan(seed,landmark)){
    b.scope([lot.x,lot.y,lot.z],lot.yaw,1,()=>house(b,lot.seed,detail,lot.w,lot.d,lot.floors))
  }
}
