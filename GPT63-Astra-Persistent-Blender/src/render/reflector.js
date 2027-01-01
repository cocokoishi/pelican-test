import {WebGLRenderTarget,PerspectiveCamera,Matrix4,Vector3,LinearMipmapLinearFilter} from 'three'
import {eyeDepth,headScale} from '../actor/skull.js'
import {ease} from '../ride/rail.js'

export function lensUniforms(){
  return {lensWorld:{value:null},lensPlane:{value:new Matrix4()},lensAmount:{value:0}}
}

// At macro distances, expose a wide-angle view from the near cornea,
// or the cockpit, and sample it as a function of the reflected ray.
// Outside that view the complete HDR light probe takes over.
export function reflector(renderer,pip,scene,work,cloud,sea){
  const camera=new PerspectiveCamera(148,1,.381,2870)
  const target=new WebGLRenderTarget(512,512,{depthBuffer:true})
  target.texture.generateMipmaps=true
  target.texture.minFilter=LinearMipmapLinearFilter
  const {lensWorld,lensAmount,lensPlane}=pip.light
  const origin=new Vector3(),aim=new Vector3(),incident=new Vector3(),normal=new Vector3()
  const screen=new Vector3(),up=new Vector3(),composite=new Matrix4()
  const planar=sea.mesh.material.uniforms.reflected
  function update(cam,state,enabled,h){
    lensAmount.value=0
    if(!enabled)return
    pip.mesh.updateMatrix()
    let weight,size
    const {onboard,instrument}=cam.userData
    if(onboard||instrument){
      // A single exposure at the stem for the bell, bars, lamp and
      // cyclometer. The camera travels with the angled steering axis.
      composite.multiplyMatrices(pip.mesh.matrix,pip.bone.steer)
      origin.set(.641,1.293,0).applyMatrix4(composite)
      if(onboard||instrument===6){
        aim.set(1,.138,0).transformDirection(composite)
      }else{
        normal.set(0,1,0).transformDirection(composite)
        if(instrument===9)normal.set(-.682,.73135,0).transformDirection(composite)
        cam.getWorldDirection(aim).reflect(normal)
      }
      size=instrument?640:384
      weight=.854
    }else{
      composite.multiplyMatrices(pip.mesh.matrix,pip.bone.head)
      origin.set(.2245,2.556,0).applyMatrix4(composite)
      normal.set(0,0,1).transformDirection(composite)
      const side=incident.subVectors(cam.position,origin).dot(normal)>=0?1:-1
      origin.addScaledVector(normal,eyeDepth*side)
      screen.copy(origin).project(cam)
      if(Math.abs(screen.x)>1.36||Math.abs(screen.y)>1.36||screen.z>=1)return
      incident.subVectors(origin,cam.position)
      const radius=.02147*headScale*h*cam.projectionMatrix.elements[5]/Math.max(.1,incident.length())
      if(radius<18)return
      incident.normalize()
      normal.set(.425,.127,.901*side).transformDirection(composite)
      const alignment=-incident.dot(normal)
      weight=ease(18,42,radius)*ease(-.113,.385,alignment)
      if(weight<.002)return
      aim.copy(incident).reflect(normal)
      size=radius>106?896:512
    }
    up.set(0,1,0).transformDirection(composite)
    if(Math.abs(aim.dot(up))>.96)up.set(1,0,0).transformDirection(composite)
    camera.position.copy(origin)
    camera.up.copy(up)
    camera.lookAt(aim.add(origin))
    camera.updateMatrixWorld()
    lensPlane.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    target.setSize(size,size)
    const saved=renderer.getRenderTarget(),water=planar.value
    work.update(camera,state.s,state.time,camera.position,2.23)
    cloud?.update(camera,false)
    try{
      pip.mesh.visible=false
      planar.value=0
      renderer.setRenderTarget(target)
      renderer.render(scene,camera)
    }finally{
      renderer.setRenderTarget(saved)
      pip.mesh.visible=true
      planar.value=water
    }
    lensWorld.value=target.texture
    lensAmount.value=weight
  }
  return {update}
}
