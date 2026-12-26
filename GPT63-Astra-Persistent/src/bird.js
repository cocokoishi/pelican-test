import {T,V,group,egg,rod,ring,tube,loft,mesh,link} from './shape.js'
import {crank} from './bike.js'
const snow=0xfff9e9,cream=0xffefcf,orange=0xff8b13,red=0xf4371e,navy=0x172c48,gold=0xffbc35
function streamer(parent,y,z,len,width,offset){
 const geo=new T.PlaneGeometry(1,1,36,4),pos=geo.attributes.position
 const silk=new T.MeshStandardMaterial({color:red,side:T.DoubleSide,roughness:.82})
 mesh(parent,geo,silk)
 return t=>{
  for(let i=0;i<pos.count;i++){
   let u=i%37/36,v=Math.floor(i/37)/4-.5
   let wave=Math.sin(8*u-5*t+offset)
   pos.setXYZ(i,-.58-u*len+Math.max(0,u-.91)*2*(.5-Math.abs(v)),y+v*width+u*(.18*wave+offset*.13)+.1*Math.sin(u*4),z+u*.1*Math.cos(9*u-5*t)+.12*v*wave+.046*(1-4*v*v))
  }
  pos.needsUpdate=true;geo.computeVertexNormals()
 }
}
function face(p){
 const head=group(p,.035,3.9)
 egg(head,snow,0,0,0,.69,.68,.62)
 for(let i=0;i<3;i++)egg(head,snow,-.39+i*.12,.46+i*.06,(i-1)*.13,.39-i*.045,.108,.117,-.4-i*.14)
 // Underslung expandable pouch and a separate hooked upper mandible
 const jaw=group(head,.38,-.035,0)
 const pouched=loft(jaw,0xff9824,[[.22,-.19,0,.001,.001],[.42,-.256,0,.276,.45],[.84,-.35,0,.372,.409],[1.26,-.326,0,.327,.324],[1.74,-.218,0,.17,.202],[2,-.14,0,.078,.089],[2.056,-.14,0,0,0]])
 pouched.position.set(-.38,.035,0)
 const lip=loft(jaw,0x91391d,[[.33,0,0,0,0],[.49,-.036,0,.037,.46],[.94,-.067,0,.026,.412],[1.56,-.086,0,.022,.274],[2.05,-.103,0,.022,.09],[2.09,-.1,0,0,0]])
 lip.position.copy(pouched.position)
 loft(head,gold,[[.31,.014,0,0,0],[.495,.067,0,.127,.469],[.725,.082,0,.133,.461],[1.21,.044,0,.106,.359],[1.875,-.003,0,.089,.177],[2.039,-.053,0,.103,.111],[2.113,-.124,0,.088,.064],[2.143,-.186,0,0,0]])
 const eyes=[]
 for(const s of [-1,1]){
  egg(head,0xb85b19,.835,.113,.442*s,.068,.017,.011,-.06)
  egg(head,cream,.23,-.109,.525*s,.214,.17,.06,.15)
  egg(head,0xffab62,.2,-.13,.582*s,.086,.035,.008,.12)
  const eye=group(head,.332,.111,.53*s);eye.rotation.y=.42*s
  egg(eye,0x232235,0,0,0,.085,.116,.043)
  egg(eye,new T.MeshBasicMaterial({color:0xffffff}),.023,.046,.041*s,.026,.029,.01)
  eyes.push(eye)
  egg(head,navy,.279,.289,.49*s,.089,.024,.026,.18)
 }
 // Vintage flight goggles pushed up above the eyes
 const band=group(head,0,.276,0);band.rotation.z=.265
 for(let i=-2;i<=2;i++){
  const strap=ring(band,0x693728,0,i*.026,0,.602,.025)
  strap.rotation.x=Math.PI/2;strap.scale.set(1.11,.99,1)
 }
 for(const s of [-1,1]){
  const lens=group(band,.555,0,.287*s)
  lens.rotation.order='YXZ';lens.rotation.y=s===1?1.04:2.1;lens.rotation.x=-.37
  egg(lens,navy,0,0,0,.265,.257,.092)
  ring(lens,0xf7ab39,0,0,.065,.213,.032)
  egg(lens,new T.MeshStandardMaterial({color:0x097e98,metalness:.28,roughness:.18}),0,0,.071,.202,.202,.067)
  egg(lens,0x96ede9,-.062,.075,.129,.079,.018,.008,.58)
  egg(lens,0xe3ffff,.032,.119,.124,.024,.013,.008,.58)
  egg(band,0xf8af38,.129,0,s*.582,.04,.04,.015)
 }
 return (t,a,nod)=>{
  jaw.rotation.z=-nod*.159
  head.rotation.z=.18*nod+.028*Math.sin(a*2)+.025*Math.sin(t*2)
  head.rotation.y=.15*Math.sin(.93*t)+.24*Math.pow(Math.max(0,Math.sin(t*.68)),6)
  eyes.forEach(e=>e.scale.y=1-.958*Math.pow(Math.max(0,Math.cos(t*1.82+2)),95))
 }
}
export function pelican(scene){
 const p=group(scene),legs=[],shoulders=[]
 for(const s of [-1,1]){
  const top=rod(scene,orange,[0,0,0],[0,1,0],.085)
  const lower=rod(scene,orange,[0,0,0],[0,1,0],.069)
  const knee=egg(scene,orange,0,0,0,.091,.096,.089)
  const foot=group(scene)
  egg(foot,orange,.062,.084,0,.247,.067,.132,-.08)
  for(let j=-1;j<2;j++){
   const toe=egg(foot,orange,.179,.066,j*.085,.17,.052,.061,-.08)
   toe.rotation.y=-.255*j
  }
  legs.push((a,bob)=>{
   if(s<0)a+=Math.PI
   const x=-.26+crank*Math.cos(a),y=.76+crank*Math.sin(a),z=.355*s
   foot.position.set(x,y,z);foot.rotation.z=.12*Math.cos(a)
   const hip=[-.56,2.23+bob,z],ankle=[x-.045,y+.122,z]
   const dx=ankle[0]-hip[0],dy=ankle[1]-hip[1]
   const bend=Math.sqrt(Math.max(0,.94**2/(dx*dx+dy*dy)-.25))
   const mid=[hip[0]+.5*dx-dy*bend,hip[1]+.5*dy+dx*bend,z+.048*s]
   knee.position.set(...mid);link(top,hip,mid,.085);link(lower,mid,ankle,.069)
  })
 }
 for(let i=-2;i<=2;i++)egg(p,i%2?navy:0x294462,-1.46,2.673,i*.12,.49-.04*Math.abs(i),.115,.124,-.29)
 egg(p,snow,-.579,2.662,0,.999,.736,.696,.09)
 egg(p,snow,-.121,3.076,0,.55,.791,.537,-.21)
 for(const s of [-1,1]){
  egg(p,cream,-.46,2.138,.358*s,.337,.245,.265,.17)
  const pivot=group(p,-.676,2.644,.531*s)
  const wing=group(pivot,.676,-2.644,-.531*s)
  shoulders.push(pivot)
  loft(wing,snow,[[-1.36,2.63,s*.42,0,0],[-1.04,2.714,s*.53,.25,.147],[-.567,2.709,s*.61,.365,.178],[-.113,2.534,s*.64,.274,.143],[.34,2.389,s*.56,.172,.115],[.6,2.287,s*.53,.012,.028]])
  for(let j=0;j<4;j++)
   egg(wing,j===3?0x324965:navy,.536-j*.081,2.299-j*.038,s*(.514+.033*j),.47-j*.031,.094,.089,-.375+j*.06)
  for(let i=0;i<3;i++)egg(wing,i===2?0xf1e7d0:snow,-.043-i*.118,2.59-i*.083,s*.694,.409,.117,.086,-.402+i*.04)
 }
 const collar=group(p,-.116,3.287,0);collar.rotation.z=-.105
 for(let i=0;i<2;i++){
  const r=ring(collar,i?red:0xdb2616,0,i*.113,0,.511,.119)
  r.rotation.x=Math.PI/2;r.scale.x=1.052
 }
 egg(p,red,-.7,3.376,.218,.201,.173,.171)
 const tails=[streamer(p,3.37,.22,1.57,.223,.8),streamer(p,3.316,.18,1.27,.184,-1.3)]
 const look=face(p)
 return (t,a,nod)=>{
  p.position.y=.027*Math.sin(2*a)
  const wave=Math.pow(Math.max(0,Math.sin(t*.193-.61)),22)
  shoulders.forEach((joint,i)=>{
   const greet=i?wave:0
   joint.rotation.z=-p.position.y*.59+greet*(.416+.107*Math.sin(t*11))
   joint.rotation.y=-greet*.683
  })
  legs.forEach(fn=>fn(a,p.position.y));look(t,a,nod);tails.forEach(fn=>fn(t))
 }
}
