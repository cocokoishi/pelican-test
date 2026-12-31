// Large-scale current in world metres. The two independent frames drift
// slowly enough that wave trains keep their shape as the viewpoint moves.
export const horizonSea=`
uniform sampler2D windSea;
const mat2 gyre=mat2(.881917,.471405,-.471405,.881917);
const mat2 counterFlow=mat2(.743145,-.669131,.669131,.743145);
vec2 current(vec2 p,float t){
  vec2 a=(p+vec2(.337,-.216)*t);
  vec2 b=gyre*(p-vec2(.124,-.171)*t);
  vec2 c=textureLod(weather,a*.0007261+vec2(.32,.496),3.25).rg;
  vec2 d=textureLod(weather,b*.0017837+c*.104,3.74).rg;
  return vec2(c.x+d.y-.92,d.x+c.y-.92);
}
vec3 ocean(vec3 ray){
  float t=max(.1,cameraPosition.y)/max(-ray.y,.0001);
  vec2 p=cameraPosition.xz+ray.xz*t;
  float tm=seconds;
  vec2 velocity=vec2(.71,-.41)*tm;
  vec2 tide=current(p,tm);
  vec2 sea=p+tide*18.1;
  vec2 shelf=texture(weather,(counterFlow*sea+velocity*.126)*.001241).rg;
  vec2 cell=textureLod(weather,(gyre*sea+velocity*.274)*.00672,3.43).rg;
  vec2 a=sea+(cell-.46)*3.78;
  vec2 drift=vec2(.806,.592)*tm;
  // Long waves travel fastest. Smaller ripples and swell cross at an
  // angle, so neither a secondary grid nor a stationary glint appears.
  vec2 m=texture(windSea,(a+drift*5.123)/341.71).rg-.5;
  vec2 q=(texture(windSea,gyre*(a+drift*3.1)/187.313).ba-.5)*gyre;
  vec2 k=(texture(windSea,counterFlow*(a+drift*1.957)/83.263).rg-.5)*counterFlow;
  vec2 small=texture(windSea,(a+drift*1.23)/41.97).ba-.5;
  vec2 rough=m*.421+q*.386+k*.337+small*.293;
  vec2 slope=rough*(.611+.517*cell.r);
  vec3 N=normalize(vec3(slope.x,1.,slope.y));
  vec3 ref=reflect(ray,N);
  float glint=sat(dot(ref,sun));
  float fres=pow(1.-sat(-dot(ray,N)),4.53);
  float shoal=smoothstep(.139,.94,.869*shelf.r+.239*shelf.g+.201*cell.r);
  vec3 water=mix(deep,lagoon,.246+.471*shoal+.091*m.r+.053*q.r);
  float crest=smoothstep(.285,.471,.821*q.r+.614*m.r+.484*k.r);
  water=mix(water,cloudLight,crest*(.087+.351*sat(.51+small.x+small.y)));
  vec3 reflection=mix(horizon,low,smoothstep(.038,.671,ref.y));
  water=mix(water,reflection,.766*fres+.037);
  // In the distance a single pixel covers many capillary waves. Broaden
  // and conserve the glint instead of flashing a subpixel highlight.
  float footprint=length(fwidth(p));
  float blur=1./(1.+.362*footprint);
  float blaze=pow(glint,51.+152.*blur);
  float sparkle=pow(glint,152.+873.*blur);
  water+=sunColor*(.091*pow(glint,12.)+.458*blaze*(.393+.607*blur)+1.18*sparkle*blur);
  return mix(water,horizon,(1.-exp(-t/(rangeFog*2.6)))*.85+.15*(1.-smoothstep(.0,.21,-ray.y)));
}
`
