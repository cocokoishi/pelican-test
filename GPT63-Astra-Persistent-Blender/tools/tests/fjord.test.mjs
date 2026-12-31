import {execFileSync,spawnSync} from 'node:child_process'
import test from 'node:test'
import assert from 'node:assert/strict'
import {reliefFrame,heightField,glacialShore} from '../../src/world/fjord.js'
import {makeRail} from '../../src/ride/rail.js'
import {routes,fly} from '../../src/world/airmail.js'

const ffmpeg=spawnSync('ffmpeg',['-version']).status===0
const decode=ffmpeg&&heightField(execFileSync('ffmpeg',[
  '-loglevel','error','-i','assets/terrain/fjord.webp','-pix_fmt','rgba','-f','rawvideo','-'
],{maxBuffer:18000000}))
const options={skip:ffmpeg?false:'FFmpeg required to verify lossless height tiles'}

test('the coast, sea foam, heightfield and normal atlas share a common grid',options,()=>{
  const {x,z,step,n}=reliefFrame
  const {y,at,shore,map}=decode
  assert.equal(shore.image.width,n)
  assert.equal(map.image.height,n)
  const water=shore.image.data
  let peak=0,coast=0,land=0
  for(let j=0;j<n-1;j+=3)for(let i=0;i<n-1;i+=3){
    const k=j*n+i
    const h=at(x+i*step,z+j*step)
    assert.ok(Math.abs(h-y[k])<.0001)
    if(h>0){
      assert.equal(water[k*2],0)
      peak=Math.max(peak,h)
      land++
    }else if(h<0&&y[k+1]>0){
      assert.ok(water[k*2]<=Math.ceil(step*10))
      coast++
    }
  }
  assert.ok(coast>100 && land>52000 && peak>344 && peak<381,JSON.stringify({coast,land,peak}))
  assert.equal(at(x-1,z-1),-24)
  assert.equal(at(x+n*step,z),-24)
})

test('simplified glacial ridges keep indices in range and the pass remains open',options,()=>{
  const levels=[0,0,0]
  let trees=0
  glacialShore({
    place(key,g,m,far,near){
      assert.ok(far>near)
      assert.equal(g.attributes.uv.count,g.attributes.position.count)
      assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
      assert.ok(g.attributes.position.array.every(Number.isFinite))
      levels[Number(key.split(' ').at(-1))]+=g.index.count/3
    },
    tree(kind,p,h){
      assert.ok(p.y+h>decode.at(p.x,p.z)&&p.y<decode.at(p.x,p.z))
      trees++
    }
  },decode)
  assert.ok(trees>500&&levels[0]>200000&&levels[1]<levels[0]*.35&&levels[2]<levels[1]*.35,JSON.stringify({levels,trees}))
  const route=makeRail()
  for(let s=0;s<route.length;s+=.5){
    const {p}=route.at(s)
    if(p.y<16)continue
    for(const x of [-14,0,14])for(const z of [-14,0,14]){
      const h=decode.at(p.x+x,p.z+z)
      assert.ok(p.y-h>33,'ridge too close at '+s)
    }
  }
})

test('both flight paths clear the slopes across the full span of the upper wings',options,()=>{
  for(const r of routes){
    for(let s=r.keys[0][0];s<r.keys.at(-1)[0];s+=.5){
      const {p}=fly(r,s,s/16)
      for(let i=-7;i<=7;i+=2)for(let j=-7;j<=7;j+=2){
        assert.ok(p.y-decode.at(p.x+i,p.z+j)>21,'aircraft over terrain at '+s)
      }
    }
  }
})
