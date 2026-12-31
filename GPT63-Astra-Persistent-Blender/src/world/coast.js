import {Matrix4} from 'three'
import {TAU,PI,cos,sin,abs,v,X,Y,Z,mount,colors as C,mixColor} from './workshop.js'
import {random} from '../air/noise.js'
import {lighthouse,pennant} from './port.js'

// High points of a chain of chalk headlands. Base radius and height are
// authored in world metres so the same data can feed the littoral mask.
export const stacks=[
  [188,-252,54,102,1],[226,-277,32,52],[265,-250,8,26],[286,-272,14,42],
  [339,-259,31,59,2],[378,-249,13,29],[367,-219,7,13],
  [445,-115,41,54],[494,-134,49,75,1],[494,-232,25,35],[473,-213,9,17],
  [465,-298,11,23],[493,-353,29,49],[529,-352,41,67,2],
  [361,-170,15,15],[341,-315,16,25],[292,-315,27,39,1],[250,-341,37,57],
  [218,-394,54,61,2],[218,-454,32,48],[229,-487,23,63],
  [261,-499,7.5,21],[232,-530,33,87,1],[258,-572,23,57],[281,-608,22,33],
  [319,-602,17,64],[331,-638,9,28],[357,-627,6,13],[388,-557,13,46],
  [425,-530,33,88,2],[485,-609,54,101],[465,-691,29,45],[482,-745,31,54,1],
  [289,-730,23,61],[291,-685,21,31,2],[238,-738,49,92],[201,-779,45,73],
  [398,-817,38,45],[456,-847,39,87],[399,-752,8,28],
  [640,-390,105,152],[630,-570,120,178],[764,-611,128,216],
  [84,-424,93,119],[116,-586,74,132,1],[62,-649,85,149],
  [-30,-496,86,177],[377,69,87,124],[180,77,46,49],[611,-129,72,80],
  [19,-738,68,135],[-84,-687,62,108]
]
export const fleet=[
  [413,-253,1.05],[378,-304,1.48],[384,-278,.636],[397,-321,.76],
  [413,-369,.96],[379,-350,.63],[336,-370,.95],[299,-387,.762],
  [301,-411,1.059],[293,-431,.8],[281,-450,1.024],[378,-631,.897],
  [365,-685,.82],[388,-724,.702],[335,-699,.648],[424,-740,1.391],
  [303,-781,1.15],[374,-755,1.23]
]

function hull(b,c){
  const profile=[[-4.84,.19,.82],[-4.09,.97,.937],[-2.1,1.37,.766],[0,1.47,.721],
    [2.16,1.149,.815],[3.912,.602,.999],[5.216,.01,1.297]]
  for(const s of [-1,1])for(let i=1;i<profile.length;i++){
    const [x1,w1,h1]=profile[i-1],[x2,w2,h2]=profile[i]
    const p=v(x1,h1,w1*s),q=v(x2,h2,w2*s)
    const lower=v(x1,-.501,.69*w1*s),next=v(x2,-.501,.69*w2*s)
    if(s===1)b.quad(lower,next,q,p,c,3)
    else b.quad(next,lower,p,q,c,3)
    b.quad(p,[x1,.788,0],[x2,.788,0],q,C.plank,3)
    b.rod(p,q,.072,C.paleGold,1,5)
    b.rod(p.clone().lerp(lower,.27),q.clone().lerp(next,.27),.077,C.cream,11,6)
  }
}
function sailboat(b,tone){
  const red=[C.vermilion,C.patina,0xffa91c,C.cobalt][tone]
  hull(b,red)
  b.box([-2.639,.943,0],2.167,.643,1.764,C.cream,11)
  b.box([-2.639,1.278,0],2.344,.177,1.92,C.timber,3)
  b.rod([.35,.357,0],[.35,12.55,0],[.091,.057],C.timber,3,8)
  b.rod([-4.699,1.674,0],[.438,1.674,0],.061,C.timber,3,6)
  b.rod([5.8,1.275,0],[.34,11.76,0],.018,C.coal,1,4,false)
  b.rod([-5.17,.713,0],[.34,11.71,0],.0175,C.navy,1,4,false)
  b.rod([6.24,1.274,0],[3.61,.872,0],.079,C.timber,3,6)
  pennant(b,[.35,12.08,0],1.906,red,PI)
  for(const side of [-1,1]){
    const height=side===1?8.65:10.21
    const span=side===1?4.418:4.829
    for(let j=0;j<9;j++){
      const offset=b.points.length/3
      for(let i=0;i<=7;i++)for(const k of [j,j+1]){
        const u=i/7,t=k/9
        const w=span*(1-t)
        const z=(sin(u*PI)*.69+.39*u)*w*.29
        const x=.35+side*(.113+w*u+(side===1?.754*(1-t):0))
        const y=1.741+t*height+u*(1-t)*.24
        const color=side===1?(j===6?red:C.cream):[2,5,6,8].includes(j)?red:C.cream
        const N=v(-.42*cos(u*PI)*side,.076,1).normalize()
        b.vert(v(x,y,z),N,color,12,t,u,.854+.146*u)
      }
      for(let i=0;i<7;i++)b.link(offset+i*2,offset+i*2+2,2,true)
    }
  }
  for(let sign of [-1,1])for(let j=0;j<10;j++){
    const t=j/10,x=4.09-15.81*t,z=sign*(1+3.411*t)
    b.ellipsoid([x,.094+.042*sin(t*19),z],.994,.044,.33*(1.-t)+.067,C.cream,6,6,3)
  }
}
function buoy(b){
  b.drum(0,.061,0,[.516,.433],.68,C.red,1,12)
  b.drum(0,.38,0,.51,.172,C.cream,1,12)
  b.drum(0,.849,0,[.429,.15],.79,C.vermilion,1,12)
  b.ring([0,1.337,0],Z,.163,.03,C.coal,1,10,4)
  b.sphere([0,1.386,0],.096,C.paleGold,7)
}

