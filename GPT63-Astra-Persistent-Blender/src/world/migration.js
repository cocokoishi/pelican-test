import {Vector3,Matrix4,Quaternion} from 'three'
import {clamp,rad} from '../ride/rail.js'

// Events are keyed to distance. A slow coast and a sprint see the same
// encounters, with continuous position and tangent through every knot.
// Progress / world position / bank in degrees.
export const passages=[
  {name:'Sounding',breath:[2496,2582],size:17.5,seed:2.38,keys:[
    [2270,64,141,-1131,6],[2442,-80,217,-1051,14],
    [2500,-147,258,-1017,21],[2542,-205,293,-974,3],
    [2593,-276,319,-913,-22],[2651,-332,347,-855,-14],
    [2700,-390,334,-802,8],[2754,-443,303,-735,26],
    [2845,-531,171,-691,14],[3090,-779,55,-564,4]
  ]},
  {name:'Stratus',breath:[2626],size:24.3,seed:6.37,keys:[
    [2265,-93,64,-618,-21],[2475,-258,193,-726,19],
    [2555,-364,326,-784,12],[2600,-411,355,-824,8],
    [2635,-453,353,-858,-26],[2690,-527,301,-894,-34],
    [2750,-577,228,-925,-4],[2830,-643,151,-1013,15],
    [3105,-914,98,-1307,0]
  ]},
  {name:'Rondo',breath:[2867,2912],size:20.6,seed:8.12,keys:[
    [2374,-706,61,-334,0],[2709,-521,154,-615,25],
    [2792,-481,209,-701,31],[2845,-489,249,-757,19],
    [2893,-506,282,-805,-16],[2934,-515,294,-853,-27],
    [2971,-527,288,-895,-9],[3025,-546,258,-952,24],
    [3090,-591,207,-1017,14],[3380,-884,86,-1194,0]
  ]},
  {name:'Alba',breath:[3072,3232,3363],size:25.7,seed:4.11,keys:[
    [2570,-107,103,-1182,-3],[2890,-382,125,-941,-7],
    [3040,-503,215,-888,16],[3092,-541,262,-871,31],
    [3143,-555,291,-888,14],[3194,-570,316,-893,-11],
    [3245,-582,356,-870,-29],[3296,-601,405,-837,-28],
    [3345,-631,441,-792,-8],[3392,-671,453,-749,24],
    [3443,-711,410,-685,37],[3553,-724,262,-605,17],
    [3880,-920,52,-311,0]
  ]},
  {name:'Sprite',breath:[3169,3321],size:12.1,seed:6.041,keys:[
    [2585,-124,79,-938,0],[2896,-318,137,-853,-11],
    [3042,-468,217,-834,16],[3094,-493,234,-852,18],
    [3141,-539,272,-840,-8],[3191,-547,298,-842,-19],
    [3238,-556,348,-821,8],[3299,-557,407,-789,21],
    [3343,-598,432,-741,5],[3398,-655,422,-693,-26],
    [3445,-675,369,-637,16],[3568,-696,187,-508,6],
    [3835,-845,84,-275,0]
  ]}
]

export function castaway(){
  return {p:new Vector3(),x:new Vector3(),q:new Quaternion(),roll:0}
}
const axisX=new Vector3(1,0,0),right=new Vector3(),up=new Vector3()
const basis=new Matrix4(),roll=new Quaternion()
export function passage({keys,slopes},s,state=castaway()){
  let j=0
  while(j<keys.length-2&&keys[j+1][0]<s)j++
  const a=keys[Math.max(0,j-1)],b=keys[j],c=keys[j+1],d=keys[Math.min(keys.length-1,j+2)]
  const width=c[0]-b[0]
  const t=clamp((s-b[0])/width),v=1-t
  const p=t*t*(3-2*t),r=6*t*v
  for(let i=1;i<=4;i++){
    const l=slopes?width*slopes[j][i]:width*(c[i]-a[i])/(c[0]-a[0])
    const h=slopes?width*slopes[j+1][i]:width*(d[i]-b[i])/(d[0]-b[0])
    const value=b[i]+(c[i]-b[i])*p+t*v*(l*v-h*t)
    if(i===4){state.roll=value*rad;continue}
    const speed=(c[i]-b[i])*r+l*v*(1-3*t)+h*t*(3*t-2)
    state.p.setComponent(i-1,value)
    state.x.setComponent(i-1,speed)
  }
  state.x.normalize()
  right.set(-state.x.z,0,state.x.x).normalize()
  up.crossVectors(right,state.x)
  state.q.setFromRotationMatrix(basis.makeBasis(state.x,up,right))
    .multiply(roll.setFromAxisAngle(axisX,state.roll))
  return state
}

export function swim(c,s,time,state=castaway()){
  passage(c,s,state)
  state.phase=c.seed*5.813+s*(.033+.27/c.size)+time*.17
  state.power=.799+.141*Math.cos(state.phase*.589+c.seed)
  state.bank=.42*state.roll+.031*Math.sin(state.phase*.37)
  state.q.multiply(roll.setFromAxisAngle(right.set(0,0,1),.053*Math.cos(state.phase-1.8)))
  return state
}
