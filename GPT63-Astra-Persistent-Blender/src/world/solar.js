import {Matrix4} from 'three'
import {PI,TAU,sin,cos,v,X,Y,Z,colors as C,mount,mixColor} from './workshop.js'
import {random} from '../air/noise.js'
import {pennant} from './port.js'

const core=v(62,135,-982)
const R=new Matrix4(),M=new Matrix4()
const lapis=0x12385a,green=0x155157,bronze=0xac6325,brass=0xffbd59,black=0x182a3d
const light=0xffdf84
const spoke=(angle,r,z=0)=>v(r*cos(angle),r*sin(angle),z)
function sector(b,r1,r2,z,t1,t2,c,m=1,n=4){
  for(let i=0;i<n;i++){
    const a=t1+(t2-t1)*i/n,h=t1+(t2-t1)*(i+1)/n
    b.quad(spoke(a,r1,z),spoke(a,r2,z),spoke(h,r2,z),spoke(h,r1,z),c,m)
  }
}
function radial(b,r,h,depth,c,n=96,mat=1){
  b.ring([0,0,depth],Z,r,h,c,mat,n,7)
}

function astrolabe(b){
  // The dial has a different bearing from the vertical bicycle loop.
  for(const [r,w,c] of [[67.59,.722,bronze],[69,.717,brass],[74.5,.644,C.paleGold],
    [76.1,.934,green],[78.3,.814,brass],[88,.57,brass]]){
    radial(b,r,w,0,c,144)
  }
  sector(b,69,74.65,-.18,0,TAU,lapis,1,168)
  for(let j=0;j<120;j++){
    const full=j%10===0,half=j%5===0
    const a=j*TAU/120
    b.scope([0,0,0],new Matrix4().makeRotationZ(a),1,()=>{
      if(full){
        b.rod([67,0,0],[86,0,0],[1.166,.479],green,1,8)
        b.ring([84,0,0],Z,3.59,.441,brass,10,20,6)
        b.sphere([84,0,0],1.453,light,7,11)
        b.quad([88.32,-2.27,0],[97.41,0,0],[88.32,2.27,0],[85.8,0,0],brass,10)
        // Triangular pointers project into the empty swept volume.
        b.quad([67,2.11,0],[58.72,0,0],[67,-2.11,0],[69,0,0],brass,10)
        b.rod([68,0,-3.1],[68,0,3.1],1.73,black,1,12)
        b.sphere([68,0,3.12],1.39,light,7,8)
        b.sphere([68,0,-3.12],1.39,light,7,8)
      } else {
        b.box([half?72:73.067,0,0],half?4.23:2.37,half?.82:.53,.82,half?C.paleGold:brass,10)
        if(j%2===0)b.rod([76,0,0],[81.88,0,0],[.733,.23],bronze,1,6)
      }
    })
  }
}
function gear(b){
  // Counter-rotating escapement wheel.
  radial(b,9.21,.665,0,bronze,64)
  radial(b,8.24,.258,.0,C.gold,52)
  radial(b,3.189,.719,0,lapis,32)
  for(let j=0;j<36;j++)b.scope([0,0,0],new Matrix4().makeRotationZ(j*TAU/36),1,()=>{
    b.box([9.96,0,0],1.463,.94,1.381,brass,10)
    if(j%6===0){
      b.box([5.75,0,0],6.27,1.022,.816,bronze,1)
      b.sphere([5.51,0,.4],.47,light,7,7)
    }
  })
}
function dial(b){
  b.sphere([0,0,0],14.2,C.saffron,18,46)
  for(let i=0;i<64;i++)b.scope([0,0,0],new Matrix4().makeRotationZ(i*TAU/64),1,()=>{
    const radius=i%8===0?24.23:i%2===0?19.7:18.15
    b.quad([15.4,-.57,0],[radius,0,0],[15.4,.57,0],null,i%2===0?C.cream:C.gold,7)
  })
  radial(b,15.35,.319,0,light,48,7)
  radial(b,20.485,.127,0,C.paleGold,80,7)
  radial(b,23.459,.421,0,C.gold,80,10)
  for(let i=0;i<8;i++){
    b.rod(spoke(TAU*i/8,22.4),spoke(TAU*i/8,24.1),.28,C.cream,7,5)
    b.sphere(spoke(TAU*i/8,23.46),.811,C.amber,7)
  }
}

