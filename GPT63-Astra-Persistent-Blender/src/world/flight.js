import {Matrix4} from 'three'
import {passages,castaway,passage} from './migration.js'
import {random} from '../air/noise.js'
import {mount,TAU,PI,cos,sin,v,Y,colors as C} from './workshop.js'

// Black-capped terns. Positive X runs from the forked tail to the beak.
function tern(b,close){
  const r=close?9:5
  b.ellipsoid([0,0,0],.279,.084,.095,C.cream,0,r,close?6:3)
  b.ellipsoid([.196,.041,0],.114,.077,.083,C.white,0,r,4)
  b.ellipsoid([.209,.077,0],.103,.054,.088,C.navy,0,r,4)
  b.rod([.269,.038,0],[.446,.01,0],[.037,.003],C.vermilion,1,6)
  for(const sign of [-1,1]){
    b.quad([0,0,0],[-.449,.041,sign*.155],[-.312,.034,.014*sign],null,C.cream)
    const outline=[[.04,.166,-.205,0],[.317,.11,-.177,.079],[.591,.025,-.138,.141],
      [.761,-.08,-.19,.157],[.923,-.258,-.283,.133]]
    let prev
    for(let i=0;i<outline.length;i++){
      const [u,lead,trail,h]=outline[i]
      const first=b.points.length/3
      const c=i>=3?(i===3?C.slateBlue:C.navy):C.white
      for(let j=0;j<3;j++){
        const x=lead+(trail-lead)*j/2
        const n=v(.043*(j-1),1,u-.46)
        b.vert(v(x,h+(j===1?.024:0),u*sign),n,c,16,u,sign,j===2?.791:.98)
      }
      if(i)b.link(prev,first,3,true)
      prev=first
    }
    if(close){
      for(let j=0;j<4;j++){
        const l=.58+.091*j
        const start=b.points.length/3
        b.vert(v(-.099-j*.047,.143,l*sign),Y,C.slateBlue,16,l,sign)
        b.vert(v(-.212-j*.03,.129,(l+.049)*sign),Y,C.coal,16,l+.049,sign)
        b.vert(v(-.146-j*.037,.144,(l+.081)*sign),Y,C.slateBlue,16,l+.081,sign)
        b.indices.push(start,start+1,start+2)
      }
    }
  }
}

export function ternFlocks(work,rail){
  const rand=random(2609)
  const rot=new Matrix4(),aux=new Matrix4()
  for(const [x,y,z,yaw,width,n] of [
    [-40,309,-66,.08,6,7],[-7,280,-91,1.6,7,4],
    [146,296,-38,1.7,6,6],[268,216,-46,.4,7,9],
    [274,93,-194,.42,11,9],[459,26,-254,2.5,8,12],
    [380,12,-327,-1,7,7],[347,11,-383,.57,9,6],
    [338,57,-611,1.03,11,12],[354,15,-692,.3,6,9],
    [267,96,-752,1.68,13,12],[-176,282,22,-1.694,10,9]
  ]){
    const anchor=mount([x,y,z],yaw)
    for(let j=0;j<n;j++){
      const shift=TAU*rand()
      const p=v(-j*1.21,width*(rand()-.5)*.631,j*(j%2?1:-1)*1.668)
      const S=.477+.235*rand()
      work.place('tern',b=>tern(b,false),anchor,318,0,(m,t)=>{
        const phi=t*.239+.156*shift
        return m.multiply(aux.makeTranslation(24*sin(phi)+p.x,
          p.y+1.033*sin(2.116*t+shift)+.389*cos(t*.29),p.z+10*cos(phi)))
          .multiply(rot.makeRotationY(Math.atan2(10*sin(phi),24*cos(phi))))
          .multiply(aux.makeRotationX(.254+.214*cos(t*.96+shift))).scale(v(S,S,S))
      })
    }
  }
  // The five gliding flocks are measured against the rider's progress.
  // The same leading bird gives the pelican a target on the far wall.
  const seeker=castaway()
  for(const [index,route] of passages.entries()){
    for(let i=0;i<7+index;i++){
      const dy=i?.397*i+.62*rand():0,side=(i%2?-1:1)*(i*.721+rand()*i*.347)
      const d=route.size*1.27-1.419*i
      const scale=.461+rand()*.177
      work.place('slope terns',b=>tern(b,true),new Matrix4(),234,0,(m,t,s)=>{
        if(s<=route.keys[0][0]||s>=route.keys.at(-1)[0])return null
        passage(route,s,seeker)
        return m.makeRotationFromQuaternion(seeker.q).setPosition(seeker.p)
          .multiply(aux.makeTranslation(d,dy+.213*sin(t*1.81+i),side)).scale(v(scale,scale,scale))
      })
    }
  }
  for(const [start,side,height,span] of [[27,-1,3.56,94],[201,1,4.4,97],[639,-1,2.91,87],
    [820,-1,3.72,86],[1044,1,3.7,94],[1331,1,3.56,99],[5318,-1,3.86,133],[5543,1,3.31,95]]){
    for(let i=0;i<3;i++){
      const ref=rail.at(start)
      work.place('swift tern',b=>tern(b,true),new Matrix4(),176,0,(m,t,s)=>{
        const w=(s-start+i*14)/span
        if(w<0||w>1)return null
        const c=rail.at(start+span*(.33+.346*w)-i*2.87,ref)
        const r=4.2+1.617*i+11.6*(1-sin(PI*w))
        const b=v().copy(c.p).addScaledVector(c.z,side*r).addScaledVector(c.y,height+.62*i+.5*sin(t*1.729+i))
        return m.makeRotationFromQuaternion(c.q).setPosition(b)
          .multiply(rot.makeRotationY(side*.799*cos(PI*w)))
          .multiply(aux.makeRotationX(-side*.434*sin(PI*w))).scale(v(.644,.644,.644))
      })
    }
  }
}
