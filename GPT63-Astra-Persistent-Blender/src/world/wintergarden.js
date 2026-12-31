import {promenade} from './promenade.js'
import {stationClock} from './station-clock.js'
import {winterFrame,hall} from '../ride/arrival.js'
export {winterFrame,hall} from '../ride/arrival.js'
import {X,Y,Z,PI,TAU,v,sin,cos,mount} from './workshop.js'

const {width:W,spring:H,rise:R,half:L,bays}=hall
const span=2*L/bays
export const iron=0x4c9488,reed=0x87bc9f,deep=0x125355,green=0x39746c
export const cream=0xfbe0af,honey=0xf1be67,shade=0xa07950,red=0x932a21
export const paint=31,ashlar=32,night=33

export function vault(t,x=0,d=0){
  return v(x,H+(R+d)*sin(t),(W+d)*cos(t))
}

// Sweep the metal stock through the curved ribs. The width and depth
// are independent so a flange reads as an I-beam even at grazing angles.
export function bar(b,points,width,height,color,mat=paint,facing=X,n=4){
  let previous
  let frame=facing.clone()
  const q=v(),normal=v(),direction=v(),across=v()
  let along=0
  for(let i=0;i<points.length;i++){
    const p=points[i]
    const lo=points[Math.max(0,i-1)],hi=points[Math.min(points.length-1,i+1)]
    direction.subVectors(hi,lo).normalize()
    frame.projectOnPlane(direction).normalize()
    across.crossVectors(direction,frame)
    if(i)along+=p.distanceTo(lo)
    const base=b.points.length/3
    for(let j=0;j<n;j++){
      const theta=(j+.5)*TAU/n
      const f=n===4?1.41421356:1
      const x=cos(theta)*f,y=sin(theta)*f
      q.copy(p).addScaledVector(frame,x*width*.5).addScaledVector(across,y*height*.5)
      normal.copy(frame).multiplyScalar(x/width).addScaledVector(across,y/height).normalize()
      b.vert(q,normal,color,mat,along,j/n,.954+.046*y)
    }
    if(previous!==undefined)b.link(previous,base,n)
    previous=base
  }
}
function samples(n,fn){
  return Array.from({length:n+1},(_,i)=>fn(i/n))
}
function rib(b,close){
  const count=close?64:32
  for(const sign of [-1,1]){
    const d=sign*.752
    const tone=sign>0?reed:iron
    bar(b,samples(count,t=>vault(PI*t,0,d)),.712,.151,tone)
    bar(b,samples(count,t=>vault(PI*t,0,d-sign*.127)),.181,.196,deep)
    if(close)for(const u of [-1,1]){
      bar(b,samples(count,t=>vault(PI*t,.333*u,d)),.089,.134,honey,10)
      bar(b,samples(count,t=>vault(PI*t,.291*u,d-sign*.18)),.112,.088,iron)
    }
  }
  for(let i=0;i<32;i++){
    const t=i*PI/32,u=(i+1)*PI/32
    const a=vault(t,0,-.72),c=vault(u,0,.721)
    const p=vault(t,0,.724),q=vault(u,0,-.719)
    b.rod(a,c,.084,iron,paint,5,false)
    b.rod(a,p,.073,green,paint,6,false)
    if(!close)continue
    b.rod(p,q,.056,deep,paint,5,false)
    const pivot=vault((t+u)*.5)
    b.rod(pivot.clone().addScaledVector(X,-.146),pivot.clone().addScaledVector(X,.146),.149,reed,paint,8)
    for(const s of [-1,1]){
      b.sphere(pivot.clone().addScaledVector(X,.149*s),.096,honey,10,6)
    }
  }
}

