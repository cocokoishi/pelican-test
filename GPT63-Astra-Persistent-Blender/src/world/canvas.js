// Embossed sailcloth and the painted wood of the moored fleet. Texture
// coordinates follow the seams as the sails breathe and vessels roll.
export const canvasFinish=`
float joinery(float v,float width){
  float edge=abs(fract(v+.5)-.5);
  float aa=max(.001,.51*fwidth(v));
  return (1.-smoothstep(width-aa,width+aa,edge))*(1.-smoothstep(.15,.79,aa));
}
float strip(float u,float centre,float width){
  float aa=max(.00001,.518*fwidth(u));
  return 1.-smoothstep(width-aa,width+aa,abs(u-centre));
}
vec2 livery(vec2 meters,float size,float stamp){
  vec2 face=meters/size+.5;
  vec2 edge=abs(face-.5);
  vec2 uv=vec2((face.x+stamp)*.125,face.y*.25);
  vec2 mark=texture(inkSheet,uv).rg;
  return mark*step(max(edge.x,edge.y),.495);
}
vec3 sailcloth(vec3 p,inout vec3 n,vec3 V,vec2 q,bool foresail){
  float u=q.x,t=q.y;
  float j=foresail?1.:0.;
  vec3 real=cross(dFdx(point),dFdy(point));
  if(dot(real,n)<0.)real=-real;
  n=normalize(.312*normalize(real+1.e-12*n)+.688*n);
  if(dot(n,V)<0.)n=-n;
  vec2 coord=vec2(u*(1.-t)*4.64,t*(10.11-.429*j));
  vec2 uv=coord*vec2(.62,.49);
  float weave=grey(samplePaint(uv,8.));
  vec3 warp=sampleDetail(uv,8.);
  vec2 weathering=texture(weather,coord*.097).rg;
  vec3 cotton=mix(vec3(.906,.829,.729),vec3(1.,.992,.924),.28+.729*weathering.x);
  float bolt=joinery(t*(12.-j)+.135*sin(u*3.14),.012);
  float panel=joinery((u+.036*sin(t*9.))*4.,.0053);
  float stripe=strip(t,.119+.028*j,.033)+strip(t,.169+.028*j,.0054);
  float corner=smoothstep(.784-.046*j,.798-.046*j,t);
  float hem=strip(u,.976,.024)+strip(u,.013,.013);
  float hemstitch=strip(u,.953,.0031);
  float reinforcement=1.-smoothstep(.217,.239,length(vec2(u*4.64,coord.y)));
  reinforcement+=1.-smoothstep(.294,.312,length(vec2((1.-u)*4.64,coord.y)));
  vec2 tag=livery(vec2((.49-u)*(1.-t)*4.64,(t-.616)*10.21),1.528,0.);
  vec2 code=livery(vec2((.514-u)*(1.-t)*4.64,(t-.422)*10.21),1.311,1.);
  float letter=max(tag.r,code.r)*(1.-j);
  float badge=sat(.86*tag.g+.94*code.g)*(1.-j);
  float batten=strip(t,.669,.0032)+strip(t,.4921,.0034)+strip(t,.321,.0033);
  float cleat=batten*smoothstep(.281,.4,u)*(1.-j);
  float accent=sat(corner+.94*stripe+.318*hem+.65*reinforcement+letter+badge);
  vec3 sail=mix(cotton,p,accent);
  float highlight=strip(t,.77-.048*j,.0049);
  sail=mix(sail,vec3(.934,.649,.199),sat(highlight+hemstitch+.126*badge));
  float width=1.-smoothstep(.083,.22,fwidth(u));
  float folds=sin(198.*u+17.*sin(t*8.513)+.687*sin(t*37.))*.009*width;
  float snug=.98-.081*panel-.18*bolt-.116*cleat-.113*hem;
  float spar=mix(.842,1.,smoothstep(.011,.081,u));
  n=surfaceNormal(n,point,uv,warp.xy*.218);
  return sail*snug*spar*(.858+.321*weave+.105*weathering.y+folds);
}
vec3 topsides(vec3 paint,inout vec3 n,out float finish){
  vec2 p=local*vec2(10.18,1.74);
  vec2 uv=p*vec2(.18,1.02);
  vec3 grain=sampleDetail(uv,4.);
  vec2 stain=texture(weather,p*vec2(.481,.147)).rg;
  float strake=joinery(local.y*11.,.016);
  float chip=smoothstep(.764,.862,stain.x*.666+.61*grain.z);
  float white=strip(local.y,.589,.025)+strip(local.y,.883,.0042);
  float gold=strip(local.y,.893,.0083);
  float anti=1.-smoothstep(.481,.493,local.y);
  vec3 color=mix(paint,vec3(.914,.878,.751),sat(white));
  color=mix(color,vec3(.933,.576,.138),gold);
  color=mix(color,vec3(.473,.117,.086),anti);
  color=mix(color,vec3(.511,.322,.241),chip*.24);
  color*=.946-.114*strake+.098*stain.y;
  float wet=1.-smoothstep(.031,.429,point.y-.12*stain.x);
  finish=.318+.048*grain.z-.141*wet;
  n=surfaceNormal(n,point,uv,grain.xy*.078);
  return color*(1.-.12*wet);
}
`
