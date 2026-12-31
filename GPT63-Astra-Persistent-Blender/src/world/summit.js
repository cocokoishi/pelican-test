// The channel, relief normals, sediment and accessibility all come from
// the same simulation. The two cliff projections have different scales so
// that the long geological joints survive right up to the treeline.
export const alpine=`
uniform sampler2D mountainData;
vec3 highlands(inout vec3 n,inout float rough,inout float ao,float close){
  vec4 relief=texture(mountainData,local);
  vec2 slope=(relief.rg*255.-128.)/127.;
  vec3 base=normalize(vec3(slope.x,sqrt(max(.0001,1.-dot(slope,slope))),slope.y));
  vec3 N=normalize(mix(n,base,.842));
  ao=.287+.713*relief.b;
  vec2 fault=texture(weather,(point.xz+point.y*vec2(.186,-.327))*.00481).rg;
  vec2 lichen=texture(weather,point.xz*.0187+point.y*vec2(.0173,.0213)).rg;
  vec3 q=point;
  q.y+=q.x*.216-q.z*.074+fault.r*5.981+lichen.r*1.412;
  vec3 detail1,detail2;
  float gloss1,gloss2;
  vec3 boulder=outcrop(q*vec3(.073,.064,.057),N,1.,detail1,gloss1);
  vec3 schist=outcrop(q*vec3(.187,.29,.19),N,0.,detail2,gloss2);
  float mineral=smoothstep(.329,.815,lichen.y*.29+fault.x*.527+.39*schist.g);
  vec3 rock=mix(boulder*vec3(.836,.925,.995),schist*vec3(.981,.997,1.037),mineral*.789);
  rock*=vec3(.588,.639,.788)+.713*boulder;
  float flakes=sampleDetail(q.xz*.233,2.).g;
  float ice=point.y+22.*fault.x+13.4*lichen.r+14.*N.z-9.*N.x;
  float scree=rock.g*.86+lichen.g*.36+.177*schist.b;
  float steep=N.y*.961+scree*.384+relief.b*.097+.061*flakes;
  float line=.92-.00368*(ice-113.);
  float snow=smoothstep(line-.163,line+.061,steep);
  snow*=smoothstep(86.,143.,ice);
  float place=steep-.33*fault.g+.194*lichen.x-.27*relief.a;
  float forest=(1.-smoothstep(46.,116.,ice))*smoothstep(.557,.976,place);
  forest*=smoothstep(1.,7.,point.y+2.41*lichen.x);
  vec3 grasses=samplePaint(point.xz*.062,2.);
  vec3 grass=mix(vec3(.051,.186,.133),vec3(.346,.444,.186),fault.g*.7+.226*lichen.x);
  grass*=.626+grasses.g*.79;
  float tide=1.-smoothstep(.682,5.561,point.y+lichen.x*2.);
  rock*=1.-.242*relief.a;
  rock=mix(rock,grass,forest);
  vec3 silt=vec3(.514,.493,.423)*(.832+.47*grasses.r);
  rock=mix(rock,silt,tide*smoothstep(.346,.719,N.y));
  rock=mix(rock,vec3(.071,.129,.133),tide*.477);
  float shade=.781+.217*relief.b;
  vec3 powder=mix(vec3(.691,.827,.876),vec3(1.11,1.079,.986),shade);
  powder*=.884+.142*lichen.x+.035*flakes;
  vec3 flint=mix(detail1,detail2,.251+.224*close);
  n=normalize(N+(.916-.783*snow)*flint);
  rough=mix(.416+.398*gloss1,.687,snow)-.212*tide;
  return mix(rock,powder,snow);
}
`
