import {controls} from './brake.js'
import {pinion} from './wing.js'
import {gear,crankRest} from './transmission.js'
import {Vector3,Quaternion,Matrix4,Euler} from 'three'
import {ease,wrap} from '../ride/rail.js'
const v=(x,y,z)=>new Vector3(x,y,z)
const {sin,cos,sqrt,exp,PI}=Math
const X=v(1,0,0),Z=v(0,0,1),origin=v(0,0,0)
const q=new Quaternion(),euler=new Euler(),tmp=new Vector3(),tmp2=new Vector3()
const AXLE=v(-.118,.428,0),SADDLE=v(-.337,1.19,0)
const REAR=v(-.775,.46,0),FRONT=v(.775,.46,0),ANKLE=v(-.082,.105,0)
const BIND=crankRest
const hammer=v(.638,1.267,.147)
const headset=v(.548,.964,0),rake=v(.485-.548,1.177-.964,0).normalize()
const pivot=v(.077,2.069,0),mandible=v(.137,2.446,0)
const crest=v(.104,2.57,0),rump=v(-.50,1.55,0)
const vec=v(0,0,0),p=v(0,0,0)
function rotate(m,anchor,x,y,z,parent=null,dx=0,dy=0,dz=0){
  m.makeRotationFromEuler(euler.set(x,y,z,'YXZ'))
  tmp.copy(anchor).applyMatrix4(m)
  m.setPosition(anchor.x-tmp.x+dx,anchor.y-tmp.y+dy,anchor.z-tmp.z+dz)
  if(parent)m.premultiply(parent)
  return m
}
function align(m,a,b,C,D){
  tmp.subVectors(b,a).normalize()
  tmp2.subVectors(D,C).normalize()
  m.makeRotationFromQuaternion(q.setFromUnitVectors(tmp,tmp2))
  tmp.copy(a).applyMatrix4(m)
  m.setPosition(tmp.subVectors(C,tmp))
}
// Hip, hidden knee, rear-facing hock and webbed foot. The upper leg adopts
// a preferred flexion that does not take the ankle beyond the remaining
// bones' reach. The second triangle then closes exactly on the pedal.
export const limbLengths=Object.freeze([.275,.396,.372])
const [femur,tibia,tarsus]=limbLengths
const pole=new Vector3(),axis=new Vector3()
export function articulateLeg(hip,foot,knee,hock){
  axis.subVectors(foot,hip)
  const dist=axis.length()
  axis.multiplyScalar(1/dist)
  pole.set(-axis.y,axis.x,0).normalize()
  const extension=(dist*dist+femur*femur-(tibia+tarsus-.009)**2)/(2*dist*femur)
  const preferred=.761+.396*ease(.931,.492,dist)
  const along=Math.min(.999999,Math.max(extension,cos(preferred)))
  knee.copy(hip).addScaledVector(axis,femur*along).addScaledVector(pole,femur*sqrt(1-along*along))
  axis.subVectors(foot,knee)
  const length=axis.length()
  axis.multiplyScalar(1/length)
  pole.set(-axis.y,axis.x,0).normalize()
  const stride=(length*length+tibia*tibia-tarsus*tarsus)/(2*length)
  hock.copy(knee).addScaledVector(axis,stride).addScaledVector(pole,-sqrt(Math.max(0,tibia*tibia-stride*stride)))
}
function leg(s,side){
  const hip=v(-.222,1.282,s*.178)
  const pedal=v(AXLE.x+.195*s*cos(BIND),AXLE.y+.195*s*sin(BIND),.157*s)
  const ankle=ANKLE.clone().add(pedal),knee=new Vector3(),hock=new Vector3()
  articulateLeg(hip,ankle,knee,hock)
  const joint=new Vector3()
  const toe=new Vector3(),a=new Vector3(),b=new Vector3(),c=new Vector3()
  const eye=v(.2245,2.556,.1712*s)
  const centre=eye.clone().addScaledVector(v(.425,.127,.901*s).normalize(),-.014)
  function move(bones,angle,blink,look,lift,sway){
    const sr=s*sin(angle),cr=s*cos(angle)
    const pedalBone=bones['pedal'+side]
    toe.set(.195*cr,.195*sr,.157*s).add(AXLE)
    // Mild ankle flexion. The sole rocks about the pedal spindle itself.
    rotate(pedalBone,pedal,0,0,.128*cr+.075*sr-.061,null,
        toe.x-pedal.x,toe.y-pedal.y,0)
    a.copy(hip).applyMatrix4(bones.chest)
    c.copy(ankle).applyMatrix4(pedalBone)
    articulateLeg(a,c,joint,b)
    align(bones['thigh'+side],hip,knee,a,joint)
    align(bones['leg'+side],knee,hock,joint,b)
    align(bones['shin'+side],hock,ankle,b,c)
    rotate(bones['wrist'+side],SADDLE,0,0,0,null,sway*.013,lift*.25,s*.009*sway)
    const lid=bones['eye'+side],iris=bones['iris'+side]
    lid.makeTranslation(-.0011*blink,0,-.001*s*blink)
    lid.premultiply(bones.head)
    rotate(iris,centre,-.078*s*sin(2.38*look),.104*look+.028*s,0,lid)
    rotate(bones['brow'+side],eye,0,0,.035*look*s,bones.head,0,
        -.0021*blink+Math.max(s*look,0)*.0022,0)
  }
  return {move,a,joint,b,c,toe}
}