function volute(b,origin,a,c,radius,start,spin,stock,mat=paint){
  const path=samples(22,t=>{
    const angle=start+t*7.071*spin
    const size=radius*(1-.91*t)**1.45
    return origin.clone().addScaledVector(a,size*cos(angle)).addScaledVector(c,size*sin(angle))
  })
  bar(b,path,stock,stock,iron,mat,v().crossVectors(a,c))
  b.sphere(origin,stock*1.321,honey,10,7)
}
function canopyBraces(b,close){
  // Decorative wrought iron under the eaves at both ends of each beam.
  for(const s of [-1,1]){
    const p=(x,y,z)=>v(x,H+y,s*(W+z))
    const curve=samples(22,t=>p(0,-7.78+12.6*t**.59,-.17-4.31*t*t))
    bar(b,curve,.568,.197,green)
    if(close){
      for(const u of [-1,1])bar(b,curve.map(pt=>pt.clone().addScaledVector(X,u*.269)),.092,.229,reed)
      bar(b,samples(24,t=>p(.0,-6.62+10.47*t**.56,-.048-3.29*t*t)),.231,.164,iron)
      volute(b,p(0,-2.11,-1.263),Z,Y,1.004,.49,s,.114)
      volute(b,p(0,.29,-2.284),Z,Y,.983,.537,-s,.102)
      for(let i=0;i<11;i++){
        const t=.061+.879*i/10
        const q=p(0,-7.78+12.6*t**.59,-.17-4.31*t*t)
        for(const u of [-1,1])b.sphere(q.clone().addScaledVector(X,.316*u),.084,honey,10,6)
      }
    }
    b.rod(p(0,.73,-.043),p(0,-2.936,-.021),.249,reed,paint,9)
    b.ring(p(0,.319,-1.174),X,1.201,.084,deep,paint,26,5)
    b.ring(p(0,.319,-1.174),X,.787,.137,honey,10,20,5)
    b.sphere(p(0,.319,-1.174),.351,iron,paint,9)
  }
}

function colonnade(b,close){
  for(const s of [-1,1]){
    const foot=(h,r,depth,color,kind=paint,n=12)=>b.drum(0,h,W*s,r,depth,color,kind,n)
    const P=(x,y,z=0)=>v(x,y,(W+z)*s)
    // Fluted cast columns stand on stone piers. Each of the outer
    // pinnacles carries a smaller return tying the iron to the balcony.
    b.box(P(0,.28),2.46,4.6,2.548,cream,ashlar)
    b.box(P(0,2.486),2.719,.253,2.751,shade,ashlar)
    foot(3.14,1.181,1.191,deep)
    foot(3.71,[1.24,.913],.341,iron)
    foot(12.766,[.79,.522],17.982,iron,paint,close?18:10)
    for(const [h,r] of [[2.623,1.266],[3.791,1.1],[4.113,.892],[8.7,.802],[10.11,.834],[18.81,.743],[21.44,.813]]){
      foot(h,r,.152,honey,10)
      if(close)foot(h-.143,r+.042,.117,deep)
    }
    if(close)for(let j=0;j<10;j++){
      const t=j*TAU/10
      b.rod(P(cos(t)*.741,3.81,sin(t)*.741),P(cos(t)*.499,21.384,sin(t)*.499),
        [.107,.082],reed,paint,6,false)
    }
    foot(21.97,[.813,1.063],1.074,green)
    b.box(P(0,22.66),2.26,.371,2.32,honey,10)
    b.box(P(0,23.744),1.767,1.923,1.818,iron,paint)
    b.box(P(0,24.76),2.31,.297,2.331,deep,paint)
    for(const d of [-1,1]){
      const a=P(.0,16.35,-.076),q=P(3.399*d,22.73)
      const arch=samples(16,t=>P(d*(.38+t*t*3.67),16.77+6.24*(2*t-t*t)))
      bar(b,arch,.331,.297,reed,paint,Z)
      if(close){
        bar(b,arch.map(p=>p.clone().addScaledVector(Z,.132*s)),.136,.155,deep,paint,Z)
        volute(b,P(1.261*d,21.923,.026),X,Y,.624,-.41,d,.126)
        b.rod(P(.54*d,17.775),P(.54*d,22.62),.142,deep,paint,6)
      }
      b.rod(a,q,.046,honey,10,5,false)
    }
    if(close){
      b.ring(P(.011,23.716,-.937),Z,.562,.125,green,paint,20,7)
      b.sphere(P(.011,23.716,-.961),.281,honey,10,9)
      for(let j=0;j<4;j++){
        b.rod(P(.89*cos(j*PI/2+.786),22.849,.937*sin(j*PI/2+.786)),
          P(.98*cos(j*PI/2+.786),24.63,1.11*sin(j*PI/2+.786)),.087,reed,paint,5)
      }
    }
  }
}
function handrail(b,start,z,y,length,close){
  const p=(x,h)=>v(x,y+h,z)
  b.rod(p(start,1.146),p(start+length,1.146),.061,honey,10,8,false)
  b.rod(p(start,.182),p(start+length,.182),.054,deep,paint,6,false)
  const n=close?16:6
  for(let j=0;j<n;j++){
    const x=start+j*length/n
    const h=j%(n/2)===0
    b.rod(p(x,0),p(x,h?1.314:1.12),h?.099:.038,deep,paint,5,false)
    if(h)b.sphere(p(x,1.34),.127,honey,10,7)
    if(close&&j%2===0)b.ring(p(x+length/n,.665),Z,.339,.033,iron,paint,10,4)
  }
}
function gallery(b,close){
  for(const s of [-1,1]){
    const P=(x,h,r=0)=>v(x,h,s*(W+r))
    // Each bay has a projecting promenade, a narrower viewing balcony
    // and a fan of louvres above. Keep the centre of the hall open.
    b.box(P(0,-1.324,.11),span,2.49,10.186,0xc0a47b,ashlar)
    b.box(P(0,-.141,.11),span,.29,10.4,cream,ashlar)
    b.box(P(0,-2.492,.11),span,.46,10.46,deep,paint)
    b.box(P(0,9.712,-.34),span,.73,6.18,iron,paint)
    b.box(P(0,10.142,-.34),span,.182,6.26,cream,ashlar)
    handrail(b,-span/2,(W-4.89)*s,.0,span,close)
    handrail(b,-span/2,(W-3.38)*s,10.187,span,close)
    if(close){
      handrail(b,-span/2,(W+5.07)*s,.0,span,false)
      handrail(b,-span/2,(W+2.656)*s,10.164,span,false)
    }
    for(const d of [-1,1]){
      const x=span*d*.408
      b.rod(P(x,4.63,.221),P(x,9.71,-3.226),.163,deep,paint,6)
      b.rod(P(x,.228),P(x,9.72),.126,green,paint,6)
    }
    for(const y of [8.83,19.83]){
      const arch=samples(close?28:16,t=>P((span*.5-.39)*cos(t*PI),y-2.26+2.197*sin(t*PI),.187))
      bar(b,arch,.262,.283,iron,paint,Z)
      if(close){
        bar(b,arch.map(q=>q.clone().addScaledVector(Y,.196)),.304,.073,honey,10,Z)
        for(let i=1;i<12;i++){
          const t=i*PI/12
          b.rod(P(4.103*cos(t),y-2.26+2.197*sin(t),.187),
                P(4.103*cos(t),y+.298,.187),.046,i%3?green:deep,paint,5,false)
        }
      }
      b.box(P(0,y+.267,.16),span,.284,.463,deep,paint)
    }
    b.box(P(0,H+.166),span,.453,1.62,deep,paint)
    b.box(P(0,H+.477),span,.251,1.775,honey,10)
    b.box(P(0,H-2.437),span,.288,1.32,iron,paint)
    for(let j=0;j<6;j++){
      const a=-span*.5+span*j/6,c=a+span/6
      b.rod(P(a,H-2.38),P(c,H+.217),.082,reed,paint,5,false)
      b.rod(P(c,H-2.38),P(a,H+.217),.082,green,paint,5,false)
      if(close)b.rod(P(a,H-2.446),P(a,H+.324),.109,iron,paint,6)
    }
  }
}

