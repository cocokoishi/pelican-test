import {v,Y,TAU,PI,sin,cos,mixColor,mount,colors as C} from './workshop.js'
import {random} from '../air/noise.js'
import {beacons} from './beacons.js'

// Organ-pipe basalt rims the depression. Negative depths all disappear
// into cloud. The few cut tops carry the coast pilots' navigation lamps.
// x, capital height, z, width, lantern
export const headlands=[
  [-852,314,-699,9,0],[-814,329,-732,13,.958],[-782,303,-713,8,0],
  [-765,319,-696,6,0],[-738,273,-689,12,0],
  [-871,293,-632,8,.785],[-849,305,-606,8,1.06],[-813,284,-579,9,.882],
  [-853,311,-677,7,.836],
  [-866,379,-752,22,1.394],[-898,357,-717,19,0],
  [-910,351,-670,9,.89],[-938,333,-637,31,0],
  [-927,355,-593,26,1.21],[-901,318,-562,19,0],
  [-872,317,-545,15,1.03],[-846,286,-532,13,0],
  [-822,303,-523,12,.911],[-794,310,-509,10,0],
  [-967,371,-632,18,0],[-949,348,-709,16,0],
  [-928,288,-546,18,0],[-965,298,-571,16,1.27]
]

function jointedRock(b,seed,detail){
  const rand=random(61893+seed*93)
  const rings=detail?7:4
  const edge=1/(1.73205*rings+.741)
  const drift=rand()*TAU
  const leanX=.197*cos(drift),leanZ=.197*sin(drift)
  for(let i=-rings;i<=rings;i++)for(let j=-rings;j<=rings;j++){
    const x=(i+.5*j)*1.73205*edge,z=1.5*j*edge
    const d=Math.hypot(x,z)
    const angle=Math.atan2(z,x)
    if(d>1.069+.046*cos(angle*6.))continue
    const half=edge*(1.01+.092*rand())
    const pitch=rand()
    const h=-Math.pow(Math.max(0,d-.186),1.376)*(.362+.316*rand())-.056*pitch
    const top=d<.248?-.008*rand():h+.0132*cos(angle*6.3)
    const scale=1.+.27*d
    const tone=mixColor(0x586776,0x8291aa,rand())
    const pit=mixColor(0x223744,tone,.458)
    const facets=[]
    const shiftX=rand()*.04,shiftZ=rand()*.026
    const layers=detail?[[0,1],[.07,.909],[.317,.93],[.727,.916],[.956,.883],[.969,.914],[.994,.931],[1,.758]]:
      [[0,1],[.75,.916],[.992,.921],[1,.791]]
    for(const [level,s] of layers){
      const f=1.-level
      const a=x*(1+f*.217)+leanX*f+.066*shiftX
      const c=z*(1+f*.217)+leanZ*f+.066*shiftZ
      const y=-f+top*level
      const poly=[]
      for(let k=0;k<6;k++){
        const t=(k+.5)*PI/3
        const r=half*(s+(.157*rand()-.076))*(1+f*(scale-1))
        const bump=level>.98?(rand()-.5)*.007:0
        poly.push(v(a+cos(t)*r,y+bump,c+sin(t)*r))
      }
      if(facets.length){
        const old=facets.at(-1)
        for(let k=0;k<6;k++){
          const n=(k+1)%6
          // Keeping the normals split gives these blocks their naturally
          // faceted highlights even at the distant level.
          // Below a closed neighbour the whole column is occluded.
          // Trimming those faces avoids many layers of fragments in a
          // low tracking shot while preserving every exposed edge.
          const toneAtFoot=level<.08?.392:.783+.061*rand()
          const turn=(k+1)*PI/3
          const neighbour=Math.hypot(x+edge*1.73205*cos(turn),z+edge*1.73205*sin(turn))
          const cutoff=neighbour>1.02?-1:-.124-.762*Math.pow(Math.max(.0,neighbour-.186),1.376)
          if(poly[k].y<cutoff)continue
          const cut=(p,q)=>p.y>=cutoff?p:p.clone().lerp(q,(cutoff-p.y)/(q.y-p.y))
          b.quad(cut(old[k],poly[k]),poly[k],poly[n],cut(old[n],poly[n]),
            level<.472?pit:tone,29,toneAtFoot)
        }
      }
      facets.push(poly)
    }
    const surface=facets.at(-1)
    const tip=v(x+.066*shiftX,top,z+.066*shiftZ)
    for(let k=0;k<6;k++)b.quad(surface[k],tip,surface[(k+1)%6],null,
      mixColor(0x586678,0x99abc1,rand()),29)
  }
}

const lapis=0x0a2c42
function pilotLamp(b){
  const rim=(y,r,h,color=C.gold,m=10)=>b.drum(0,y,0,r,h,color,m,18)
  rim(-.518,[2.157,1.718],2.664,lapis,1)
  rim(.816,2.284,.409)
  rim(1.278,[2.191,1.46],.641,lapis,1)
  rim(1.591,1.743,.251)
  rim(2.511,[1.409,1.151],1.603,C.peacock,1)
  rim(3.109,1.693,.213)
  rim(3.388,1.459,.293,lapis,1)
  rim(3.689,1.773,.323)
  rim(4.697,.796,1.764,C.paleGold,7)
  rim(5.683,1.291,.28)
  rim(6.021,[1.751,.491],.698,C.peacock,1)
  rim(6.414,.51,.159)
  rim(6.764,[.314,.059],.971,C.gold,10)
  b.sphere([0,7.291,0],.138,C.cream,7,9)
  for(let j=0;j<8;j++){
    const a=TAU*j/8
    b.scope([0,0,0],a,1,()=>{
      b.rod([0,.932,1.977],[0,3.764,1.539],[.147,.075],C.gold,10,6)
      b.rod([0,3.758,1.129],[0,5.535,1.129],.074,lapis,1,6)
      b.box([0,2.36,1.371],.129,1.347,.094,C.paleGold,7)
      b.rod([0,5.739,1.658],[0,6.413,.413],.045,C.brass,10,5)
    })
  }
  for(let k=0;k<5;k++)b.ring([0,4.19+.239*k,0],Y,.826,.029,C.cream,7,26,5)
  for(const s of [-1,1])b.ring([0,4.658,0],v(.41,s*.874,.27),1.764,.04,C.gold,10,42,6)
  b.ring([0,4.698,0],Y,2.331,.029,C.gold,10,44,6)
  for(let i=0;i<24;i++){
    const k=i*TAU/24
    b.sphere([2.331*cos(k),4.698,2.331*sin(k)],i%6?.069:.175,
      i%6?C.gold:C.cream,i%6?10:7,8)
  }
}

export function caldera(work,u){
  const lights=[]
  for(const [i,[x,y,z,width,lantern]] of headlands.entries()){
    const anchor=mount([x,y,z],1.73214*i).scale(v(width,y-112,width))
    const seed=i%4
    for(const close of [false,true]){
      work.place('prisms'+seed+close,b=>jointedRock(b,seed,close),anchor,close?91:727,close?0:91)
    }
    if(lantern){
      work.place('pilot lamp',pilotLamp,mount([x,y,z],1.32*i,lantern),512)
      lights.push([v(x,y+4.72*lantern,z),[1.745,1.038,.445],12.33*lantern,i*.29,1.52,469])
    }
  }
  return beacons(u,lights)
}
