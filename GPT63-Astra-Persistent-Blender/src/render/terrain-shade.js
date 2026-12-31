// Two independently cached directional depth maps. The first covers the
// passing scenery and the second reaches the other side of the bay.
// A third, much tighter moving shadow for the rider lives in shade.js.
import {
  DepthTexture,DoubleSide,LinearFilter,LessEqualCompare,Matrix4,OrthographicCamera,
  ShaderMaterial,UnsignedIntType,Vector3,WebGLRenderTarget
} from 'three'

export function terrainUniforms(){
  // Shadow samplers must be bound to a comparison depth texture even
  // before the first high-quality frame, including in the model viewer.
  const empty=new DepthTexture(1,1,UnsignedIntType)
  empty.compareFunction=LessEqualCompare
  empty.needsUpdate=true
  return {
    lightBasin:{value:new Matrix4()},lightStreet:{value:new Matrix4()},
    basinMap:{value:empty},streetMap:{value:empty},sunMaps:{value:0}
  }
}
export const landscapeShade=`
uniform mat4 lightBasin, lightStreet;
uniform highp sampler2DShadow basinMap, streetMap;
uniform float sunMaps;
float filterLight(highp sampler2DShadow tex,vec3 q,float bias,float pen){
  float a=texture(tex,q+vec3(-.27*pen, .66*pen,-bias));
  a+=texture(tex,q+vec3(.75*pen,-.13*pen,-bias));
  a+=texture(tex,q+vec3(-.68*pen,-.38*pen,-bias));
  a+=texture(tex,q+vec3(.18*pen,-.85*pen,-bias));
  a+=texture(tex,q+vec3(.63*pen,.71*pen,-bias));
  return a*.2;
}
float border(vec3 q){return max(max(abs(q.x-.5),abs(q.y-.5)),abs(q.z-.5));}
float skylit(vec3 p,vec3 n){
  if(sunMaps<.5)return 1.;
  vec3 nearUV=(lightStreet*vec4(p+n*.167,1.)).xyz*.5+.5;
  float fade=smoothstep(.397,.496,border(nearUV));
  float nearSun=1.;
  if(fade<1.)nearSun=filterLight(streetMap,nearUV,.000072,.000782);
  if(fade==0.)return nearSun;
  vec3 farUV=(lightBasin*vec4(p+n*.615,1.)).xyz*.5+.5;
  float bound=border(farUV);
  float sun=bound>.498?1.:mix(filterLight(basinMap,farUV,.000235,.000566),
    1.,smoothstep(.425,.498,bound));
  return mix(nearSun,sun,fade);
}
`

const createMap=(size)=>{
  const d=new DepthTexture(size,size,UnsignedIntType)
  d.compareFunction=LessEqualCompare
  d.minFilter=d.magFilter=LinearFilter
  const rt=new WebGLRenderTarget(size,size,{depthTexture:d,depthBuffer:true,stencilBuffer:false})
  return rt
}
function cascade({map,matrix,size,radius,lag,interval}){
  const cam=new OrthographicCamera(-radius,radius,radius,-radius,2,1702)
  const last=new Vector3(1e7,0,0),axis=new Vector3()
  const center=new Vector3(),grid=new Vector3()
  let rt,updated=-Infinity
  return function(renderer,sun,target,time,render){
    if(last.distanceToSquared(target)<lag*lag&&axis.dot(sun)>.999995&&Math.abs(time-updated)<interval)return
    if(!rt)rt=createMap(size)
    last.copy(target)
    axis.copy(sun)
    updated=time
    // Quantise in light space, so static fine detail does not slide across
    // the ground between successive updates.
    cam.position.copy(sun).multiplyScalar(848)
    cam.lookAt(0,0,0)
    cam.updateMatrixWorld()
    const step=2*radius/size
    grid.copy(target).applyMatrix4(cam.matrixWorldInverse)
    grid.x=Math.round(grid.x/step)*step
    grid.y=Math.round(grid.y/step)*step
    center.copy(grid).applyMatrix4(cam.matrixWorld)
    cam.position.add(center)
    cam.updateMatrixWorld()
    matrix.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    renderer.setRenderTarget(rt)
    render(cam)
    map.value=rt.depthTexture
  }
}
export function terrainLight(u,world,casters){
  const material=new ShaderMaterial({
    vertexShader:world.shader,
    fragmentShader:`
      flat varying int kind;
      varying vec2 local;
      uniform sampler2D leaves;
      void main(){
        if(kind==20&&texture(leaves,local).a<.34)discard;
        gl_FragColor=vec4(1.);
      }`,
    uniforms:{seconds:u.seconds,leaves:u.leaves},
    colorWrite:false,side:DoubleSide
  })
  const near=cascade({map:u.streetMap,matrix:u.lightStreet,size:1536,radius:88,lag:4.1,interval:.25})
  const far=cascade({map:u.basinMap,matrix:u.lightBasin,size:2048,radius:417,lag:27,interval:1.38})
  return function(renderer,f,a,quality){
    u.sunMaps.value=quality>1?1:0
    if(!u.sunMaps.value)return
    const target=renderer.getRenderTarget()
    const sun=u.sun.value
    function draw(cam,bias){
      world.update(cam,a.s,a.time,f.p,bias)
      for(const mesh of world.group.children)mesh.material=material
      renderer.render(world.group,cam)
      if(casters.visible){
        const clear=renderer.autoClear
        renderer.autoClear=false
        renderer.render(casters,cam)
        renderer.autoClear=clear
      }
      for(const mesh of world.group.children)mesh.material=world.material
    }
    near(renderer,sun,f.p,a.time,cam=>draw(cam,1))
    far(renderer,sun,f.p,a.time,cam=>draw(cam,3))
    renderer.setRenderTarget(target)
  }
}
