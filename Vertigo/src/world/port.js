import {Matrix4} from 'three'
import {PI,TAU,sin,cos,abs,v,X,Y,Z,colors as C,mixColor,mount} from './workshop.js'
import {random} from '../air/noise.js'

const redRoof=[C.vermilion,C.red,C.bronze,C.raspberry,C.amber,0xb73e28,0xed6730]
const walls=[C.cream,C.plaster,0xf8ac60,C.ivory,C.ivory,0xff913e,0xffdca1]
const pick=(list,r)=>list[Math.floor(list.length*r())]

function cypress(b,r,x,y,z,h,detail){
  const R=h*(.086+r()*.04)
  const c=pick([0x128358,C.cypress,0x205e44,0x327736,0x026953,C.peacock],r)
  if(detail)b.rod([x,y-.11,z],[x,y+h*.61,z],.066,C.timber,0,5,false)
  b.rod([x,y+h*.069,z],[x,y+h*.31,z],[R*.35,R],c,4,detail?7:4,false)
  b.rod([x,y+h*.31,z],[x+.17,y+h,z],[R,.015],mixColor(c,0xcae633,.185),4,detail?7:4,false,.84)
}
function stonePine(b,r,x,y,z,h){
  const width=(.29+.14*r())*h
  b.rod([x,y-.25,z],[x+.11,y+h,z],[.057*h,.025*h],C.timber,3,6)
  for(let j=0;j<4;j++){
    const k=j*2.094
    const w=j===3?0:width*.6
    const p=v(x+w*cos(k),y+h*(j===3?1.06:.94),z+w*sin(k))
    if(j<3)b.rod([x,y+h*.6,z],p,.024*h,C.timber,3,5,false)
    b.ellipsoid(p,width*.85,.239*h,width*.79,
      mixColor(0x39782f,0xc0cb27,j*.161+r()*.21),4,7,4,.537,.22,r)
  }
}

function rock(b,seed,detail){
  const r=random(187*seed+616)
  const phase=r()*TAU
  const n=detail?52:23
  function contour(t){
    return 19.8+1.66*sin(3*t+phase)+.77*cos(8*t)+1.133*sin(6*t-phase)+.54*sin(14*t)
  }
  const profile=[
    [.01,.158,0xa6c034],[.67,.106,0x829d2f],[.91,.035,0x9db332],[1,-.79,0x748d30],
    [1.025,-2.28,0x656849],[.99,-4.2,0x76514a],[1.023,-8.1,0xa36e51],[.875,-11.1,0x61505a],
    [.81,-16,0x694853],[.69,-18.1,0x9e6b54],[.68,-24,0x654659],[.48,-28,0x705969],
    [.29,-34.1,0x493d55],[.25,-39.8,0x3f3b52],[.04,-43.7,0x343a54],[0,-44,0x1f314b]]
  function ringPoint(i,t,j){
    const [radius,height]=profile[i]
    const edge=contour(t)*radius
    const drift=height*.063
    const off=i<2?.0:Math.min(1,(i-1)*.33)
    const l=edge+(2.03*r()-1)*off
    return v(l*cos(t)+drift,height+(3.4*r()-1.65+.75*sin(9*t))*off,l*sin(t))
  }
  let prev
  for(let i=0;i<profile.length;i++){
    const ring=Array.from({length:n},(_,j)=>ringPoint(i,j*TAU/n,j))
    if(i>0){
      const c=profile[i][2]
      for(let j=0;j<n;j++){
        const k=(j+1)%n,a=prev[j],d=prev[k],f=ring[k],g=ring[j]
        const color=mixColor(c,i<4?0xcee139:0x3c415d,r()*.33)
        const m=i<4?14:8
        b.quad(a,d,f,null,color,m,.92)
        b.quad(a,f,g,null,mixColor(color,i<4?0xcadb50:0x9b7159,.215*r()),m,.84)
      }
    }
    prev=ring
  }
  if(detail){
    // Separate basalt flutes and dangling gardens catch light on the cliff face.
    for(let j=0;j<48;j++){
      const t=j*TAU/48+.09*r(),R=contour(t)
      const h=.42+r()**2*11,k=1.5+r()*2.56
      const x=R*cos(t),z=R*sin(t)
      const end=v(x*.728,-h-k*(3+r()*1.938),z*.728)
      const p=v(x,-h-k*.34,z)
      const c=pick([0x8b594a,0x644659,0x776159,0x9e624d,0x6e5154],r)
      b.rod(end,p,[.113+k*.27,k*.73],c,8,5,true,.62)
      if(h<3.59)b.ellipsoid(p,k*.85,k*.416,k*.931,
        mixColor(C.cypress,C.leaf,r()),4,7,4,.55,.34,r)
      if(r()>.41)for(let g=0;g<3;g++){
        const start=v(x+1.3*cos(t+g*.38),-h,z+1.3*sin(t+g*.38))
        b.rod(start.clone().add(v(-.5,-(.55+r()*8.),.31)),start,
        [.026,.185+r()*.41],mixColor(0x1a5646,C.leaf,r()),4,4,false)
      }
    }
    for(let j=0;j<13;j++){
      const a=TAU*r(),q=r()*8+8
      const p=v(cos(a)*q,-23-r()*20,sin(a)*q)
      b.ellipsoid(p,.34+r(),.65+r()*2,.41+r(),0x625068,8,6,3,.65,.51,r)
    }
  }
}

