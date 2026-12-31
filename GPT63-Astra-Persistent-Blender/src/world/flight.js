import {Matrix4} from 'three'
import {random} from '../air/noise.js'
import {clamp,ease} from '../ride/rail.js'
import {mount,TAU,PI,cos,sin,abs,v,X,Y,Z,colors as C,mixColor} from './workshop.js'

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
      const S=1.+.539*rand()
      work.place('tern',b=>tern(b,false),anchor,318,0,(m,t)=>{
        const phi=t*.239+.156*shift
        return m.multiply(aux.makeTranslation(24*sin(phi)+p.x,
          p.y+1.033*sin(2.116*t+shift)+.389*cos(t*.29),p.z+10*cos(phi)))
          .multiply(rot.makeRotationY(Math.atan2(10*sin(phi),24*cos(phi))))
          .multiply(aux.makeRotationX(.254+.214*cos(t*.96+shift))).scale(v(S,S,S))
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
          .multiply(aux.makeRotationX(-side*.434*sin(PI*w)))
      })
    }
  }
}

function dolphin(b){
  const body=[[-1.887,-.07,.024,.022],[-1.566,-.049,.131,.084],[-1.352,.012,.149,.104],
    [-1.07,.086,.178,.146],[-.694,.135,.26,.215],[-.246,.158,.332,.274],
    [.159,.153,.367,.308],[.47,.136,.364,.306],[.732,.098,.311,.281],
    [.981,.047,.256,.233],[1.09,.026,.239,.205],[1.19,-.008,.164,.157],
    [1.23,-.084,.088,.132],[1.45,-.119,.079,.11],[1.61,-.149,.047,.062],
    [1.642,-.154,.011,.017]]
  const n=24
  for(let i=0;i<body.length;i++){
    const [x,h,r,w]=body[i]
    const a=body[Math.max(0,i-1)],c=body[Math.min(i+1,body.length-1)]
    const base=b.points.length/3
    for(let j=0;j<n;j++){
      const u=j*TAU/n
      const y=cos(u),z=sin(u)
      const light=ease(-.3,.47,-y+.12*sin(3*x))
      const col=mixColor(mixColor(0x104569,0x63a3b0,.5-.5*y),0xe2fbef,light)
      const norm=v((a[2]-c[2]+(a[1]-c[1])*y)/(c[0]-a[0]),y,z).normalize()
      b.vert(v(x,h+y*r,z*w),norm,col,17,i/body.length,j/n)
    }
    if(i)b.link(base-n,base,n)
  }
  function fin(centers,width,normal,c){
    let prev
    for(let i=0;i<centers.length;i++){
      const p=v(...centers[i])
      const h=width[i]
      const base=b.points.length/3
      for(let j=0;j<10;j++){
        const a=j*TAU/10
        const n=X.clone().multiplyScalar(cos(a)).addScaledVector(normal,2.5*sin(a)).normalize()
        b.vert(p.clone().addScaledVector(X,h*cos(a)).addScaledVector(normal,h*.24*sin(a)),n,c,17,i/centers.length,j/10)
      }
      if(i)b.link(prev,base,10)
      prev=base
    }
  }
  fin([[-.137,.406,0],[-.192,.528,0],[-.217,.622,0],[-.312,.806,0],[-.46,.922,0]],
    [.311,.217,.137,.081,.01],Z,0x215172)
  for(let s of [-1,1]){
    fin([[-1.452,-.057,0],[-1.5,-.068,s*.231],[-1.584,-.064,s*.463],
       [-1.714,-.097,s*.662],[-1.806,-.136,s*.726]],[.181,.265,.211,.083,.005],Y,0x265a7b)
    fin([[.52,.011,.183*s],[.33,-.107,.331*s],[.101,-.334,.51*s],
      [-.09,-.409,.573*s],[-.21,-.431,.58*s]],[.224,.189,.102,.064,.009],Y,0x194368)
    b.sphere([.972,.026,.231*s],.039,C.black,1,8)
    b.sphere([.991,.036,.259*s],.011,C.white,7,6)
  }
}
function splash(b){
  const r=random(493)
  for(let i=0;i<69;i++){
    const t=TAU*r(),l=.147+r(),h=r()**1.4,f=.025+.091*r()
    b.ellipsoid([cos(t)*l,h,sin(t)*l*.836],f,f*1.486,f,0xd5f6ff,6,4,3)
  }
  b.ring([0,.08,0],Y,.88,.056,0xe7fff5,6,24,5)
}
export function leapers(work,rail){
  work.whitewater=[]
  const rot=new Matrix4(),scl=v()
  function leap(middle,center,direction,length,height,duration,size){
    const yaw=Math.atan2(-direction.z,direction.x)
    const base=mount(center,yaw,1)
    work.place('dolphin',dolphin,base,114,0,(m,t,s)=>{
      const x=(s-middle)*2/duration
      if(abs(x)>1.22)return null
      return m.multiply(rot.makeTranslation(length*.5*x,height*(1-x*x),0))
        .multiply(rot.makeRotationZ(Math.atan(-4*height*x/length)))
        .scale(scl.setScalar(size))
    })
    for(const sign of [-1,1]){
      const origin=center.clone().addScaledVector(direction,length*.5*sign)
      work.whitewater.push({s:middle+sign*duration*.5,x:origin.x,z:origin.z,size})
      work.place('spray',splash,mount(origin,yaw),95,0,(m,t,s)=>{
        const q=(s-middle-sign*duration*.5)*.049
        if(q<-.097||q>1.15)return null
        const scale=clamp(q+.25,.14,1)*1.816*size
        return m.multiply(rot.makeTranslation(0,-.219-q*q*.844,0))
          .scale(scl.set(scale,.67+1.26*sin(PI*clamp(q*1.11)),scale))
      })
    }
  }
  for(const [s,x,z,scale] of [[779,389,-320,.814],[801,376,-361,1.136],[810,375,-363,.912],
    [827,364,-368,1.018],[847,349,-385,.79]]){
    const d=rail.at(s).x
    d.y=0
    leap(s,v(x,0,z),d.normalize(),13.8*scale,2.433*scale,35,scale)
  }
  for(let i=0;i<3;i++){
    const p=rail.at(1224+i*5.535)
    p.p.y=p.z.y=0
    const q=p.z.normalize().multiplyScalar(i===2?-1:1)
    leap(1206+i*7,p.p,q,26+3*i,7.48+.831*i,47.5,1.26-.086*i)
  }
}
