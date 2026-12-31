// A gaffless, single-masted cruising sloop. The loft, varnished deck and
// gunwales read the same stations so their edges agree at every distance.
import {Vector3} from 'three'
import {PI,TAU,sin,cos,v,X,Y,Z,colors as C} from './workshop.js'

const linen=0xfff5d7,ash=0xf0d7ad,mahogany=0x693528,tar=0x342826
const bronze=0xcd9553,chrome=0xd6dceb,stay=0x39353c,sheet=0xe5bd86
const mainsail=36,jib=37,hull=38,teak=39,enamel=40,beacon=41
const liveries=[
  [0x992b26,0xba3525,0x73342f],[0x105260,0x177e78,0x0e6064],
  [0xb55422,0xeaa330,0x934022],[0x162e4c,0x345985,0x294b78]
]

// The principal stations run from counter stern to stem. Coordinates
// are in metres. Sharing them also makes the wake useful as a scale cue.
const lines=[
  [-4.86,.571,.938],[-4.32,.914,.86],[-3.18,1.209,.738],
  [-1.91,1.418,.68],[-.51,1.508,.657],[.98,1.415,.703],
  [2.17,1.171,.795],[3.49,.77,.942],[4.542,.319,1.121],[5.181,.018,1.267]
]
const mix=(a,b,t)=>a+(b-a)*t
function station(u){
  const f=u*(lines.length-1)
  const j=Math.max(0,Math.min(lines.length-2,Math.floor(f)))
  const k=f-j,l=k*(1-k)**2*.5,r=-k*k*(1-k)*.5
  const a=lines[Math.max(0,j-1)],b=lines[j],c=lines[j+1],d=lines[Math.min(lines.length-1,j+2)]
  const at=i=>mix(b[i],c[i],k*k*(3-2*k))+l*(c[i]-a[i])+r*(d[i]-b[i])
  return [at(0),at(1),at(2)]
}
export function hullSide(u,t,s){
  const [x,width,sheer]=station(u)
  const foot=1-t
  const rake=1.147*foot**1.34*(1-u)**6-.716*foot**1.3*u**5
  const breadth=width*(1-.549*foot**2.67+.043*sin(PI*t))
  return v(x+rake,mix(-.922,sheer,t),breadth*s)
}
function deckEdge(u,w){
  const [x,b,h]=station(u)
  return v(x,h+.018+.065*(1-w*w),b*w)
}

