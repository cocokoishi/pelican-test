import {WebGLRenderTarget,PerspectiveCamera,Matrix4,Vector3,LinearMipmapLinearFilter} from 'three'
import {ease} from '../ride/rail.js'

export function lensUniforms(){
  return {lensWorld:{value:null},lensPlane:{value:new Matrix4()},lensAmount:{value:0}}
}

// At macro distances the sky alone cannot describe the view in the
// goggles. Render a short, wide-angle exposure from the bridge. The two
// curved lenses select different rays in this image. Outside its cone the
// physical sky takes over, avoiding a discontinuity at the texture edge.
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
    composite.multiplyMatrices(pip.mesh.matrix,pip.bone.head)
    origin.set(.238,2.737,0).applyMatrix4(composite)
    screen.copy(origin).project(cam)
    if(Math.abs(screen.x)>1.36||Math.abs(screen.y)>1.36||screen.z>=1)return
    incident.subVectors(origin,cam.position)
    const radius=.04255*h*cam.projectionMatrix.elements[5]/Math.max(.1,incident.length())
    if(radius<24)return
    incident.normalize()
    normal.set(.61,.742,0).transformDirection(composite)
    const alignment=-incident.dot(normal)
    const weight=ease(24,47,radius)*ease(-.113,.385,alignment)
    if(weight<.002)return
    aim.copy(incident).reflect(normal)
    up.set(0,1,0).transformDirection(composite)
    if(Math.abs(aim.dot(up))>.96)up.set(1,0,0).transformDirection(composite)
    camera.position.copy(origin)
    camera.up.copy(up)
    camera.lookAt(aim.add(origin))
    camera.updateMatrixWorld()
    lensPlane.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const size=radius>106?896:512
    target.setSize(size,size)
    const saved=renderer.getRenderTarget(),water=planar.value
    work.update(camera,state.s,state.time,camera.position,2.23)
    cloud.update(camera,false)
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
