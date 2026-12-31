// Natural coastal relief. The large aerial textures describe tens of
// metres of talus, moss and outcrops. A smaller projection controls
// mineral detail on steep faces without repeating an entire cliff.
export const alpine=`
uniform sampler2D mountainData;
vec3 highlands(inout vec3 n,inout float rough,inout float ao,float close){
  vec4 relief=texture(mountainData,local);
  vec2 slope=(relief.rg*255.-128.)/127.;
  vec3 base=normalize(vec3(slope.x,sqrt(max(.0001,1.-dot(slope,slope))),slope.y));
  vec3 orient=normalize(mix(n,base,.777));
  ao=.371+.629*relief.b;
  vec2 fracture=texture(weather,point.xz*.00261+point.y*vec2(-.00107,.00086)).rg;
  vec2 mineral=texture(weather,point.xz*.0187+point.y*vec2(.0073,.0093)).rg;
  vec3 q=point;
  q.xz+=fracture*6.461;
  q.y+=q.x*.139-q.z*.094+3.692*fracture.r+mineral.r*.964;
  vec3 facet,vein;
  float shine,matte;
  vec3 flint=outcrop(q*vec3(.018,.021,.017),orient,3.,facet,shine);
  vec3 chalk=outcrop(q*vec3(.047,.051,.044),orient,1.,vein,matte);
  vec3 stone=mix(chalk,flint,.444+.24*mineral.r);
  stone*=mix(vec3(.681,.713,.729),vec3(1.21,1.149,1.02),fracture.r);
  stone=mix(vec3(grey(stone)),stone,.647);
  // Two unrelated aerial surveys and a warped drainage mask. Grass grows
  // only on shelves gentle enough to retain soil above high water.
  vec2 plan=q.xz+q.y*vec2(.317,.173);
  vec2 aerial=mat2(.909,-.417,.417,.909)*plan;
  vec3 broken=samplePaint(aerial/77.8,2.);
  vec3 sward=samplePaint(plan/31.5,10.);
  vec3 turf=mix(broken*vec3(.884,.995,.921),sward*vec3(.969,1.168,.991),.17+.709*fracture.g);
  float rain=relief.a*.213+.156*mineral.y;
  float scree=grey(flint)*.191+fracture.y*.186+mineral.x*.153;
  float elevation=point.y+21.*fracture.x+11.3*mineral.r;
  float pasture=smoothstep(.56,.941,orient.y+scree-rain+.155*relief.b);
  pasture*=smoothstep(.811,7.5,elevation-17.*fracture.r)*(1.-smoothstep(231.,414.,elevation));
  turf*=vec3(.977,1.088,1.036)*(.626+.781*fracture.r+.254*mineral.g);
  float damp=1.-smoothstep(.895,4.229,point.y+.786*fracture.r+1.27*mineral.g);
  vec3 c=mix(stone,turf,pasture);
  c*=.946+.247*mineral.g-.158*relief.a;
  c*=1.-.347*damp;
  vec3 grain=mix(facet,vein,.371+.194*close);
  n=tangentSlope(orient,grain,.913);
  rough=.571+.39*shine-.186*damp;
  return clamp(c,vec3(.042),vec3(.912));
}
`
