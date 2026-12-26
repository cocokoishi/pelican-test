import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {T,group,mesh,egg,rod,box,tube} from './shape.js'
const leather=0x9c4122,trim=0x562921,honey=0xe88736,brass=0xffbc44
function rounded(p,c,x,y,z,w,h,d,r){
 return mesh(p,new RoundedBoxGeometry(w,h,d,3,r),c,x,y,z)
}
export function postbag(parent){
 const rack=group(parent)
 for(const s of [-1,1]){
  tube(rack,0x203848,[[-1.37,.81,.146*s],[-1.673,1.584,.169*s],[-1.656,1.652,.167*s],[-.757,1.652,.149*s],[-.61,1.754,.084*s]],.023)
  rod(rack,0x203848,[-1.37,.81,.146*s],[-1.13,1.655,.15*s],.021)
 }
 rounded(rack,0x234253,-1.414,1.664,0,.873,.064,.479,.031)
 egg(rack,0xec3023,-1.869,1.636,0,.055,.061,.08)
 const bag=group(rack,-1.403,1.695,0)
 rounded(bag,trim,0,.19,0,.747,.387,.497,.075)
 rounded(bag,leather,0,.207,0,.735,.357,.512,.061)
 rounded(bag,honey,0,.327,0,.761,.183,.544,.056)
 for(const s of [-1,1]){
  rounded(bag,trim,s*.242,.219,0,.081,.412,.558,.021)
  for(const d of [-1,1]){
   box(bag,brass,s*.242,.193,d*.282,.088,.072,.019)
   egg(bag,brass,s*.242,.085,d*.279,.014,.014,.009)
   const z=d*.278
   box(bag,0xfff2ce,0,.31,z,.226,.138,.014)
   rod(bag,0xaf4128,[-.11,.376,z+d*.009],[0,.293,z+d*.009],.009)
   rod(bag,0xaf4128,[.11,.376,z+d*.009],[0,.293,z+d*.009],.009)
  }
 }
 tube(bag,trim,[[-.126,.409,0],[-.097,.469,0],[.097,.469,0],[.126,.409,0]],.021)
 return t=>{bag.rotation.z=.012*Math.sin(t*12);bag.position.y=1.695+.009*(1+Math.sin(t*12))}
}
