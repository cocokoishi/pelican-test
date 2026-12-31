import {Matrix4,Vector3} from 'three'
import {Craft,v,Y} from './workshop.js'
import {section} from './viaduct.js'
import {gap,crossings} from '../ride/glide.js'

const concrete=0xbeb9ad,aged=0x9f9d94,zinc=0x8c9091,steel=0x596460,oxide=0x523832
const foot=(f,offset=0,lateral=0)=>f.p.clone().addScaledVector(f.y,section.bearing+offset).addScaledVector(f.z,lateral)
const pier=11,metal=1
const xz=p=>p.clone().setY(0).normalize()

// A consistent, tapered rectangular beam. The second axis follows the
// transverse direction of its bearing, even under an inclined superstructure.
function strut(b,A,B,axis,wa,wb,ha,hb,color=concrete,m=pier){
  const along=new Vector3().subVectors(B,A)
  if(along.lengthSq()<.00001)return
  const across=axis.clone().projectOnPlane(along).normalize()
  const side=new Vector3().crossVectors(across,along).normalize()
  const ring=(p,w,h)=>[-1,1,1,-1].map((s,i)=>p.clone().addScaledVector(across,s*w*.5)
    .addScaledVector(side,(i<2?-1:1)*h*.5))
  const low=ring(A,wa,ha),high=ring(B,wb,hb)
  for(let i=0;i<4;i++){
    const k=(i+1)%4
    b.quad(low[i],high[i],high[k],low[k],color,m,.959)
  }
  b.quad(low[0],low[1],low[2],low[3],color,m,.807)
  b.quad(high[3],high[2],high[1],high[0],color,m,1)
}
const uplift=(p,d)=>p.clone().addScaledVector(Y,d)

