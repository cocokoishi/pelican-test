import {Vector3, Matrix4, Quaternion} from "three"
import {knots,chapters} from "./course.js"

const X=new Vector3(1,0,0), Y=new Vector3(0,1,0)
export const wrap=(x,n)=>x-Math.floor(x/n)*n
export const clamp=(t,a=0,b=1)=>Math.min(b,Math.max(a,t))
export const smooth=t=>t*t*(3-2*t)
export const ease=(a,b,x)=>smooth(clamp((x-a)/(b-a)))
export const rad=Math.PI/180
const tmp=new Vector3(), tmp2=new Vector3(),rot=new Quaternion(), basis=new Matrix4()
const anchors=knots.map(k=>{
  const p=new Vector3(...k.p),x=new Vector3(...k.t).normalize()
  const y=new Vector3(...(k.up||[0,1,0])).projectOnPlane(x).normalize().applyAxisAngle(x,k.bank*rad)
  return {p,x,y,...{turns:k.turns,in:k.in,out:k.out}}
})
function axes(x,y) {
  return new Quaternion().setFromRotationMatrix(basis.makeBasis(x,y,tmp2.crossVectors(x,y)))
}

// Parallel transport handles the vertical parts without a cross product with
// gravity. Distribute any roll needed to meet the next authored anchor by length.
function segment(a,b,start) {
  const L=a.p.distanceTo(b.p)
  const B=a.p.clone().addScaledVector(a.x,a.out??L*.365)
  const C=b.p.clone().addScaledVector(b.x,-(b.in??L*.365))
  let p0=a.p, t0=a.x, up=a.y.clone(),d=0
  const count=Math.ceil(L*2.7),samples=[]
  for(let i=0;i<=count;i++){
    const t=i/count, u=1-t
    const p=a.p.clone().multiplyScalar(u**3).addScaledVector(B,3*u*u*t)
      .addScaledVector(C,3*u*t*t).addScaledVector(b.p,t**3)
    const x=tmp.subVectors(B,a.p).multiplyScalar(u*u)
      .addScaledVector(tmp2.subVectors(C,B),2*u*t).addScaledVector(tmp2.subVectors(b.p,C),t*t).normalize().clone()
    up.applyQuaternion(rot.setFromUnitVectors(t0,x))
    d+=p.distanceTo(p0)
    samples.push({p,x,y:up.clone(),s:start+d})
    p0=p;t0=x
  }
  const twist=Math.atan2(b.x.dot(tmp.crossVectors(up,b.y)),up.dot(b.y))+(b.turns||0)*Math.PI*2
  return samples.map(({p,x,y,s})=>({s,p,q:axes(x,y.applyAxisAngle(x,twist*smooth((s-start)/d)))}))
}
export function frame() {
  return {p:new Vector3(),q:new Quaternion(),x:new Vector3(),y:new Vector3(),z:new Vector3()}
}

export function makeRail(){
  const samples=[],marks=[]
  let length=0
  for(let i=0;i<anchors.length;i++){
    marks.push(length)
    const points=segment(anchors[i],anchors[(i+1)%anchors.length],length)
    length=points.at(-1).s
    if(i>0)points.shift()
    samples.push(...points)
  }
  const acts=chapters.map((c,i)=>({...c,start:marks[c.knot],end:marks[chapters[i+1]?.knot]??length}))
  function at(s,out=frame()){
    s=wrap(s,length)
    let i=0, j=samples.length-1
    while(j>i+1) {
      const h=(i+j)>>1
      if(samples[h].s<=s)i=h
      else j=h
    }
    const a=samples[i],b=samples[j],t=(s-a.s)/(b.s-a.s)
    out.p.lerpVectors(a.p,b.p,t)
    out.q.slerpQuaternions(a.q,b.q,t)
    out.x.copy(X).applyQuaternion(out.q)
    out.y.copy(Y).applyQuaternion(out.q)
    out.z.crossVectors(out.x,out.y)
    return out
  }
  function actAt(s){
    s=wrap(s,length)
    return acts.findIndex(c=>s<c.end)
  }
  return {length,marks,acts,at,actAt}
}