function loft(b,color,fine){
  const m=fine?45:18,n=fine?12:6
  const dx=v(),dy=v(),N=v()
  for(const side of [-1,1]){
    let last
    for(let i=0;i<=m;i++){
      const u=i/m,at=b.points.length/3
      for(let j=0;j<=n;j++){
        const t=j/n,p=hullSide(u,t,side)
        dx.subVectors(hullSide(Math.min(1,u+.002),t,side),hullSide(Math.max(0,u-.002),t,side))
        dy.subVectors(hullSide(u,Math.min(1,t+.002),side),hullSide(u,Math.max(0,t-.002),side))
        N.crossVectors(dx,dy).normalize().multiplyScalar(side)
        b.vert(p,N,color,hull,u,t,.724+.276*t)
      }
      if(i)b.link(last,at,n+1,true)
      last=at
    }
    const edge=[],beading=[],stripe=[]
    for(let j=0;j<=m;j++){
      const u=j/m
      edge.push(deckEdge(u,side))
      beading.push(hullSide(u,.933,side))
      stripe.push(hullSide(u,.884,side))
    }
    b.path(edge,.048,mahogany,3,fine?9:5)
    b.path(beading,.014,C.paleGold,10,5)
    if(fine)b.path(stripe,.0068,linen,1,5)
    // Lifelines, stanchions and the bow pulpit.
    let prev
    for(const u of [.011,.126,.252,.384,.509,.66,.794,.907,.977]){
      const q=deckEdge(u,.953*side)
      const p=q.clone().addScaledVector(Y,.51+.053*cos(u*TAU))
      b.rod(q,p,.014,chrome,1,6)
      if(prev){
        b.rod(prev,p,.0078,chrome,1,4,false)
        if(fine)b.rod(prev.clone().addScaledVector(Y,-.244),p.clone().addScaledVector(Y,-.244),.006,ash,1,4,false)
      }
      if(fine){
        b.sphere(p,.021,bronze,10,6)
        b.drum(q.x,q.y+.014,q.z,.031,.059,bronze,10,8)
      }
      prev=p
    }
    b.rod(prev,[5.193,1.714,0],.026,chrome,1,6)
  }
  for(const u of [0,1])for(let j=0;j<n;j++){
    const p=j/n,q=(j+1)/n
    const normal=v(u?1:-1,.14,0).normalize()
    const start=b.points.length/3
    for(const t of [p,q])for(const sign of [-1,1]){
      b.vert(hullSide(u,t,sign),normal,color,hull,u,t,.87+.13*t)
    }
    b.link(start,start+2,2,true)
  }
  const w=fine?12:4
  for(let i=0;i<=m;i++){
    const start=b.points.length/3
    for(let j=0;j<=w;j++){
      const width=2*j/w-1
      const p=deckEdge(i/m,width)
      const normal=v(.073*cos(PI*i/m),1,.091*width).normalize()
      b.vert(p,normal,0xc18550,teak,p.x,p.z,.92+.079*(1-Math.abs(width)))
    }
    if(i)b.link(start-w-1,start,w+1,true)
  }
  b.rod([-4.86,.96,-.586],[-4.86,.96,.586],.052,mahogany,3,9)
}

