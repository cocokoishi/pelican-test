// Isolate the scenery light transport from textures, tone mapping and the
// eye-level camera. Compare a lit receiver with a surveyed shadow position.
import { build } from 'esbuild'
import { assetTable } from './assets.mjs'
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
const shader = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
 import {T,V,group,solid} from './wild/lib/space.js'
 import {racingFork} from './wild/cycle/race-fork.js'
 import {finishParty} from './wild/effects/foil.js'
 import {marineAtmosphere} from './wild/lib/aerial.js'
 import {landshade} from './wild/lib/landshade.js'
 import {shadowVolume} from './wild/coast/shadow-volume.js'
 import {grove} from './wild/coast/instances.js'
 import {track} from './wild/coast/track.js'
 import {porpoising,podAt} from './wild/venues/pod.js'
 import {gulls} from './wild/venues/gulls.js'
 import {regatta} from './wild/venues/regatta.js'
 import {skyUniforms,daylightSpec} from './wild/lib/daylight.js'
 import {ocean} from './wild/coast/ocean.js'
 import {anchorage} from './wild/venues/survey.js'
 import {locationAt,LEG} from './wild/race/course.js'
 import {installAssets,warmTextures} from './wild/lib/stock.js'
 import {highlands} from './wild/venues/highlands.js'
 import {harbour} from './wild/venues/harbour.js'
 import {roadSurface,pavingRing} from './wild/coast/asphalt.js'
 import {roadMirror} from './wild/coast/reflection.js'
 import {roadPose} from './wild/coast/track.js'
 import {coastline} from './wild/coast/terrain.js'
 import {overpass} from './wild/venues/viaduct.js'
 import {expressLine} from './wild/venues/train.js'
 import {harvest} from './wild/venues/harvest.js'
 import {mills,millSites} from './wild/venues/mills.js'
 import {balloons} from './wild/venues/balloons.js'
 import {markers} from './wild/race/markers.js'
 import {chaparral} from './wild/venues/chaparral.js'
 import {scrub} from './wild/venues/scrub.js'
 import {canyon} from './wild/venues/sandstone.js'
 import {campsite} from './wild/venues/campsite.js'
 import {cascades} from './wild/venues/falls.js'
 import {easternRidge} from './wild/venues/eastern.js'
 import {observatories} from './wild/venues/observatory.js'
 import {teaGardens} from './wild/venues/tea.js'
 import {lanterns} from './wild/venues/lanterns.js'
 import {glaciers} from './wild/venues/glaciers.js'
 import {weather} from './wild/effects/weather.js'
 import {warmScan} from './wild/lib/scan.js'
 window.check=async function(media){
 installAssets(media)
 const keys=Object.keys(media)
 await Promise.all([warmTextures(keys.filter(k=>!k.endsWith('.bin'))),...keys.filter(k=>k.endsWith('.bin')).map(warmScan)])

 const scene=new T.Scene()
 const renderer=new T.WebGLRenderer()
 renderer.setSize(128,128)
 renderer.shadowMap.enabled=true
 const problems=[]
 renderer.debug.onShaderError=(gl,program,vs,fs)=>problems.push([gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs),gl.getProgramInfoLog(program)].join(' '))
 const shade=landshade(renderer,scene)
 const camera=new T.OrthographicCamera(-6.4,6.4,6.4,-6.4,.1,40)
 camera.position.set(0,15,0)
 camera.up.set(0,0,-1)
 camera.lookAt(V())
 const sun=new T.DirectionalLight(0xffffff,2.64)
 const dir=V(.5,1,0).normalize()
 sun.position.copy(dir).multiplyScalar(15)
 sun.castShadow=true
 sun.shadow.mapSize.set(128,128)
 const slab=new T.Mesh(new T.PlaneGeometry(15,15),new T.MeshStandardMaterial({roughness:.89,color:0xdcdcdc}))
 slab.rotation.x=-Math.PI/2
 slab.receiveShadow=true
 scene.add(slab,sun,sun.target)
 const source=grove(scene,'fixture',{slab:{material:new T.MeshStandardMaterial(),geometry:[new T.BoxGeometry(1.861,.143,1.861)]}})
 const pose=track(0)
 source.add('slab',pose.origin.clone().add(V(0,4,0)),[0,0,0],1)
 shade.update({clock:0,d:0},pose,{sun:dir,strength:2.64},[source],[])
 renderer.render(scene,camera)
 const gl=renderer.getContext(),data=new Uint8Array(4)
 const sample=(x)=>{gl.readPixels(x,64,1,1,gl.RGBA,gl.UNSIGNED_BYTE,data);return data[1]}
 const mid=sample(44),bright=sample(86)
 shade.lamps.begin(pose)
 shade.lamps.emit(pose.origin.clone().add(V(-2,2,0)),0xff9854,41.77,9)
 shade.update({clock:.1,d:0},pose,{sun:dir,strength:2.64},[source],[])
 renderer.render(scene,camera)
 const evening=sample(44)
 shade.lamps.begin(pose)
 shade.update({clock:0.2,d:0},pose,{sun:dir,strength:2.64},[source],[])
 const bicycleParts=new T.Group()
 scene.add(bicycleParts)
 const alloy=solid(0x877e72)
 const forks=[1,2,3].map((id)=>{
  const root=group(bicycleParts,'Racer '+id,0,0,(id-2)*3)
  const fork=racingFork(root,{paint:alloy,black:alloy,metal:alloy},id)
  fork.steer(0,0,0,4)
  return fork
 })
 const reference=new T.SpotLight(0xffcc86,0,19,.366,.543,1.96)
 bicycleParts.add(reference,reference.target)
 sun.intensity=0
 renderer.render(scene,camera)
 const dim=sample(103)
 forks[1].steer(0,0,1,3.9)
 renderer.render(scene,camera)
 const illuminated=sample(103)
 const edgeLight=(angle)=>{
  forks[1].steer(angle,0,1,4)
  renderer.render(scene,camera)
  gl.readPixels(103,54,1,1,gl.RGBA,gl.UNSIGNED_BYTE,data)
  return data[1]
 }
 const inside=edgeLight(-.134),outside=edgeLight(.134)
 sun.intensity=2.64
 bicycleParts.removeFromParent()
 const air={sky:skyUniforms(),current:daylightSpec('surf')}
 const water=ocean(scene,air)
 const fleet=regatta(scene,water)
 const pods=porpoising(scene,water)
 const sky=gulls(scene)
 const view=new T.PerspectiveCamera(89,1,.12,1500)
 view.position.set(0,21,3)
 view.lookAt(V(0,0,-86))
 view.updateMatrixWorld(true)
 const state={clock:1,d:0}
 water.move(1,pose,locationAt(0))
 fleet.update(state,pose,locationAt(0),view,1080)
 sky.update(state,pose,view)
 shade.update(state,pose,air.current,[source],[])
 renderer.render(scene,view)
 const pod=podAt(0)
 const instant={d:pod.at,clock:22.137,v:29.1}
 const nowAt=roadPose(instant.d)
 pods.update(instant,nowAt,locationAt(instant.d))
 view.position.set(0,4.,0)
 view.lookAt(pod.individuals[1].pos.clone().sub(nowAt.origin))
 view.updateMatrixWorld()
 water.move(instant.clock,nowAt,locationAt(instant.d))
 shade.update(instant,nowAt,air.current,[source],[])
 renderer.render(scene,view)
 const activePod=pods.root.visible&&water.uniforms.splashCount.value>0
 const hills=highlands(scene)
 const pier=harbour(scene,water)
 const mirror=roadMirror(renderer,scene)
 const road=roadSurface(mirror)
 const surface=pavingRing(scene,road.coating,1)
 const portSite=anchorage(22*LEG/320+1)
 const test={clock:43,d:portSite.at}
 const current=roadPose(test.d)
 const config=locationAt(test.d)
 hills.update(test,current.origin,air.current,config)
 surface.place(test.d,current.origin)
 road.set(current,test.clock,{...config,lift:0})
 view.position.set(-18,12,6)
 view.lookAt(portSite.origin.clone().sub(current.origin))
 view.updateMatrixWorld(true)
 pier.update(test,current,config,view,1080)
 water.move(test.clock,current,config)
 shade.update(test,current,air.current,[pier.bank],[])
 renderer.render(scene,view)
 const parts=pier.bank.root.children.filter(m=>m.visible).map(m=>m.name.split('/')[0])
 const crossed=activePod?['dolphins']:[]
 const study=new T.Scene()
 marineAtmosphere()
 study.fog=new T.FogExp2(0xb2c4da,.0039)
 const party=finishParty(study)
 study.add(sun,sun.target,bicycleParts)
 const survey=landshade(renderer,study)
 const ground=coastline(study,1)
 const crossing=overpass(study)
 const train=expressLine(study)
 const grain=harvest(study)
 const mill=mills(study)
 const silk=balloons(study)
 const succulent=scrub(study)
 const hedge=chaparral(study)
 const redStone=canyon(study)
 const tents=campsite(study)
 const streams=cascades(study)
 const mountains=easternRidge(study)
 const scopes=observatories(study)
 const tea=teaGardens(study)
 const festival=lanterns(study,survey.lamps)
 const glacier=glaciers(study,water)
 const gust=weather(study)
 const course=markers(study)
 function district(d) {
   const p=roadPose(d)
   const season=locationAt(d)
   const s={clock:13.63,d,v:31,lane:0,flight:0,lift:0,route:season.route}
   if(s.route.end-d<20)s.salvo={at:s.route.end,start:13.271,line:null}
   party.update(s,p)
   if(party.root.visible&&party.lines[0].effect.foil.visible)crossed.push('foil')
   s.all=[s]
   survey.lamps.begin(p)
   course.update(s,p.origin,survey.lamps,season.dark)
   for(const {masts} of course.active.values())if(masts)crossed.push('flex')
   view.position.set(-4,5,0)
   view.lookAt(track(d+64).locate(0,7).sub(p.origin))
   view.updateMatrixWorld(true)
   ground.place(d,p,season)
   const trainState=crossing.update(s,p,view,480)
   const kind=season.route.kind
   const particles={rain:kind==='beacon'?1:0,snow:kind==='mill'?1:0,maple:kind==='balloon'?1:0,petals:kind==='cactus'?1:0}
   gust.update(s,p,view,{...season,...particles},air.current,128)
   for(const [id,wind] of Object.entries(gust.fields))if(wind.mesh.visible)crossed.push(id)
   train.update(s,p,trainState,season.dark)
   const banks=[crossing.bank]
   glacier.update(s,p,view,480,season)
   if(glacier.bank?.root.visible)banks.push(glacier.bank)
   for(const site of [grain,mill,silk,succulent,hedge,redStone,tents,streams,mountains,scopes,tea,festival]) {
     site.update(s,p,view,480)
     if(site.bank?.root.visible)banks.push(site.bank)
   }
   survey.update(s,p,air.current,banks,[ground.root,course.host])
   for(const bank of banks)for(const node of bank.root.children)
     if(node.visible)crossed.push(node.name.split('/')[0])
   if(train.frame.visible)crossed.push('engine')
   renderer.render(study,view)
 }
 district(213)
 const wind=millSites(350).find(x=>x.type==='grist')
 district(wind.s-75)
 district(8*LEG+41)
 district(9*LEG+214)
 district(10*LEG+412)
 district(13*LEG+768)
 district(14*LEG+126)
 district(15*LEG+41)
 district(16*LEG+68)
 district(17*LEG+63)
 district(19*LEG+174)
 district(22*LEG+7)
 district(24*LEG-13)
 survey.dispose()
 // Observe Three's real shadow and colour submission inside its WebGL renderer.
 const testScene=new T.Scene()
 const sunTest=new T.DirectionalLight()
 sunTest.castShadow=true
 sunTest.position.set(0,14,0)
 sunTest.shadow.mapSize.set(64,64)
 Object.assign(sunTest.shadow.camera,{left:-1,right:1,bottom:-1,top:1,near:.1,far:32})
 sunTest.shadow.camera.updateProjectionMatrix()
 testScene.add(sunTest,sunTest.target)
 const checks=grove(testScene,'prefix',{post:{geometry:[new T.BoxGeometry(.4,1,.4)],material:new T.MeshStandardMaterial(),cast:true}})
 for(const x of [-4,0,4])checks.add('post',V(x,0,0),[0,0,0],1)
 shadowVolume(camera,sunTest)
 checks.show(camera,1600,V())
 const fixture=checks.buckets.get('post/0').node
 const batches=[],submit=renderer.renderBufferDirect
 renderer.renderBufferDirect=function(view,scene,geo,mat,obj,...rest){
   if(obj===fixture)batches.push([view===sunTest.shadow.camera?'depth':'color',obj.count])
   return submit.call(this,view,scene,geo,mat,obj,...rest)
 }
 renderer.shadowMap.autoUpdate=true
 renderer.render(testScene,camera)
 renderer.renderBufferDirect=submit
 checks.dispose()
 const info={batches,dim,illuminated,inside,outside,evening,crossed:[...new Set(crossed)],parts:[...new Set(parts)],mid,bright,issues:problems,programs:renderer.info.programs.length,error:gl.getError()}
 shade.dispose()
 renderer.dispose()
 return info
 }`,
  },
  minify: true,
  bundle: true,
  write: false,
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
})
try {
  const page = await browser.newPage({ offline: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 740)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 1000))
  })
  await page.addScriptTag({ content: shader.outputFiles[0].text })
  const media = assetTable('wild/assets', (k) =>
    /^(land\/(rock_01|rocky_terrain_02|coast_sand_01|coast_land_rocks_01|grass_ground|swell|asphalt_02|worn_asphalt)|masonry\/|frost\/|desert\/|ride\/linen)/.test(
      k,
    ),
  )
  const stats = await page.evaluate((media) => window.check(media), media)
  console.log(JSON.stringify({ stats, errors }, null, 2).slice(-3000))
  assert.deepEqual(errors, [])
  assert.deepEqual(stats.issues, [])
  assert.equal(stats.error, 0)
  assert.deepEqual(stats.batches, [
    ['depth', 1],
    ['color', 3],
  ])
  for (const id of ['roof', 'wall', 'glass', 'flags', 'lantern', 'walk'])
    assert.ok(stats.parts.includes(id), id + ' was missing')
  for (const id of [
    'dolphins',
    'sage',
    'foil',
    'engine',
    'arcade',
    'stoneBed',
    'wall',
    'vanes',
    'grain',
    'aerostat',
    'flex',
    'agave',
    'fin',
    'hoodoo',
    'maple',
    'snow',
    'rain',
    'petals',
    'timber',
    'awning',
    'fire',
    'curtain',
    'basin',
    'spindrift',
    'tower',
    'torii',
    'slate',
    'stoneLamp',
    'drum',
    'vault',
    'telescope',
    'lens',
    'tea',
    'silk',
    'knot',
    'escarpment',
  ])
    assert.ok(stats.crossed.includes(id), id + ' was missing')
  assert.ok(
    stats.crossed.some((k) => k.startsWith('glacier')),
    'Drift ice was missing',
  )
  assert.ok(stats.illuminated > stats.dim + 33)
  assert.ok(stats.inside > stats.outside + 17)
  assert.ok(stats.evening > stats.mid + 22)
  assert.ok(stats.bright > 124 && stats.mid < stats.bright * 0.63)
} finally {
  await browser.close()
}
