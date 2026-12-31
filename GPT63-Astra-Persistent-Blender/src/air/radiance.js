export const domes=`
uniform sampler2D daySky,duskSky,nightSky;
uniform vec3 skyWeights,skyAngle;
uniform vec3 secondaryLight,secondaryColor;
vec3 radiance(vec3 logRGB){return (exp2(5.*logRGB)-1.)*(1./3.);}
float alt(float h,float k){return clamp(h*(1.+k)/(1.+h*k),.001,.999);}
vec3 skyLight(vec3 d,float level){
  float angle=atan(d.z,d.x)*.159154943-skyAngle.x;
  float e=asin(clamp(d.y,0.,1.))*.636619772;
  vec3 c=vec3(0.);
  if(skyWeights.x>.0)
    c+=skyWeights.x*radiance(textureLod(daySky,vec2(angle+.5951,alt(e,skyAngle.y)),level).rgb)*vec3(.84,1.051,1.19);
  if(skyWeights.y>.0)
    c+=skyWeights.y*radiance(textureLod(duskSky,vec2(angle+.61194,alt(e,skyAngle.z)),level).rgb)*vec3(1.29,.724,.54);
  if(skyWeights.z>.0)
    c+=skyWeights.z*radiance(textureLod(nightSky,vec2(angle+.43,alt(e,.0)),level).rgb)*vec3(.029,.047,.129);
  return c;
}
vec3 environment(vec3 r,float roughness){
  float mip=clamp(9.1+2.62*log2(max(.042,roughness)),0.,9.);
  vec3 up=skyLight(vec3(r.x,abs(r.y),r.z),mip);
  vec3 ground=mix(vec3(.098,.142,.156),vec3(.061,.11,.137),-r.y);
  ground*=mix(1.,.16,skyWeights.z);
  vec3 seaReflection=mix(ground,up,exp(-6.2*abs(r.y))*.69+.079);
  return mix(seaReflection,up,smoothstep(-.041-roughness*.7,.038+roughness*.45,r.y));
}
`
