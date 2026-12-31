import {Group,BufferGeometry,BufferAttribute,DynamicDrawUsage,Mesh,ShaderMaterial,
  DoubleSide,Vector3} from 'three'
import {gauze,softDepth} from '../render/layers.js'
import {air} from '../air/common.js'
import {hangar} from '../actor/cirrus.js'
import {routes,fly} from './airmail.js'
import {castaway,passage} from './migration.js'

// A ribbon on each upper wing, sampled along its curved path. Place
// its centre on the trailing edge in the aircraft frame, then allow the
// vortex to unfurl in world space in the slipstream.
const length=76
const vaporVertex=`
attribute vec3 tangent;
attribute float age;
attribute float edge;
varying vec2 coords;
varying vec3 point;
void main(){
  vec3 view=normalize(cameraPosition-position);
  vec3 across=cross(view,tangent);
  float width=.047+.481*age;
  width+=min(length(cameraPosition-position)*.00049,.092);
  point=position+width*edge*normalize(across+vec3(.00001));
  coords=vec2(age,edge);
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}
`
const vaporFragment=air+softDepth+`
uniform float density;
varying vec2 coords;
varying vec3 point;
void main(){
  float t=coords.x;
  float fall=1.-smoothstep(.28,.998,t);
  float thin=exp(-coords.y*coords.y*3.857)*fall;
  float turbulence=texture2D(weather,point.xz*.038+point.y*.016+seconds*.019).g;
  float spray=texture2D(weather,point.xy*.319+point.z*.338).g;
  float steam=.63*turbulence+.37*spray;
  float alpha=thin*mix(.341,.162,t)*mix(1.,steam*1.91,.35+.65*t);
  alpha*=visibleThrough(.15)*density;
  vec3 mist=mix(cloudLight,vec3(1.,.953,.865),.58);
  gl_FragColor=vec4(aerial(mist,point),alpha);
}
`
function traces(u,route){
  const geo=new BufferGeometry()
  const n=4*(length+1)
  const centers=new BufferAttribute(new Float32Array(n*3),3).setUsage(DynamicDrawUsage)
  const tangent=new BufferAttribute(new Float32Array(n*3),3).setUsage(DynamicDrawUsage)
  const age=new BufferAttribute(new Float32Array(n),1),edge=new BufferAttribute(new Float32Array(n),1)
  const indices=[]
  for(let i=0;i<=length;i++)for(let j=0;j<2;j++){
    const k=4*i+2*j
    age.setX(k,i/length)
    age.setX(k+1,i/length)
    edge.setX(k,-1)
    edge.setX(k+1,1)
    if(i)indices.push(k-4,k-3,k,k,k-3,k+1)
  }
  geo.setAttribute('position',centers)
  geo.setAttribute('tangent',tangent)
  geo.setAttribute('age',age)
  geo.setAttribute('edge',edge)
  geo.setIndex(indices)
  const density={value:1}
  const material=new ShaderMaterial({uniforms:{...u,density},vertexShader:vaporVertex,
    fragmentShader:vaporFragment,side:DoubleSide,...gauze})
  material.forceSinglePass=true
  const mesh=new Mesh(geo,material)
  mesh.frustumCulled=false
  const sample=castaway(),p=new Vector3()
  function update(s,time,amount){
    density.value=amount
    for(let i=0;i<=length;i++){
      const u=i/length
      passage(route,s-u*39,sample)
      const {x,q}=sample
      for(let j=0;j<2;j++){
        const side=j?1:-1
        const k=4*i+2*j
        p.set(.176,.431,side*1.816).multiplyScalar(route.size).applyQuaternion(q).add(sample.p)
        const a=.91*s-36.31*u+.62*time+side
        p.y+=(-1.68+.175*Math.sin(a))*u
        p.z+=.336*u*Math.sin(a*.7594)+.66*u*u*side
        for(let n=k;n<=k+1;n++){
          centers.setXYZ(n,p.x,p.y,p.z)
          tangent.setXYZ(n,x.x,x.y,x.z)
        }
      }
    }
    centers.needsUpdate=true
    tangent.needsUpdate=true
  }
  return {mesh,update}
}

export async function airMail(u){
  const make=await hangar(u)
  const group=new Group(),casters=new Group(),trails=new Group()
  const aircraft=routes.map(route=>{
    const plane=make(route.size,route.paint)
    const mist=traces(u,route)
    group.add(plane.mesh)
    casters.add(plane.shadow)
    trails.add(mist.mesh)
    return {state:castaway(),route,mist,...plane}
  })
  function update(cam,a,detail){
    group.visible=casters.visible=trails.visible=a.s>4230&&a.s<5350
    if(!group.visible)return
    let active=false
    for(const {state,route,mesh,shadow,mist,animate} of aircraft){
      const keys=route.keys
      mist.mesh.visible=mesh.visible=shadow.visible=false
      if(a.s<keys[0][0]||a.s>keys[keys.length-1][0])continue
      fly(route,a.s,a.time,state)
      const distance=state.p.distanceTo(cam.position)
      if(distance>413)continue
      mesh.visible=shadow.visible=active=true
      mesh.position.copy(state.p)
      mesh.quaternion.copy(state.q)
      const lod=Math.max(detail,distance>103?2:distance>45?1:0)
      animate({roll:state.aileron,pitch:state.pitch,yaw:state.yaw,phase:state.phase,rotating:true,lod})
      if(distance<161){
        mist.mesh.visible=true
        mist.update(a.s,a.time,(.593+.724*Math.abs(state.roll))*Math.min(1,(161-distance)*.02))
      }
    }
    group.visible=casters.visible=trails.visible=active
  }
  return {group,casters,trails,update}
}