function cottage(b,r,detail,w,d,h,wall,roof){
  const hRoof=.27*w+.39
  b.box([0,h*.491,0],w,h*1.02,d,wall,11,.67)
  const cap=h+hRoof,e=.22
  for(const s of [-1,1]){
    const z=s*d*.5
    b.quad([-.5*w,h,z],[.5*w,h,z],[0,cap,z],null,wall,11)
    const x=s*(w*.5+e)
    const z0=s*(d*.5+e)
    b.quad([x,h-.063,-z0],[0,cap,-z0],[0,cap,z0],[x,h-.063,z0],roof,13,.74,[w,d])
    if(!detail)continue
    b.rod([x,h-.067,-z0],[x,h-.067,z0],.094,C.timber,3,5,false)
    // Shutters, muntins and sills on both street fronts.
    const rows=Math.max(1,Math.floor((h+.66)/2.4))
    for(let j=0;j<rows;j++){
      const y=h-1.15-j*2.22
      for(let k=-1;k<=1;k++){
        const x=k*w*.307
        if(j===rows-1 && k===0){
          b.box([0,.806,z],1.04,1.84,.13,C.timber,3)
          b.box([0,1.78,z],1.371,.162,.43,roof,3)
          continue
        }
        b.box([x,y,z],.609,1.136,.133,C.navy,2)
        b.box([x,y-.597,z],.819,.148,.404,C.plaster,11)
        if(w>4.1)b.box([x-.452,y,z],.238,1.171,.131,C.peacock,1)
      }
      for(let k=0;k<2;k++)b.box([s*.5*w,y,(k-.5)*d*.5],.105,1.05,.717,C.navy,2)
    }
    b.box([s*w*.479,h*.5,z],.18,h,.21,mixColor(C.ivory,C.timber,.23),11)
  }
  if(detail){
    b.rod([0,cap,-d*.5-e],[0,cap,d*.5+e],.118,C.bronze,3,6)
    b.box([-.25*w,cap-.22,.19*d],.538,1.947,.61,C.ivory,11)
    b.box([-.25*w,cap+.756,.19*d],.76,.34,.79,C.vermilion,13)
  }
}

export function pennant(b,p,length,c,yaw=0){
  b.scope(p,yaw,1,()=>{
    const knots=8
    const base=b.points.length/3
    for(let j=0;j<=knots;j++){
      const t=j/knots,z=.144*sin(7*t)
      const w=.27*(1-t)*length+.013
      b.vert(v(length*t,w,z),Z,c,5,t,1)
      b.vert(v(length*t,-w,z),Z,c,5,t,0,.87)
    }
    for(let j=0;j<knots;j++)b.link(base+2*j,base+2*j+2,2,true)
  })
}