function streamer(j,bones){
  const L=j===0?1.617:1.371
  const anchor=[],matrices=[]
  for(let i=0;i<=10;i++){
    const u=i/10
    anchor.push(v(-.128-L*u,1.923+.128*(1-exp(-4.126*u))+.069*sin(6.4*u+.56*j)*u+u*(j?-.104:.04),
      .088+(j?-.123:.087)*u+.072*sin(4*u+.64*j)))
    matrices.push(bones['silk'+j+'_'+String(i).padStart(2,'0')])
  }
  const current=new Vector3(),delta=new Vector3()
  // Apply the rotation to each intervening rest segment. This transports
  // the ends without stretching them as a displacement wave would.
  return function flow(t,gale,turn,bank){
    current.copy(anchor[0])
    for(let i=0;i<=10;i++){
      const u=i/10,A=anchor[i],M=matrices[i]
      const phase=8.91*u-t*7.32-j*1.16
      const twist=(.35*sin(phase-.9)+.22*sin(t*11.7-6*u))*u+turn*u*.46
      const yaw=(.17*cos(phase)+.117*sin(t*6.1-2*u))*u+turn*.39*u+.17*sin(bank)*u
      const pitch=-.16+(.16+.20*gale)*sin(phase)*(.14+.86*u)+.124*cos(phase*1.39)*u+.061*j
      M.makeRotationFromEuler(euler.set(twist,yaw,pitch,'YXZ'))
      if(i){
        delta.subVectors(A,anchor[i-1]).applyMatrix4(M)
        current.add(delta)
      }
      tmp.copy(A).applyMatrix4(M)
      M.setPosition(tmp.subVectors(current,tmp))
      M.premultiply(bones.chest)
    }
  }
}
export function makeRig(bones,light,feathers=null){
  const wings=[pinion('L',bones),pinion('R',bones)]
  const hands=[controls('L',bones),controls('R',bones)]
  const legs=[leg(1,'R'),leg(-1,'L')]
  const silk=[streamer(0,bones),streamer(1,bones)]
  function animate({time=0,angle=BIND,distance=0,wind=0,turn=0,bank=0,pitch=0,
                    effort=0,look=0,bell=0,brake=false,pressure=brake?1:0,bump=0,open=0,stroke=0,touch=0}={}){
    const t=time
    const cadence=sin(angle*2+.29)
    const lift=.008+.009*cadence+.006*sin(t*4.9)+bump*.012+.018*open*stroke*sin(t*4.16)-touch*.031
    const sway=sin(angle+.93)
    // Steer around the actual sloping head tube. Both brake hoods, the
    // wing tips and the front wheel inherit this rotation.
    const yaw=-turn*.0246+.0026*sin(angle+.73)
    bones.steer.makeRotationAxis(rake,yaw)
    tmp.copy(headset).applyMatrix4(bones.steer)
    bones.steer.setPosition(tmp.subVectors(headset,tmp))
    const strike=(-.421+.051*sin(34.*t))*bell
    rotate(bones.striker,hammer,0,0,strike,bones.steer)
    if(light?.strike)light.strike.value=bell
    rotate(bones.front,FRONT,0,0,-distance/.46,bones.steer)
    rotate(bones.rear,REAR,0,0,-distance/.46)
    rotate(bones.cog,REAR,0,0,(angle-BIND)*gear)
    light?.linkMatrices?.advance(angle)
    rotate(bones.crank,AXLE,0,0,angle-BIND)
    const tuck=.102+.147*effort+.057*wind-open*.049+touch*.107
    rotate(bones.chest,SADDLE,.035*sway+.064*turn,.022*cos(angle),
        -tuck+.012*cadence+.015*sin(t*2.47),null,0,lift,0)
    rotate(bones.tail,rump,.054*turn,.06*sin(t*3.7)+.143*turn,
        .031*cos(t*5.21)+.075*sin(t*2.81),bones.chest)
    const scanning=sin(t*1.1)*.082+sin(t*2.43)*.031+turn*.32+look*.277+bell*.32
    const nod=.035*sin(t*2.24-.27)+.012*cos(angle*2)+.024*sin(t*4.48)-pitch*.082
    rotate(bones.head,pivot,-.083*turn+.035*sin(t*1.39),-scanning,
      tuck*.74+nod+.032+bell*.09,bones.chest,0,-.027*effort+.009*cadence,0)
    rotate(bones.pouch,mandible,0,0,-.002-.002*sin(t*4.91)-wind*.003-bell*.024,bones.head)
    rotate(bones.crest,crest,.073*sin(t*7.9),.112*sin(t*7.4)+turn*.19,
      .016+wind*.10+(.052+.067*wind)*sin(t*10.3)+.033*sin(t*17.31),bones.head)
    const phase=wrap(t+.23,8.71)
    const blink=Math.max(...[2.47,5.72,6.037].map(n=>1-ease(.023,.116,Math.abs(phase-n))))
    if(light){
      light.blink.value=Math.max(blink,.24*effort)
      light.gust.value=wind;light.clock.value=time
    }
    for(const l of legs)l.move(bones,angle,Math.max(blink,.17*effort),scanning*2,lift,sway)
    for(const f of silk)f(t,wind,turn,bank)
    for(let i=0;i<2;i++){
      wings[i].advance(open,t,turn,stroke)
      hands[i].move(open,pressure,strike,wings[i].beat,wind)
    }
    light?.jointRows?.write()
    if(feathers)feathers.pose(wings,open,t)
  }
  return {animate,legs,wings,hands}
}
