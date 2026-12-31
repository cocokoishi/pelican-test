import {attention} from './attention.js'
import {soar} from './glide.js'
import {gear} from '../actor/transmission.js'
import {clamp,wrap,frame} from './rail.js'

export const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-dt*k))
export function motor(rail){
  const aim=attention(rail)
  const here=frame(),prev=frame(),next=frame()
  const state={s:0,distance:0,time:0,angle:-.47,wind:.13,effort:0,turn:0,
    pitch:0,bank:0,look:0,bell:0,bump:0,speed:15.8,coast:0,boost:false,brake:false,pressure:0,
    paused:false,mild:false,rate:1,watch:0}
  let bellAt=-100
  function soundBell(){
    bellAt=state.time
  }
  function sense(){
    const f=rail.at(state.s,here)
    rail.at(state.s-2,prev)
    rail.at(state.s+5,next)
    state.pitch=Math.asin(clamp(f.x.y,-1,1))
    state.turn=clamp((next.x.dot(f.z)-prev.x.dot(f.z))*9,-1,1)
    state.bank=Math.atan2(-f.z.y,f.y.y)
    state.wind=clamp((state.speed-11)/31)
    state.bell=clamp(Math.sin(clamp((state.time-bellAt)/.71)*Math.PI))
    return aim(state,soar(state,f))
  }
  function seek(s,pose=true){
    state.s=wrap(s,rail.length)
    if(pose){
      state.distance=state.s
      state.time=state.s/16.25
      state.angle=-.47-state.distance/(.46*gear)
      state.effort=0
      state.coast=0
      state.pressure=0
      state.speed=15.8+Math.max(-rail.at(s,here).x.y,0)*27
      bellAt=-100
    }
    sense()
  }
  function step(dt){
    const a=state
    if(a.paused)return here
    dt*=a.rate*(a.mild?.54:1)
    const force=a.boost?1:0
    a.effort=damp(a.effort,force,force?3.6:1.9,dt)
    a.pressure=damp(a.pressure,a.brake?1:0,a.brake?18:14,dt)
    const grade=-here.x.y
    const descent=Math.max(0,grade)
    const wish=(15.8+a.effort*19.6+30.3*descent+Math.min(0,grade)*5.4)
    a.speed=damp(a.speed,a.brake?4.4:wish,a.brake?2.65:(wish>a.speed?1.17:.85),dt)
    const travel=a.speed*dt
    a.time+=dt
    a.distance+=travel
    a.s=wrap(a.s+travel,rail.length)
    const coasting=grade>.42&&!a.boost || a.brake || a.open>.33
    a.coast=damp(a.coast,coasting?1:0,3.2,dt)
    // A freehub allows the wheel to overrun the chain on steep descents.
    const cadence=Math.min(a.speed/(.46*gear),(124+21*a.effort)*Math.PI/30)
    a.angle-=cadence*dt*(1-a.coast)
    return sense()
  }
  sense()
  return {state,step,here,seek,soundBell}
}