function epicycle(b,kind){
  const r=[28.36,33.18,40.47][kind]
  radial(b,r,.289,.0,brass,112,10)
  radial(b,r-.477,.087,.116,light,112,7)
  const color=[C.red,C.patina,C.cobalt][kind]
  b.sphere([r,0,0],3.61,color,1,23)
  b.sphere([-r,0,0],1.471,light,7,13)
  b.ring([r,0,0],v(0,1,-.47),4.478,.25,C.paleGold,10)
  b.ring([r,0,0],v(0,1,-.47),5.178,.073,C.paleGold,7)
  for(let i=1;i<24;i++){
    if(i===12)continue
    b.sphere(spoke(i*TAU/24,r),.411,C.gold,10,5)
  }
}

function gate(b,full){
  const n=full?48:32
  const azure=0x227785
  radial(b,9.7,.175,.0,brass,n,10)
  radial(b,9.37,.061,.0,0xffed9f,n,7)
  radial(b,10.024,.175,0,green,n)
  if(full){
    radial(b,10.58,.156,.18,brass,n,10)
    radial(b,10.58,.156,-.18,brass,n,10)
    for(let j=0;j<12;j++){
      const a=(j+.5)*TAU/12
      sector(b,9.87,10.52,0,a-.218,a+.218,j%2?azure:lapis,1,3)
    }
  }
  const count=full?24:8
  for(let j=0;j<count;j++){
    const a=j*TAU/count
    b.scope([0,0,0],new Matrix4().makeRotationZ(a),1,()=>{
      b.rod([9.239,0,0],[10.853,0,0],[.127,.18],bronze,1,6)
      b.sphere([9.269,0,0],.164,C.paleGold,7,7)
      if(full&&j%3===0){
        b.quad([9.65,-.45,0],[9.65,.45,0],[8.094,0,0],null,C.paleGold,7)
        b.ring([11.815,0,0],Z,1.276,.141,brass,10,18,5)
        b.sphere([11.815,0,0],.57,C.vermilion,1,8)
      }
    })
  }
  if(full){
    for(const s of [-1,1]){
      b.rod([9.51*s,0,0],[10.32*s,0,0],.44,black,1,10)
      b.rod([.35*s,-2.719,0],[4.19*s,-8.89,0],[.137,.21],green,1,7)
      b.rod([.35*s,-2.719,0],[1.49*s,-9.42,0],.058,brass,10,5)
      b.rod([.35*s,-2.719,0],[.35*s,-2.293,0],.137,C.gold,10,6)
    }
  }
}

