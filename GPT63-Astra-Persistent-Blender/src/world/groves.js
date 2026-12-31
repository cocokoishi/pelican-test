// Trees are fixed in world space. Each branch carries curved, permeable
// sprays with the underside lit by transmission. The same cutouts are used
// in the sunlight pass, so the holes in the canopy project onto the rock.
import {Matrix4} from 'three'
import {v,TAU,Y,mount,mixColor,sin,cos} from './workshop.js'
import {random} from '../air/noise.js'

const bark=0x5a4439
function spray(b,k,color,base,tip,side,n,ao,fold=true){
  const id=b.points.length/3
  const offsetX=(k%2)*.5,offsetY=k<2?.5:0
  const bend=fold?2:1
  const axis=side.clone().normalize()
  const height=tip.distanceTo(base)
  for(let j=0;j<=bend;j++){
    const t=j/bend,mid=4*t*(1-t)
    const centre=base.clone().lerp(tip,t).addScaledVector(n,mid*.094*height)
    for(const s of [-1,1]){
      const p=centre.clone().addScaledVector(side,s*(.786+.214*t))
      const normal=n.clone().addScaledVector(axis,.388*s)
      normal.addScaledVector(Y,.23*t).normalize()
      b.vert(p,normal,color,20,offsetX+.25+.245*s,offsetY+.012+t*.476,ao+(1-ao)*t)
    }
    if(j)b.link(id+2*(j-1),id+2*j,2,true)
  }
}

function fan(b,r,k,tone,p,angle,span,lift,width,ao,fold){
  const plane=v(-sin(angle),0,cos(angle))
  const dir=v(cos(angle),0,sin(angle))
  const tip=p.clone().addScaledVector(dir,span).addScaledVector(Y,lift)
  const n=dir.clone().multiplyScalar(.65).addScaledVector(Y,span>0?.49:-.46).normalize()
  plane.applyAxisAngle(tip.clone().sub(p).normalize(),(r()-.5)*1.192)
  spray(b,k,tone,p,tip,plane.multiplyScalar(width*.5),n,ao,fold)
}
function cypress(b,r,level){
  const count=[6,5,3][level],rings=[10,5,3][level]
  const h=v(.024,.917,-.024)
  b.rod([0,-.18,0],h,[.023,.008],bark,3,level?4:7,false)
  for(let j=0;j<rings;j++){
    const t=j/rings,x=.02*t,y=.052+.701*t
    const radius=.119*(.74+.45*sin(t*3.87))*(1.-.37*t)
    for(let i=0;i<count;i++){
      const a=TAU*(i+.29*r())/count+j*1.228
      const tint=mixColor(0x203325,0x7c9041,.159+.517*t+r()*.34)
      fan(b,r,1,tint,v(x,y-.039*r(),-x),a,radius*(.73+.41*r()),.259+.067*r(),radius*2.092,.477,!level)
    }
  }
  for(let j=0;j<3;j++)fan(b,r,1,0x63712f,v(.022,.691,-.024),j*2.094,.046,.327,.13,.71,!level)
}
function pine(b,r,level){
  const trunk=v(.037,.587,-.029)
  b.rod([0,-.19,0],trunk,[.037,.021],bark,3,level?4:7,false)
  const count=[9,7,5][level]
  for(let i=0;i<count;i++){
    const a=i*2.3998
    const h=.12+.161*r()
    const q=i===count-1?0:.297+.067*r()
    const p=trunk.clone().add(v(q*cos(a),q?h:.358,q*sin(a)))
    if(level<2)b.rod(trunk,p,[.018,.0041],bark,3,level?4:5,false)
    for(let j=0;j<[7,4,2][level];j++){
      const yaw=a+(j-2.5)*.98
      const l=(.159+r()*.113)*(1+.317*level)
      const color=mixColor(0x394623,0x87a747,r()*.71+.139)
      const origin=p.clone().addScaledVector(Y,.082*r()-.121)
      fan(b,r,2,color,origin,yaw,l,.058+.167*r(),l*(1.21+.657*level),.53,!level)
    }
  }
}
function olive(b,r,level,hedge){
  const n=[11,8,5][level]
  const trunk=v(-.007,hedge?.074:.359,.011)
  b.rod([.068,-.235,0],trunk,[.058,.032],bark,3,level?4:6,false)
  for(let j=0;j<n;j++){
    const t=j/n
    const a=j*2.3998+.163*r(),l=(.29+.07*r())*(1.-.614*t)
    const tip=trunk.clone().add(v(l*cos(a),t*(hedge?.188:.363),l*sin(a)))
    if(level<2)b.rod(trunk,tip,[.032-.016*t,.012],bark,3,level?4:5,false)
    for(let i=0;i<[7,4,2][level];i++){
      const d=a+(i-2.3)*1.31
      const radius=.13+.241*r()
      const color=hedge?mixColor(0x2a441e,0x9fbd3a,.17+.772*r()):mixColor(0x2a4c35,0x98a76a,.217+.643*r())
      fan(b,r,hedge?3:0,color,tip,d,radius,.147+.258*r(),(.864+.425*level)*radius,.592,!level)
    }
  }
}
function cascade(b,r,level){
  for(let j=0;j<[9,6,4][level];j++){
    const h=.476+.65*r(),w=.124+.262*r(),z=.186*r()
    const x=.636*r()-.318
    const a=v(x,.23,z),e=v(x-.16*r(),-h,z+.19*r())
    spray(b,3,mixColor(0x344926,0x759233,r()),a,e,v(w,0,w*(r()-.5)),v(0,.24,1),.595,level===0)
  }
}

