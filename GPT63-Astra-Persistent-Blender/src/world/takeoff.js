import {Matrix4} from 'three'
import {crossings} from '../ride/glide.js'
import {Y,colors as C,PI,v} from './workshop.js'

function endCap(b){
  b.box([-.082,-.097,0],.214,.189,.921,0x744123,1)
  b.box([-.039,-.134,0],.156,.049,.946,C.gold,10)
  b.box([-.083,-.184,0],.196,.027,.935,C.navy,1)
  b.box([-.092,-.025,0],.031,.051,.807,C.cream,1)
  for(const s of [-1,1]){
    b.rod([-.048,-.051,s*.414],[-.837,-.528,0],.041,C.brass,10,8)
    b.rod([-.346,-.095,s*.38],[-.017,-.369,s*.49],.038,C.coal,1,7)
    const joint=v(-.071,-.22,.487*s)
    b.drum(joint.x,joint.y,joint.z,.093,.398,C.navy,1,10)
    b.sphere([joint.x,-.052,joint.z],.076,C.paleGold,7,10)
    b.ring([joint.x,-.047,joint.z],Y,.085,.0117,C.brass,10,14)
    // Hollow brass fins frame the end of the track from below.
    for(let j=0;j<7;j++){
      const tip=v(-.021-.096*j,-.138-.097*j,(1.891-.139*j)*s)
      const root=v(-.186-.069*j,-.144-.05*j,.36*s)
      const back=tip.clone().add(v(-.54,.028,-.241*s))
      const tail=root.clone().add(v(-.687,.011,0))
      b.quad(root,tip,back,tail,j%2?C.bronze:C.brass,10)
      b.rod(root,tip,.021,C.gold,10,6)
      b.rod(tip,back,.013,C.paleGold,10,5)
      b.rod(back,tail,.021,C.navy,1,6)
      b.sphere(tip,.034,j%2?C.red:C.paleGold,7)
    }
    for(let j=1;j<7;j++){
      const x=-j*1.21
      b.box([x,-.069,s*.397],.389,.061,.049,C.brass,10)
      b.box([x,-.06,s*.429],.218,.034,.026,C.paleGold,7)
    }
  }
}
export function launchPoints(world,rail){
  for(const {from,to} of crossings)for(const s of [from,to]){
    const f=rail.at(s)
    const transform=new Matrix4().makeRotationFromQuaternion(f.q).setPosition(f.p)
    if(s===to)transform.multiply(new Matrix4().makeRotationY(PI))
    world.place('launch pedestal',endCap,transform,359)
  }
}
