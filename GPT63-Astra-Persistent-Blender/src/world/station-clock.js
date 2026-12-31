import {Matrix4} from 'three'
import {X,PI,TAU,v,sin,cos} from './workshop.js'

const gold=0xf7be4a,light=0xffdd8e,ink=0x112f38,cream=0xffebbd
const brass=0xc58c32,teal=0x297360
const romans=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']

// The type, tick marks, concentric rings, bosses and blued steel needles
// have separate profiles. The face points down the incoming track (-X).
export function clockCase(b,close){
  const ring=(x,r,h,color=gold,kind=10)=>b.ring([x,0,0],X,r,h,color,kind,close?82:42,close?7:5)
  const plate=(x,r,h,color,kind=10)=>b.rod([x-h*.5,0,0],[x+h*.5,0,0],r,color,kind,close?84:42,true,1)
  plate(.55,5.413,1.062,ink,31)
  plate(.194,5.156,.501,brass)
  plate(-.039,4.991,.241,teal,31)
  plate(-.144,4.731,.17,cream,33)
  ring(.84,5.218,.322)
  ring(.266,5.291,.242,light)
  ring(-.014,5.012,.167,ink,31)
  ring(-.153,4.811,.126)
  ring(-.169,4.619,.094,ink,1)
  ring(-.231,3.252,.061,brass)
  ring(-.231,3.187,.033,ink,1)
  ring(-.244,2.032,.091,brass)
  ring(-.258,.871,.096,brass)
  plate(-.276,.796,.136,teal,31)
  const location=(angle,r,x=-.256)=>v(x,r*cos(angle),r*sin(angle))
  for(let j=0;j<60;j++){
    const angle=TAU*j/60,major=j%5===0
    if(close||major){
      b.rod(location(angle,major?4.195:4.307),location(angle,4.554),major?.061:.031,ink,1,5,false)
      if(close)b.sphere(location(angle,5.029,-.169),major?.107:.063,light,10,6)
    }
    if(!major)continue
    b.rod(location(angle,1.956),location(angle,.861),.026,0x8b6c41,10,5,false)
    const letters=romans[j/5]
    const widths=Array.from(letters,c=>c==='I'?.197:.451)
    let cursor=-widths.reduce((a,n)=>a+n,0)*.5
    const radial=location(angle,1,0)
    const across=location(angle+PI*.5,1,0)
    for(let k=0;k<letters.length;k++){
      const center=location(angle,3.769,-.281).addScaledVector(across,cursor+widths[k]*.5)
      cursor+=widths[k]
      function point(x,h){
        return center.clone().addScaledVector(radial,h).addScaledVector(across,x)
      }
      const line=(x,y,k,h,r)=>b.rod(point(x,y),point(k,h),r,ink,1,5,false,1)
      if(letters[k]==='I'){
        line(0,-.351,0,.351,.061)
        if(close)for(const h of [-.351,.351])line(-.098,h,.098,h,.031)
      }else if(letters[k]==='V'){
        line(0,-.347,-.184,.35,.062)
        line(0,-.347,.184,.35,.036)
      }else{
        line(.176,-.341,-.176,.341,.062)
        line(-.176,-.341,.176,.341,.041)
      }
    }
    if(close){
      const a=angle+PI/12
      const p=location(a,2.912,-.253)
      b.sphere(p,.067,brass,10,6)
      b.ring(location(a,1.581,-.271),X,.244,.042,teal,31,13,5)
    }
  }
  for(let s=0;s<8;s++){
    const t=s*PI/4
    const outer=location(t,3.047,-.271)
    const a=location(t-.158,2.616,-.276)
    const c=location(t+.158,2.616,-.276)
    const base=location(t,.266,-.272)
    b.quad(outer,c,base,null,brass,10)
    b.quad(a,outer,base,null,light,10)
  }
  if(close){
    for(let j=0;j<40;j++){
      const t=j*TAU/40
      b.rod(location(t,4.56,1.129),location(t,4.921,1.129),.111,gold,10,6)
    }
    ring(1.09,4.447,.154)
    ring(1.09,2.714,.114)
    ring(1.09,1.414,.113)
    for(let j=0;j<10;j++){
      const t=j*PI/5
      b.rod(location(t,.61,1.15),location(t,4.36,1.15),.105,teal,31,7)
    }
  }
  plate(-.673,.326,.441,ink,1)
  b.ellipsoid([-.935,0,0],.201,.266,.266,gold,10,18,9)
}
function hand(b,i){
  const length=[2.789,4.183,4.414][i]
  const width=[.161,.105,.04][i]
  const color=i===2?0xae2416:ink
  const p=(x,y,z)=>v(x,y*length,z*width)
  b.rod(p(0,-.272,0),p(0,.953,0),[width*1.14,width*.436],color,1,9)
  if(i===2){
    b.ring(p(0,-.19,0),X,.226,.047,color,1,18,6)
  }else{
    b.ring(p(0,.679,0),X,width*1.95,width*.657,color,1,22,7)
    b.quad(p(0,.799,-1.331),p(0,1,0),p(0,.799,1.331),p(0,.728,0),color,1)
    b.rod(p(-width*.867,.047,0),p(-width*.551,.514,0),width*.184,light,10,5,false)
  }
}
export function stationClock(world,matrix){
  const m=new Matrix4()
  for(const close of [false,true]){
    world.place('arrival clock '+close,b=>clockCase(b,close),matrix,
      close?169:867,close?0:169)
  }
  for(let i=0;i<3;i++){
    const t=matrix.clone().multiply(new Matrix4().makeTranslation(-.464-.162*i,0,0))
    world.place('needle '+i,b=>hand(b,i),t,571,0,(q,seconds)=>{
      const time=5*3600+54*60+30+seconds
      const angle=time*TAU/[43200,3600,60][i]
      return q.multiply(m.makeRotationX(angle))
    })
  }
}
