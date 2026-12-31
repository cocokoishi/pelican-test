import {Vector3} from 'three'
import {clamp,ease} from './rail.js'
import {passages,castaway,passage} from '../world/migration.js'
import {routes} from '../world/airmail.js'
import {dolphinPasses} from '../world/leaps.js'
import {leapFrame,rise} from '../actor/breach.js'

// The eyes acquire a target slightly ahead of the slower neck joint. All
// events use route distance, making a scrub reproducible in both directions.
// In, acquire, release, out, subject, individual, response.
export const glances=[
  [758,766,779,793,'fin',0,.77],
  [793,800,811,827,'fin',2,.891],
  [827,834,848,866,'fin',4,.663],
  [1183,1197,1205,1212,'fin',5,.907],
  [1212,1218,1225,1236,'fin',7,.927],
  [1524,1569,1637,1688,'loop',0,.687],
  [2478,2511,2542,2573,'flock',0,.776],
  [2582,2612,2649,2676,'flock',1,.896],
  [2676,2692,2704,2725,'flock',0,.712],
  [2830,2864,2914,2955,'flock',2,.962],
  [3052,3089,3130,3174,'flock',3,.871],
  [3174,3209,3250,3284,'flock',4,.809],
  [3288,3321,3350,3379,'flock',3,.947],
  [4515,4556,4585,4617,'pilot',1,.823],
  [4617,4642,4673,4707,'pilot',0,.811],
  [4901,4931,4961,4990,'pilot',0,.737],
  [4991,5012,5031,5050,'pilot',1,.773],
  [5050,5060,5077,5091,'pilot',0,.692],
  [5302,5331,5351,5374,'ridge',0,.763]
]
const calls=[
  [156,183,228,276,.733],[1185,1199,1217,1233,.72],[1727,1763,1800,1843,.626],
  [2511,2535,2556,2578,.646],[2600,2611,2632,2667,.847],[2875,2892,2906,2922,.65],
  [3739,3792,3819,3860,.571],[4968,4989,5019,5063,.778],[5376,5392,5419,5447,.63]
]
function ramp(s,start,acquire,release,out){
  return ease(start,acquire,s)*(1.-ease(release,out,s))
}
export function attention(rail){
  const pod=dolphinPasses(rail)
  const fin=leapFrame(),bird=castaway()
  const vector=new Vector3(),goal=new Vector3()
  const ridge=rail.at(5376).p.add(new Vector3(0,16.1,0))
  function track(kind,individual,s){
    if(kind==='pilot'||kind==='flock'){
      const route=(kind==='pilot'?routes:passages)[individual]
      passage(route,s,bird)
      goal.copy(bird.p).addScaledVector(bird.x,route.size*(kind==='flock'?1.27:.446))
    }else if(kind==='fin'){
      const route=pod[individual]
      rise(route,clamp(s,route.middle-route.duration*.5,route.middle+route.duration*.5),fin)
      goal.copy(fin.p).addScaledVector(route.direction,.78*route.size)
    }else if(kind==='loop')goal.set(62,186,-982)
    else goal.copy(ridge)
  }
  function aim(a,f){
    a.tracking=a.look=a.chin=a.eyeYaw=a.eyeLift=a.gape=0
    const {s}=a
    for(const [first,on,off,last,strength] of calls){
      if(s<=first||s>=last)continue
      a.gape=ramp(s,first,on,off,last)*strength
      break
    }
    const lead=clamp(a.speed*.115,1.45,3.62)
    for(const [first,on,off,last,kind,index,gain] of glances){
      if(s<=first-lead||s>=last)continue
      for(let j=0;j<2;j++){
        const at=s+lead*j
        if(at<=first||at>=last)continue
        track(kind,index,at)
        vector.subVectors(goal,f.p).addScaledVector(f.y,-2.55).addScaledVector(f.x,-.29).normalize()
        const x=vector.dot(f.x),y=vector.dot(f.y),z=vector.dot(f.z)
        const weight=ramp(at,first,on,off,last)*gain*ease(-.964,-.163,x)
        const pitch=Math.asin(clamp(y,-1,1))
        const yaw=Math.atan2(z,Math.max(.242,x))
        if(j===0){
          a.tracking=weight
          a.look=clamp(yaw*.431,-.449,.449)
          a.chin=clamp(pitch*.593,-.136,.214)
        }else{
          a.eyeYaw=weight*clamp(yaw*.192,-.164,.164)
          a.eyeLift=weight*clamp(pitch*.29,-.101,.115)
        }
      }
    }
    return f
  }
  return aim
}
