import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Matrix4,Vector3} from 'three'
import {crossings,gap} from '../../src/ride/glide.js'
import {director} from '../../src/ride/director.js'
import {makeRail} from '../../src/ride/rail.js'
import {motor} from '../../src/ride/motor.js'
import {makeRig} from '../../src/actor/rig.js'
import {flightFeathers} from '../../src/actor/remiges.js'
const data=readFileSync('assets/aviator.wing')
const model=JSON.parse(data.subarray(0,data.indexOf(10)))
const bones=Object.fromEntries(model.joints.map(j=>[j,new Matrix4()]))
const rail=makeRail(),ride=motor(rail)
const fan=flightFeathers({})
const rig=makeRig(bones,null,fan)

test('the flight path peels off and returns to the rail without a height or tangent step',()=>{
  for(const {from,to,height} of crossings){
    for(const s of [from,to]){
      ride.seek(s)
      const ground=rail.at(s)
      assert.ok(ground.p.distanceTo(ride.here.p)<1.e-8)
      assert.ok(ground.x.distanceTo(ride.here.x)<1.e-8)
      ride.seek(s-.01)
      const before=ride.here.q.clone()
      ride.seek(s+.01)
      assert.ok(before.angleTo(ride.here.q)<.002)
    }
    const middle=(from+to)/2
    ride.seek(middle)
    assert.equal(ride.state.open,1)
    assert.ok(gap(middle))
    assert.ok(Math.abs(ride.here.p.y-rail.at(middle).p.y-height)<1.e-8)
  }
})

test('the wrist reaches each brake hood at rest and spreads both wings smoothly',()=>{
  const p=new Vector3(),q=new Vector3()
  const last=[new Vector3(),new Vector3()]
  for(let j=0;j<=360;j++){
    const open=Math.sin(j*Math.PI/360)**2
    const time=j/60
    rig.animate({time,open,stroke:.816,angle:time*4,turn:Math.sin(time)})
    for(const [i,wing] of rig.wings.entries()){
      const s=wing.s
      if(j===0||j===360){
        p.set(.688,1.24,.303*s)
        q.copy(p).applyMatrix4(bones.steer)
        assert.ok(wing.tip.distanceTo(q)<1.e-6)
      }
      if(j>0)assert.ok(wing.tip.distanceTo(last[i])<.091,'fold at '+j)
      if(j===180)assert.ok(wing.tip.z*s>1.38)
      last[i].copy(wing.tip)
    }
    assert.ok(fan.mesh.instanceMatrix.array.every(Number.isFinite))
  }
})

test('wing tips stay on screen at the authored launch and landing angles',()=>{
  const d=director(),matrix=new Matrix4(),q=new Vector3()
  for(const aspect of [16/9,390/844,1]){
    d.cam.aspect=aspect
    for(const {from,to} of crossings)for(let s=from-23;s<=to+25;s+=1.5){
      ride.seek(s)
      const f=ride.here
      rig.animate(ride.state)
      d.reset()
      const cam=d.update(ride.state,f,0)
      if(!fan.mesh.visible)continue
      for(let i=0;i<fan.count;i+=3){
        fan.mesh.getMatrixAt(i,matrix)
        q.set(1,0,0).applyMatrix4(matrix).applyQuaternion(f.q).add(f.p).project(cam)
        assert.ok(Math.abs(q.x)<.989&&Math.abs(q.y)<.97&&q.z<1,'tip by '+s+' '+q.toArray().join('/'))
      }
    }
  }
})

test('neither level of the viaduct draws through a takeoff cut',async()=>{
  const {viaduct}=await import('../../src/world/viaduct.js')
  const {mesh}=viaduct(rail,{})
  let strips=0
  for(const part of mesh.children){
    const {attributes:attr,index}=part.geometry
    const a=attr.uv,m=attr.section
    for(let j=0;j<index.count;j+=3){
      const i=index.array[j]
      if(m.getX(i)!==0&&m.getX(i)!==6)continue
      const x=(a.getX(i)+a.getX(index.array[j+1])+a.getX(index.array[j+2]))/3
      assert.ok(!gap(x),'rail crossed gap at '+x)
      strips++
    }
  }
  assert.ok(strips>15000)
})

