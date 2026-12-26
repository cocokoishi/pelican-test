import {T,V,group,mesh,egg,rod,box,ring,tube,loft} from './shape.js'
import {batch,round,cone,lighthouse,sailboat} from './scenery.js'
import {routes} from './routes.js'
const navy=0x183850,white=0xfff9e5,red=0xf74b2d,gold=0xffbd31,bark=0x8d5135,green=0x259475,teal=0x148ca6
const rock=new T.DodecahedronGeometry(1),gem=new T.IcosahedronGeometry(1)
function tree(p,x,y,z,h,kind='pine'){
 const g=group(p,x,y,z);g.scale.setScalar(h/3)
 cone(g,bark,0,.7,0,.085,.157,1.4,8)
 if(['pine','snow'].includes(kind)){
  for(let i=0;i<3;i++){
   cone(g,i%2?0x226859:0x30856c,0,1.29+i*.62,0,.02,.849-.145*i,1.42,9)
   if(kind==='snow')cone(g,white,0,1.48+i*.62,0,.034,.697-.129*i,1.21,9)
  }
 }else{
  const colors=({citrus:[0x65a544,0x95bf31],maple:[0xf27619,0xc13716],sakura:[0xff90a8,0xffcad5]})[kind]||[green,0x38be73]
  for(let i=0;i<5;i++){
   const m=mesh(g,rock,colors[i%2],Math.cos(i*1.6)*.52,1.86+.22*i,Math.sin(i*1.6)*.48)
   m.scale.setScalar(.792)
  }
  if(kind==='citrus')for(let j=0;j<17;j++)round(g,0xff9214,Math.cos(j*2.4),1.86+.048*j,Math.sin(j*2.4),.192,.192,.192)
 }
}
function house(p,x,y,z,size,roof=red,walls=white,dome=false){
 const g=group(p,x,y,z);g.scale.setScalar(size)
 box(g,walls,0,.89,0,2.32,1.78,1.68)
 if(dome){
  box(g,white,0,1.79,0,2.52,.16,1.89)
  round(g,roof,0,1.79,0,1,.94,.98)
  cone(g,gold,0,2.81,0,.06,.06,.28)
 }else{
  for(let s of [-1,1])box(g,roof,.66*s,2.03,0,1.58,.161,2.02).rotation.z=-s*.485
  cone(g,walls,0,1.786,0,.01,1.199,.613,4).rotation.y=Math.PI/4
  box(g,bark,.752,2.164,.27,.281,.804,.271)
 }
 for(let s of [-1,1]){
  box(g,bark,0,.56,.857*s,.41,1.12,.05)
  for(let j of [-1,1]){
   box(g,navy,j*.69,1.08,.857*s,.48,.559,.072)
   box(g,gold,j*.69,1.08,.9*s,.38,.47,.038)
   box(g,white,j*.69,1.08,.928*s,.047,.47,.022)
  }
 }
}
function balloon(p,x,y,z,sz,c){
 const g=group(p,x,y,z);g.scale.setScalar(sz)
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6
  round(g,i%2?c:white,Math.cos(a)*.838,2.68,Math.sin(a)*.838,.541,1.559,.542)
 }
 cone(g,c,0,1.55,0,1.215,.39,1.184)
 cone(g,bark,0,.071,0,.417,.341,.5,8)
 for(let i of [-1,1])for(let s of [-1,1])rod(g,navy,[.279*i,.266,.279*s],[.31*i,1.11,.31*s],.031)
}
function island(p,w,c){
 round(p,0xbd8260,0,-.139,0,w+.25,.93,w*.461)
 round(p,c,0,.238,0,w,.781,w*.428)
}
function arch(p,x,w,h,c){
 for(let s of [-1,1])box(p,c,x+s*w,h*.37,0,.515,h*.752,.98)
 const m=mesh(p,new T.TorusGeometry(w,.265,10,28,Math.PI),c,x,h*.721,0)
 m.scale.z=1.85
}
function cactus(p,x,y,z,h){
 const g=group(p,x,y,z);g.scale.setScalar(h/3)
 for(let j of [-1,1]){
  const k=j===1?1.33:.75
  tube(g,green,[[0,k,0],[j*.63,k+.15,0],[j*.687,k+.953,0]],.191)
  round(g,green,j*.687,k+.953,0,.193,.207,.191)
 }
 cone(g,0x4da568,0,1.5,0,.279,.246,3,12)
 round(g,green,0,3,0,.278,.265,.27)
 for(let i=-1;i<=1;i++)round(g,0xff4266,.116*i,3.293,0,.072,.19,.129,-.72*i)
}
function whale(p){
 const g=group(p)
 round(g,0x26618a,0,0,0,2.561,1.34,1.118)
 round(g,0x9de1e7,.342,-.461,0,2.175,.995,1.124)
 round(g,0x26618a,-2.28,.341,0,1.57,.681,.695,-.31)
 for(const s of [-1,1]){
  round(g,navy,1.476,.093,.938*s,.114,.135,.048)
  round(g,white,1.5,.147,.988*s,.035,.04,.012)
  round(g,0x24527b,-.4,-.78,s*1.037,.873,.296,.284,.573)
  const tail=round(g,0x26618a,-3.587,.98,s*.59,.552,.222,.96,-.37)
  tail.rotation.y=s*.368
  for(let i=0;i<7;i++)round(g,0xe7ffff,s*i*.168,1.411+.63*i-.081*i*i,.092*i,.079,.112,.081)
 }
 return g
}
function train(p){
 for(let i=0;i<5;i++){
  const g=group(p,6-i*3.25,1.53,0)
  box(g,navy,0,.35,0,3.24,.248,1.34)
  box(g,i%2?teal:red,0,1,0,3,1.167,1.28)
  if(!i){
   box(g,navy,.54,1.484,0,1.984,.47,1.27)
   cone(g,navy,1,2,0,.314,.17,.725)
   box(g,red,-.875,1.68,0,1.15,1.28,1.28)
   box(g,navy,-.875,2.38,0,1.38,.182,1.58)
   box(g,gold,-.875,1.86,0,.76,.55,1.304)
  }else{
   for(let j=-1;j<=1;j++)box(g,gold,j*.869,1.19,0,.6,.496,1.313)
   box(g,navy,0,1.655,0,3.161,.184,1.435)
  }
  for(let k of [-1,1])rod(g,navy,[k,.166,-.668],[k,.166,.668],.304)
 }
 for(let i=0;i<8;i++)round(p,white,7-i*.7,4.17+Math.sqrt(i),0,.21+i*.081,.18+i*.061,.365)
}
function build(scene,kind){
 const root=group(scene),base=group(root),spin=group(root)
 let animate=()=>{}
 switch(kind){
 case 'beacon':case 'home':
  lighthouse(base,0,0)
  if(kind==='home'){
   for(let i of [-1,1])balloon(base,4*i,2.05,0,.69,i===1?red:teal)
  }
  break
 case 'regatta':case 'moon':
  for(let j=-2;j<=2;j++)sailboat(base,j*2.71,Math.cos(j*2.81)*2,1.49-.21*Math.abs(j),[gold,teal,red,0xff9359,navy][j+2])
  animate=t=>base.rotation.z=.027*Math.sin(t*1.38)
  break
 case 'whale':
  whale(spin)
  for(let j=0;j<12;j++)round(base,white,Math.sin(j*2.4)*3.6,-1.074,Math.cos(j*2.4)*1.41,.791,.091,.266)
  animate=t=>{const a=Math.cos((t-960)*.594);spin.position.y=-1.22+a*1.87;spin.rotation.z=.194*Math.cos(t*.594)}
  break
 case 'citrus':case 'village':case 'lantern':
  island(base,6,kind==='citrus'?0x93be45:0xe6b17a)
  for(let i=-3;i<=3;i++){
   const y=.94-.042*i*i
   if(kind==='citrus'&&i!==0)tree(base,i*1.5,y,Math.sin(i),3.74-.18*Math.abs(i),'citrus')
   else house(base,i*1.45,y-.14,(i%2)*1.19,.843+.255*Math.cos(i*3.17),kind==='village'?0x1e72cb:red,white,kind==='village')
  }
  if(kind==='lantern')for(let j=0;j<18;j++)round(spin,gold,Math.sin(j*21)*6,2.8+j*.24,Math.sin(j*12.67),.174,.249,.185)
  animate=t=>spin.position.y=.52*Math.sin(t*.53)
  break
 case 'arches':case 'falls':
  for(let i=-2;i<=2;i++)arch(base,i*3.24,1.62,2.57,kind==='arches'?0xffdaaa:bark)
  box(base,kind==='arches'?white:bark,0,3.669,0,17,.453,1.27)
  if(kind==='falls'){
   for(let i=-3;i<=3;i++){
    box(base,0x4b7c72,i*1.93,1.842,-1.44,2.1,6+Math.cos(i*3),1.55)
    tree(base,i*1.93,4.618,-1.44,2.42+Math.cos(i*3))
   }
   for(let i=0;i<8;i++)round(base,i%2?0x91e6ef:0xb8fbff,(i-3.5)*.406,1.6,-.457,.326,3.59,.368)
   for(let j=0;j<11;j++)round(spin,white,(j-5)*.49,-1.02,0,.488,.504,.567)
   animate=t=>spin.position.y=.075*Math.sin(6*t)
  }else for(let i=-2;i<=2;i++)tree(base,i*3.24,3.862,0,1.71,'citrus')
  break
 case 'farm':case 'mill':
  island(base,5,0xadd253)
  if(kind==='mill'){
   cone(base,white,0,2.659,0,.804,1.474,4.481)
   cone(base,red,0,5.32,0,.036,1.255,1.207)
   box(base,bark,0,1.594,1.338,.68,1.508,.232)
   spin.position.set(0,4.353,1.534)
   round(spin,navy,0,0,0,.286,.286,.326)
   for(let i=0;i<4;i++){
    const g=group(spin);g.rotation.z=i*Math.PI/2
    box(g,bark,0,1.625,0,.113,3.25,.131)
    box(g,white,.29,1.972,0,.592,2.451,.137)
    for(let j=0;j<5;j++)box(g,bark,.29,.783+.591*j,0,.63,.063,.167)
   }
   animate=t=>spin.rotation.z=-t*.553
  }else{
   house(base,-1,.56,0,1.45,navy,red)
   cone(base,0xd7e1e4,1.58,2.416,0,.862,.862,3.746)
   cone(base,red,1.58,4.74,0,.071,1.041,.952)
   for(let j=0;j<5;j++)round(base,gold,-3.78+j*1.61,.932,1.356,.741,.683,.72)
  }
  break
 case 'balloon':
  for(let i=-1;i<2;i++)balloon(base,i*3.42,1.22+Math.sin(i*3.72)*2,i,1.21-Math.abs(i)*.47,[teal,red,gold][1+i])
  animate=t=>base.position.y=Math.sin(t*.37)*.45
  break
 case 'cactus':case 'mesa':
  if(kind==='mesa'){
   for(let i=-1;i<=1;i+=2)for(let j=0;j<4;j++)cone(base,[0xb84825,0xf68c4f,0xd86135,0xee8744][j],i*2.87,j*1.12-.74,0,1.695-.201*j,1.94-.18*j,1.344,7)
   mesh(base,new T.TorusGeometry(2.785,.857,8,14,Math.PI),0xdf6c34,0,2.722,0)
  }
  for(let i=-2;i<=2;i++)cactus(base,2.165*i,-1.128,1.19*Math.cos(i),kind==='mesa'?1.51+Math.sin(i):4.6+Math.cos(i*3.74))
  break
 case 'train':
  box(base,bark,0,1.28,0,37,.333,1.66)
  for(let i=-8;i<=8;i++)box(base,bark,2.136*i,.078,0,.438,2.48,.881)
  train(spin)
  animate=t=>spin.position.x=6*Math.sin(t*.277)
  break
 case 'maple':case 'tent':case 'pine':case 'aurora':
  island(base,6,['pine','aurora'].includes(kind)?white:0xd7974a)
  for(let i=-4;i<=4;i++){
   if(Math.abs(i)<2&&kind==='tent'){
    cone(base,i?red:gold,i*1.67,1.88,1,.016,1.21,2.358,5)
   }else if(i===0&&kind==='aurora')house(base,0,.683,1,1.42,white,red)
   else tree(base,1.21*i,.937-i*i*.038,Math.cos(i*1.68)-.49,4.381+1.25*Math.cos(i*2.31),kind==='maple'?'maple':kind==='tent'?'pine':'snow')
  }
  break
 case 'sakura':case 'pagoda':case 'dome':
  cone(base,0x65599d,0,1.202,0,3.35,.379,2.82,9)
  round(base,0x7dc48a,0,2.593,0,3.42,.553,3.43)
  if(kind==='sakura')for(let j=-2;j<=2;j++)tree(base,j*1.335,2.986,Math.sin(j*4),3.154+Math.cos(j*2),'sakura')
  if(kind==='pagoda'){
   for(let j=0;j<3;j++){
    box(base,red,0,3.428+j*.95,0,2.57-.417*j,.845,2.57-.417*j)
    cone(base,navy,0,4.139+j*.95,0,.446,2.914-j*.35,.835,4).rotation.y=Math.PI/4
   }
   cone(base,gold,0,6.752,0,.018,.194,1.6)
  }
  if(kind==='dome'){
   cone(base,white,0,3.549,0,1.775,1.775,1.566,28)
   round(base,0x92c4d9,0,4.317,0,1.842,1.75,1.842)
   rod(base,navy,[0,4.816,0],[2.878,6.689,0],.451)
   rod(base,gold,[2.628,6.529,0],[2.936,6.716,0],.533)
  }
  animate=t=>base.position.y=.31*Math.sin(t*.72)-1.42
  break
 case 'ice':
  for(let j=-5;j<=5;j++){
   const m=mesh(base,gem,j%2?0x65e1ff:0xcbf8ff,j,0,Math.sin(j*2.4))
   m.scale.set(1.73,6.187-.91*Math.abs(j),2);m.rotation.z=.24*Math.sin(j*3.44)
  }
  break
 }
 if(base.children.length)batch(base)
 if(spin.children.length)batch(spin)
 return {root,animate}
}
export function landmarks(scene){
 const cache=new Map(),boats=[]
 for(const side of [-1,1])for(let i=0;i<3;i++){
  const boat=group(scene);sailboat(boat,0,side*(11+5*i),[.84,.86,.75][i],i===1?red:gold)
  batch(boat);boats.push(boat)
 }
 function get(kind){
  if(!cache.has(kind))cache.set(kind,build(scene,kind))
  return cache.get(kind)
 }
 return (s,t,aspect)=>{
  for(const m of cache.values())m.root.visible=false
  const r=s.route.region
  for(let j=0;j<3;j++){
   const kind=routes[r*3+(s.route.i+j)%3].kind
   const m=get(kind)
   m.root.visible=true
   const offset=j===0?(aspect<.73?40.58:44.8):j===1?17:66
   m.root.position.set(27-(s.local*(j===0?.127:.159)+offset)%72,0,j===2?18:-19-j*7)
   m.root.scale.setScalar(j===1?.88:1)
   m.root.rotation.y=j===2?Math.PI:0
   m.animate(t)
  }
  boats.forEach((m,i)=>{
   m.visible=[0,1,4,7].includes(r)
   m.position.x=27-(s.local*.206+[24,52,2,30,10,45][i])%54
   m.position.y=.039*Math.sin(t*2+i);m.rotation.z=.03*Math.sin(t*1.7+i)
  })
 }
}
