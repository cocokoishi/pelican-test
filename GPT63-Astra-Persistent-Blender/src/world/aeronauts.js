import {Matrix4} from 'three'
import {random} from '../air/noise.js'
import {PI,TAU,sin,cos,v,X,Y,Z,colors as C,mount,mixColor} from './workshop.js'
import {pennant} from './port.js'

function skyLiner(b){
  // Pearl-coloured envelope with a pinched tail, rib tapes and racing stripe.
  const R=4.7
  function shape(t,a){
    const x=-16*cos(t*PI)
    const r=R*sin(t*PI)*(.842-.285*cos(t*PI))*(1-.016*cos(24*a))
    return v(x,r*cos(a),r*sin(a))
  }
  function color(i,j){
    if(i<6||i>28)return C.vermilion
    if(i===6||i===27||i===9||i===24)return C.gold
    if(i===7||i===8||i===25||i===26)return C.vermilion
    if(j===5||j===18)return C.red
    if(j===6||j===17)return C.patina
    if(j>6&&j<17)return j%2?0xeac78c:0xecc789
    return j%2?C.cream:C.ivory
  }
  const n=24,N=32
  for(let j=0;j<n;j++){
    const a=j*TAU/n,d=(j+1)*TAU/n
    for(let i=0;i<N;i++){
      const p=i/N,q=(i+1)/N
      const base=b.points.length/3
      for(const [t,u] of [[p,a],[p,d],[q,a],[q,d]]){
        const tangent=shape(t+.001,u).sub(shape(t-.001,u))
        const normal=tangent.cross(v(0,-sin(u),cos(u))).normalize().negate()
        const h=.82+.18*(cos(u)*.5+.5)
        b.vert(shape(t,u),normal,color(i,j),12,t,u/TAU,h)
      }
      b.link(base,base+2,2,true)
    }
  }
  for(const i of [6,9,24,27]){
    const p=shape(i/N,0)
    b.ring([p.x,0,0],X,p.y*1.026,.079,C.brass,10,40,5)
  }
  b.rod([15.734,0,0],[16.525,0,0],[.64,.067],C.gold,10,16)
  // Articulated-looking cruciform tail, with braced outriggers.
  for(let k=0;k<4;k++)b.scope([0,0,0],new Matrix4().makeRotationX(k*PI/2),1,()=>{
    const p=[[-15.71,.45,0],[-8.39,1.57,0],[-13.96,5.416,0],[-16.82,5.51,0]]
    b.quad(...p,C.vermilion,15)
    b.quad([-15.26,1.4,.023],[-14.61,1.437,.023],[-15.41,5.429,.023],[-16.121,5.449,.023],C.cream,15)
    b.path([...p,p[0]],.097,C.gold,10,6)
    b.rod([-15.14,1.1,0],[-14.57,4.26,0],.047,C.navy,1,5,false)
  })
  b.rod([-15.27,0,0],[-17.402,0,0],.254,C.timber,3)
  b.box([.47,-5.694,0],8.113,1.271,1.72,C.peacock,1)
  b.box([.47,-5.057,0],8.466,.258,2.104,C.gold,10)
  b.ellipsoid([.47,-6.26,0],4.254,.731,.961,C.red,1,20,7)
  for(const s of [-1,1]){
    for(let i=0;i<8;i++)
      b.box([i*.938-2.711,-5.669,s*.864],.657,.683,.176,C.paleGold,2)
    for(let j=-2;j<=2;j++){
      b.rod([1.917*j,-5.231,s*.929],[4.9*j,-1.38,2.338*s],.065,C.timber,3,5,false)
    }
    b.rod([-2.8,-5.84,0],[-4.3,-5.23,3.129*s],.146,C.coal,1,6)
    b.ellipsoid([-4.5,-5.28,3.129*s],1.171,.522,.542,C.red,1,10,6)
    b.rod([-5.728,-5.28,3.129*s],[-4.68,-5.28,3.129*s],.17,C.gold,10)
  }
  b.rod([5.5,2.91,0],[5.5,5.91,0],.057,C.timber,3,5,false)
  pennant(b,[5.5,5.42,0],2.61,C.red,PI)
  // Signal bunting follows the lower stays.
  for(const s of [-1,1]){
    let last
    for(let i=0;i<=18;i++){
      const t=i/18
      const p=v(-11+t*8,-.96-5.31*t-1.822*sin(PI*t),s*(1.067+1.258*(1-t)))
      if(last){
        b.rod(last,p,.031,C.coal,1,4,false)
        if(i%2)b.quad(p,last,last.clone().lerp(p,.49).add(v(-.33,-.716,0)),null,
          [C.paleGold,C.red,C.patina][i%3],15)
      }
      last=p
    }
  }
}
function screw(b){
  b.sphere([0,0,0],.19,C.gold,10)
  for(let i=0;i<3;i++)b.scope([0,0,0],new Matrix4().makeRotationX(TAU*i/3),1,()=>{
    b.ellipsoid([0,.793,.07],.102,.892,.173,C.timber,3,7,6)
    b.rod([0,1.477,.06],[0,1.637,.06],.121,C.paleGold,10,7)
  })
}
function aerostat(b,main,trim){
  const form=[[0,.72],[.58,.92],[1.32,1.161],[2.51,1.995],[3.99,3.081],[5.13,3.738],
    [6.237,4.024],[7.49,3.897],[8.66,3.251],[9.49,2.208],[9.941,1.17],[10.09,.01]]
  for(let j=0;j<16;j++){
    const start=b.points.length/3
    for(let i=0;i<form.length;i++){
      const [y,r]=form[i],before=form[Math.max(0,i-1)],after=form[Math.min(form.length-1,i+1)]
      const slope=(after[1]-before[1])/(after[0]-before[0])
      const m=j%2?main:C.cream
      const c=i<2||i===9?trim:m
      for(let k=0;k<=4;k++){
        const t=(j+k/4)*TAU/16
        const rr=r*(.97+.046*sin(PI*k/4))
        const a=t-(k-2)*-.119
        b.vert(v(rr*cos(t),y,rr*sin(t)),v(cos(a),-slope,sin(a)).normalize(),c,12,k/4,y/10,.77+.23*(y/10))
      }
      if(i>0)b.link(start+(i-1)*5,start+i*5,5,true)
    }
  }
  for(let i=0;i<8;i++){
    const t=i*TAU/8
    b.rod([.711*cos(t),.61,.711*sin(t)],[.57*cos(t),-1.983,.57*sin(t)],.022,C.timber,3,4,false)
  }
  b.drum(0,.366,0,.85,.252,trim,1,16)
  b.ellipsoid([0,-.226,0],.307,.749,.291,C.saffron,7)
  b.box([0,-2.187,0],1.27,1.02,1.21,C.plank,3)
  b.box([0,-1.744,0],1.423,.207,1.41,C.timber,3)
  b.sphere([0,10.117,0],.198,trim,10)
  b.rod([0,9.885,0],[0,11.596,0],.038,C.gold,1,6)
  pennant(b,[0,11.32,0],1.205,C.vermilion,PI-.33)
}
const rot=new Matrix4(),tmp=new Matrix4()
export function aviation(work){
  for(const [x,y,z,k,yaw] of [
    [-10,319.5,-137.5,1.015,.27],[249,276,-114,.813,1.04],[-322,397,-526,1.07,.47],
    [373,112,-710,1.644,.36],[-531,227,125,1.391,-.91],[-193,285,-27,.666,-1.94]
  ]){
    const anchor=mount([x,y,z],yaw,k)
    function drift(m,t){
      if(x===-10)return m.multiply(tmp.makeTranslation(56*sin(t*.131),1.6*sin(.34*t),4.9*sin(.25*t)))
        .multiply(rot.makeRotationZ(.071+.038*sin(t*.29)))
      const a=t*.078+z
      return m.multiply(tmp.makeTranslation(23*sin(a),1.66*sin(.23*t)+.71*cos(a),7.2*cos(a)))
        .multiply(rot.makeRotationZ(.048*sin(t*.29+z)))
    }
    work.place('sky liner',skyLiner,anchor,967,0,drift)
    for(const s of [-1,0,1]){
      const socket=s?mount([-5.735,-5.28,3.129*s]):mount([-17.422,0,0],0,1.392)
      work.place('air screw',screw,anchor,496,0,(m,t)=>drift(m,t).multiply(socket)
        .multiply(rot.makeRotationX(t*(s===-1?-13.1:14.2))))
    }
  }
  const list=[
    [-196,306,-151,1.322],[-203,329,-186,1.28],[-22,275,-204,.94],
    [-3,289,-144,1.133],[82,313,-120,1.088],[72,322,-162,.706],
    [177,296,-73,.75],[187,323,-123,1.174],[261,198,-81,1.4],
    [192,191,-107,.83],[306,179,-88,1.71],[252,69,-221,2.11]
  ]
  const r=random(5117)
  for(let i=0;i<22;i++)list.push([-234+(r()-.5)*1040,90+r()*264,-749+(r()-.5)*449,.7+r()*.99])
  for(let i=0;i<list.length;i++){
    const [x,y,z,k]=list[i]
    const [a,b]=[[C.red,C.amber],[C.patina,C.gold],[C.amber,C.red],[C.cobalt,C.vermilion]][i%4]
    work.place('hot air '+a,m=>aerostat(m,a,b),mount([x,y,z],i,k),535,0,
      (m,t)=>m.multiply(tmp.makeTranslation(4.23*sin(.2*t+i),2.11*sin(.436*t+i*7),3.2*cos(.24*t+i)))
      .multiply(rot.makeRotationZ(.061*sin(1.09*t+z))))
  }
}