function purlins(b,close){
  const count=close?28:14
  for(let i=0;i<=count;i++){
    const t=i*PI/count
    const p=vault(t,0,.668)
    b.box(p,span,.129,.122,i%2?iron:green,paint)
    if(close&&i>1&&i<count-1&&i%3===0){
      const a=vault(t,-span*.5,-.633),d=vault(t,span*.5,-.633)
      const c=vault(t,0,.626)
      b.rod(a,d,.045,deep,paint,5,false)
      b.rod(a,c,.057,iron,paint,5,false)
      b.rod(d,c,.057,iron,paint,5,false)
    }
  }
  if(close){
    for(const i of [-1,1]){
      bar(b,samples(49,t=>vault(t*PI,i*span/6,.703)),.108,.136,reed)
      for(let j=1;j<6;j++){
        const t=j*PI/7
        b.rod(vault(t,-span*.5,.684),vault(t+.092*i,span*.5,.684),.032,deep,paint,5,false)
      }
    }
  }
  b.box([0,H+R+1.,0],span,.517,1.42,deep,paint)
  b.box([0,H+R+1.27,0],span,.129,1.621,honey,10)
  for(let j=0;j<4;j++){
    const x=-span*.5+(j+.5)*span*.25
    b.drum(x,H+R+1.61,0,.069,.75,honey,10,5)
    b.sphere([x,H+R+2.036,0],.143,iron,paint,6)
  }
}
function foundations(b,close){
  // Deep keel and box trusses below the two promenades. No solid
  // floor spans the railway, even above the central bay.
  for(const s of [-1,1]){
    const p=(x,h,d=0)=>v(x,h,s*(W+d))
    for(const offset of [-4.59,4.68]){
      for(const y of [-2.88,-6.97]){
        b.box(p(0,y,offset),2*L+.61,.316,.487,deep,paint)
        b.box(p(0,y-.177,offset),2*L+.682,.146,.657,honey,10)
      }
      for(let i=0;i<2*bays;i++){
        const x=-L+i*span*.5,a=p(x,-2.748,offset),c=p(x+span*.5,-6.963,offset)
        b.rod(a,c,.201,iron,paint,5,false)
        b.rod(p(x,-6.936,offset),p(x+span*.5,-2.814,offset),.161,green,paint,6,false)
        b.rod(a,p(x,-7.,offset),.137,reed,paint,6,false)
      }
    }
    for(let i=0;i<=bays;i++){
      const x=-L+i*span
      b.rod(p(x,-6.849,-4.517),p(x,-6.849,4.641),.245,green,paint,6,false)
      b.rod(p(x,-2.696,-4.517),p(x,-6.852,4.641),.152,iron,paint,5,false)
      for(const offset of [-4.53,4.65]){
        b.rod(p(x,-7.,offset),p(x,-17.23),[.308,.449],green,paint,6,false)
      }
      b.box(p(x,-7.62),1.793,4.131,3.991,cream,ashlar)
      b.drum(x,-15.363,s*W,[.618,1.673],14.04,deep,paint,9)
      b.drum(x,-20.62,s*W,.996,.55,honey,10,9)
      b.ellipsoid(p(x,-22.),.973,1.331,.973,iron,paint,10,7)
      if(close)b.drum(x,-24.17,s*W,[.019,.645],2.306,honey,10,7)
    }
    for(const x of [-1,1]){
      // Catenary stays to the hanging caisson.
      bar(b,samples(20,t=>p(x*L*(1-t),-5.82-35.122*t-6.84*sin(PI*t))),.441,.441,deep,paint,Z,7)
      for(let i=0;i<9;i++){
        const t=.16+i*.098
        const x0=x*L*(1-t)
        b.rod(p(x0,-6.89),p(x0,-5.82-35.122*t-6.84*sin(PI*t)),.078,honey,10,6,false)
      }
    }
    for(let j=0;j<5;j++)b.drum(0,-9.94-j*5.38,s*W,5.1-j*.369,.647,honey,10,21)
    b.drum(0,-20.97,s*W,[3.46,5.026],29.67,green,paint,19)
    b.drum(0,-40.27,s*W,[1.477,3.884],10.2,iron,paint,19)
    b.drum(0,-46.56,s*W,[.157,2.347],4.412,honey,10,15)
    for(let i=0;i<8;i++){
      const t=i*PI*.25
      b.rod(p(2.078*cos(t),-42.329,2.078*sin(t)),p(5.477*cos(t),-7.218,5.477*sin(t)),.14,deep,paint,6,false)
    }
  }
  for(const direction of [-1,1]){
    const x=direction*(L-1)
    const curve=samples(32,t=>v(x,-5.246-6.771*(2*t-1)**2,W*(2*t-1)))
    bar(b,curve,.681,.438,green)
    bar(b,curve.map(q=>q.clone().addScaledVector(Y,-1.03)),.392,.362,honey,10)
    for(let j=0;j<32;j++){
      const a=curve[j].clone().addScaledVector(Y,-1.117)
      b.rod(a,curve[j+1],.104,deep,paint,5,false)
    }
    for(const s of [-1,1])b.rod([x,-4.972,0],[x,-4.936,s*W],.212,deep,paint,6)
  }
}

