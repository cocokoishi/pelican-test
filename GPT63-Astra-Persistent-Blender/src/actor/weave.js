// Jacquard motif and turned hems in the original pattern coordinates. The
// direction of the sheen comes from the deformed surface at this instant.
export const weave=`
float piping(float x,float centre,float width){
  float aa=max(.00012,.57*fwidth(x));
  return 1.-smoothstep(width-aa,width+aa,abs(x-centre));
}
vec3 cravat(vec3 pigment,vec3 P,vec3 rest,vec2 uv,vec3 N,vec3 V,float ao,float shade,bool tail){
  float border=min(uv.y,1.-uv.y);
  float loose=tail?1.:0.;
  vec2 patternUV=uv*mix(vec2(1.09,.163),vec2(1.534,.165),loose);
  float pitch=max(length(dFdx(patternUV)),length(dFdy(patternUV)));
  float crisp=1.-smoothstep(.0012,.0056,pitch);
  float detail=1.-smoothstep(.0043,.019,pitch);
  float shadeNoise=noise(rest*47.);
  float threadNoise=noise(rest*422.);
  float spun=noise(rest*217.);
  vec2 printUV=vec2(.501-(uv.x-.848)*11.43,.5+(uv.y-.5)*1.273);
  vec2 punch=inks(vec2(printUV.x*.125,printUV.y),3.);
  float badge=piping(printUV.x,.5,.478)*piping(printUV.y,.5,.478)*loose;
  float ramie=sat(.689*piping(border,.022,.007)+.84*piping(border,.046,.005));
  float edgeMark=ramie*(.267+.733*loose);
  float hem=piping(uv.x,.759,.0041)+piping(uv.x,.773,.0019)+piping(uv.x,.944,.0031);
  float embroidery=sat(hem*loose+edgeMark+punch.x*badge);
  float outline=punch.y*badge;
  float stitch=piping(border,.019,.0085);
  float needle=sin(1667.*uv.x);
  float cable=.74+.26*needle;
  stitch*=cable*crisp;
  // Subtle diamond twill with the same repeat on both faces.
  vec2 q=vec2(patternUV.x+patternUV.y,patternUV.x-patternUV.y)*24.1;
  float diamond=piping(abs(fract(q.x+.5)-.5),.0,.049)
              +piping(abs(fract(q.y+.5)-.5),.0,.049);
  vec2 loom=patternUV*4.551;
  float threads=dot(samplePaint(loom,8.),vec3(.375,.477,.148));
  vec2 fibres=sampleDetail(loom,8.).xy;
  float rib=cos(698.*patternUV.y+4.*spun)*crisp;
  vec3 red=pigment*(.76+.13*shadeNoise+.097*threadNoise+.674*threads);
  red*=.971+.066*diamond*detail+.029*rib;
  red.rgb*=vec3(1.,.868,.794);
  float hemTint=1.-smoothstep(.051,.081,border);
  red=mix(red,vec3(.481,.029,.022),.248*hemTint);
  float trim=max(embroidery,outline);
  vec3 gold=mix(vec3(.976,.588,.214),vec3(1.,.89,.632),sat(.273+.471*embroidery+.19*spun));
  vec3 base=mix(red,gold,trim*(.838+.126*threads));
  base+=vec3(.167,.058,.017)*stitch;
  float h=(.000173*spun+.000043*rib+.00021*trim+.00053*stitch)*crisp;
  vec3 normal=surfaceNormal(N,P,loom,fibres*.416);
  normal=emboss(P,normal,h,.713);
  float nv=sat(dot(N,V));
  float rough=.537+.122*threads-.114*trim+.053*shadeNoise;
  float light=max(.251+.749*ao,tail?.592:.38);
  vec3 result=pbr(linearize(base),normal,V,light,shade,.133*trim,rough,.316,.096*trim);
  // A broad backlit lobe from the long floats on the face of the weave.
  vec3 f=dFdx(P)*dFdy(patternUV.y)-dFdy(P)*dFdx(patternUV.y);
  vec3 tangent=f*inversesqrt(max(1.e-23,dot(f,f)));
  vec3 halfVector=normalize(V+sun);
  float alignment=sq(dot(tangent,halfVector));
  float nap=pow(sat(1.-alignment),8.4);
  float grazing=pow(1.-nv,2.91);
  float burn=pow(.5-.5*clamp(dot(V,sun),-1.,1.),3.);
  float through=burn*(.791+.209*loose)*(.56+.44*(1.-trim));
  vec3 key=directTint()*(1.-.937*shade);
  result+=linearize(base)*key*.358*through;
  result+=vec3(.819,.256,.206)*light*(.127*grazing+.024)*softSky(N);
  result+=vec3(1.,.677,.462)*key*light*(.027+.154*grazing)*nap;
  return result;
}
`
