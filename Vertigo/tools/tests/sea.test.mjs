import test from 'node:test'
import assert from 'node:assert/strict'
import {coast,fleet} from '../../src/world/coast.js'
import {makeRail,frame} from '../../src/ride/rail.js'

const rail=makeRail()
const shoals=coast({place(){}},rail)
test('all hulls clear the exposed shore, both arches and the low rail',()=>{
  const f=frame()
  for(const [x,z,r] of fleet){
    for(const [j,k,h] of shoals){
      assert.ok(Math.hypot(x-j,z-k)>1.34*h+10.6*r,'rock beside '+[x,z])
    }
    for(let m=0;m<rail.length;m++){
      const {p}=rail.at(m,f)
      if(p.y<22)assert.ok(Math.hypot(x-p.x,z-p.z)>4.8+10.6*r,'boat beside '+m)
    }
  }
})
