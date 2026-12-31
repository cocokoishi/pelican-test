// The two pilots bank around the island chain. They cross below the
// railway on the descent, fan out and meet above the second jump.
// World space knots: rail progress, easting, height, southing, bank.
import {passage,castaway} from './migration.js'

export const routes=[
  {name:'Vermilion',size:3.1,paint:0,keys:[
    [4230,-1120,417,-618,-8],[4431,-825.944,246,-284.944,13],
    [4495,-780,165,-182,-17],[4548,-779,129,-136,-24],
    [4596,-756,84,-96,-31],[4636,-718,77,-84,-9],
    [4680,-660,119,-82,19],[4720,-608,149,-65,14],
    [4784,-527,173.972,-38.972,-33],[4838,-442,196,-128,-43],
    [4882,-463,221,-194,-42],[4927,-527,235,-191,-43],
    [4973,-506,248,-130,-21],[4996,-467,258,-88,8],
    [5016,-459.944,270.2,-50,16],[5034,-466,286.3,-32,27],
    [5066,-478,318,15,38],[5119,-571,377,98,-11],
    [5320,-692,458,562,-8]
  ]},
  {name:'Saffron',size:3.07,paint:1,keys:[
    [4250,-617,406,-624,-11],[4440,-732,213,-304,-18],
    [4517,-749,166,-184,11],[4574,-744,122,-112,-24],
    [4622,-723,96,-56,-21],[4666,-681,124,-23,-33],
    [4707,-639,142,-18,-25],[4754,-584,151,-47,-14],
    [4813,-493,188,-83,-18],[4857,-425,266,-134,-36],
    [4899,-435,342,-211,-52],[4938,-512,341,-220,-44],
    [4965,-514,316,-160,-31],[4990,-463,295,-106,-17],[5015,-453,303.8,-63,-14],
    [5036,-440,312.5,-41,-16],[5058,-412,333.8,-15,-36],
    [5137,-281,359,78,-18],[5350,54,421,318,9]
  ]}
]

const before=castaway(),after=castaway()
export function fly(route,s,t,state=castaway()){
  passage(route,s,state)
  passage(route,s-3,before)
  passage(route,s+3,after)
  const phase=route.paint*2.91
  const rollRate=(after.roll-before.roll)/6
  const climb=after.x.y-before.x.y
  const turn=after.x.z*before.x.x-after.x.x*before.x.z
  state.phase=phase+t*(route.paint?153.78:147.57)
  state.pitch=.062+climb*.61+.016*Math.sin(t*1.45+phase)
  state.yaw=.24*turn-.096*state.roll
  state.aileron=rollRate*4.74+.009*Math.sin(t*2.761+phase)
  return state
}

// Natural cubic in progress, including bank. Match the second derivative
// at knots so that the airframes do not snap into a new angular velocity.
function derivatives(keys){
  const n=keys.length
  const slopes=keys.map(()=>new Float64Array(5))
  const off=new Float64Array(n)
  for(let j=0;j<n;j++){
    const left=j?keys[j][0]-keys[j-1][0]:0
    const right=j<n-1?keys[j+1][0]-keys[j][0]:0
    const a=j===0?0:j===n-1?1:right/(left+right)
    const f=1/(2-(j===0?0:a*off[j-1]))
    off[j]=(1-a)*f
    for(let i=1;i<=4;i++){
      const m=left?(keys[j][i]-keys[j-1][i])/left:0
      const p=right?(keys[j+1][i]-keys[j][i])/right:0
      const rhs=3*(a*m+(1-a)*p)
      slopes[j][i]=(rhs-(j===0?0:a*slopes[j-1][i]))*f
    }
  }
  for(let j=n-2;j>=0;j--)for(let i=1;i<=4;i++)slopes[j][i]-=off[j]*slopes[j+1][i]
  return slopes
}
for(const route of routes)route.slopes=derivatives(route.keys)
