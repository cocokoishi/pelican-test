// Edit decisions use rendered seconds. Each take has five fixed mechanical
// substeps per frame. All atmosphere, flight and suspension effects run in
// the same world coordinates and at the same time as the interactive ride.
import {makeRail} from '../../src/ride/rail.js'
import {director} from '../../src/ride/director.js'
import {gear} from '../../src/actor/transmission.js'
import {motor} from '../../src/ride/motor.js'

export const fps=24
const substeps=5
const takes=[
  {name:'return',  duration:6,  s:5703.55},
  {name:'dive',    duration:6,  s:118,  effort:.4,  power:0, mount:3.125},
  {name:'pod',     duration:4.5,s:763},
  {name:'gates',   duration:3.5,s:1165},
  {name:'sun',     duration:2.5,s:1550, effort:1,   power:0},
  {name:'loop',    duration:7.5,s:1766, effort:1,   power:0},
  {name:'migration',duration:7.5,s:2535,effort:.05, power:3.02},
  {name:'cascade', duration:2.5,s:2876, effort:.35},
  {name:'roll',    duration:5.5,s:3736, effort:1,   power:0},
  {name:'moon',    duration:3.5,s:4130, effort:.16},
  {name:'lanterns',duration:2,  s:4379, effort:1,   power:0},
  {name:'fjord',   duration:4,  s:4509, effort:1,   power:0},
  {name:'airmail', duration:4,  s:4966, effort:.5,  power:0},
  {name:'hall',    duration:4,  s:5334, effort:1,   power:0}
]

function take(rail,{name,duration,s,effort=0,power=Infinity,mount=Infinity}){
  const ride=motor(rail)
  const lens=director(rail)
  const results=[]
  const a=ride.state
  const dt=1/(fps*substeps)
  ride.seek(s)
  if(name==='return'){
    // Rewind the origins of wind, sunlight and pedals together so that
    // frame zero matches the interactive opening, even across the join.
    a.time=-2
    a.distance=10*Math.PI*.46*gear-(rail.length-a.s)
    a.angle=-.47-a.distance/(.46*gear)
  }
  a.effort=effort
  a.speed+=19.6*effort
  a.boost=power<=0
  lens.cam.aspect=16/9
  const end=duration*fps
  const under=mount*fps
  for(let frame=0;frame<end;frame++){
    if(frame===under){
      lens.reset()
      lens.input.mode=3
    }
    const cam=lens.update(a,ride.here,0)
    const label=frame<under?name:'handlebar'
    results.push({
      label,chapter:rail.actAt(a.s),a:{...a},
      eye:cam.position.toArray(),rotation:cam.quaternion.toArray(),fov:cam.fov,
      mount:!!cam.userData.onboard
    })
    for(let tick=0;tick<substeps;tick++){
      a.boost=(frame+tick/substeps)/fps>=power
      ride.step(dt)
      lens.update(a,ride.here,dt)
    }
  }
  return results
}
export function storyboard(){
  const rail=makeRail()
  const [loop,...shots]=takes.map(shot=>take(rail,shot))
  // The last two seconds and opening four are one unbroken camera move.
  const frames=loop.slice(2*fps).map(f=>({...f,label:'cielo'}))
  frames.push(...shots.flat(),...loop.slice(0,2*fps))
  const order=[]
  let shot
  for(let i=0;i<frames.length;i++){
    const item=frames[i]
    if(!shot||item.label!==shot.label){
      shot={label:item.label,first:i,last:i,chapter:item.chapter}
      order.push(shot)
    }
    shot.last=i
  }
  return {frames,order,fps}
}
