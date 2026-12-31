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

vec3 crownGlass(vec3 P,vec3 rest,vec2 uv,vec3 N,vec3 V,float ao,float shadow){
  vec2 q=(uv-.5)*2.;
  float r=length(q);
  float clear=1.-smoothstep(.004,.022,max(length(dFdx(rest)),length(dFdy(rest))));
  float cut=1.-smoothstep(.001,.006,fwidth(r)*.153);
  float run=noise(rest*44.);
  float dust=noise(rest*451.);
  float fine=noise(rest*739.);
  float pits=smoothstep(.864,.936,dust)*smoothstep(.552,.762,fine);
  float etch=noise(vec3(q.x*.82,q.y*491.+9.1*sin(q.x*1.648+q.y),rest.z*317.));
  float mark=smoothstep(.781,.919,etch)*smoothstep(.573,.81,run);
  float blemish=(pits+.143*mark)*clear;
  float lip=smoothstep(.89,.992,r);
  float rough=.069+.108*lip+.04*(1.-cut)+.11*blemish;
  N=emboss(P,N,.000004*fine+.000078*blemish+.00008*run,cut*.56);
  float nv=sat(dot(N,V));
  vec3 R=reflect(-V,N);
  // Polarised highlights shift from blue at the centre to warmer copper
  // near the brass seat. A weaker displaced image comes from the back face.
  float angle=sqrt(max(.0,1.-(1.-nv*nv)/2.31));
  vec3 film=.5+.5*cos(14.16*angle*vec3(.82,1.,1.18)+vec3(3.01,.15,.914));
  vec3 F=fresnel(vec3(.069,.104,.121)+film*vec3(.051,.069,.064),nv);
  vec3 front=glassWorld(R,rough)*F;
  vec3 inside=refract(-V,N,.65789);
  vec3 rear=normalize(N+.045*(inside+N*angle));
  vec3 ghost=normalize(reflect(-V,rear));
  float path=.78/max(.56,angle);
  vec3 tint=exp(-vec3(3.87,1.386,1.163)*path);
  vec3 through=tint*environment(ghost,.131)*(.178+.181*nv);
  vec3 dome=tint*vec3(.063,.111,.167)*softSky(N);
  vec3 reflected=front+through+dome;
  float rim=1.-smoothstep(.02,.059,abs(r-.952));
  reflected=mix(reflected,vec3(.206,.118,.049)*softSky(N),.384*rim);
  reflected*=.941+.059*run-.078*blemish-.433*lip;
  reflected+=vec3(.161,.173,.17)*blemish;
  float alignment=sat(dot(R,sun));
  float fire=exp(-731.*(1.-alignment));
  float inner=exp(-1296.*(1.-sat(dot(ghost,sun))));
  vec3 glint=directTint()*(1.-shadow)*(fire*4.411+inner*.618*tint);
  float hair=piping(r,.929,.0051);
  reflected+=vec3(.177,.114,.065)*hair*linearize(fillTint);
  return reflected*max(.87,ao)+glint;
}
vec3 flightBadge(vec3 p,inout vec3 N,vec3 P,vec3 enamel,out float metal){
  vec2 q=(p.xy-vec2(.144,2.629))/.0434;
  q.x*=sign(p.z);
  vec2 uv=vec2((.5+q.x+step(p.z,0.))*.125,.5+q.y);
  vec2 motif=inks(uv,3.);
  float foil=max(motif.x,motif.y);
  float damage=noise(p*419.);
  float worn=foil*(.789+.208*damage);
  metal=.263+.687*foil;
  N=emboss(P,N,.00059*foil+.000029*damage,.61);
  return mix(enamel,vec3(.994,.757,.411),worn);
}
`