export function trestle(world,rail,terrain){
  const spans=[]
  const anchors=[]
  const signature=[0,174.3,417,659,722,931,1144,1286,1548,1709,2109,2265,2586,2723,3145,3428,3750,3924,4088,4424,4688,4982,5088,5314,5530,rail.length]
  const lengths=[53,65,52,31,25,30,22,48,63,58,51,65,0,77,74,68,55,59,54,53,81,0,64,68,53]
  for(let i=0;i<lengths.length;i++){
    const a=signature[i],b=signature[i+1]
    if(!lengths[i])continue
    const count=Math.ceil((b-a)/lengths[i])
    for(let j=0;j<count;j++)spans.push([a+(b-a)*j/count,a+(b-a)*(j+1)/count])
  }
  function platform(f,step){
    const b=new Craft()
    const p=foot(f,-.336)
    const side=xz(f.z)
    const floor=terrain.at(p.x,p.z)
    const h=p.y-Math.max(0,floor)
    const large=h>73
    const center=uplift(p,-.521)
    // Bearing pad, crosshead and expansion joint stacked under the webs.
    b.scope(p,new Matrix4().makeRotationFromQuaternion(f.q),1,t=>{
      t.box([0,-.047,0],1.971,.617,3.117,concrete,pier)
      for(const side of [-1,1]){
        t.box([0,.263,.847*side],.965,.111,.529,steel,metal)
        t.box([0,.324,.847*side],.737,.083,.431,zinc,metal)
        for(const u of [-.291,.291])t.rod([u,.34,.847*side],[u,.91,.847*side],.077,steel,metal,6)
      }
    })
    const depth=Math.min(h+18,p.y+6)
    const base=uplift(p,-depth)
    const wide=large?Math.min(7.9,1.64+.048*h):1.38
    const thick=large?2.62:1.296
    if(h<=8.7){
      strut(b,base,p,side,2.19,1.92,1.19,1.05,aged)
    }else{
      for(const sign of [-1,1]){
        const A=base.clone().addScaledVector(side,wide*sign)
        const B=center.clone().addScaledVector(side,1.01*sign)
        strut(b,A,B,side,thick,.769,thick*1.16,1.043,large?aged:concrete)
        if(floor<0){
          b.drum(A.x,-.14,A.z,thick*1.107,1.71,aged,pier,12)
          b.drum(A.x,.663,A.z,thick*1.13,.123,steel,metal,12)
        }
      }
      b.rod(center,p,1.243,concrete,pier,8)
      const rows=Math.max(1,Math.floor(h/(large?26:16)))
      for(let j=1;j<=rows;j++){
        const t=j/(rows+1)
        const q=center.clone().lerp(base,t)
        const z=1.01+(wide-1.01)*t
        strut(b,q.clone().addScaledVector(side,-z),q.clone().addScaledVector(side,z),
          Y,.781+.647*t,.781+.647*t,1.23,1.23,aged)
      }
    }
    anchors.push({s:step,base,p,wide})
    return b.geo()
  }
  const identity=new Matrix4(),built=new Set()
  function install(s){
    if(s>rail.length-.001)s=0
    const tick=Math.round(s*25.)
    if(built.has(tick))return
    built.add(tick)
    const f=rail.at(s)
    if((s>1710&&s<2108)||(s>3751&&s<3923))return
    const g=platform(f,s)
    world.place('bridge pier '+tick,g,identity,1630)
  }
  // Parabolic open-spandrel ribs follow the survey line. At water level
  // and through the two inversions, lighter steel bracing takes their place.
  function spandrel(a,c,index){
    const b=new Craft(),span=c-a
    const steelOnly=(a>=1709&&a<2109)||(a>=3750&&a<3924)
    let rise=span*.361
    for(let j=0;j<=8;j++){
      const p=rail.at(a+span*j/8).p
      rise=Math.min(rise,.569*(p.y-2.04-Math.max(0,terrain.at(p.x,p.z))))
    }
    const truss=steelOnly||rise<4.56||Math.abs(rail.at((a+c)*.5).x.y)>.68
    const count=truss?Math.ceil(span/4.233):18
    let previous
    for(let i=0;i<=count;i++){
      const t=i/count,f=rail.at(a+t*span)
      const arch=truss?Math.min(steelOnly?2.14:.814,Math.max(.167,f.p.y-1.771)):.994+rise*(2*t-1)**2
      const rib=[-1,1].map(side=>{
        const seat=foot(f,.074,side*section.web)
        const brace=seat.clone().addScaledVector(truss?f.y:Y,-arch)
        if(truss||i%2===0||i===count)strut(b,brace,seat,f.z,.428,.379,.44,.389,truss?steel:concrete,truss?metal:pier)
        return {seat,brace}
      })
      if(i%2===0)b.rod(rib[0].brace,rib[1].brace,truss?.102:.18,truss?steel:aged,truss?metal:pier,6,false)
      if(previous){
        for(let j=0;j<2;j++){
          const {brace,seat}=rib[j],p=previous[j]
          if(!truss){
            strut(b,p.brace,brace,f.z,.728,.728,1.18,1.18,concrete)
          }else{
            b.rod(p.brace,brace,.166,steel,metal,8,false)
            b.rod(i%2?p.seat:p.brace,i%2?brace:seat,.081,zinc,metal,6,false)
          }
          b.rod(p.seat,rib[1-j].seat,.048,steel,metal,5,false)
        }
      }
      previous=rib
    }
    world.place('spandrel '+index,b.geo(),identity,1224)
  }
  for(const [index,[a,b]] of spans.entries()){
    if(gap((a+b)*.5))continue
    install(a);install(b)
    spandrel(a,b,index)
  }
  // Raked legs brace the outside of the vertical loop. All attachment
  // points are on the back of the spine. The roadway itself stays open.
  function cantilever(s,sign,reach,along){
    const b=new Craft(),f=rail.at(s)
    const dir=(s<3000?v(0,0,1):xz(rail.at(3748).z)).multiplyScalar(sign)
    const joint=f.z.dot(dir)>0?1:-1
    const socket=foot(f,-1.48,.834*joint)
    // Two legs stand between the approaching and departing lanes.
    // Keep their feet in that median clear of both swept paths.
    if((s===1821&&sign<0)||(s===1988&&sign>0)){reach=9.31;along=-1.17}
    const post=socket.clone().addScaledVector(dir,reach)
    const Q=xz(rail.at(s<3000?1741:3748).x)
    post.addScaledVector(Q,along)
    post.y=Math.max(-1.3,terrain.at(post.x,post.z)-8.3)
    const hoop=socket.clone().addScaledVector(f.z,joint*(reach<12?8.12:12.93))
    b.rod(socket,hoop,.416,aged,metal,10)
    const bearing=foot(f,-.151,.816*joint)
    const knee=hoop.clone().lerp(socket,.297)
    b.rod(bearing,knee,.27,aged,metal,9)
    b.rod(bearing,socket,.427,aged,metal,10)
    for(const e of [-1,1]){
      const low=post.clone().addScaledVector(Q,e*10.7)
      low.y=Math.max(-1.3,terrain.at(low.x,low.z)-9.)
      b.rod(low,hoop,[1.342,.454],aged,metal,10)
      b.drum(low.x,low.y,low.z,2.34,6.44,concrete,pier,12)
      const mid=low.clone().lerp(hoop,.682)
      b.rod(mid,knee,.261,zinc,metal,7)
    }
    world.place('raking leg '+s+' '+sign,b.geo(),identity,1312)
  }
  for(const sign of [-1,1]){
    for(const [s,d] of [[1765,-12],[1821,19],[1905,-3],[1988,-24],[2051,8]])
      cantilever(s,sign,53,d)
    for(const s of [3782,3835,3909])cantilever(s,sign,62,0)
  }
  for(const {from,to} of crossings)for(const s of [from,to]){
    const f=rail.at(s),b=new Craft()
    b.scope(f.p,new Matrix4().makeRotationFromQuaternion(f.q),1,b=>{
      b.box([s===from?-.133:.133,-.716,0],.265,.738,2.803,aged,pier)
      for(const sign of [-1,1]){
        b.box([0,-.269,1.226*sign],.397,.331,.194,steel,metal)
        b.box([0,-.293,1.331*sign],.221,.091,.034,oxide,metal)
      }
    })
    world.place('end bearing '+s,b.geo(),identity,432)
  }
  return {anchors,spans}
}
