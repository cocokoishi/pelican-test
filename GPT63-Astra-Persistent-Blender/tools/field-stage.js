// Controlled outdoor lens tests. The stage uses the same photometry,
// covered contact shadows and print as the interactive ride.
import * as T from 'three'
import {makeRig} from '../src/actor/rig.js'
import {actor,articulate} from '../src/actor/surface.js'
import {materialLight} from '../src/actor/pbr.js'
import {aimSky} from '../src/air/domes.js'
import {directLight} from '../src/air/common.js'
import {domes} from '../src/air/radiance.js'
import {film} from '../src/render/film.js'
import {layerUniforms} from '../src/render/layers.js'
import {shadowRig} from '../src/render/shade.js'
import {materials} from '../src/render/materials.js'
import {paving} from '../src/world/paving.js'
async function main(){
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(26,innerWidth/innerHeight,.055,3200)
  const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,alpha:false})
  renderer.setSize(innerWidth,innerHeight)
  document.body.append(renderer.domElement)
  const rider=await actor()
  const rig=makeRig(rider.bone,rider.light,rider.remiges)
  const cast=shadowRig(rider,articulate)
  const u=Object.assign(rider.light,layerUniforms(),{
    stars:{value:0},sunColor:{value:new T.Vector3(1,.962,.906)},
    solarDisc:{value:new T.Vector3(.00467,0,0)},stageLod:{value:1.8}
  })
  const clear={uniforms:{mistSize:{value:new T.Vector2()},mist:{value:null},hasMist:{value:0}},resize(){},render(){}}
  const print=film(renderer,u,rider,clear,new T.Scene(),{samples:4})
  print.resize(innerWidth,innerHeight)
  const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:u,vertexShader:`
      varying vec3 vRay;
      void main(){
        vRay=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:directLight+domes+`
      varying vec3 vRay;
      uniform float stageLod;
      void main(){
        vec3 d=normalize(vRay);
        vec3 e=lightProbe(d,stageLod,0.);
        vec3 c=e*vec3(1.154,1.064,1.);
        c=pow(c/(.953+.693*c),vec3(.4617));
        gl_FragColor=vec4(c,1.);
      }`,depthWrite:false
  }))
  backdrop.frustumCulled=false
  backdrop.renderOrder=999
  const floor=new T.Mesh(new T.BoxGeometry(80,.387,4.16),new T.ShaderMaterial({
    uniforms:u,vertexShader:`
      varying vec3 pt,n;
      void main(){
        pt=(modelMatrix*vec4(position,1.)).xyz;
        n=normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
      }`,
    fragmentShader:materialLight+materials+paving+`
      varying vec3 pt,n;
      void main(){
        float rough,ao;
        vec3 N=n;
        vec3 c=pavement(pt,N,pt.xz,2.08,600.,pt.x,ao,rough);
        float occ=cover(pt,n);
        vec3 col=pbr(linearize(c),N,normalize(cameraPosition-pt),ao,occ,0.,rough,0.,0.);
        gl_FragColor=vec4(encode(col),1.);
      }`
  }))
  floor.position.y=-.1935
  scene.add(rider.mesh,backdrop,floor)
  const focus=new T.Vector3(0,1.38,0)
  const frame={p:new T.Vector3(),x:new T.Vector3(1,0,0),y:new T.Vector3(0,1,0),z:new T.Vector3(0,0,1)}
  window.shot=({a=0,y=0,d=7,f=26,x=0,h=1.38,z=0,key=[.63,.59,.37],
            sky=[1,0,0],tint=[.681,.621,.554],ap=.006,plane=.145,ex=2.2,
            ...state}={})=>{
    const pose={turn:0,speed:0,wind:0,effort:0,time:1,s:0,...state}
    rig.animate(pose)
    rider.detail(pose.lod||0,pose.speed,pose.frozen)
    rider.plumes.mesh.visible=pose.groom!==false
    camera.fov=f
    camera.updateProjectionMatrix()
    focus.set(x,h,z)
    camera.position.set(Math.sin(a)*d,y,Math.cos(a)*d).add(focus)
    camera.lookAt(focus)
    camera.updateMatrixWorld()
    camera.userData.detailDistance=camera.position.distanceTo(focus)-plane
    camera.userData.aperture=ap
    u.sun.value.fromArray(key).normalize()
    u.keyTint.value.fromArray(tint)
    u.skyWeights.value.fromArray(sky)
    aimSky(u)
    cast(renderer,frame,pose.shadow??2)
    u.stageLod.value=ex
    print.draw(scene,camera,pose,frame,true,pose.frozen||!pose.speed,false)
  }
  window.ready=true
}
main().catch(e=>{console.error(e);window.ready='error'})
