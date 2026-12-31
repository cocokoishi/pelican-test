import {sloop,channelMark} from './yachts.js'
import {floatingBody} from './swell.js'
import {Matrix4} from 'three'
import {TAU,cos,sin,v,mount} from './workshop.js'
import {random} from '../air/noise.js'

// High points of a chain of chalk headlands. Base radius and height are
// authored in world metres so the same data can feed the littoral mask.
export const stacks=[
  [292,-161,18,16],[311,-126,11,15],[279,-227,24,18],[310,-241,15,11],
  [357,-170,9,7],[438,-124,25,29],[467,-138,27,17],[487,-246,25,21],
  [465,-300,9,6],[500,-348,18,15],[360,-167,4,5],[331,-279,28,18],
  [256,-335,17,8],[264,-501,11,11],[239,-532,9,7],[271,-575,19,16],
  [291,-612,20,17],[322,-598,16,19],[328,-571,9,11],[459,-691,21,14],
  [305,-722,13,15],[281,-745,22,12],[397,-847,26,7],[449,-852,11,12]
]
export const fleet=[
  [412,-249,1.011],[397,-321,.82],[293,-431,.8],[379,-465,.897],
  [440,-743,1.07],[305,-783,1.013],[374,-755,.841]
]

export function coast(work,rail){
  const shoals=[]
  // Flat benches, exposed limestone and scattered spalls. A cluster
  // shares the broad geological strike, but not a uniform silhouette.
  for(const [index,[x,z,r,h]] of stacks.entries()){
    const randomAt=random(1734+61713*index)
    const heading=1.137+.419*Math.sin(x*.031+z*.017)
    function shelf(type,ox,oz,radius,depth,height,yaw){
      const m=mount([x+ox,-Math.min(.231,.091*height),z+oz],yaw)
        .scale(v(radius,height,depth))
      work.reef?.(type,m,Math.max(radius,depth))
    }
    shelf(0,0,0,r*.831,.998*r,h*.331,heading+index%2*Math.PI)
    const count=5+Math.floor(r*.29)
    for(let j=0;j<count;j++){
      const a=TAU*randomAt()
      const dist=r*(.88*randomAt()**.667)
      const rx=Math.min(r-dist+.128*r,r*(.17+.496*randomAt()**1.71))
      const size=(.516+.61*randomAt())*rx
      shelf(1,dist*cos(a),dist*sin(a),size*.859,size,
        size*(.331+.482*randomAt()),heading+Math.PI*j+.465*(randomAt()-.5))
    }
    shoals.push([x,z,r*.917])
  }
  const rot=new Matrix4()
  const r=random(21214)
  work.fleet=[]
  for(let i=0;i<fleet.length;i++){
    const [x,z,S]=fleet[i],phase=TAU*r(),angle=(i%3)*.65+.172
    const float=floatingBody(angle,8.6*S,2.73*S)
    const course=t=>4.51*S*sin(t*.24+phase)
    work.fleet.push({x,z,scale:S,angle,course})
    function sway(m,t){
      const dist=course(t)
      const sea=float(x+dist*cos(angle),z-dist*sin(angle),t)
      return m.multiply(rot.makeTranslation(dist/S,sea.height/S,0))
        .multiply(rot.makeRotationX(.126-sea.dZ+.045*sin(1.71*t+phase)))
        .multiply(rot.makeRotationZ(sea.dX))
    }
    const base=mount([x,0,z],angle,S)
    work.place('sailboat'+i%4,b=>sloop(b,i%4,true),base,89,0,sway)
    work.place('distant hull'+i%4,b=>sloop(b,i%4,false),base,460,89,sway)
  }
  work.marks=[]
  for(const [s1,s2] of [[733,873],[1164,1263]])for(let s=s1;s<s2;s+=48){
    const f=rail.at(s)
    for(const sign of [-1,1]){
      const q=f.p.clone().addScaledVector(f.z,(9.5+r()*4.07)*sign)
      const float=floatingBody(s,.63,.63)
      work.marks.push({x:q.x,z:q.z})
      work.place('buoy',channelMark,mount([q.x,0,q.z],s,1),196,0,(m,t)=>{
        const h=float(q.x,q.z,t)
        return m.multiply(rot.makeTranslation(0,h.height,0))
          .multiply(rot.makeRotationX(-h.dZ+.084*sin(t*2+s)))
          .multiply(rot.makeRotationZ(h.dX))
      })
    }
  }
  return shoals
}
