import {Matrix4} from 'three'
import {X,Y,Z,v,sin,cos,PI,TAU,colors as C} from './workshop.js'
import {beacons} from './beacons.js'

const enamel=0x0d4353,patina=0x258989,midnight=0x0d1c36
const brass=0xdf973d,ivory=0xffedd1,amber=0xffba48,ice=0x68dfea
const stations=[[3737,3753,3769,3785],[3876,3892,3908,3924]]
const top=20.386,width=16.05

// The civil engineers built to gravity. The railway alone rolls inside
// these ribs, giving the viewer a fixed vertical during the inversion.
export function pierFrame(rail,s){
  const f=rail.at(s)
  const axis=f.x.clone().setY(0).normalize()
  const right=v().crossVectors(axis,Y)
  return new Matrix4().makeBasis(axis,Y,right).setPosition(f.p)
}
function archPoint(t,amount=0,x=0){
  return v(x,(top+amount)*sin(t),(.95*amount+width)*cos(t))
}
function ribbon(b,points,w,c,m=1,sides=7){
  let last,rim=X.clone()
  for(let i=0;i<points.length;i++){
    const a=points[Math.max(i-1,0)],p=points[i],h=points[Math.min(points.length-1,i+1)]
    const d=h.clone().sub(a).normalize()
    if(Math.abs(d.dot(rim))>.99)rim=Z.clone()
    rim.projectOnPlane(d).normalize()
    const cross=v().crossVectors(d,rim)
    const base=b.points.length/3
    for(let j=0;j<sides;j++){
      const t=TAU*j/sides
      const n=rim.clone().multiplyScalar(cos(t)).addScaledVector(cross,sin(t))
      const radius=typeof w==='function'?w(i/(points.length-1)):w
      b.vert(p.clone().addScaledVector(n,radius),n,c,m,i*.537,j/sides)
    }
    if(i)b.link(last,base,sides)
    last=base
  }
}
function railBow(b,r,x,w,c,m=1,a=0,z=PI,n=48){
  const pts=Array.from({length:n+1},(_,j)=>archPoint(a+(z-a)*j/n,r,x))
  ribbon(b,pts,w,c,m)
}
function rosette(b,r){
  b.ring([0,0,0],X,r,.081*r,brass,10,32,7)
  b.ring([0,0,0],X,.837*r,.026*r,ivory,7,30,5)
  for(let k=0;k<10;k++){
    const spoke=(q,a)=>v(0,cos(a)*q*r,sin(a)*q*r)
    const t=TAU*k/10
    const a=spoke(.762,t),d=spoke(.417,t-.238),e=spoke(.417,t+.238)
    b.quad([0,0,0],d,a,e,k%2?patina:amber,10)
    b.rod(d,a,.019*r,brass,10,5)
    b.rod(e,a,.019*r,brass,10,5)
    b.rod(spoke(.762,t),spoke(1,t),.031*r,brass,10,5)
  }
  b.sphere([0,0,0],.296*r,amber,7,12)
  b.ring([0,0,0],X,.339*r,.043*r,enamel,1,17)
}
function pillar(b){
  const D=(y,r,h,c,m=10)=>b.drum(0,y,0,r,h,c,m,12)
  D(-91.8,[3.929,1.637],167.6,midnight,1)
  D(-48.29,[3.319,2.842],2.146,patina,1)
  D(-47.21,3.197,.344,brass)
  D(-9.043,[2.271,1.931],2.421,patina,1)
  D(-7.692,2.283,.325,brass)
  D(-6.285,[1.851,1.349],2.587,enamel,1)
  D(-4.916,1.52,.257,brass)
  D(-.718,1.127,8.21,ivory,11)
  D(3.197,1.436,.337,brass)
  D(4.453,[1.727,1.032],2.247,patina,1)
  D(5.613,1.337,.247,brass)
  D(6.37,.976,1.27,midnight,1)
  D(7.122,1.297,.443,brass)
  D(8.158,.839,1.727,amber,7)
  D(9.014,1.297,.263,brass)
  D(9.884,[1.436,.109],1.711,enamel,1)
  D(10.911,.121,1.514,brass)
  b.sphere([0,11.735,0],.214,amber,7,10)
  for(let i=0;i<8;i++)b.scope([0,0,0],i*TAU/8,1,()=>{
    b.rod([0,-47.12,2.243],[0,-8.2,1.734],[.247,.129],enamel,1,7,false)
    b.rod([0,-7.742,2.099],[0,-4.952,1.547],.093,brass,10,6)
    b.box([0,-.847,1.112],.326,7.72,.217,midnight,1)
    b.rod([0,-4.71,1.277],[0,3.191,1.277],.073,brass,10,6)
    b.rod([0,7.06,.931],[0,9.002,.931],.081,enamel,1,6)
    b.rod([0,9.17,1.329],[0,10.73,.154],.052,brass,10,5)
  })
  for(const h of [-22,-13,-8.38,4.42,5.98]){
    b.ring([0,h,0],Y,h<0?1.844-.014*h:1.338,.066,brass,10,24)
  }
}
function mainGate(b){
  for(const s of [-1,1]){
    b.scope([0,0,18.648*s],0,1,()=>pillar(b))
    b.rod([0,-.24,16.083*s],[0,-.24,18.736*s],.627,brass,10,12)
    b.rod([0,-.71,16.182*s],[0,-3.444,18.366*s],.261,enamel,1,9)
    b.rod([0,8.197,14.986*s],[0,4.144,18.644*s],.367,brass,10,8)
    b.rod([0,-.121,16.05*s],[0,-16.8,18.781*s],[.413,.164],patina,1,11)
    b.ring([0,2.776,16.589*s],X,.849,.138,brass,10,20,7)
    b.sphere([0,2.776,16.589*s],.411,ice,7,10)
    const root=(a,r=0)=>{
      const depth=4.71+r*4.021
      const radius=17.382+.554*r
      return v(0,-depth-(18.144+1.226*r-depth)*sin(a),s*radius*cos(a))
    }
    for(const k of [0,1]){
      const arc=Array.from({length:29},(_,j)=>root(PI*j/56,k))
      ribbon(b,arc,k?.177:.346,k?brass:enamel,k?10:1,9)
      b.rod(arc[0],v(0,arc[0].y,18.648*s),.272,brass,10,8)
    }
    for(let j=0;j<14;j++){
      const t=PI*j/28,a=root(t),z=root(t,1)
      const tip=root(t+PI/28,1)
      b.rod(a,z,.118,patina,1,6)
      b.rod(a,tip,.052,brass,10,5)
      if(j%2===1)b.sphere(z,.141,C.paleGold,7,8)
    }
  }
  railBow(b,0,0,.536,enamel)
  for(const s of [-1,1]){
    railBow(b,-.143,s*.461,.084,brass,10)
    railBow(b,.364,s*.454,.097,brass,10)
  }
  railBow(b,-.573,0,.119,brass,10)
  railBow(b,-.692,0,.053,ice,7)
  railBow(b,2.22,0,.181,patina)
  railBow(b,2.45,0,.067,brass,10)
  const n=18
  for(let i=0;i<n;i++){
    const a=i*PI/n,h=(i+1)*PI/n
    const k=archPoint(a,.491),l=archPoint(h,.493),middle=archPoint((a+h)*.5,2.18)
    b.rod(k,middle,.129,brass,10,7)
    b.rod(l,middle,.129,brass,10,7)
    const curve=Array.from({length:9},(_,j)=>archPoint(a+(h-a)*j/8,.919+1.3*sin(PI*j/8)))
    ribbon(b,curve,.061,C.paleGold,10,6)
    b.sphere(middle,.258,amber,7,9)
    const point=archPoint(a)
    b.rod(point.clone().add(v(-.604,0,0)),point.clone().add(v(.604,0,0)),.383,brass,10,9)
    for(const s of [-1,1])b.sphere(point.clone().add(v(.694*s,0,0)),.157,ice,7,9)
  }
  b.scope([0,22.142,0],0,1,()=>rosette(b,3.243))
}