function fanlight(b,close){
  // Fan of radial glazing bars in the high, semicircular end window.
  const n=close?32:16
  const ring=(r,h,color,m)=>bar(b,samples(close?52:26,t=>v(-.26,H+r*sin(PI*t),r*cos(PI*t))),.228,h,color,m)
  ring(17.62,.242,deep,paint)
  ring(15.52,.361,iron,paint)
  ring(12.03,.197,green,paint)
  ring(7.33,.314,honey,10)
  for(let i=0;i<=n;i++){
    const t=i*PI/n
    const from=v(-.296,H+4.824*sin(t),4.824*cos(t))
    const to=vault(t,-.288,-.746)
    b.rod(from,to,i%2?.071:.143,i%2?iron:green,paint,6,false)
    if(i%2||i===n||!close)continue
    const theta=t+PI/n
    const center=v(-.354,H+16.672*sin(theta),16.672*cos(theta))
    b.ring(center,X,.879,.069,reed,paint,14,5)
    b.ring(center,X,.517,.066,honey,10,14,5)
    b.sphere(center,.211,deep,paint,6)
  }
  b.box([-.193,H,.0],1.118,.941,W*2,deep,paint)
  b.box([-.243,H+.491,.0],1.249,.155,W*2,honey,10)
  b.box([-.243,H-.506,.0],1.296,.173,W*2,honey,10)
  for(let s of [-1,1]){
    b.rod([-.38,H-.477,s*5.11],[-.354,H-3.827,s*W],.196,iron,paint,7,false)
    for(let j=0;j<9;j++){
      const u=(j+.5)/9,z=s*(5.11+(W-5.11)*u)
      b.rod([-.316,H-.544,z],[-.316,H-.461-3.414*u,z],.097,green,paint,6,false)
    }
    // Pairs of swept brass feathers around the clock.
    for(let j=0;j<6;j++){
      const p=(z,y)=>v(-1.141-.061*j,H+y,z*s)
      const start=j*.598
      const end=16.314-j*1.491
      const a=p(2.271,-start-.682),c=p(3.463,.218-start)
      const high=p(end,2.566-.965*j),low=p(end-1.171,1.389-.932*j)
      if(s<0)b.quad(a,c,high,low,j%2?honey:0xd79c35,10)
      else b.quad(c,a,low,high,j%2?honey:0xd79c35,10)
      b.rod(low,high,.066,cream,10,6)
      b.rod(c,high,.057,cream,10,6)
      b.rod(a,low,.071,shade,10,6)
    }
  }
  b.ring([-.517,H,0],X,5.741,.426,deep,paint,close?68:32,8)
  b.ring([-.865,H,0],X,5.442,.129,honey,10,close?68:32,7)
}
function finial(b,close){
  const D=(y,r,h,c,m=paint,n=close?18:10)=>b.drum(0,y,0,r,h,c,m,n)
  b.box([0,23.748,0],3.923,5.713,3.984,cream,ashlar)
  for(const h of [21.761,24.84,26.469])b.box([0,h,0],4.442,.348,4.442,shade,ashlar)
  b.box([0,26.971,0],4.719,.646,4.714,cream,ashlar)
  D(27.608,2.161,.731,deep)
  D(28.087,2.118,.35,honey,10)
  for(let i=0;i<8;i++){
    const t=TAU*i/8,x=1.694*cos(t),z=1.694*sin(t)
    b.drum(x,30.421,z,.118,4.542,green,paint,7)
    if(close)b.drum(x,28.544,z,.237,.676,honey,10,9)
  }
  D(30.552,1.496,4.492,0xffce73,7,8)
  D(32.71,2.08,.31,reed)
  D(33.027,2.336,.463,honey,10)
  D(33.421,[2.533,1.921],.402,deep)
  b.ellipsoid([0,33.388,0],1.9,2.496,1.902,iron,paint,close?26:13,9)
  for(let i=0;i<8;i++){
    const t=TAU*i/8
    if(close)bar(b,samples(13,k=>v(1.91*cos(k*PI*.5)*cos(t),33.388+2.523*sin(k*PI*.5),
      1.91*cos(k*PI*.5)*sin(t))),.069,.093,honey,10,v(-sin(t),0,cos(t)))
  }
  D(36.581,[.588,.181],2.481,honey,10)
  D(39.662,.054,4.649,deep,paint,7)
  b.sphere([0,37.829,0],.341,honey,10,8)
  b.sphere([0,42.031,0],.188,honey,10,7)
}

