import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Matrix4,Vector3} from 'three'
import {gapePivot,headScale,eyeDepth,skullPoint} from '../../src/actor/skull.js'
import {makeRig} from '../../src/actor/rig.js'

const file=readFileSync('assets/aviator.wing')
const {joints}=JSON.parse(file.subarray(0,file.indexOf(10)))
const bone=Object.fromEntries(joints.map(k=>[k,new Matrix4()]))
const rig=makeRig(bone)

test('the jaw hinges at the gape in moving head space and opens downwards',()=>{
  const hinge=new Vector3(...gapePivot)
  const tip=new Vector3(...skullPoint([1.358,2.246,0]))
  const local=new Matrix4()
  for(let i=0;i<288;i++){
    let last=Infinity
    for(const gape of [0,.1,.25,.5,.85,1]){
      const t=i*.216
      rig.animate({gape,time:t,angle:-i*.47,wind:1,effort:.8,tracking:1,chin:.14*Math.cos(t),look:.5*Math.sin(t)})
      local.copy(bone.head).invert().multiply(bone.pouch)
      assert.ok(hinge.distanceTo(hinge.clone().applyMatrix4(local))<1e-9)
      const {x,y}=tip.clone().applyMatrix4(local)
      assert.ok(y<last&&x>1.157&&y>2.211)
      last=y
    }
  }
})

test('the eyes scan about the two centres of the corneas without sliding in the lids',()=>{
  for(let i=0;i<512;i++){
    const t=i/40
    rig.animate({time:t,angle:t*9,tracking:1,look:Math.sin(t),eyeYaw:.067*Math.cos(t),eyeLift:.084*Math.sin(t*2)})
    for(const s of [-1,1]){
      const side=s>0?'R':'L'
      const p=new Vector3(.2245,2.556,eyeDepth*s).addScaledVector(new Vector3(.425,.127,.901*s).normalize(),-.011046*headScale)
      const a=p.clone().applyMatrix4(bone['iris'+side]),b=p.applyMatrix4(bone['eye'+side])
      assert.ok(a.distanceTo(b)<1e-9)
    }
  }
})

test('the cosine-filtered coastal light fields remain finite and positive from below',()=>{
  const maps=JSON.parse(readFileSync('src/air/irradiance.json'))
  assert.equal(maps.length,3)
  for(const map of maps){
    assert.equal(map.length,9)
    for(let i=0;i<800;i++){
      const y=2*i/799-1,r=Math.sqrt(1-y*y),x=r*Math.cos(i*2.4),z=r*Math.sin(i*2.4)
      const basis=[1,x,y,z,x*y,y*z,z*x,x*x-z*z,3*y*y-1]
      for(let c=0;c<3;c++){
        const E=map.reduce((v,row,k)=>v+row[c]*basis[k],0)
        assert.ok(E>.055&&E<1.7)
      }
    }
  }
})
