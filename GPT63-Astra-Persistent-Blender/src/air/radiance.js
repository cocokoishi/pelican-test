export const domes=`
uniform sampler2D daySky,duskSky,nightSky;
uniform vec3 skyWeights,skyAngle;
uniform vec3 fieldOrder[9];
uniform vec3 secondaryLight,secondaryColor;
vec3 projectedLight(vec3 N){
  vec2 xz=normalize(sun.xz+vec2(.00001));
  float x=dot(xz,N.xz),y=N.y,z=dot(vec2(-xz.y,xz.x),N.xz);
  vec3 E=fieldOrder[0]+x*fieldOrder[1]+y*fieldOrder[2]+z*fieldOrder[3];
  E+=x*y*fieldOrder[4]+y*z*fieldOrder[5]+z*x*fieldOrder[6];
  return max(vec3(.025),E+(x*x-z*z)*fieldOrder[7]+(3.*y*y-1.)*fieldOrder[8]);
}
vec3 radiance(vec3 logRGB){return (exp2(5.*logRGB)-1.)*(1./3.);}
float alt(float h,float k){return clamp(h*(1.+k)/(1.+h*k),.001,.999);}
vec3 lightProbe(vec3 d,float level,float clipLand){
  float angle=atan(d.z,d.x)*.159154943-skyAngle.x;
  float e=asin(clamp(d.y,-1.,1.))*.636619772;
  float elev=clipLand>0.?max(.044+.96*e,.043):e;
  vec3 c=vec3(0.);
  if(skyWeights.x>.0){
    float b=elev>0.?alt(elev,skyAngle.y):elev;
    c+=skyWeights.x*radiance(textureLod(daySky,vec2(angle+.65186,b*.5+.5),level).rgb)*.933;
  }
  if(skyWeights.y>.0){
    vec3 dusk=radiance(textureLod(duskSky,vec2(angle+.61194,alt(max(.0,e),skyAngle.z)),level).rgb);
    c+=skyWeights.y*mix(vec3(.116,.091,.062),dusk,smoothstep(-.131,.007,e));
  }
  if(skyWeights.z>.0)
    c+=skyWeights.z*radiance(textureLod(nightSky,vec2(angle+.60108,elev*.5+.5),level).rgb)*1.04;
  return c;
}
vec3 skyLight(vec3 d,float level){return lightProbe(d,level,1.);}
vec3 environment(vec3 r,float roughness){
  float mip=clamp(9.1+2.62*log2(max(.042,roughness)),0.,9.);
  return lightProbe(r,mip,0.);
}
`