export function coast(work,rail){
  const shoals=[]
  function stack(x,z,r,h,key=0,variant=0){
    const name=key?'table'+variant%2:'stack'+variant%4
    const anchor=mount([x,0,z],x*.158).scale(v(r,h,r))
    work.rock?.(name,anchor,r)
    work.plant?.(name,anchor,r,!!key)
    if(work.rock){
      const rng=random(variant*12311+717)
      for(let i=0;i<21;i++){
        const t=TAU*(i+.759*rng())/21
        const l=(.949+.207*rng())*r,w=.032+.141*rng()**1.71
        const scale=w*r
        const base=mount([x+l*cos(t),-.075*scale,z+l*sin(t)],t*13)
        base.scale(v(scale,scale*(.426+1.61*rng()),scale*(.73+.341*rng())))
        work.rock('boulder'+i%3,base,scale,201+2.6*r)
      }
    }
    if(key===1){
      const tower=mount([x,h-.23,z],-.3,Math.min(.804,r*.025))
      work.place('daymark',b=>lighthouse(b,true),tower,671)
    }
    if(key===2){
      const villageAnchor=mount([x,h,z],z,Math.min(1,r*.027))
      work.place('village',coastalTown,villageAnchor,694)
    }
    shoals.push([x,z,r*.966])
  }
  for(let i=0;i<stacks.length;i++)stack(...stacks[i].slice(0,4),stacks[i][4],i%7)
  const rot=new Matrix4()
  for(const [s,R,k] of [[723,15,1.28],[1182,18.13,1.02]]){
    const {p,x}=rail.at(s)
    const z=x.clone().cross(Y).normalize()
    const angle=Math.atan2(-z.z,z.x)
    const arch=mount([p.x,.71,p.z],angle).scale(v(R,R*k,R))
    work.rock?.('arch',arch,R*1.7,920)
    work.plant?.('arch',arch,R)
    for(const side of [-1,1]){
      const q=p.clone().addScaledVector(z,side*R*1.33)
      stack(q.x,q.z,.56*R,R*(side===1?.94:1.194),0,s+side)
    }
  }
  const r=random(21214)
  for(let i=0;i<fleet.length;i++){
    const [x,z,S]=fleet[i],phase=TAU*r(),angle=(i%3)*.65+.172
    work.place('sailboat'+i%4,b=>sailboat(b,i%4),mount([x,0,z],angle,S),460,0,(m,t)=>{
      const dist=4.51*sin(t*.24+phase)
      return m.multiply(rot.makeTranslation(dist,.13*sin(2.1*t+phase),0))
        .multiply(rot.makeRotationX(.112+.074*sin(t*1.56+phase)))
        .multiply(rot.makeRotationZ(.047*sin(t*1.77+phase)))
    })
  }
  for(const [s1,s2] of [[733,873],[1164,1263]])for(let s=s1;s<s2;s+=15){
    const f=rail.at(s)
    for(const sign of [-1,1]){
      const q=f.p.clone().addScaledVector(f.z,(5.91+r()*2.91)*sign)
      work.place('buoy',buoy,mount([q.x,0,q.z],s,1),196,0,(m,t)=>
        m.multiply(rot.makeTranslation(0,.153*cos(1.44*t+s),0)).multiply(rot.makeRotationX(.209*sin(t*2+s))))
    }
  }
  return shoals
}
function coastalTown(b){
  const r=random(455)
  for(let i=0;i<24;i++){
    const a=i*2.4,w=2.55*Math.sqrt(i)
    b.scope([w*cos(a),-.19,w*sin(a)],a,1,()=>{
      const h=2.381+4*r(),W=2.29+r()*1.12
      b.box([0,h*.5,0],W,h,3.4,r()>.4?C.plaster:C.cream,11)
      b.drum(0,h+1.027,0,[W,0],2.121,r()>.45?C.red:C.amber,13,4)
      for(const s of [-1,1])b.box([.02,h*.67,s*1.71],.758,1.2,.09,C.navy,2)
    })
  }
}
