import {beacons} from './beacons.js'
import {Matrix4} from 'three'
import {crossings} from '../ride/glide.js'
import {X,Y,colors as C,PI,v,TAU,sin,cos} from './workshop.js'

function endCap(b){
  b.box([-.082,-.097,0],.214,.189,.921,0x744123,1)
  b.box([-.039,-.134,0],.156,.049,.946,C.gold,10)
  b.box([-.083,-.184,0],.196,.027,.935,C.navy,1)
  b.box([-.092,-.025,0],.031,.051,.807,C.cream,1)
  for(const s of [-1,1]){
    b.rod([-.048,-.051,s*.414],[-.837,-.528,0],.041,C.brass,10,8)
    b.rod([-.346,-.095,s*.38],[-.017,-.369,s*.49],.038,C.coal,1,7)
    const joint=v(-.071,-.22,.487*s)
    b.drum(joint.x,joint.y,joint.z,.093,.398,C.navy,1,10)
    b.sphere([joint.x,-.052,joint.z],.076,C.paleGold,7,10)
    b.ring([joint.x,-.047,joint.z],Y,.085,.0117,C.brass,10,14)
    // Hollow brass fins frame the end of the track from below.
    for(let j=0;j<7;j++){
      const tip=v(-.021-.096*j,-.138-.097*j,(1.891-.139*j)*s)
      const root=v(-.186-.069*j,-.144-.05*j,.36*s)
      const back=tip.clone().add(v(-.54,.028,-.241*s))
      const tail=root.clone().add(v(-.687,.011,0))
      b.quad(root,tip,back,tail,j%2?C.bronze:C.brass,10)
      b.rod(root,tip,.021,C.gold,10,6)
      b.rod(tip,back,.013,C.paleGold,10,5)
      b.rod(back,tail,.021,C.navy,1,6)
      b.sphere(tip,.034,j%2?C.red:C.paleGold,7)
    }
    for(let j=1;j<7;j++){
      const x=-j*1.21
      b.box([x,-.069,s*.397],.389,.061,.049,C.brass,10)
      b.box([x,-.06,s*.429],.218,.034,.026,C.paleGold,7)
    }
  }
}
function signal(b){
  // The bronze and enamel consoles sit below the arc swept by the wings.
  b.drum(1.09,-1.316,0,.472,2.11,C.navy,1,19)
  b.drum(1.09,-2.327,0,.599,.171,C.gold,10,19)
  b.drum(1.09,-2.845,0,[.04,.491],.95,C.brass,10,19)
  b.ring([1.09,-1.073,0],Y,.647,.059,C.brass,10)
  for(const side of [-1,1]){
    const q=(x,y,z)=>v(x,y,side*z)
    const root=q(1.09,-1.093,.292),last=q(.01,-.243,4.46)
    const tip=q(-.281,.48,4.777)
    b.rod(q(1.09,-2.317,0),last,[.177,.074],C.navy,1,11)
    b.rod(root,last,.119,C.brass,10,9)
    b.rod(q(4.257,-.236,.39),last,[.056,.127],C.navy,1,9)
    for(let i=0;i<12;i++){
      const a=i/12,h=(i+1)/12
      const outer=t=>q(1.03-1.17*t,-1.937+t*1.657+.386*sin(PI*t),.396+4.124*t)
      const inner=t=>q(1.035-1.064*t,-.679+t*.391+.098*sin(PI*t),.396+4.124*t)
      const A=outer(a),B=outer(h),D=inner(a),E=inner(h)
      b.quad(A,B,E,D,i%2?C.patina:C.peacock,1)
      b.rod(A,B,.066,C.gold,10,7)
      b.rod(D,E,.039,C.paleGold,10,7)
      b.rod(A,D,.035,C.gold,10,7)
      if(i%3===0)b.sphere(D,.092,C.cream,7)
    }
    b.rod(last,tip,[.23,.162],C.navy,1,9)
    b.sphere(last,.214,C.gold,10,11)
    b.ring(tip,X,.693,.077,C.cobalt,1,40,8)
    b.ring(tip,X,.811,.023,C.paleGold,10,40,6)
    b.ring(tip,X,.489,.037,C.gold,10,38,6)
    b.sphere(tip,.317,C.paleGold,7,17)
    b.rod(tip,q(.28,.48,4.777),.191,C.navy,1,8)
    b.ring(tip,Y,.342,.037,C.brass,10)
    for(let i=0;i<8;i++){
      const h=i*TAU/8
      b.rod(tip.clone().add(v(0,.344*cos(h),.344*sin(h))),
        tip.clone().add(v(0,.821*cos(h),.821*sin(h))),.023,C.gold,10,6)
    }
    for(let i=0;i<4;i++){
      const k=i*.397
      const A=q(.162,-.872-k,5.11-k*.773)
      const B=q(1.28-.4*k,.364-k,6.42-k*.79)
      const D=q(1.45,-.999-k,4.84-k*.773)
      const E=q(2.179-.4*k,.311-k,6.19-k*.79)
      b.quad(A,B,E,D,C.vermilion,1)
      b.rod(A,B,.038,C.gold,10,7)
      b.rod(B,E,.022,C.paleGold,10,7)
      b.rod(E,D,.026,C.brass,10,6)
      b.rod(A,q(1.09,-2.318,0),.031,C.navy,1,6)
    }
  }
}
function runningLight(b){
  for(const s of [-1,1]){
    b.rod([.05,-.17,.363*s],[-.16,-.138,1.09*s],.051,C.brass,10)
    b.drum(-.145,-.101,1.054*s,.125,.135,C.navy,1,8)
    b.sphere([-.145,-.029,1.054*s],.095,C.paleGold,7,10)
    b.ring([-.145,-.056,1.054*s],Y,.107,.013,C.brass,10,12)
  }
}

export function launchPoints(world,rail,u){
  const points=[],gold=[2.32,1.189,.39]
  const local=s=>{
    const f=rail.at(s)
    return new Matrix4().makeRotationFromQuaternion(f.q).setPosition(f.p)
  }
  for(const {from,to} of crossings){
    for(const s of [from,to]){
      const transform=local(s)
      if(s===to)transform.multiply(new Matrix4().makeRotationY(PI))
      world.place('launch pedestal',endCap,transform,359)
    }
    const setting=local(to)
    world.place('approach console',signal,setting,573)
    for(const side of [1,-1]){
      points.push([v(-.281,.48,side*4.777).applyMatrix4(setting),gold,5.921,0,4.41,489])
      for(let i=1;i<=13;i++){
        const m=local(to+2.37*i)
        if(side>0)world.place('deck lanterns',runningLight,m,267)
        points.push([v(-.145,-.024,side*1.054).applyMatrix4(m),gold,1.347,i*.397,5.1,237])
      }
    }
  }
  return beacons(u,points)
}