export function conservatory(world,rail){
  const anchor=winterFrame(rail)
  const {place}=world
  function station(part,name,frame,range=173){
    place('arcade '+name+' near',b=>part(b,true),frame,range)
    place('arcade '+name+' far',b=>part(b,false),frame,682,range)
  }
  station(foundations,'keel',anchor,144)
  for(let j=0;j<=bays;j++){
    const x=-L+j*span
    const frame=anchor.clone().multiply(mount([x,0,0]))
    station(rib,'rib',frame)
    station(colonnade,'column',frame,163)
    if(j>0&&j<bays)station(canopyBraces,'cantilever',frame,137)
    if(j<bays){
      const bay=frame.clone().multiply(mount([.5*span,0,0]))
      station(gallery,'gallery',bay,134)
      station(purlins,'purlin',bay,161)
    }
  }
  for(const x of [-L,L]){
    const entrance=x<0
    const frame=anchor.clone().multiply(mount([x,0,0]))
    for(const s of [-1,1]){
      station(finial,'cupola',frame.clone().multiply(mount([0,0,s*W])),179)
    }
    if(entrance){
      station(fanlight,'tympanum',frame,192)
      stationClock(world,frame.clone().multiply(mount([-1.641,H,0])))
    }
  }
  promenade(world,anchor)
  return anchor
}
