import {distantWaves} from './glitter.js'
import {aimSky} from './domes.js'
import {Vector3} from 'three'
import {smooth,clamp,wrap} from '../ride/rail.js'

function rgb(v){return new Vector3((v>>16)/255,((v>>8)&255)/255,(v&255)/255)}
// Light for a single overcast coast, moving from a clear interval through
// low sun and a cold bank of fog. All distances are metres along the road.
// The first and last entries are identical so the circuit has no light cut.
const names=['sun','high','low','horizon','sunColor','cloudShade','cloudLight',
  'deep','lagoon','haze','keyTint','fillTint','bounceTint','skyWeights','rangeFog','lamp','eyeCloud','solarDisc']
const ink=[
  // high sky, low sky, horizon, sun, mist shadow, mist light, deep, near shore,
  // aerial perspective, key, skylight, ground return
  [0x879ba8,0xabc1cc,0xd8dedc,0xffedde,0x919ea9,0xfff7e8,0x1c353d,0x507071,0xacc0c6,0xb9a78e,0xbccad2,0x69655d],
  [0x788e9b,0x9cbbcd,0xd6dedf,0xfff1da,0x8d9da4,0xfff7ea,0x162e36,0x467276,0x9ab0bc,0xc2b8ac,0xc3cdd1,0x726959],
  [0x788ea4,0xb2bfce,0xe2d6c8,0xffe4bb,0x918e8d,0xfce3c6,0x243a45,0x506869,0xb7bdba,0xe3c598,0xb5becb,0x766058],
  [0x657e98,0xb0b7c1,0xe7c4a5,0xffcb86,0x7c8190,0xf0c596,0x23303f,0x506977,0xbbaca7,0xfabc83,0x9dabbc,0x705f5b],
  [0x687781,0x91a2ad,0xb6c4ca,0xffe8d3,0x697684,0xc5d3dc,0x1f313c,0x405a66,0xa3b3be,0x79726b,0xacbbc7,0x525559],
  [0x6f8496,0xadb7c8,0xe8cdb3,0xffd499,0x818595,0xffdeb6,0x243c46,0x5e7375,0xc6beba,0xe8b58b,0xb2c2ce,0x726256]
].map(a=>a.map(rgb))
const keys=[
  // s, palette, azimuth vector, weights for the three light probes,
  // visibility range, lamp, local haze, direct sun visibility and warmth
  [0,0,[-.086,.66,-.755],[.955,0,.045],1173,.01,.0,0,.0],
  [167,0,[-.086,.66,-.755],[.955,0,.045],1173,.01,.0,0,.0],
  [489,1,[.223,.553,-.771],[.771,0,.229],1332,.02,.054,.08,.17],
  [849,1,[.382,.492,-.623],[.761,.02,.219],1241,.02,.01,.05,.12],
  [1267,1,[.648,.502,-.163],[.881,.011,.108],1388,.02,.008,.07,.12],
  [1591,2,[.608,.221,.546],[.381,.468,.151],1410,.04,.029,.28,.327],
  [2074,2,[.288,.224,.756],[.276,.561,.163],1410,.04,.006,.513,.469],
  [2491,3,[-.51,.116,.742],[.068,.853,.079],1690,.123,.007,.911,.827],
  [3098,3,[-.741,.108,.493],[.069,.893,.038],1374,.178,.09,.885,.771],
  [3408,4,[-.905,.169,.076],[.522,.227,.251],738,.499,.32,.157,.248],
  [3838,4,[-.735,.396,-.442],[.657,.026,.317],615,.824,.41,0,.047],
  [4219,4,[-.451,.307,-.761],[.671,.146,.183],726,.576,.271,.052,.096],
  [4588,5,[-.105,.126,-.943],[.377,.494,.129],989,.194,.14,.338,.437],
  [4859,5,[.049,.119,-.986],[.173,.727,.1],1439,.076,.052,.877,.77],
  [5034,5,[.117,.187,-.967],[.168,.731,.101],1477,.043,.026,.883,.803],
  [5368,2,[.43,.273,-.796],[.501,.39,.109],1284,.035,.019,.413,.54],
  [5678,0,[-.086,.66,-.755],[.955,0,.045],1173,.01,.0,0,.0]
].map(([s,index,d,w,dist,lamp,fog,visibility,warm])=>[s,new Vector3(...d).normalize(),...ink[index],
  new Vector3(...w),dist,lamp,fog,new Vector3(.00468,visibility,warm)])
export function climateClock(rail,light,texture){
  const u={...light,stars:{value:0},windSea:{value:distantWaves()},seconds:{value:0},weather:{value:texture}}
  names.forEach((key,i)=>{if(!u[key])u[key]={value:keys[0][1+i].isVector3?new Vector3():0}})
  function update(s,t){
    s=wrap(s,rail.length)
    let index=1
    while(index<keys.length-1&&s>keys[index][0])index++
    const a=keys[index-1],b=keys[index],f=smooth(clamp((s-a[0])/(b[0]-a[0])))
    for(let j=0;j<names.length;j++){
      const A=a[j+1],B=b[j+1],uniform=u[names[j]]
      if(A.isVector3)uniform.value.lerpVectors(A,B,f)
      else uniform.value=A+(B-A)*f
    }
    u.sun.value.normalize()
    u.seconds.value=t
    aimSky(light)
  }
  return {u,update}
}