function coachRoof(b,fine){
  // A low, cambered deckhouse with oval portlights and a sliding hatch.
  b.box([-.31,1.015,0],2.982,.534,1.783,0xf2dfb5,11)
  b.box([-.31,.82,0],3.019,.169,1.813,mahogany,3)
  b.box([-.314,1.234,0],3.031,.112,1.844,mahogany,3)
  const k=fine?19:8
  const roof=t=>1.284+.147*(1-t*t)
  let prev
  for(let j=0;j<=k;j++){
    const t=2*j/k-1
    const a=v(-1.862,roof(t),t*.99),q=v(1.242,roof(t),t*.99)
    if(prev)b.quad(prev[0],a,q,prev[1],linen,11)
    for(const s of [-1,1]){
      const x=s<0?-1.861:1.241
      if(j)b.quad([x,1.236,t*.99],[x,roof(t),t*.99],
        [x,roof(t-2/k),(t-2/k)*.99],[x,1.236,(t-2/k)*.99],linen,11)
    }
    prev=[a,q]
  }
  b.box([-.74,1.437,0],.851,.119,.701,0xb57a42,teak)
  b.box([2.151,.892,0],1.172,.206,.847,mahogany,3)
  b.box([2.151,1.015,0],.998,.057,.667,0x19364c,9)
  for(const s of [-1,1]){
    b.rod([-1.877,1.295,.985*s],[1.269,1.295,.985*s],.038,linen,11,7)
    b.rod([-1.417,1.467,.603*s],[1.04,1.467,.603*s],.021,mahogany,3,7)
    for(let k=0;k<4;k++){
      const x=-1.397+k*.706
      b.rod([x,1.073,s*.887],[x,1.073,s*.924],.123,bronze,10,fine?17:9)
      b.rod([x,1.073,s*.916],[x,1.073,s*.932],.096,0x113145,9,fine?17:9)
      if(fine){
        b.ring([x,1.073,s*.938],Z,.093,.007,C.paleGold,10,19,5)
        b.drum(x,1.416,s*.604,.016,.097,bronze,10,7)
      }
    }
    // Varnished cockpit coaming.
    b.box([-2.962,.91,.769*s],2.265,.339,.181,mahogany,3)
    b.box([-2.957,1.092,.768*s],2.274,.046,.216,0xdba261,teak)
    b.box([-3.073,.937,.493*s],1.95,.101,.368,ash,11)
    if(fine){
      for(const x of [-2.127,-3.794]){
        b.drum(x,1.127,.772*s,.093,.042,bronze,10)
        b.drum(x,1.205,.772*s,[.079,.06],.141,chrome,1)
        b.drum(x,1.281,.772*s,.081,.022,stay,1)
      }
    }
    b.rod([1.162,.832,.648*s],[2.574,1.008,.381*s],.026,linen,3,6)
  }
  b.box([-3,.847,0],1.995,.061,.594,tar,3)
  // Mahogany companionway and louvres on the rear of the deckhouse.
  b.box([-1.813,1.093,0],.07,.532,.752,mahogany,3)
  for(const s of [-1,1]){
    b.box([-1.857,1.097,.176*s],.03,.448,.337,0xaa6b39,teak)
    b.box([-1.877,1.16,.176*s],.02,.194,.258,tar,3)
    if(fine)for(let j=0;j<5;j++){
      b.box([-1.895,1.067+j*.042,.176*s],.033,.024,.239,0xd9a167,teak)
    }
    b.sphere([-1.879,.977,s*.063],.022,bronze,10)
  }
  b.box([-4.039,1.01,0],.209,.212,1.61,mahogany,3)
  b.rod([-3.93,.876,0],[-3.65,1.28,0],.049,bronze,10)
  b.rod([-3.71,1.327,0],[-3.566,1.327,0],.059,bronze,10,14)
  b.ring([-3.62,1.327,0],X,.29,.024,mahogany,3,fine?31:15,6)
  if(fine)for(let j=0;j<6;j++){
    const a=TAU*j/6
    b.rod([-3.62,1.327,0],[-3.62,1.327+.324*sin(a),.324*cos(a)],.0125,bronze,10,5)
  }
  b.rod([-4.739,.96,0],[-4.924,2.217,0],.024,mahogany,3,7)
  for(let j=0;j<8;j++){
    const t=j*PI/4
    b.ring([-4.923,1.322,.276],X,.264,.056,j%2===0?linen:C.vermilion,11,
      fine?6:3,6,t,t+PI/4)
  }
  b.rod([-4.817,.981,.267],[-4.901,1.524,.267],.016,chrome,1)
  for(const h of [1.065,1.582])b.rod([-4.948,h,.271],[-4.794,h,.271],.018,ash,3,6)
  b.rod([-4.794,1.55,.271],[-4.843,1.611,0],.015,chrome,1,6)
}