const kinds=[cypress,pine,(b,r,i)=>olive(b,r,i,false),(b,r,i)=>olive(b,r,i,true),cascade]

export function gardens(work){
  const rot=new Matrix4()
  function tree(kind,pos,height,yaw,lean=0){
    const anchor=mount(pos,yaw,height).multiply(rot.makeRotationX(lean))
    const edge=Math.min(541,height*43+128)
    const ranges=[0,Math.min(88,23+height*8.6),Math.min(264,76+height*27),edge]
    for(let i=0;i<=2;i++){
      if(i===2&&height<1.87)continue
      work.place('spray-'+kind+'-'+i,b=>kinds[kind](b,random(234+kind),i),anchor,ranges[i+1],ranges[i])
    }
  }
  // Choose roots on the actual rock mesh, including the projecting ledges.
  // Inhabited islands have a clear centre and a low garden along the lip.
  function plant(name,matrix,radius,inhabited=false){
    const port=name.startsWith('isle')||name==='spire'
    const {position,normal,uv}=work.outcrops.get(name)[0].attributes
    const r=random(Math.round(14371+matrix.elements[12]*197+matrix.elements[14]*119))
    const p=v(),n=v()
    const limit=Math.min(211,Math.ceil(21+radius*2.38))
    const cells=new Set()
    let count=0
    for(let i=0;i<limit*23&&count<limit;i++){
      const id=Math.floor(r()*position.count)
      p.fromBufferAttribute(position,id)
      const H=p.y
      if(port?H<-1.163:H<.29)continue
      if(!port&&inhabited&&Math.hypot(p.x,p.z)<.48)continue
      if(port&&inhabited&&Math.hypot(p.x,p.z)<.804)continue
      n.fromBufferAttribute(normal,id)
      const rockWall=port?H<-.078:H<.811
      if(n.y<.48&&(!rockWall||n.y<.015||r()>.557))continue
      if(uv.getX(id)<.242)continue
      p.applyMatrix4(matrix)
      const step=Math.max(.914,radius*.104)
      const cell=[p.x,p.y*.47,p.z].map(a=>Math.floor(a/step)).join()
      if(cells.has(cell))continue
      cells.add(cell)
      const scale=Math.min(port?radius*.054:radius*.062,1.183)
      const theta=r()*TAU
      if(rockWall&&n.y<.491){
        n.transformDirection(matrix)
        p.addScaledVector(n,.123)
        tree(4,p,(1.445+4.81*r())*scale,Math.atan2(n.x,n.z))
      }else{
        const kind=r()<(rockWall?.71:.323)?3:r()>.648?2:r()>.368?0:1
        const h=[4.811,4.579,3.193,1.731][kind]*(.675+.773*r())*scale*(rockWall?.716:1)
        p.y-=h*.021
        tree(kind,p,h,theta,.115*(r()-.5))
        if(kind===0&&r()<.471){
          p.x+=cos(theta)*h*.173;p.z+=sin(theta)*h*.173
          tree(0,p,h*(.685+.18*r()),theta+.8)
        }
      }
      count++
    }
    if(port&&inhabited)promenade(matrix,radius,r)
  }
  function promenade(matrix,w,r){
    for(let j=0;j<32;j++){
      const a=TAU*(j+r()*.663)/32
      const radius=.807+r()*.044
      const root=v(cos(a)*radius,-.024,sin(a)*radius).applyMatrix4(matrix)
      const size=w*(.098+.197*r())
      tree((j%5===0?1:r()>.61?2:0),root,size,a,(r()-.5)*.191)
      if(j%4===0)tree(3,root.clone().addScaledVector(Y,.16),size*.598,a)
    }
  }
  work.tree=tree
  work.plant=plant
}