function fret(b){
  railBow(b,.29,0,.214,patina)
  railBow(b,-.012,0,.061,ice,7)
  railBow(b,.824,0,.065,brass,10)
  for(const s of [-1,1]){
    b.rod([0,0,s*16.378],[0,-13.3,s*18.236],[.287,.478],enamel,1,8)
    b.rod([0,0,s*16.077],[0,-10.9,s*17.762],.073,brass,10,6)
    b.rod([0,-10.4,s*17.997],[0,-119.8,s*21.461],.264,enamel,1,7)
  }
  for(let i=0;i<=22;i++){
    const t=i/22*PI
    b.rod(archPoint(t,.088),archPoint(t,1.073),.119,brass,10,6)
    b.sphere(archPoint(t,1.107),i%3?.158:.273,i%3?C.paleGold:amber,7,8)
  }
}
function gallery(b,a,z,frame){
  const length=z-a
  const lerp=(t,p)=>p.clone().applyMatrix4(frame(a+length*t))
  const n=10
  for(const s of [-1,1]){
    for(const h of [-11.816,-10.917,-3.067,1.436,5.447]){
      const width=h>4?15.464:h>0?16.613:h>-4?17.461:18.564
      const p=v(0,h,width*s)
      const points=[]
      for(let i=0;i<=n;i++){
        const t=i/n
        if(h>4)p.y=h+3.17*sin(t*PI)
        const point=lerp(t,p)
        points.push(point)
        if(h>4&&i>0&&i<n&&i%2===0){
          b.sphere(point,.103,C.paleGold,7,7)
          b.rod(point,lerp(t,v(0,1.471,s*16.613)),.027,brass,10,5)
        }
      }
      ribbon(b,points,h>4?.086:h>1?.153:.346,h>0||h< -11.3?brass:enamel,h>0||h< -11.3?10:1,8)
    }
    for(let j=0;j<8;j++){
      const A=lerp(j/8,v(0,-3.06,17.441*s))
      const B=lerp((j+1)/8,v(0,-3.06,17.441*s))
      const D=lerp(j/8,v(0,-10.93,18.564*s))
      const E=lerp((j+1)/8,v(0,-10.93,18.564*s))
      b.rod(A,D,.159,brass,10,7)
      b.rod(j%2?A:B,j%2?E:D,.121,patina,1,7)
      b.sphere(A,.191,j%2?brass:C.paleGold,j%2?10:7)
    }
    const curve=[]
    for(let i=0;i<=n;i++){
      const t=i/n
      const p=lerp(t,v(0,-17.427+5.761*sin(t*PI),18.57*s))
      curve.push(p)
      if(i%2===0)b.rod(p,lerp(t,v(0,-11.78,s*18.56)),.091,patina,1,6)
    }
    ribbon(b,curve,.186,C.paleGold,10,9)
    const cable=[]
    for(let i=0;i<=17;i++){
      const p=lerp(i/17,v(0,2.112-.891*sin(PI*i/17),16.738*s))
      cable.push(p)
      if(i%2===0)b.sphere(p,.119,C.cream,7,9)
    }
    ribbon(b,cable,.023,brass,10,6)
  }
}

export function tidalBridge(work,rail,u){
  const lights=[]
  const frame=s=>pierFrame(rail,s)
  for(const piers of stations){
    for(const [i,s] of piers.entries()){
      const capital=i===0||i===piers.length-1
      const anchor=frame(s)
      work.place(capital?'tide nave':'fretwork',capital?mainGate:fret,anchor,521)
      if(capital){
        const end=v(0,22.142,0).applyMatrix4(anchor)
        lights.push([end,[.872,.531,.167],6.24])
        for(const side of [-1,1]){
          const pos=v(0,8.188,18.648*side).applyMatrix4(anchor)
          lights.push([pos,[1.591,.914,.291],11.152,.073*s,2.18])
        }
      }
      for(let j=0;j<=10;j++){
        const p=archPoint(PI*j/10,capital?-.61:.173)
        lights.push([p.applyMatrix4(anchor),[.223,.669,.827],2.881,s*.116,2.47,234])
      }
      if(i>0)work.place('lattice '+s,b=>gallery(b,piers[i-1],s,frame),new Matrix4(),517)
    }
  }
  return beacons(u,lights)
}