// Luff at u=0, head at t=1. A slight roach on the main and the
// hollow cut of the jib give each sheet a different camber.
export function sailPoint(fore,u,t){
  const edge=1-t
  const foot=fore?1.548:1.988
  const width=fore?4.581:4.689
  const roach=sin(PI*t)*(fore?-.143:.322)
  const mast=mix(fore?5.623:.374,fore?.239:.034,t)
  const x=mast-u*(.029+width*edge+roach)
  const y=mix(foot,fore?11.174:12.052,t)+edge*u*(fore?.594:.176)
  const curve=sin(PI*u)*(.793+.374*(.5-u))
  const gusset=.037*sin(26.*u-7.5*t)*Math.exp(-6.1*t-.82*u)
  const z=(fore?.037:.021)+edge*((fore?1.042:.706)*u+curve*(fore?.831:.677)+gusset)
  return v(x,y,z)
}
function sail(b,fore,accent,fine){
  const m=fine?23:9,n=fine?34:13
  const du=v(),dt=v()
  for(let j=0;j<=n;j++){
    const offset=b.points.length/3
    for(let i=0;i<=m;i++){
      const u=i/m,t=j/n
      const p=sailPoint(fore,u,t)
      du.subVectors(sailPoint(fore,u+.002,t),sailPoint(fore,u-.002,t))
      dt.subVectors(sailPoint(fore,u,t+.002),sailPoint(fore,u,t-.002))
      const N=new Vector3().crossVectors(dt,du).normalize()
      b.vert(p,N,accent,fore?jib:mainsail,u,t,.866+.134*u)
    }
    if(j)b.link(offset-m-1,offset,m+1,true)
  }
  for(const u of [0,1]){
    const n=fine?29:11
    const luff=Array.from({length:n+1},(_,i)=>sailPoint(fore,u,i/n))
    b.path(luff,.012,ash,3,5)
    if(fine){
      for(let i=0;i<10;i++){
        const t=.043+i*.097,p=sailPoint(fore,u,t)
        if(!u){
          b.ring(p,Y,.031,.007,bronze,10,10,4)
          const stayX=fore?mix(5.714,.156,t):.485-.377*t
          b.rod(p,[stayX,p.y,0],.009,sheet,3,5)
        }
      }
    }
  }
  const tack=sailPoint(fore,0,0),clew=sailPoint(fore,1,0)
  for(const p of [tack,clew]){
    b.ring(p,Z,.045,.011,bronze,10,11,5)
    if(fine)b.sphere(p,.029,tar,3,6)
  }
  if(fore){
    b.path([clew,[.413,1.636,1.227],[-.427,1.27,1.32],[-2.127,1.274,.772]],.011,ash,3,5)
    b.rod(tack,[5.781,1.335,0],.018,ash,3,5)
  }else{
    b.rod([.476,1.941,0],[-4.535,2.089,.728],[.066,.049],mahogany,3,8)
    for(let j=0;j<4;j++)b.rod([-3.886+j*.027,2.084,.631],[-3.799+j*.014,1.237,.772],.009,sheet,3,5)
    b.rod(clew,[-4.423,2.07,.71],.016,bronze,10,5)
  }
}
function rigging(b,accent,fine){
  const head=v(.095,12.52,0)
  const deck=v(.536,.723,0)
  const mast=t=>deck.clone().lerp(head,t)
  b.rod(deck,head,[.091,.041],0xa66832,3,fine?16:7)
  b.rod([3.673,1.047,0],[5.965,1.398,0],[.098,.053],0xae6738,3,8)
  b.rod([5.729,1.352,0],[4.68,.124,0],.019,stay,1,5,false)
  b.rod([5.736,1.353,0],mast(.897),.012,stay,1,4,false)
  b.rod([-4.781,.931,0],mast(.994),.011,stay,1,4,false)
  for(const t of [.1,.313,.507,.792,.923,.968]){
    const p=mast(t)
    b.drum(p.x,p.y,p.z,[.097-.041*t,.097-.041*t],.09,bronze,10,fine?13:7)
  }
  for(const s of [-1,1]){
    const rail=deckEdge(.512,.953*s)
    const a=mast(.425).addScaledVector(Z,1.141*s)
    const c=mast(.707).addScaledVector(Z,.764*s)
    for(const [t,p] of [[.425,a],[.707,c]]){
      b.rod(mast(t),p,[.04,.021],linen,1,6)
      b.rod(p,mast(t+.054),.008,stay,1,4,false)
      b.sphere(p,.033,bronze,10,6)
    }
    b.path([rail,a,c,mast(.915)],.01,chrome,1,4)
    b.rod(deckEdge(.327,.973*s),a,.012,stay,1,4,false)
    if(fine){
      b.rod(rail,rail.clone().lerp(a,.081),.032,chrome,1,6)
      b.rod(deckEdge(.587,.943*s),a,.0095,chrome,1,4,false)
      b.rod(deckEdge(.625,.903*s),c,.0086,stay,1,4,false)
      b.path([mast(.958),[.274,4.724,.095*s],[.429,.892,.217*s]],.01,ash,3,5)
    }
    const post=deckEdge(.787,.946*s)
    const p=post.clone().addScaledVector(Y,.38)
    b.rod(post,p,.019,bronze,10,7)
    b.drum(p.x,p.y-.046,p.z,.062,.024,chrome,1,8)
    b.drum(p.x,p.y+.045,p.z,.057,.019,chrome,1,8)
    b.drum(p.x,p.y,p.z,.052,.078,s>0?0x1aad8a:0xe93828,7,9)
  }
  b.sphere(head,.075,bronze,10,8)
  b.rod(head,[.092,12.891,0],.017,stay,1,6)
  const count=fine?17:7
  let last
  for(let j=0;j<=count;j++){
    const t=j/count
    const edge=[.092-1.541*t,12.863-.168*t+.054*sin(8*t),.081*sin(7*t)]
    const p=b.vert(v(...edge),Z,accent,5,t,0)
    b.vert(v(edge[0],edge[1]-.352*(1.-.997*t),edge[2]),Z,j<3?linen:accent,5,t,1)
    if(j)b.link(last,p,2,true)
    last=p
  }
}

