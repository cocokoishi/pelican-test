import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Matrix4,Vector3} from 'three'
import {makeRig} from '../../src/actor/rig.js'
import {motor} from '../../src/ride/motor.js'
import {makeRail} from '../../src/ride/rail.js'
import pattern from '../../src/actor/silk.json' with {type:'json'}
const data=readFileSync('assets/aviator.wing')
const {joints}=JSON.parse(data.subarray(0,data.indexOf(10)))
const bones=Object.fromEntries(joints.map(key=>[key,new Matrix4()]))
const rig=makeRig(bones)
const {strips}=rig.silk

test('the cubic cloth palette ends in two contiguous rest curves with pinned knots',()=>{
  const n=pattern.links+1
  const p=new Vector3(),q=new Vector3()
  assert.equal(pattern.tails.length,2)
  for(const [j,{points,root}] of strips.entries()){
    assert.equal(points.length,n)
    for(let i=0;i<n;i++)assert.equal(joints.at((j-2)*n+i),'silk'+j+'_'+String(i).padStart(2,'0'))
    for(let f=0;f<96;f++){
      rig.animate({time:f*.143,angle:f,wind:1,open:.57,stroke:1,turn:Math.sin(f*.38),effort:.887})
      p.copy(root).applyMatrix4(bones.chest)
      q.copy(root).applyMatrix4(points[0].bone)
      assert.ok(p.distanceTo(q)<1e-12)
    }
  }
})

test('the silk retains its cut length and both tails separate in turns and inversions',()=>{
  const ride=motor(makeRail()),a=ride.state,p=new Vector3(),q=new Vector3()
  for(const boost of [false,true]){
    ride.seek(0)
    a.boost=boost
    do{
      ride.step(.084)
      rig.animate(a)
      for(const [j,{points,step}] of strips.entries()){
        let distance=0
        for(const [i,{rest,bone}] of points.entries()){
          p.copy(rest).applyMatrix4(bone)
          if(i){
            const d=p.distanceTo(q)
            assert.ok(Math.abs(step-d)<1e-10)
            distance+=d
          }
          q.copy(p)
        }
        assert.ok(Math.abs(distance-pattern.tails[j].length)<1e-9)
      }
      const [first,second]=strips
      for(let i=2;i<=13;i++){
        const A=first.points[i].center
        for(let k=Math.max(2,i-1);k<=Math.min(13,i+4);k++){
          const B=second.points[k].center
          const radius=.089*(1-.731*Math.exp(-6.72*i/13))+.072*(1-.731*Math.exp(-6.72*k/13))
          assert.ok(A.distanceToSquared(B)>radius*radius)
        }
      }
    }while(a.distance<5738.71)
  }
})

test('changing the playhead does not leave a previous twist in the tails',()=>{
  const sample={time:131.109,angle:1.5,turn:.8,wind:.93,effort:1,pitch:.522,bank:.669}
  function trace(){
    rig.animate(sample)
    return strips.flatMap(({points})=>points.map(({bone})=>bone.toArray()))
  }
  const A=trace()
  rig.animate({time:237.822,turn:-1,pitch:1.394,bank:3.14})
  assert.deepEqual(trace(),A)
})
