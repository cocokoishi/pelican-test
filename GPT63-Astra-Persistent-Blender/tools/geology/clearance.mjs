// Ground clearance constraints for the downhill and mountain portions.
// The open sea beneath the low bridge is handled by the same calculation.
import {writeFileSync} from 'node:fs'
import {makeRail} from '../../src/ride/rail.js'
const rail=makeRail()
const points=[]
for(let s=0;s<rail.length;s+=.752){
  const {x,y,z}=rail.at(s).p
  points.push(x,y,z)
}
writeFileSync('.work/fjord/corridor.f32',Buffer.from(new Float32Array(points).buffer))
