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

test('swell reproduces the requested energy in each band',async()=>{
  const {size,bands,seedSpectrum}=await import('../../src/world/swell.js')
  const grid=seedSpectrum()
  for(let band=0;band<3;band++){
    let energy=0
    for(let n=0;n<size*size;n++){
      const i=(n+band*size*size)*4
      energy+=.5*(grid[i]*grid[i]+grid[i+1]*grid[i+1])
    }
    assert.ok(Math.abs(Math.sqrt(energy)-bands[band][2])<1.e-7)
  }
})
test('floating hulls heave with the dominant waves and average out short chop',async()=>{
  const {floatingBody}=await import('../../src/world/swell.js')
  const sloop=floatingBody(.53,10,3)
  const buoy=floatingBody(.53,.33,.33)
  let energy=0,cross=0,slow=0,fast=0
  for(let t=0;t<190;t+=.141){
    const a=sloop(345,-386,t),b=buoy(345,-386,t)
    cross+=a.height*b.height
    energy+=a.height*a.height
    slow+=a.dX*a.dX+a.dZ*a.dZ
    fast+=b.dX*b.dX+b.dZ*b.dZ
  }
  assert.ok(energy>15&&cross>energy*.75)
  assert.ok(fast>1.35*slow)
})
test('the foam follows the actual plane section of a rock',async()=>{
  const {tideChart}=await import('../../src/world/tide.js')
  const {BoxGeometry,Matrix4}=await import('three')
  const anchor=new Matrix4().makeTranslation(104,1,-678)
  const chart=tideChart([],[{g:new BoxGeometry(32,9,64),anchor}],512)
  const at=(x,y)=>chart.image.data[(x+512*y)*2]/10
  assert.ok(at(136,128)<.65)
  assert.ok(at(128,112)<.65)
  assert.ok(at(128,128)>14)
  assert.ok(at(139,128)>=5)
})