function observatory(b){
  const D=(y,r,h,c,m=1)=>b.drum(0,y,0,r,h,c,m,18)
  D(11,[12,8],32,green)
  D(.91,16.641,3.631,C.slate,8)
  D(3.667,14.151,2.854,C.plaster,8)
  D(7,12.76,4.389,bronze)
  D(10.172,12.144,2.409,C.ivory,11)
  D(19.69,11.013,.735,brass,1)
  D(37,[8.6,6.9],22,C.plaster,11)
  D(50,[9.3,12.4],7,black)
  D(54,12.8,2.4,brass,10)
  D(60,9.151,12,lapis)
  D(66,11.3,1.6,C.gold,10)
  b.ellipsoid([0,66,0],10.48,9.941,10.48,0x147379,1,24,14)
  D(76,2.383,1.2,C.gold,10)
  D(78,1.786,3.61,light,7)
  D(82,[2.896,.057],5.1,C.red)
  D(86,.208,5.92,C.gold)
  pennant(b,[0,87.46,0],5.88,C.vermilion,.17)
  for(let j=0;j<12;j++)b.scope([0,0,0],TAU*j/12,1,()=>{
    b.box([0,60,9.134],2.31,8.16,.331,C.brass,10)
    b.box([0,60,9.351],1.82,7.36,.217,C.paleGold,7)
    b.box([0,60,9.533],.116,7.41,.106,black,1)
    for(const h of [58.5,61.5])b.box([0,h,9.551],1.839,.116,.113,black,1)
    b.rod([0,9.34,12.68],[0,27.386,8.59],[.681,.294],C.timber,1,8)
    b.box([0,36.9,7.8],1.89,15.3,.92,lapis,1)
    b.rod([0,25,9.03],[0,55,11.228],[.85,.328],bronze,10,8)
    b.rod([0,55,10.036],[0,65.56,10.036],.256,C.cream,1,6)
    b.path(Array.from({length:6},(_,i)=>v(10.592*cos(i*PI/10),66+10.103*sin(i*PI/10),0)),.228,brass,10,5)
  })
  b.ring([0,60,0],Y,12.583,.225,C.gold,10,29,6)
  b.ring([0,46.3,0],Y,9.678,.174,light,7,26,6)
}
function trackCage(b,rail,a,b0){
  const N=Math.ceil((b0-a)/2.13)
  let prev
  for(let i=0;i<=N;i++){
    const s=a+(b0-a)*i/N
    const f=rail.at(s),p=f.p
    const segment=[]
    for(const side of [-1,1]){
      for(const pair of [[2.03,-1.13],[4.12,-2.477]]){
        const point=p.clone().addScaledVector(f.z,side*pair[0]).addScaledVector(f.y,pair[1])
        const n=segment.length
        if(prev)b.rod(prev[n],point,n%2?.137:.072,n%2?green:C.gold,1,7,false)
        segment.push(point)
        if(i%3===0)b.rod(p.clone().addScaledVector(f.y,-.42),point,.063,bronze,1,5,false)
        if(i%3===0&&n%2)b.sphere(point,.224,C.paleGold,7)
      }
    }
    prev=segment
  }
}

export function solar(work,rail){
  const center=mount(core,PI*.5)
  work.place('solar dial',dial,center,836,0,(m,t)=>m.multiply(R.makeRotationZ(t*.067)))
  work.place('brass astrolabe',astrolabe,center,1100,0,(m,t)=>m.multiply(R.makeRotationZ(-t*.032)))
  for(let j=0;j<3;j++){
    work.place('satellite '+j,b=>epicycle(b,j),center,875,0,(m,t)=>
      m.multiply(R.makeRotationY(t*.108+j*1.97)).multiply(M.makeRotationX(.28+j*.674))
        .multiply(R.makeRotationZ(t*(.19-.29*(j%2))+j*.71)))
  }
  for(let j=0;j<12;j++){
    const a=(j+.5)*TAU/12
    const pos=spoke(a,101.4)
    const at=center.clone().multiply(mount(pos))
    work.place('escapement',gear,at,698,0,(m,t)=>m.multiply(R.makeRotationZ(t*(j%2?-.36:.36))))
  }
  const base=rail.marks[16],finish=rail.marks[20]
  for(let j=-2;j<=26;j++){
    const s=base+(finish-base)*j/24
    const f=rail.at(s)
    const matrix=new Matrix4().makeBasis(f.z,f.y,f.x.clone().negate()).setPosition(f.p.clone().addScaledVector(f.y,2.131))
    const full=j%4===0
    work.place('tuning gates '+full,b=>gate(b,full),matrix,587)
  }
  for(let i=0;i<5;i++){
    work.place('cage'+i,b=>trackCage(b,rail,base-27+i*76.43,base-27+(i+1)*76.43),
      new Matrix4(),553)
  }
  work.place('mounts',b=>{
    for(let j=0;j<12;j++){
      const a=(j+.5)*TAU/12
      const hub=spoke(a,101.4,-1.76)
      b.rod(spoke(a,87.51,-1.76),hub,.809,black,1,8)
      b.rod(hub,spoke(a,101.4,1.29),1.91,C.gold,10,12)
    }
  },center,764)
  const towers=[
    [66,-890,1.87],[66,-1074,1.87],[119,-922,1.442],[117,-1047,1.442],
    [8,-918,1.38],[4,-1054,1.432],[182,-1084,2.16],[-96,-879,2.173],
    [-24,-1143,1.783],[-97,-1196,2.172],[278,-1162,.837],[306,-1056,1.608],
    [-264,-1021,2.821],[-138,-1296,3.056]
  ]
  for(const [x,z,k] of towers)work.place('brass tower',observatory,mount([x,0,z],x,k),960)
}