export function sloop(b,tone,fine=true){
  const [paint,badge,trim]=liveries[tone]
  loft(b,paint,fine)
  coachRoof(b,fine)
  rigging(b,badge,fine)
  sail(b,false,badge,fine)
  sail(b,true,trim,fine)
}

// A bell buoy with a chafing ring, tide marks, a caged lantern and
// galvanized lifting eyes. The bell hangs inside the tower.
export function channelMark(b){
  const red=0xd93827,white=0xffecd0,iron=0x3f4650
  b.drum(0,-.193,0,[.348,.553],.527,red,enamel,28)
  b.drum(0,.119,0,[.552,.549],.133,red,enamel,28)
  b.drum(0,.268,0,[.546,.431],.169,white,enamel,28)
  b.drum(0,.377,0,[.431,.324],.083,red,enamel,28)
  b.ring([0,.082,0],Y,.548,.024,iron,1,34,6)
  for(const h of [.182,.34])b.ring([0,h,0],Y,h===.182?.537:.422,.012,red,enamel,34,5)
  b.drum(0,.423,0,.327,.033,red,enamel,24)
  b.drum(0,.471,0,[.231,.175],.097,iron,1,15)
  for(let i=0;i<14;i++){
    const a=i*TAU/14
    b.drum(.268*cos(a),.443,.268*sin(a),.012,.023,chrome,1,6)
  }
  for(let i=0;i<4;i++){
    const a=TAU*(i+.5)/4
    const p=(r,h)=>v(cos(a)*r,h,sin(a)*r)
    b.rod(p(.298,.425),p(.149,1.208),[.025,.02],red,enamel,7)
    b.rod(p(.147,1.177),p(.222,.797),.025,white,enamel,7)
    b.rod(p(.133,1.24),p(.132,1.578),.009,iron,1,5)
    b.sphere(p(.297,.441),.038,red,enamel,7)
    if(i%2){
      b.ring(p(.349,.423),v(-sin(a),0,cos(a)),.075,.014,iron,1,14,5)
      b.ring(p(.166,.854),v(-sin(a),0,cos(a)),.115,.011,red,enamel,16,5)
    }
  }
  b.ring([0,.777,0],Y,.223,.014,white,enamel,22,6)
  b.drum(0,.838,0,[.157,.078],.251,bronze,10,19)
  b.ring([0,.708,0],Y,.149,.021,C.gold,10,16,5)
  b.sphere([0,.686,0],.043,iron,1)
  b.drum(0,1.039,0,.032,.221,iron,1,8)
  b.drum(0,1.184,0,.194,.098,red,enamel,22)
  b.drum(0,1.249,0,.158,.047,iron,1,18)
  b.drum(0,1.395,0,.126,.264,0xff9427,beacon,22)
  for(const y of [1.318,1.386,1.454,1.529])b.ring([0,y,0],Y,.13,.0064,iron,1,18,4)
  b.drum(0,1.561,0,[.169,.121],.072,red,enamel,20)
  b.ring([0,1.641,0],Z,.071,.012,iron,1,16,5)
}
