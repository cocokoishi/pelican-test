import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {makeRail} from '../../src/ride/rail.js'
import {motor} from '../../src/ride/motor.js'
import {director} from '../../src/ride/director.js'
import {crossings} from '../../src/ride/glide.js'
import {landing,mixFlights,stationReturn,featherBeat} from '../../src/ride/acoustics.js'

test('tyre impulses follow the moving wheelbase even on a single long frame',()=>{
  for(const {to} of crossings){
    for(const speed of [4.4,15.8,35,62]){
      for(const mild of [false,true]){
        const events=[]
        const emit=(...e)=>events.push(e)
        landing({s:to-1,speed,mild},to-2,emit)
        assert.equal(events.length,0)
        landing({s:to+1,speed,mild},to-1,emit)
        landing({s:to+2,speed,mild},to+1,emit)
        assert.deepEqual(events.map(e=>e[0]),['front','rear'])
        assert.ok(Math.abs((events[1][4]-events[0][4])*speed*(mild?.54:1)-1.55)<1e-8)
      }
    }
  }
})
test('one audible downstroke per beat and no feathers while folded',()=>{
  const events=[]
  const emit=(...args)=>events.push(args)
  for(let i=1;i<=480;i++){
    featherBeat({time:i/60,open:1,stroke:.87},(i-1)/60,emit)
  }
  assert.equal(events.length,5)
  for(let j=1;j<events.length;j++)assert.notEqual(events[j][0],events[j-1][0])
  for(let i=1;i<=480;i++)featherBeat({open:0,time:i/60,stroke:0},(i-1)/60,emit)
  assert.equal(events.length,5)
})
test('the propellers stay attached to the aircraft as the listener turns',()=>{
  const mix=mixFlights()
  const track=makeRail(),ride=motor(track),lens=director(track)
  for(let s=0;s<track.length;s+=1.64){
    ride.seek(s)
    const cam=lens.update(ride.state,ride.here,.062)
    const m=mix(ride.state,cam,ride.here)
    for(const plane of m){
      assert.ok(plane.pitch>.64&&plane.pitch<1.52)
      assert.ok(plane.gain>=0&&plane.gain<.46&&Math.abs(plane.pan)<.94)
      if(s<4230||s>5350)assert.equal(plane.gain,0)
    }
  }
  ride.seek(5021)
  lens.reset()
  const camera=lens.update(ride.state,ride.here,0)
  const m=mix(ride.state,camera,ride.here)
  assert.ok(m[0].pan<-.1&&m[1].pan>.1&&m[0].gain>.1&&m[1].gain>.1)
  const old=m.map(o=>o.pan)
  camera.rotateY(Math.PI)
  camera.updateMatrixWorld()
  const after=mix(ride.state,camera,ride.here)
  for(const i of [0,1])assert.ok(Math.abs(old[i]+after[i].pan)<.0001)
  assert.equal(stationReturn(5417),1)
  assert.equal(stationReturn(0),0)
  assert.equal(stationReturn(5516),0)
})
test('individual recordings have a separate stop and silent guard interval',()=>{
  const list=JSON.parse(readFileSync('assets/sound/cues.json'))
  assert.equal(Object.keys(list).length,20)
  let end=-1
  for(const [start,length] of Object.values(list)){
    assert.ok(start-end>.19&&length>.15)
    end=start+length
  }
  assert.ok(end<101)
})
test('water entries share their audible position with the two ends of each leap',async()=>{
  const {dolphinPasses}=await import('../../src/world/leaps.js')
  const {waterImpact}=await import('../../src/ride/acoustics.js')
  const rail=makeRail()
  let n=0
  const effects=new Set()
  for(const pass of dolphinPasses(rail)){
    const {center,direction,length,middle,duration}=pass
    for(const event of pass.contacts){
      const t=(event.s-middle)/duration
      const real=center.clone().addScaledVector(direction,t*length)
      assert.ok(real.distanceTo(event.origin)<.0001)
      waterImpact(event,null,rail.at(event.s),(name,gain,pitch,pan)=>{
        n++
        effects.add(name)
        assert.ok(gain>0&&gain<.5&&pitch>.66&&pitch<1.5&&Math.abs(pan)<.85)
      })
    }
  }
  assert.equal(n,16)
  assert.equal(effects.size,5)
})
