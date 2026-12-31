import {DataTexture,RGBAFormat,FloatType,Vector2} from 'three'
const {PI,cos,sin,sqrt,acos,atan2}=Math,TAU=2*PI
const front=new Vector2(-.118,.428),rear=new Vector2(-.775,.46)
export const toothCount=54,freewheelTeeth=15,links=108
export const gear=toothCount/freewheelTeeth
export const crankRest=-.24
const span=front.distanceTo(rear),tilt=atan2(front.y-rear.y,front.x-rear.x)
let pitch=.018,R,r,alpha,rearArc,frontArc,run,length
for(let i=0;i<38;i++){
  R=toothCount*pitch/TAU
  r=freewheelTeeth*pitch/TAU
  alpha=acos((r-R)/span)
  run=sqrt(span*span-(R-r)**2)
  rearArc=r*(TAU-2*alpha)
  frontArc=R*(2*alpha)
  length=rearArc+frontArc+2*run
  pitch=length/links
}
export {R as chainring,r as sprocket,length as perimeter,pitch}
const radial=(p,k,t,out=new Vector2())=>out.set(p.x+cos(t)*k,p.y+sin(t)*k)
const a=radial(rear,r,tilt-alpha),b=radial(front,R,tilt-alpha)
const c=radial(front,R,tilt+alpha),d=radial(rear,r,tilt+alpha)
export function wheelPath(s,out=new Vector2()){
  s-=Math.floor(s/length)*length
  if(s<rearArc)return radial(rear,r,tilt+alpha+s/r,out)
  s-=rearArc
  if(s<run)return out.lerpVectors(a,b,s/run)
  s-=run
  if(s<frontArc)return radial(front,R,tilt-alpha+s/R,out)
  s-=frontArc
  return out.lerpVectors(c,d,s/run)
}

// A complex number and translation map the two pins of each rest plate to
// their new positions. A single row of a float texture is the whole palette.
// Rolling over a sprocket changes the chord by less than one percent.
export function driveTexture(){
  const texture=new DataTexture(new Float32Array(links*4),links,1,RGBAFormat,FloatType)
  const bind=Array.from({length:links+1},(_,i)=>wheelPath(i*pitch))
  const start=new Vector2(),end=new Vector2()
  const data=texture.image.data
  function advance(angle){
    const distance=(angle-crankRest)*R
    wheelPath(distance,start)
    for(let i=0;i<links;i++){
      wheelPath((i+1)*pitch+distance,end)
      const x=bind[i+1].x-bind[i].x,y=bind[i+1].y-bind[i].y
      const u=end.x-start.x,v=end.y-start.y
      const k=1/(x*x+y*y)
      const A=(x*u+y*v)*k,B=(x*v-y*u)*k
      data[4*i]=A
      data[4*i+1]=B
      data[4*i+2]=start.x-(A*bind[i].x-B*bind[i].y)
      data[4*i+3]=start.y-(B*bind[i].x+A*bind[i].y)
      start.copy(end)
    }
    texture.needsUpdate=true
  }
  advance(crankRest)
  return {value:texture,advance}
}

export const chainSkin=`
#ifndef GROOM
uniform highp sampler2D linkMatrices;
mat4 cycleLink(float id){
  vec4 q=texelFetch(linkMatrices,ivec2(int(id*255.+.5),0),0);
  return mat4(q.x,q.y,0.,0.,-q.y,q.x,0.,0.,0.,0.,1.,0.,q.z,q.w,0.,1.);
}
#endif
`
