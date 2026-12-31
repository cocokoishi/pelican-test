import {PI,TAU,v,mount,X,Y,Z,sin,cos} from './workshop.js'
import {hall} from '../ride/arrival.js'
import {random} from '../air/noise.js'

const iron=0x256455,ink=0x123537,brass=0xe0a346
const fabric=[0xb52d22,0x17677b,0xe69119,0xead7ad,0x9c2924]
const {half:L,bays,width:W}=hall
const bay=2*L/bays

function banner(b,tone){
  // Gilded rail, split-tailed cloth, three ferrules and a pointed finial.
  b.rod([0,0,1.69],[0,0,-2.51],.073,ink,31,10)
  b.rod([0,.237,1.65],[0,-1.421,1.65],.117,iron,31,9)
  b.rod([0,0,-.941],[0,-1.419,1.642],.054,brass,10,7)
  for(const z of [-1.192,1.192,-2.417]){
    b.rod([0,0,z-.051],[0,0,z+.063],.127,brass,10,8)
  }
  b.ellipsoid([0,0,-2.67],.163,.163,.247,brass,10,10)
  b.rod([0,0,-2.812],[0,0,-3.116],[.098,.013],brass,10,7)
  const columns=16,rows=28
  for(let i=0;i<=rows;i++){
    const t=i/rows
    for(let j=0;j<=columns;j++){
      const u=j/columns
      const z=2.34*(u-.5)
      const h=(6.388-.889*(1.-Math.abs(u*2.-1.)))*t
      const x=.054*sin(u*PI*11)*(1.-.336*t)+.13*sin(t*11.+u*2.)*t
      b.vert(v(x,-h,z),X,tone,34,u,t,.911+.089*sin(u*PI*11))
      const a=b.points.length/3-1
      if(i&&j)b.indices.push(a-columns-2,a-1,a,a-columns-2,a,a-columns-1)
    }
  }
}

function bunting(b,variant){
  const y=u=>.14-.869*sin(PI*u)
  let before
  for(let j=0;j<=20;j++){
    const u=j/20,q=v(bay*(u-.5),y(u),.0)
    if(before)b.rod(before,q,.021,0x635440,3,5,false)
    before=q
  }
  for(let i=0;i<10;i++){
    const u=(i+.5)/10
    const x=bay*(u-.5)
    const width=.343
    const length=.911+.118*cos(7.437*i+variant)
    const tone=fabric[(i*3+variant)%fabric.length]
    for(let j=0;j<=7;j++){
      const t=j/7
      const w=width*(1-.979*t)
      for(let d of [-1,1]){
        const z=.014*cos(7.3*t+2.29*i)+t*-.044
        const h=y(u+d*w/bay)-length*t
        b.vert(v(x+d*w,h,z),Z,tone,35,(d+1)*.5,t)
      }
      if(j){
        const end=b.points.length/3-1
        b.indices.push(end-3,end-1,end,end-3,end,end-2)
      }
    }
  }
}
function lamp(b,close){
  b.drum(0,.146,0,.246,.31,ink,31,9)
  b.drum(0,.362,0,[.198,.121],.173,brass,10,9)
  b.drum(0,1.326,0,[.091,.057],1.868,iron,31,8)
  b.drum(0,2.26,0,[.147,.178],.259,brass,10,12)
  for(const d of [-1,0,1]){
    const x=d*.539,y=d===0?3.159:2.752
    b.rod([0,1.981,0],[x,2.414,0],.047,ink,31,6)
    b.rod([x,2.383,0],[x,y,0],.042,iron,31,7)
    b.drum(x,y-.249,0,[.095,.238],.143,brass,10,8)
    b.ellipsoid([x,y,0],.225,.31,.225,0xffdc80,7,close?11:7,close?8:4)
    b.drum(x,y+.293,0,[.219,.074],.124,iron,31,9)
    b.sphere([x,y+.377,0],.074,brass,10,7)
    if(close){
      b.ring([x,y,0],Y,.225,.019,iron,31,11,5)
      for(let j=0;j<2;j++){
        const u=.206*(j*2-1)
        b.rod([x+u,y-.216,0],[x+u,y+.289,0],.019,ink,31,5,false)
      }
    }
  }
}
function bench(b){
  for(const s of [-1,1]){
    const x=s*1.1
    b.rod([x,.023,-.169],[x,.617,.228],.054,ink,31,6)
    b.rod([x,.023,.249],[x,.528,-.193],.048,ink,31,6)
    b.rod([x,.39,.157],[x,1.131,.281],.044,iron,31,6)
    b.ring([x,.431,.0],X,.256,.039,iron,31,12,5,0,PI)
  }
  for(let j=0;j<4;j++){
    b.box([0,.497,j*.128-.179],2.698,.056,.107,0x986340,3)
    b.box([0,.672+j*.119,.193+j*.026],2.698,.099,.061,0xbf814a,3)
  }
}

function urn(b){
  b.drum(0,.165,0,.401,.327,0xb0713a,32,14)
  b.drum(0,.372,0,[.517,.262],.147,0xe2a554,32,14)
  b.drum(0,.64,0,[.269,.61],.489,0xba5f39,32,17)
  b.drum(0,.863,0,.673,.107,0xf1be77,32,17)
  b.drum(0,.928,0,.557,.047,0x3d271d,3,17)
  for(let j=0;j<15;j++){
    const a=TAU*j/15
    b.rod([.27*cos(a),.421,.27*sin(a)],[.573*cos(a),.863,.573*sin(a)],.028,0xe79152,32,5,false)
  }
}
export function promenade(world,anchor){
  const r=random(471913)
  const place=(x,h,z,s=1,scale=1)=>anchor.clone().multiply(mount([x,h,s*z],s>0?0:PI,scale))
  for(const s of [-1,1]){
    for(let i=0;i<=bays;i++){
      const x=-L+i*bay
      const tone=fabric[(i+(s===1?0:1))%3]
      world.place('silk '+tone,b=>banner(b,tone),place(x,20.514,W-1.75,s),468)
      for(const j of [0,1]){
        const lampAt=place(x,j?10.226:0,W-(j?3.168:4.594),s)
        world.place('pier light',b=>lamp(b,true),lampAt,94)
        world.place('pier light far',b=>lamp(b,false),lampAt,297,94)
      }
      if(i>=bays)continue
      const center=x+bay/2
      const variant=(i+(s>0?1:0))%2
      world.place('pennants '+variant,b=>bunting(b,variant),place(center,10.573,W-3.611,s),299)
      for(let level=0;level<2;level++){
        const y=level?10.225:0
        world.place('settee',bench,place(center,y,W+.46,s),134)
        for(const sign of [-1,1]){
          const z=level?W-1.477:W-1.944
          const parterre=place(center+sign*2.521,y,z,s)
          const root=v(0,.883,0).applyMatrix4(parterre)
          const scale=level?.83:1.02
          world.place('amphora',urn,parterre,157)
          world.tree?.(r()>.387?0:2,root,scale*(2.029+2.471*r()),r()*TAU,.073*r())
          if(!level){
            const wall=v(center+sign*2.61,.148,s*(W-4.969)).applyMatrix4(anchor)
            world.tree?.(4,wall,1.21+.739*r(),s>0?PI:0)
          }
        }
      }
    }
  }
}