function railing(b,r,y,h,detail,c=C.coal){
  const n=detail?22:10
  b.ring(v(0,y+h,0),Y,r,.078,c,1,n,4)
  if(detail)b.ring(v(0,y+.42*h,0),Y,r,.042,c,1,n,4)
  for(let j=0;j<n;j++){
    const a=j*TAU/n
    b.rod([r*cos(a),y,r*sin(a)],[r*cos(a),y+h,r*sin(a)],.058,c,1,4,false)
  }
}
export function lighthouse(b,detail){
  const n=detail?28:13
  const D=(y,r,h,c,m=11)=>b.drum(0,y,0,r,h,c,m,n)
  D(.06,5.46,1.38,C.plaster)
  D(.91,4.895,.46,C.red)
  const radius=h=>4.53-h*.085
  for(let i=0;i<6;i++){
    const y=i*3.71+1.07
    D(y+1.855,[radius(y),radius(y+3.71)],3.71,i%2===1?C.vermilion:C.cream,11)
    if(detail){
      D(y+.09,radius(y)+.085,.156,i%2===1?C.cranberry:0xecc890,11)
      for(let j=0;j<4;j++)b.scope([0,y+1.94,0],PI*j*.5,1,()=>{
        const z=radius(y+1.94)
        b.box([0,0,z],1.,1.74,.273,C.ivory,11)
        b.box([0,0,z+.165],.703,1.44,.137,C.navy,2)
        b.box([0,-.917,z+.122],1.25,.142,.462,C.bronze)
      })
    }
  }
  D(23.24,[2.56,3.83],.99,C.ivory)
  D(23.95,4.01,.53,C.navy,1)
  D(24.246,4.1,.157,C.gold,1)
  railing(b,3.97,24.29,1.16,detail)
  D(24.72,2.684,1.272,C.patina,1)
  D(26.94,2.542,3.145,C.paleGold,7)
  for(let j=0;j<12;j++){
    const a=j*TAU/12
    b.drum(2.59*cos(a),26.8,2.59*sin(a),.143,3.71,C.navy,1,5)
  }
  D(28.51,3.03,.529,C.navy,1)
  D(28.89,3.23,.227,C.gold,1)
  D(29.82,[3.31,1.273],1.733,C.red,1)
  D(31.27,[1.33,.152],1.42,C.vermilion,1)
  D(33.117,.092,4.34,C.coal,1)
  b.sphere([0,32.15,0],.393,C.gold,10)
  b.sphere([0,35.32,0],.166,C.paleGold,10)
  pennant(b,[0,34.41,0],3.273,C.vermilion,-.279)
  if(detail)for(let i=0;i<16;i++){
    const a=TAU*i/16
    b.rod([3.24*cos(a),28.982,3.24*sin(a)],[1.27*cos(a),30.72,1.27*sin(a)],.0379,C.brass,10,4,false)
    b.rod([2.54*cos(a),22.26,2.54*sin(a)],[3.7*cos(a),23.94,3.7*sin(a)],.102,C.navy,1,5,false)
  }
}
function basilica(b,detail){
  const n=detail?24:12
  const D=(y,r,h,c,m=11)=>b.drum(0,y,0,r,h,c,m,n)
  D(1.81,7.401,4.35,C.ivory)
  D(4.234,7.77,.521,C.plaster)
  D(4.836,[8.06,6.272],.751,C.peacock,1)
  D(7.5,5.918,5.21,0xd77437)
  for(let j=0;j<12;j++)b.scope([0,0,0],TAU*j/12,1,()=>{
    b.box([0,7.514,5.9],1.426,3.72,.179,C.navy,2)
    b.rod([1.51,4.856,5.868],[1.51,9.99,5.868],.263,C.cream,11,6)
    if(detail){
      b.box([0,5.572,6.053],1.59,.272,.55,C.ivory,11)
      b.box([0,7.5,6.061],.12,3.68,.092,C.brass,1)
    }
  })
  D(10.263,6.69,.651,C.ivory)
  D(11.213,6.16,1.31,C.bronze,1)
  D(11.967,6.437,.34,C.gold,10)
  b.ellipsoid([0,11.918,0],5.96,6.92,5.96,C.patina,1,n,14)
  if(detail)for(let j=0;j<12;j++)b.scope([0,0,0],TAU*j/12,1,()=>{
    b.path(Array.from({length:8},(_,i)=>v(6.02*cos(i*PI/14),11.985+6.964*sin(i*PI/14),0)),.085,C.gold,10,5)
  })
  D(19.014,1.57,1.152,C.ivory)
  D(20.521,1.26,2.25,C.paleGold,7)
  D(22.426,[1.778,.117],2.062,C.peacock,1)
  D(24.023,.113,2.25,C.gold,10)
  b.sphere([0,25.126,0],.442,C.gold,10)
}
function millBase(b,detail){
  b.drum(0,5.82,0,[4.68,2.682],12.02,C.cream,11,17)
  b.drum(0,.668,0,[4.839,4.527],1.46,C.red,11,17)
  b.drum(0,11.947,0,3.33,.82,C.timber,3,17)
  b.drum(0,14.28,0,[3.96,.031],3.93,C.vermilion,13,17)
  if(detail){
    b.drum(0,5.76,0,5.093,.56,C.timber,3,17)
    railing(b,4.91,5.97,.909,true,C.timber)
    for(let j=0;j<6;j++)b.scope([0,0,0],TAU*j/6,1,()=>{
      b.box([0,8.122,3.31],1.16,2.674,.167,C.peacock,2)
      b.box([0,7.14,3.4],1.59,.172,.48,C.brass,10)
      b.rod([0,3.,4.02],[0,5.62,4.98],.136,C.timber,3,5,false)
    })
  }
}
function blades(b){
  b.rod([0,0,-2.571],[0,0,.681],.533,C.timber,3,12)
  b.sphere([0,0,.723],.663,C.gold,10)
  for(let j=0;j<4;j++)b.scope([0,0,0],new Matrix4().makeRotationZ(PI*.5*j),1,()=>{
    b.rod([0,.16,.21],[0,9.49,.21],[.189,.082],C.timber,3,7)
    b.rod([1.712,1.9,-.08],[1.712,9.565,-.08],.083,C.timber,3,5)
    for(let k=0;k<9;k++) {
      const y=2.+k*.93
      b.rod([-.178,y,.243],[1.99,y,-.124],.078,C.bronze,3,5,false)
      if(k>0)b.quad([0,y-.93,.21],[1.712,y-.93,-.08],[1.712,y,-.08],[0,y,.21],k===7?C.vermilion:C.cream,12)
    }
  })
}
const spinM=new Matrix4()
export function settlement(b,seed,detail,landmark){
  const r=random(81772+seed*131)
  rock(b,seed,detail)
  const key=landmark==='lamp'?lighthouse:landmark==='church'?basilica:landmark==='mill'?millBase:null
  if(key){
    b.drum(0,.477,0,8.91,1.091,0x966347,8,21)
    b.drum(0,1.076,0,9.28,.421,0xe3bb78,11,21)
    b.scope([0,1.27,0],.18,1,()=>key(b,detail))
  }
  if(landmark!=='rock'){
    const n=landmark==='church'?18:15
    for(let i=0;i<n;i++){
      const a=TAU*i/n+.083*r()
      if(sin(a)>.919&&landmark==='mill')continue
      const R=11.31+2.75*r()
      const w=3.24+1.33*r(),d=3.56+1.05*r(),h=3.037+r()**1.54*5.43
      const wall=pick(walls,r),roof=pick(redRoof,r)
      b.scope([R*sin(a),-.23,R*cos(a)],a+.26*(r()-.5),1,()=>cottage(b,r,detail,w,d,h,wall,roof))
    }
  }
  if(detail){
    for(let i=0;i<26;i++){
      const a=r()*TAU,R=15.871+1.45*r()
      const x=R*cos(a),z=R*sin(a)
      const h=2.06+4.902*r()
      if(r()>.76)stonePine(b,r,x,.04,z,h*.812)
      else cypress(b,r,x,.076,z,h,detail)
    }
  }else for(let j=0;j<12;j++){
    const a=TAU*j/12
    cypress(b,r,16.6*cos(a),0,16.6*sin(a),5.36*r()+1.8,detail)
  }
}
// x, plateau y, z, scale, centrepiece, rotation about gravity
export const ports=[
  [-114,275,-92,1.0,'lamp',.51],
  [-8,247,-122,.67,'mill',.62],
  [-54,251,-77,.43,'rock',-.52],
  [41,270,-124,.91,'church',.39],
  [119,277,-85,.72,'mill',.26],
  [154,297,-86,.32,'rock',.13],
  [211,258,-82,.72,'church',-.42],
  [266,241,-21,.68,'lamp',-.81],
  [186,177,-59,.85,'mill',.54],
  [279,161,-35,.67,'church',-.82],
  [316,114,-148,.76,'rock',1.41],
  [-277,239,-66,1.47,'church',.59],
  [-273,267,-205,.81,'mill',.52],
  [-38,197,-302,1.87,'church',.71],
  [34,279,-402,1.25,'mill',.7],
  [314,177,-357,1.78,'lamp',-.71],
  [-357,245,-254,2.65,'church',.52],
  [-181,287,97,.86,'mill',.523],
  [-77,239,88,1.57,'church',1.36]
]
export function port(work,places=ports){
  for(const [x,y,z,s,kind,yaw] of places){
    const seed=['rock','church','mill','lamp'].indexOf(kind)
    const anchor=mount([x,y,z],yaw,s)
    const near=262*s+79
    for(const detail of [false,true]){
      work.place('port'+kind+detail,b=>settlement(b,seed,detail,kind),anchor,
        detail?near:1280,detail?0:near)
    }
    if(kind==='mill'){
      const bladesAt=anchor.clone().multiply(mount([0,1.27,0],.18))
          .multiply(mount([0,12.21,5.673]))
      work.place('sails',blades,bladesAt,716,0,(m,t)=>m.multiply(spinM.makeRotationZ(.61+t*.433+z)))
    }
  }
}
