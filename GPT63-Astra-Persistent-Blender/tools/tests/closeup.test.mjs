import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {readFileSync} from 'node:fs'
import {makeRig} from '../../src/actor/rig.js'
import {makeRail} from '../../src/ride/rail.js'
import {motor} from '../../src/ride/motor.js'
import {director} from '../../src/ride/director.js'
import {detailCamera,portraits} from '../../src/ride/closeup.js'

const data=readFileSync('assets/aviator.wing')
const {joints}=JSON.parse(data.subarray(0,data.indexOf(10)))
const bones=Object.fromEntries(joints.map(k=>[k,new Matrix4()]))
const rig=makeRig(bones)
const rail=makeRail(),ride=motor(rail),d=director(rail)

test('photo targets track the correct joints during pedalling, inversion and flight',()=>{
  const p=new Vector3(),delta=new Vector3()
  for(const aspect of [16/9,21/9,1,390/844])for(const s of [0,159,826,1858,2608,3633,3827,5016,5396]){
    ride.seek(s)
    const a=ride.state,f=ride.here
    a.paused=true
    d.reset()
    d.cam.aspect=aspect
    rig.animate(a)
    const cam=d.update(a,f,0)
    const base=cam.matrixWorld.clone()
    assert.equal(detailCamera(cam,bones,f,{subject:0}),false)
    assert.ok(base.equals(cam.matrixWorld))
    for(let subject=1;subject<portraits.length;subject++){
      const item=portraits[subject]
      const settings=[{}, {elevation:-2,yaw:1.7,zoom:.264},{elevation:1.3,yaw:-2.4,zoom:2.33}]
      for(const pose of settings){
        assert.ok(detailCamera(cam,bones,f,{subject,...pose}))
        p.fromArray(item.point).applyMatrix4(bones[item.joint]).applyQuaternion(f.q).add(f.p)
        const radius=cam.position.distanceTo(p)
        assert.ok(radius>item.minimum-1e-9)
        delta.copy(p).project(cam)
        assert.ok(Math.abs(delta.x)+Math.abs(delta.y)<1e-8)
        assert.ok(delta.z>-1&&delta.z<1)
        assert.ok(cam.matrixWorldInverse.elements.every(Number.isFinite))
      }
    }
  }
})

test('the extra lens view restores the scene and only runs for a large, visible pair of goggles',async()=>{
  const {reflector,lensUniforms}=await import('../../src/render/reflector.js')
  const {Mesh}=await import('three')
  ride.seek(0)
  d.reset()
  d.cam.aspect=16/9
  const f=ride.here,cam=d.update(ride.state,f,0)
  rig.animate(ride.state)
  const pip={light:lensUniforms(),mesh:new Mesh(),bone:bones}
  pip.mesh.position.copy(f.p)
  pip.mesh.quaternion.copy(f.q)
  const planar={value:.81}
  const sea={mesh:{material:{uniforms:{reflected:planar}}}}
  const world={update(){}}
  const start={}
  let calls=0,target=start
  let fail=false
  const renderer={
    getRenderTarget:()=>target,
    setRenderTarget:t=>{target=t},
    render(scene,camera){
      assert.ok(!pip.mesh.visible)
      assert.equal(planar.value,0)
      assert.notEqual(target,start)
      assert.ok(camera.matrixWorldInverse.elements.every(Number.isFinite))
      if(fail)throw Error('lens test')
      calls++
    }
  }
  const glass=reflector(renderer,pip,{},world,world,sea)
  glass.update(cam,ride.state,true,540)
  assert.equal(calls,0)
  detailCamera(cam,bones,f,{subject:2})
  glass.update(cam,ride.state,false,900)
  assert.equal(calls,0)
  glass.update(cam,ride.state,true,900)
  assert.equal(calls,1)
  assert.ok(pip.light.lensAmount.value>.7)
  assert.equal(target,start)
  assert.equal(planar.value,.81)
  assert.ok(pip.mesh.visible)
  fail=true
  assert.throws(()=>glass.update(cam,ride.state,true,900),/lens test/)
  assert.equal(target,start)
  assert.ok(pip.mesh.visible)
  assert.equal(planar.value,.81)
})
