export const optics=`
uniform sampler2D lensWorld;
uniform mat4 lensPlane;
uniform float lensAmount;
vec3 glassWorld(vec3 R,float rough){
  vec3 sky=environment(R,rough);
  if(lensAmount<.001)return sky;
  vec4 h=lensPlane*vec4(R,0.);
  vec2 q=h.xy/max(h.w,.001);
  float confidence=smoothstep(.285,.526,h.w)*(1.-smoothstep(.73,.962,max(abs(q.x),abs(q.y))));
  float level=max(.43,log2(max(1.,rough*rough*93.)));
  vec3 exterior=textureLod(lensWorld,q*.5+.5,level).rgb;
  return mix(sky,linearize(exterior),.871*lensAmount*confidence);
}
`
