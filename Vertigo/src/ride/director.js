import {Vector3,PerspectiveCamera,Quaternion} from 'three'
import {rad,clamp,smooth,wrap} from './rail.js'
import {damp} from './motor.js'

// A continuous dolly along the rail. Each line is a keyframe
// in metres, yaw, elevation, frustum height, roll, lens and lead.
const reel=[
  [0,22,3.01,3.79,5,40,.085],
  [63,31,5.2,3.66,7,38,.093],
  [118,-13,11,4.06,3,45,.22],
  [182,-66,12,4.89,-4,53,.6],
  [263,-86,8,5.67,2,66,1.03],
  [387,-53,19,5.32,-12,57,.72],
  [510,-29,8,4.13,-4,44,.21],
  [646,14,5.6,3.78,6,44,.10],
  [743,42,1.6,4.13,4,42,.17],
  [874,5,7,4.49,0,44,.3],
  [1023,-70,12,5.21,-10,56,.9],
  [1143,-86,21,6.83,-5,58,1.19],
  [1267,-43,6,4.24,3,47,.3],
  [1395,6,1,3.87,-4,37,.15],
  [1544,38,11,4.39,-8,39,.03],
  [1661,-21,6,4.8,3,52,.46],
  [1764,-69,14,5.81,4,63,1.18],
  [1857,-88,10,6.66,2,65,1.24],
  [1974,-66,18,5.21,6,63,.75],
  [2079,-37,5.5,4.09,9,55,.21],
  [2207,11,8,3.78,5,42,.06],
  [2393,45,12,3.86,-6,40,.02],
  [2520,18,8,4.46,-2,48,.25],
  [2691,-36,15,6.22,-3,51,.42],
  [2816,-72,17,5.29,-2,55,.53],
  [2960,-16,8,4.02,6,41,.28],
  [3138,32,5,3.82,4,40,.02],
  [3327,57,13,4.7,-5,45,0],
  [3470,21,8,4.12,6,41,.27],
  [3592,-42,17,4.4,-5,51,.51],
  [3758,-83,10,5.44,-3,61,.99],
  [3916,-63,15,6.11,-5,62,.84],
  [4066,-37,4,4.21,6,50,.42],
  [4178,10,7,3.62,5,41,.07],
  [4391,36,9,4.04,7,41,.04],
  [4527,-28,21,5.85,-6,55,.56],
  [4678,-74,10,5.53,4,63,.92],
  [4816,-22,5,4.21,4,41,.19],
  [4978,31,8,3.71,3,40,.09],
  [5160,4,6,4.47,-3,46,.17],
  [5332,-56,22,6.52,-4,57,.65],
  [5477,-68,10,5.22,0,49,.78],
  [5632,-8,11,4.06,5,42,.21],
  [5738.706232,22,3.01,3.79,5,40,.085]
]
const side=[0,19,7,3.79,4,39,.065], chase=[0,-81,12,4.68,0,62,1.01]
const worldUp=new Vector3(0,1,0)
function sample(s,out){
  let i=1
  while(i<reel.length-1&&reel[i][0]<s)++i
  const a=reel[i-1],b=reel[i]
  const u=clamp((s-a[0])/(b[0]-a[0]))
  const w=smooth(u)
  for(let n=1;n<7;n++)out[n]=a[n]+(b[n]-a[n])*w
}
export function director(){
  const cam=new PerspectiveCamera(45,1.4,.055,3200)
  const params=side.slice(),target=side.slice()
  const focus=new Vector3(),up=new Vector3(),dir=new Vector3(),offset=new Vector3()
  const input={mode:0,yaw:0,elevation:0,zoom:1,hold:false,orbit:0}
  let init=true
  function reset(){
    init=true
    input.orbit=input.elevation=input.yaw=0
    input.zoom=1
  }
  function update(a,f,dt){
    sample(a.s,target)
    const mode=a.mild?1:input.mode
    if(input.hold)input.orbit=2.8
    else if(!a.paused)input.orbit-=dt
    if(input.orbit<=0){
      input.yaw=damp(input.yaw,0,2,dt)
      input.elevation=damp(input.elevation,0,2,dt)
      input.zoom=damp(input.zoom,1,2,dt)
    }
    for(let i=1;i<=6;i++){
      const goal=mode===0?target[i]:mode===1?side[i]:chase[i]
      params[i]=init?goal:damp(params[i],goal,7,dt)
    }
    init=false
    const motion=a.mild?0:1
    const t=a.time,fast=a.effort*motion
    const az=params[1]*rad+input.yaw+.013*Math.sin(t*1.39)*motion
    const el=clamp(params[2]*rad+input.elevation+(a.mild?0:.011*Math.sin(t*1.71)),.022,1.36)
    const viewHeight=params[3]*(1+.052*fast)
    const fov=params[5]+fast*10
    const roll=motion*(params[4]*rad+.022*Math.sin(t*1.08)+a.turn*.053)
    const lead=params[6]*Math.max(0,1-Math.abs(input.yaw))
    cam.fov=fov
    cam.updateProjectionMatrix()
    const size=Math.max(viewHeight,3.76/Math.max(.34,cam.aspect))
    const distance=input.zoom*size/(2*Math.tan(fov*rad*.5))
    focus.copy(f.p).addScaledVector(f.y,1.341+.048*motion*Math.sin(.99*t)).addScaledVector(f.x,lead)
    dir.copy(f.z).multiplyScalar(Math.cos(az)).addScaledVector(f.x,Math.sin(az))
    offset.copy(dir).multiplyScalar(Math.cos(el)).addScaledVector(f.y,Math.sin(el))
    cam.position.copy(focus).addScaledVector(offset,distance)
    up.copy(f.y)
    if(a.mild)up.lerp(worldUp,.34)
    else if(f.y.y>.5)up.lerp(worldUp,.31*Math.min(1,(f.y.y-.5)*2))
    cam.up.copy(up).normalize()
    cam.lookAt(focus)
    cam.rotateZ(roll)
    cam.updateMatrixWorld()
    return cam
  }
  return {cam,input,update,reset}
}