test('the running lights and approach consoles keep the landing corridor open',async()=>{
  const {launchPoints}=await import('../../src/world/takeoff.js')
  const {Craft}=await import('../../src/world/workshop.js')
  const stations=[]
  const world={place(name,make,anchor){
    if(name!=='approach console')return
    const b=new Craft()
    make(b)
    stations.push({shape:b.geo(),anchor})
  }}
  launchPoints(world,rail,{seconds:{value:0},stars:{value:0}})
  const d=director(),p=new Vector3(),matrix=new Matrix4()
  for(const [i,{shape,anchor}] of stations.entries()){
    const {to}=crossings[i]
    const inverse=anchor.clone().invert()
    const coords=shape.attributes.position
    for(let j=0;j<coords.count;j++){
      p.fromBufferAttribute(coords,j)
      assert.ok(p.y<.15||Math.abs(p.z)>3.5,'signal enters flight corridor')
    }
    for(let s=to-12;s<to+15;s+=.25){
      ride.seek(s)
      rig.animate(ride.state)
      const f=ride.here
      for(let j=0;j<fan.count;j+=7){
        fan.mesh.getMatrixAt(j,matrix)
        p.set(1,0,0).applyMatrix4(matrix).applyQuaternion(f.q).add(f.p).applyMatrix4(inverse)
        if(Math.abs(p.x)<2.5)assert.ok(Math.abs(p.z)<3.5&&p.y>.21)
      }
      for(const aspect of [1,16/9,390/844]){
        d.cam.aspect=aspect
        for(let mode=0;mode<3;mode++){
          d.input.mode=mode
          d.reset()
          const cam=d.update(ride.state,f,0)
          p.copy(cam.position).applyMatrix4(inverse)
          const gap=Math.hypot(p.x+.281,Math.abs(p.z)-4.777,p.y-.48)
          assert.ok(gap>1.01,'lens passes the beacon at '+s+' gap '+gap)
        }
      }
    }
  }
})

test('the upper and lower coverts remain attached to the changing wing section',()=>{
  const frame=new Matrix4(),root=new Vector3(),surface=new Vector3()
  for(let j=0;j<=15;j++){
    const open=.101+.899*j/15
    rig.animate({open,time:2.387+j*.362,stroke:.939,wind:1,turn:Math.cos(j)})
    const {geometry}=fan.back.mesh
    assert.ok(geometry.attributes.position.array.every(Number.isFinite))
    assert.ok(geometry.attributes.normal.array.every(Number.isFinite))
    assert.ok(fan.mesh.geometry.attributes.arch.array.every(Number.isFinite))
    for(let i=0;i<fan.count;i++){
      const f=fan.feathers[i]
      fan.mesh.getMatrixAt(i,frame)
      root.setFromMatrixPosition(frame)
      const wing=fan.back.sections[f.s]
      if(f.layer){
        wing.surface(surface,f.u,f.start,f.sign)
        assert.ok(root.distanceTo(surface)<.015)
      }else{
        wing.surface(surface,f.u,.361,0)
        assert.ok(root.distanceTo(surface)<1e-6)
      }
    }
  }
})

test('the dolly eases through the first lift and the last fold',()=>{
  const d=director(rail),offset=new Vector3(),last=new Vector3()
  const inverse=ride.here.q.clone()
  for(const aspect of [21/9,16/9,1,390/844]){
    d.cam.aspect=aspect
    for(const {from,to} of crossings)for(const start of [from-28,to+20]){
      for(let mode=0;mode<3;mode++){
        d.input.mode=mode
        for(let step=0;step<=180;step++){
          ride.seek(start+step*.05)
          d.reset()
          const f=ride.here
          const cam=d.update(ride.state,f,0)
          offset.subVectors(cam.position,f.p).applyQuaternion(inverse.copy(f.q).invert())
          if(step)assert.ok(offset.distanceTo(last)<.052,'jump at '+ride.state.s)
          last.copy(offset)
        }
      }
    }
  }
})
