import {onboard} from './onboard.js'
import {Vector3,PerspectiveCamera} from 'three'
import {rad,clamp,smooth,ease} from './rail.js'
import {damp} from './motor.js'

// A continuous dolly along the rail. Each line is a keyframe
// in metres, yaw, elevation, frustum height, roll, lens and lead.
const reel=[
  [0,17.94,3.73,3.524,-1.6,19.671,.114],
  [61,24,7.1,3.446,.61,21,.112],
  [118,-13,8.7,3.613,1,24,.19],
  [182,-66,12,4.89,-4,53,.6],
  [263,-86,8,5.67,2,66,1.03],
  [387,-53,19,5.32,-12,57,.72],
  [510,-29,8,4.13,-4,44,.21],
  [646,14,5.6,3.78,6,44,.10],
  [743,42,1.6,4.13,4,42,.17],
  [874,5,7,4.49,0,44,.3],
  [1023,-70,10,5.21,-10,56,.9],
  [1119,-83,4,5.91,-5,61,.96],
  [1177,-89,5,5.81,-2,65,.92],
  [1267,-43,6,4.24,3,47,.3],
  [1373,8,3,3.89,-4,39,.16],
  [1489,-24,9,4.26,-3,54,.3],
  [1540,-42,-3.5,5.19,5,57,.47],
  [1611,-69,-5.,5.46,7,59,.72],
  [1681,-61,5,4.98,3,56,.38],
  [1764,-69,14,5.81,4,63,1.18],
  [1822,-88,14,6.48,3,62,.91],
  [1906,-24,2,4.12,1,46,.36],
  [1984,-78,12,5.84,6,63,.99],
  [2079,-37,5.5,4.09,9,55,.21],
  [2163,68,0,4.13,6,50,-.13],
  [2220,81,-5,4.77,-4,55,-.32],
  [2359,32,9,3.86,-6,40,.02],
  [2518,18,8,4.46,-2,48,.25],
  [2560,-29,9,4.511,-3,49,.28],
  [2593,-64,12,4.68,-5,54,.32],
  [2635,-91,20,4.92,-6,58,.28],
  [2688,-144,12,4.47,2,53,-.12],
  [2733,-128,4,4.81,4,51,.18],
  [2816,-72,17,5.29,-2,55,.53],
  [2960,-16,8,4.02,6,41,.28],
  [3138,11,2,4.1,4,43,.25],
  [3215,61,12,4.16,-5,47,-.04],
  [3327,67,11,4.71,-5,49,-.21],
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
  [4943,21,8,4.17,3,42,.08],
  [4978,55,8,4.471,3,46,.09],
  [5028,86,11,4.58,1,47,-.099],
  [5086,29,19,4.33,2,46,.21],
  [5160,4,6,4.47,-3,46,.17],
  [5241,-44,9,5.983,-3,57,.61],
  [5307,-72,-4.77,6.812,-5,64,1.056],
  [5358,-68,2.89,6.194,-2,67,1.025],
  [5398,-63,10.32,5.49,4,59,.782],
  [5431,-46,9.261,5.029,3,52,.73],
  [5482,-68,10,5.22,0,49,.78],
  [5632,-8,11,4.06,5,42,.21],
  [5738.706232,17.94,3.73,3.524,-1.6,19.671,.114]
]
const side=[0,19,8,3.53,1,20.81,.078], chase=[0,-81,12,4.68,0,62,1.01]
const worldUp=new Vector3(0,1,0)
function sample(s,out){
  let i=1
  while(i<reel.length-1&&reel[i][0]<s)++i
  const a=reel[i-1],b=reel[i]
  const u=clamp((s-a[0])/(b[0]-a[0]))
  const w=smooth(u)
  for(let n=1;n<7;n++)out[n]=a[n]+(b[n]-a[n])*w
}
export function director(rail){
  const cam=new PerspectiveCamera(45,1.4,.055,3200)
  const params=side.slice(),target=side.slice()
  const focus=new Vector3(),up=new Vector3(),dir=new Vector3(),offset=new Vector3()
  const poles=[[-.23,2.767,0],[.346,2.683,0],[1.45,2.25,0],[-1.46,2.38,0],[-1.29,1.88,0]]
  for(const axle of [-.775,.775]){
    for(let i=0;i<12;i++)poles.push([axle+.46*Math.sin(Math.PI*i/6),.46-.46*Math.cos(Math.PI*i/6),0])
  }
  const right=new Vector3(),vertical=new Vector3(),back=new Vector3(),delta=new Vector3()
  const front=new Vector3(),cross=new Vector3(),loopZ=new Vector3(0,0,-1)
  const input={mode:0,subject:0,yaw:0,elevation:0,zoom:1,hold:false,orbit:0}
  let init=true
  function reset(){
    init=true
    input.orbit=input.elevation=input.yaw=0
    input.zoom=1
  }
  // Solve the perspective inequalities for a dolly distance which keeps
  // the crest above the wheel and both tyres clear of the instrument strip.
  function framing(f,lowerBound,tan){
    cam.updateMatrixWorld()
    cam.matrixWorld.extractBasis(right,vertical,back)
    let result=lowerBound
    for(const [x,y,z] of poles){
      delta.subVectors(f.p,focus).addScaledVector(f.x,x).addScaledVector(f.y,y).addScaledVector(f.z,z)
      const h=delta.dot(vertical)
      const extent=Math.max(h/(h>0?.851:-.729),Math.abs(delta.dot(right))/.88/cam.aspect)
      result=Math.max(result,extent/tan+delta.dot(back))
    }
    return result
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
    // A new tracking view owns the camera again. Clear the previous
    // macro pass before deciding whether it needs another reflection.
    cam.userData.detailDistance=0
    cam.userData.instrument=0
    cam.userData.aperture=0
    cam.userData.onboard=mode===3&&!input.subject
    if(cam.userData.onboard){
      init=true
      return onboard(cam,f,a,input)
    }
    for(let i=1;i<=6;i++){
      const goal=mode===0?target[i]:mode===1?side[i]:chase[i]
      params[i]=init?goal:damp(params[i],goal,7,dt)
    }
    init=false
    const motion=a.mild?0:1
    const t=a.time,fast=a.effort*motion
    const az=params[1]*rad+input.yaw+.013*Math.sin(t*1.39)*motion
    const el=clamp(params[2]*rad+input.elevation+(a.mild?0:.011*Math.sin(t*1.71)),input.hold||input.orbit>0?.022:-.096,1.36)
    const viewHeight=params[3]*(1+.052*fast+.206*a.open)
    const fov=params[5]+fast*7
    const roll=motion*(params[4]*rad+.022*Math.sin(t*1.08)+a.turn*.053)
    const lead=params[6]*Math.max(0,1-Math.abs(input.yaw))*clamp(cam.aspect,.39,1)
    cam.fov=fov
    cam.updateProjectionMatrix()
    const size=Math.max(viewHeight,(3.38+3.65*a.open)/Math.max(.34,cam.aspect))
    const tan=Math.tan(fov*rad*.5),distance=size/(2*tan)
    focus.copy(f.p).addScaledVector(f.y,1.289+.026*motion*Math.sin(.99*t)+.118*a.open).addScaledVector(f.x,lead)
    up.copy(f.y)
    front.copy(f.x)
    cross.copy(f.z)
    if(a.mild){
      // A level horizon through the entire inversion. Bridge the two
      // vertical tangents using the horizontal axis of the loop.
      const loop=ease(1668,1787,a.s)*(1-ease(2026,2134,a.s))
      cross.crossVectors(f.x,worldUp).normalize().lerp(loopZ,loop).normalize()
      front.crossVectors(worldUp,cross)
      up.copy(worldUp)
    }
    dir.copy(cross).multiplyScalar(Math.cos(az)).addScaledVector(front,Math.sin(az))
    offset.copy(dir).multiplyScalar(Math.cos(el)).addScaledVector(up,Math.sin(el))
    cam.position.copy(focus).addScaledVector(offset,distance)
    if(!a.mild&&f.y.y>.5)up.lerp(worldUp,.31*Math.min(1,(f.y.y-.5)*2))
    cam.up.copy(up).normalize()
    cam.lookAt(focus)
    cam.rotateZ(roll)
    const safe=framing(f,distance,tan)
    let travel=safe
    if(a.open>0){
      const ceiling=2.842+1.171*a.stroke
      for(const z of [-1,1])for(const x of [-1.166,.439])for(const y of [.84-.35*a.stroke,ceiling]){
        delta.subVectors(f.p,focus).addScaledVector(f.x,x).addScaledVector(f.y,y)
             .addScaledVector(f.z,z*(.332+2.47*a.open))
        const h=delta.dot(vertical)
        const width=Math.abs(delta.dot(right))/.917/cam.aspect
        travel=Math.max(travel,Math.max(width,h/(h>0?.833:-.71))/tan+delta.dot(back))
      }
    }
    travel=safe+(travel-safe)*ease(0,.873,a.open)
    const wanted=travel*input.zoom
    // On portrait displays maintain framing by shortening the lens
    // as it enters a raked support, a sharp bend or the water channel.
    const pillars=ease(1627,1703,a.s)*(1-ease(2122,2226,a.s))
    const spiral=ease(3664,3750,a.s)*(1-ease(3930,4011,a.s))
    const inlet=ease(609,681,a.s)*(1-ease(1302,1373,a.s))
    const radius=14.82-7.31*Math.max(pillars,spiral)-3.041*inlet
    const padding=2.4
    const k=clamp((wanted-radius+padding)/(2*padding))
    const distanceToEye=wanted-padding*k*k-Math.max(0,wanted-radius-padding)
    if(distanceToEye<wanted){
      let cone=tan*wanted/distanceToEye
      // Re-solve for points away from the focal plane. A simple dolly
      // zoom preserves subject size only on that plane.
      if(input.zoom>=1){
        for(const [x,y,z] of poles){
          delta.subVectors(f.p,focus).addScaledVector(f.x,x).addScaledVector(f.y,y).addScaledVector(f.z,z)
          const v=delta.dot(vertical),h=delta.dot(right)
          const extent=Math.max(v/(v>0?.851:-.729),Math.abs(h)/.88/cam.aspect)
          cone=Math.max(cone,extent/Math.max(.41,distanceToEye-delta.dot(back)))
        }
      }
      cam.fov=Math.min(97,2*Math.atan(cone)/rad)
      cam.updateProjectionMatrix()
    }
    cam.position.copy(focus).addScaledVector(offset,distanceToEye)
    cam.updateMatrixWorld()
    // CoC in image heights. The virtual lens opens for the longer
    // tracking shots and closes through the two very wide descents.
    cam.userData.cinematicDistance=distanceToEye-.095
    cam.userData.cinematicIris= .00081+.00457*ease(56,18,fov)
    return cam
  }
  return {cam,input,update,reset}
}
