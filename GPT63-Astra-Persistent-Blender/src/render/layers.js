import {CustomBlending,OneFactor,OneMinusSrcAlphaFactor,SrcAlphaFactor,ZeroFactor} from 'three'

// The scene's alpha holds the coverage of the moving rider. Neither a
// light halo nor a transparent spray overlay may change that mask.
export const luster={transparent:true,depthWrite:false,blending:CustomBlending,
  blendSrc:OneFactor,blendDst:OneFactor,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor}
export const gauze={...luster,blendSrc:SrcAlphaFactor,blendDst:OneMinusSrcAlphaFactor}

// Close airborne particles, lens glints and running lights are composited
// after resolving the long cloud ray. In this pass depth comes from the
// resolved opaque target. The direct path uses the normal depth test.
export const softDepth=`
uniform sampler2D layerDepth;
uniform bool resolved;
float visibleThrough(float width){
  if(!resolved)return 1.;
  float z=texelFetch(layerDepth,ivec2(gl_FragCoord.xy),0).r;
  if(z<gl_FragCoord.z)discard;
  float scene=.055/(1.-z*(1.-.055/3200.));
  return smoothstep(0.,width,scene-1./gl_FragCoord.w);
}
`

export function layerUniforms(){
  return {layerDepth:{value:null},resolved:{value:false}}
}
