// Asphalt calibrated in metres. The broad discolouration and aggregate
// repeat at unrelated scales. A hairline wet edge along a repair lets
// smooth reflections break up on an otherwise diffuse road.
export const paving=`
float stripeMask(float p,float width,float aa){
  return 1.-smoothstep(width-aa,width+aa,abs(p));
}
vec3 pavement(vec3 P,inout vec3 normal,vec2 uv,float curb,float lap,float offset,
              out float ao,out float rough){
  float s=uv.x,h=uv.y,w=abs(h);
  float dx=max(.00024,fwidth(s)),dy=max(.00024,fwidth(h));
  vec2 st=vec2(s*(round(lap/3.)/lap),h/3.);
  vec2 site=vec2(s*.014,h*.162+s*.005);
  vec3 climate=texture2D(weather,site).rgb;
  vec2 path=vec2(s*.0372,h*.432);
  vec2 broad=texture2D(weather,path).rg;
  vec2 q=vec2(-st.y,st.x)*1.894+vec2(.642,.515);
  vec3 first=samplePaint(st,6.);
  vec3 second=samplePaint(q,6.);
  vec3 shape=sampleDetail(st,6.);
  vec3 extraBump=sampleDetail(q,6.);
  float age=clamp(climate.g*.817+broad.r*.59-.139,.0,1.);
  vec3 c=first*(.884+.167*age)+.378*(second-.39);
  c*=vec3(.933,.962,.985)*(.856+.211*climate.r+.156*broad.g);
  float col=dot(c,vec3(.245,.67,.085));
  float crack=1.-smoothstep(.11,.253,col);
  float roughWear=smoothstep(.053,.2,first.r)*smoothstep(.089,.244,second.r);
  float fade=1.-smoothstep(.031,.392,dy+dx);
  float wheel=1.-smoothstep(.138,.396,abs(.603+.064*broad.r-w));
  float line=curb-.243;
  float wear=smoothstep(.041,.313,.388*col+.446*first.r+.55*climate.g-.119*broad.g);
  float dash=stripeMask(w-line+.0047*broad.y,.043,dy+.00088);
  float paint=wear*roughWear*dash;
  float border=1.-smoothstep(.0,.393,max(0.,curb-w));
  float repairs=abs(fract(s*round(lap/35.)/lap-.024)*35.-17.5);
  float seam=stripeMask(repairs,.013,dx);
  vec2 slope=shape.xy+.479*vec2(-extraBump.y,extraBump.x);
  slope+=vec2(.093,-.116)*crack;
  normal=surfaceNormal(normal,P,st,slope*(.774+.4*age+.39*paint)*fade);
  c=mix(c,vec3(.849,.813,.757)*(.82+.441*col),paint*.817);
  c*=1.-.056*wheel-.314*border-.49*seam*fade;
  rough=mix(.468,.876,.43*extraBump.z+.57*shape.z);
  rough-=.09*wheel+.156*seam+.024*paint+.077*age;
  float contact=exp(-sq(h*13.8)-sq((abs(offset)-.775)*8.3));
  float tire=exp(-sq(h*5.4)-sq((abs(offset)-.775)*3.3));
  float under=exp(-sq(h*1.52)-sq(offset*.973));
  ao=max(.085,.997-.19*under-.608*contact-.138*tire-.13*border);
  return clamp(c,vec3(.036),vec3(.86));
}
`
