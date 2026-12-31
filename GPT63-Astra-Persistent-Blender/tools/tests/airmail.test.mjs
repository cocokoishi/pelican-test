import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3,Matrix4} from 'three'
import {MeshoptDecoder} from 'meshoptimizer'
import {makeRail} from '../../src/ride/rail.js'
import {gap} from '../../src/ride/glide.js'
import {motor} from '../../src/ride/motor.js'
import {ports} from '../../src/world/port.js'
import {routes,fly} from '../../src/world/airmail.js'
import {articulatePlane} from '../../src/actor/aerofoil.js'

const file=readFileSync('assets/cirrus.wing')
const end=file.indexOf(10)
const {joints,vertexBytes,size,materials}=JSON.parse(file.subarray(0,end))
const bone=Object.fromEntries(joints.map(name=>[name,new Matrix4()]))
const rail=makeRail()
test('both sets of ailerons rotate about the wing hinges while the shaft stays centred',async()=>{
  await MeshoptDecoder.ready
  const buf=Buffer.alloc(size*20)
  MeshoptDecoder.decodeVertexBuffer(buf,size,20,file.subarray(end+1,end+1+vertexBytes))
  const count=new Uint32Array(joints.length)
  const point=new Vector3()
  articulatePlane(bone,{phase:1.31,roll:.197,pitch:.132,yaw:-.19})
  for(let i=0;i<buf.length;i+=20){
    const j=buf[i+7]
    count[j]++
    assert.ok(buf[i+6]<materials.length)
    point.set(buf.readInt16LE(i),buf.readInt16LE(i+2),buf.readInt16LE(i+4)).multiplyScalar(.0001)
    point.applyMatrix4(bone[joints[j]])
    assert.ok(point.length()<2.07)
  }
  assert.equal(joints.length,9)
  assert.ok(count.every(v=>v>60))
  assert.deepEqual(point.set(1.05,0,0).applyMatrix4(bone.propeller).toArray(),[1.05,0,0])
  for(const side of [-1,1])for(const upper of [true,false]){
    const height=upper?.384:-.151,span=upper?1.863:1.592
    const matrix=bone['aileron'+(upper?'U':'L')+side]
    for(const t of [.521,.704,.873]){
      const c=(upper?.553:.481)*(1-.045*t)
      const x=(upper?.609:.311)-.082*t-.746*c
      point.set(x,height+.003+(upper?.033:.054)*span*t,side*span*t)
      assert.ok(point.distanceTo(point.clone().applyMatrix4(matrix))<.0001)
    }
  }
})

test('the banked approach keeps both seaplanes clear of the bridge, ports and rider',()=>{
  const stations=[]
  for(let i=0;i<rail.length;i+=.5)if(!gap(i)){
    const {p}=rail.at(i)
    if(p.x<120)stations.push(p.clone())
  }
  const ride=motor(rail)
  const blimp=new Vector3(-531,227,125)
  const start=routes[0].keys[0][0],end=routes[1].keys.at(-1)[0]
  for(let s=start;s<=end;s+=.5){
    ride.seek(s)
    let other
    for(const r of routes){
      if(s<r.keys[0][0]||s>r.keys.at(-1)[0])continue
      const {p,q}=fly(r,s,s/16)
      assert.ok(Math.abs(q.length()-1)<1e-6)
      if(other)assert.ok(other.distanceTo(p)>15,'other pilot at '+s)
      other=p
      assert.ok(p.distanceTo(ride.here.p)>17,'rider at '+s)
      assert.ok(p.distanceTo(blimp)>76,'airship at '+s)
      for(const t of stations){
        const d=t.y>260&&t.z< -475?36:12
        if(t.distanceToSquared(p)<d*d)assert.fail('flight meets railway at '+s)
      }
      for(const [x,y,z,k] of ports){
        if(p.y>y+43*k+8||p.y<y-50*k-8)continue
        assert.ok(Math.hypot(x-p.x,z-p.z)>23*k+8,'island at '+s)
      }
    }
  }
})
test('the path and bank have continuous first and second derivatives at every knot',()=>{
  const dt=.001
  for(const r of routes)for(const [s,x,y,z] of r.keys.slice(1,-1)){
    const a=fly(r,s-dt,0),b=fly(r,s,0),c=fly(r,s+dt,0)
    assert.ok(b.p.distanceTo(new Vector3(x,y,z))<1e-7)
    const left=b.x.clone().sub(a.x).divideScalar(dt)
    const right=c.x.clone().sub(b.x).divideScalar(dt)
    assert.ok(left.distanceTo(right)<.00002)
    assert.ok(Math.abs(c.roll+a.roll-2*b.roll)<1e-7)
    assert.ok(b.q.angleTo(a.q)<.00012)
  }
})
