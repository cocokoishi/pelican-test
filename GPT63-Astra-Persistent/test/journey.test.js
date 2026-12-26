import test from 'node:test'
import assert from 'node:assert/strict'
import {journey,stops} from '../src/journey.js'
import {routes,LEG,SPEED,total} from '../src/routes.js'
let memory
globalThis.localStorage={getItem:()=>memory,setItem:(k,s)=>memory=s}
test('Full journey with 192 one-time delivery encounters, reload and credits',()=>{
 memory=null
 let trip=journey()
 assert.equal(total/SPEED,192*60)
 for(const route of routes){
  assert.equal(trip.state().route,route)
  for(const stop of stops){
   trip.advance((stop-trip.state().local)/SPEED)
   assert.ok(trip.ring())
   assert.equal(trip.ring(),false)
  }
  assert.equal(trip.score(route.i),8)
  trip.advance((LEG-trip.state().local)/SPEED)
  trip.save()
  trip=journey()
 }
 assert.equal(trip.count,192)
 assert.ok(trip.state().finished)
 assert.equal(trip.advance(1).d,total)
})
test('Preview loops without overwriting the journey',()=>{
 memory=null
 const trip=journey();trip.advance(42);const d=trip.progress
 for(const r of routes){
  trip.visit(r.i)
  trip.advance(LEG/SPEED*4+stops[0]/SPEED)
  assert.equal(trip.state().route,r)
  assert.ok(trip.state().event)
  assert.equal(trip.ring(),false)
  trip.save()
  assert.equal(journey().progress,d)
 }
 trip.visit(null);assert.equal(trip.state().d,d)
})
test('Corrupt saves never block a new ride',()=>{
 for(const value of ['invalid','null','{"distance":-10}','{"distance":"abc"}']){
  memory=value;assert.equal(journey().progress,0)
 }
})
