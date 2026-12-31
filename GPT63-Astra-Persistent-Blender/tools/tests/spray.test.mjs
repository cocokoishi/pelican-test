import test from 'node:test'
import assert from 'node:assert/strict'
import {Mesh,Vector3,Matrix4} from 'three'
import {makeRail} from '../../src/ride/rail.js'
import {motor} from '../../src/ride/motor.js'
import {director} from '../../src/ride/director.js'
import {beads,plumes,wetting} from '../../src/render/beads.js'
import {glintStrength,traces} from '../../src/air/glints.js'
import {reflector,lensUniforms} from '../../src/render/reflector.js'
import {detailCamera} from '../../src/ride/closeup.js'

const rail=makeRail()
test('impact is distance-based and the glass clears for every still or quiet mode',()=>{
  const ride=motor(rail),d=director(rail)
  const a=ride.state,f=ride.here
  d.input.mode=3
  for(const [start,span,side,strength] of plumes){
    ride.seek(start+.48*span)
    const cam=d.update(a,f,0)
    const wet=wetting({},cam,f,a,false)
    assert.ok(Math.abs(wet.amount-strength)<1e-7)
    assert.equal(wet.side,side)
    assert.equal(wetting({},cam,f,a,true).amount,0)
    assert.equal(wetting({},cam,f,{...a,mild:true},false).amount,0)
    for(const offset of [1.02,-.04]){
      ride.seek(start+offset*span)
      assert.equal(wetting({},cam,f,a,false).amount,0)
    }
  }
})

test('lens droplets use the rolled camera and cost no pass on a dry frame',()=>{
  const ride=motor(rail),d=director(rail)
  const a=ride.state,f=ride.here
  d.input.mode=3
  const lens=beads({value:new Vector3(0,1,0)})
  let count=0
  const renderer={
    setRenderTarget(t){assert.equal(t.width,1900);assert.equal(t.height,980)},
    render(scene){
      count++
      const {uniforms}=scene.children[0].material
      const down=uniforms.gravity.value
      assert.ok(Math.abs(down.x)>.028)
      assert.ok(Math.abs(down.y)>.512)
      assert.ok(uniforms.ratio.value===1900/980)
    }
  }
  for(const s of [0,1235,0]){
    ride.seek(s)
    const cam=d.update(a,f,0)
    lens.render(renderer,{},cam,f,a,false,1900,980)
    assert.equal(lens.params.spray.value>0,s===1235)
  }
  lens.dispose()
  assert.equal(count,1)
})

test('the nearest airborne particles are stable across cuts and have bounded draw counts',()=>{
  const scene=traces(rail,{})
  const r=motor(rail)
  const glints=scene.group
  assert.equal(glintStrength({speed:0,s:0,effort:0},false),0)
  const material=glints.children[0].material
  const near=()=>glints.children.filter(m=>m.visible)
  for(let pos=0;pos<rail.length;pos+=23){
    r.seek(pos)
    const a=r.state
    Object.assign(a,{effort:1,speed:35})
    scene.update(a,r.here,false,1440,810)
    assert.ok(glints.visible&&near().length>=2&&near().length<=3)
    assert.ok(Math.abs(material.uniforms.advance.value.dot(r.here.x)-35*.0126)<1e-6)
    const prev=near()
    scene.update(a,r.here,true,1440,810)
    assert.ok(!glints.visible)
    scene.update(a,r.here,false,1440,810)
    assert.deepEqual(near(),prev)
  }
})

test('the instrument reflection follows the steering joint and yields to photo subjects',()=>{
  const r=motor(rail),d=director(rail)
  r.seek(3844)
  const {state:a,here:f}=r
  d.input.mode=3
  const cam=d.update(a,f,0)
  const pip={mesh:new Mesh(),light:lensUniforms(),bone:{head:new Matrix4(),steer:new Matrix4()}}
  pip.mesh.position.copy(f.p)
  pip.mesh.quaternion.copy(f.q)
  const world={update(){}}
  const sea={mesh:{material:{uniforms:{reflected:{value:1}}}}}
  const positions=[]
  let target=null
  const renderer={
    getRenderTarget(){return target},
    setRenderTarget(t){target=t},
    render(scene,camera){
      positions.push(camera.position.clone())
      assert.ok(!pip.mesh.visible)
      assert.ok(camera.matrixWorldInverse.elements.every(Number.isFinite))
    }
  }
  const optic=reflector(renderer,pip,{},world,world,sea)
  optic.update(cam,a,true,900)
  assert.ok(pip.light.lensAmount.value>.8)
  pip.bone.steer.makeTranslation(0,0,.021)
  optic.update(cam,a,true,900)
  assert.equal(positions.length,2)
  assert.ok(Math.abs(positions[0].distanceTo(positions[1])-.021)<1e-7)
  d.input.subject=9
  d.update(a,f,0)
  assert.ok(detailCamera(cam,pip.bone,f,d.input))
  optic.update(cam,a,true,1800)
  assert.equal(positions.length,3)
  assert.ok(pip.mesh.visible&&target===null)
  d.input.subject=0
  d.input.mode=1
  d.reset()
  d.update(a,f,0)
  detailCamera(cam,pip.bone,f,d.input)
  optic.update(cam,a,true,510)
  assert.equal(pip.light.lensAmount.value,0)
  assert.equal(positions.length,3)
})
