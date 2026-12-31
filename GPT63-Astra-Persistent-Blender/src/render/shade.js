import {
  DepthTexture,Mesh,Scene,ShaderMaterial,OrthographicCamera,WebGLRenderTarget,Matrix4,
  Vector3,DoubleSide,NearestFilter,UnsignedIntType
} from 'three'

export const shadow=`
uniform mat4 sunSpace;
uniform sampler2D sunlight;
uniform float penumbra;
// The penumbra widens away from the blocker. The normal offset is in metres,
// independent of the camera lens and the screen resolution.
float cover(vec3 p,vec3 n){
  if(penumbra<=0.)return 0.;
  vec3 q=(sunSpace*vec4(p+n*.0063,1.)).xyz*.5+.5;
  float limit=max(abs(q.x-.5),abs(q.y-.5));
  if(limit>.498)return 0.;
  float z=q.z-.00029;
  float occ=0.;
  float spin=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;
  vec2 e=vec2(cos(spin),sin(spin));
  mat2 rotate=mat2(-.73737,.67549,-.67549,-.73737);
  float dz=max(.0,z-texture2D(sunlight,q.xy).r);
  float radius=penumbra*(1.0+2.4*smoothstep(.0002,.061,dz));
  for(int i=0;i<12;i++){
    vec2 sampleUV=q.xy+radius*e*sqrt((float(i)+.31)/12.);
    float h=texture2D(sunlight,sampleUV).r;
    occ+=smoothstep(.0,.000347,z-h);
    e=rotate*e;
  }
  return occ*(1.-smoothstep(.45,.498,limit))/12.;
}
`
export function shadowUniforms(){
  return {sunSpace:{value:new Matrix4()},sunlight:{value:null},penumbra:{value:0}}
}
export function shadowRig(pip,articulate){
  const light=pip.light
  const lens=new OrthographicCamera(-2.53,2.53,2.53,-2.53,1,12)
  const scene=new Scene()
  const mat=new ShaderMaterial({
    uniforms:{joints:{value:pip.palette},blink:light.blink,linkMatrices:light.linkMatrices},
    defines:{JOINT_COUNT:pip.palette.length},
    vertexShader:articulate+`
      void main(){gl_Position=projectionMatrix*modelViewMatrix*pose()*vec4(binding.w==24.?animateLid(position,uv.x):position,1.);}`,
    fragmentShader:'void main(){gl_FragColor=vec4(1.);}',
    side:DoubleSide,colorWrite:false
  })
  const actor=new Mesh(pip.shadowGeometry,mat)
  actor.frustumCulled=false
  actor.add(pip.remiges.shadow)
  scene.add(actor)
  const resolution=1024
  const depth=new DepthTexture(resolution,resolution,UnsignedIntType)
  depth.minFilter=depth.magFilter=NearestFilter
  const rt=new WebGLRenderTarget(resolution,resolution,{depthTexture:depth,depthBuffer:true,stencilBuffer:false})
  const center=new Vector3()
  function render(renderer,f,quality){
    if(!quality){
      light.penumbra.value=0
      return
    }
    const span=pip.remiges.mesh.visible?3.32:2.53
    if(lens.right!==span){
      lens.top=lens.right=span
      lens.bottom=lens.left=-span
      lens.updateProjectionMatrix()
    }
    actor.geometry=quality>1?pip.geometry:pip.shadowGeometry
    actor.position.copy(pip.mesh.position)
    actor.quaternion.copy(pip.mesh.quaternion)
    center.copy(f.p).addScaledVector(f.y,1.334)
    lens.position.copy(center).addScaledVector(light.sun.value,6)
    lens.lookAt(center)
    lens.updateMatrixWorld()
    light.sunSpace.value.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse)
    const before=renderer.getRenderTarget()
    renderer.setRenderTarget(rt)
    renderer.render(scene,lens)
    renderer.setRenderTarget(before)
    light.penumbra.value=.0023
    light.sunlight.value=depth
  }
  return render
}
