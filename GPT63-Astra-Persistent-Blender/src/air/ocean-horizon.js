export const horizonSea=`
vec3 ocean(vec3 ray){
  float t=max(.1,cameraPosition.y)/max(-ray.y,.0001);
  vec2 p=cameraPosition.xz+ray.xz*t;
  float tm=mod(seconds,4800.);
  vec2 flow=vec2(.71,-.41)*tm;
  vec2 far=texture2D(weather,(p+flow)/806.).rg;
  vec2 m=texture2D(weather,(p+flow*2.)*vec2(.028,.057)).rg;
  vec2 q=texture2D(weather,(p-flow)*vec2(.075,.181)+m*.09).rg;
  vec2 hi=texture2D(weather,(p+flow*.81)*vec2(.15,.49)+q*.089).rg;
  vec2 slope=(m-.48)*.32+(q-.48)*.30+(hi-.48)*.11;
  vec3 N=normalize(vec3(slope.x,1.,slope.y));
  vec3 ref=reflect(ray,N);
  float glint=max(0.,dot(ref,sun));
  float blaze=pow(glint,162.);
  float fres=pow(1.-max(.0,-dot(ray,N)),4.);
  float patchwork=smoothstep(.18,.89,far.r+.135*far.g);
  vec3 water=mix(deep,lagoon,.13+.55*patchwork+.16*m.r+.141*q.r);
  float crest=smoothstep(.682,.82,.52*q.r+.24*m.r+.24*hi.r);
  water=mix(water,cloudLight,crest*.57);
  vec3 reflection=mix(horizon,low,smoothstep(.02,.7,ref.y));
  water=mix(water,reflection,.72*fres+.041);
  water+=sunColor*(.09*pow(glint,12.)+.45*blaze+1.02*pow(glint,859.));
  return mix(water,horizon,(1.-exp(-t/(rangeFog*2.6)))*.85+.15*(1.-smoothstep(.0,.21,-ray.y)));
}
`
