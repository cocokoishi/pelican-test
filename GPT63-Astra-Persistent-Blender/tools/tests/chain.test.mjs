import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector2} from 'three'
import {makeRail} from '../../src/ride/rail.js'
import {motor} from '../../src/ride/motor.js'
import {driveTexture,gear,chainring,sprocket,links,pitch,perimeter,toothCount,crankRest,wheelPath} from '../../src/actor/transmission.js'

test('both sprockets share the pitch and two crank turns cycle the chain exactly',()=>{
  assert.ok(Math.abs(chainring/sprocket-gear)<1.e-13)
  assert.ok(Math.abs(pitch*links-perimeter)<1.e-12)
  assert.equal(toothCount*2,links)
  const table=driveTexture()
  const reference=table.value.image.data.slice()
  table.advance(crankRest+4*Math.PI)
  assert.ok(table.value.image.data.every((v,i)=>Math.abs(v-reference[i])<1.e-9))
})

test('each end of every plate meets its neighbour through both tangent runs and the two arcs',()=>{
  const drive=driveTexture(),data=drive.value.image.data
  const pos=(i,p)=>{
    const [a,b,x,y]=data.subarray(4*i,4*i+4)
    return new Vector2(a*p.x-b*p.y+x,b*p.x+a*p.y+y)
  }
  for(let j=0;j<144;j++){
    const angle=crankRest-j*.179269
    drive.advance(angle)
    for(let i=0;i<links;i++){
      const a=wheelPath(i*pitch),b=wheelPath((i+1)*pitch)
      const v=pos(i,b)
      assert.ok(v.distanceTo(pos((i+1)%links,b))<4.e-7)
      const expected=wheelPath(i*pitch+chainring*(angle-crankRest))
      assert.ok(pos(i,a).distanceTo(expected)<3.e-7)
      assert.ok(Math.abs(pos(i,a).distanceTo(v)-pitch)<.00015)
    }
  }
})

test('on level ground the cadence drives the rolling wheel and on a dive the wheel overruns',()=>{
  const ride=motor(makeRail())
  const state=ride.state
  for(let j=0;j<179;j++){
    const angle=state.angle,s=state.distance
    ride.step(1/60)
    assert.ok(Math.abs((angle-state.angle)*gear*.46-(state.distance-s))<1.e-8)
  }
  ride.seek(261)
  const start=state.angle,here=state.distance
  for(let j=0;j<119;j++)ride.step(1/60)
  assert.ok((start-state.angle)*gear*.46<.35*(state.distance-here))
})
