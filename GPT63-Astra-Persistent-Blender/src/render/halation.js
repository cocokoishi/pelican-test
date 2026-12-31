// Direct lens light comes from the visible fraction of the sun. Evaluate
// that once per frame, looking at both opaque depth and cloud transmission.
export const iris=`
uniform sampler2D depth,mist;
uniform vec3 sunlight;
uniform float hasMist;
uniform vec2 diskSize;
void main(){
  if(sunlight.z<.01){gl_FragColor=vec4(0.);return;}
  float openFraction=0.;
  vec2 v=vec2(1.,0.);
  for(int i=0;i<48;i++){
    vec2 q=sunlight.xy+diskSize*v*sqrt((float(i)+.5)/48.);
    v=mat2(-.737369,.675491,-.675491,-.737369)*v;
    vec2 edge=min(q,1.-q);
    if(min(edge.x,edge.y)<0.)continue;
    float z=textureLod(depth,q,0.).r;
    float cloud=hasMist>.5?textureLod(mist,q,0.).a:0.;
    openFraction+=smoothstep(.999983,.999998,z)*(1.-cloud);
  }
  gl_FragColor=vec4(openFraction/48.,0.,0.,1.);
}
`

export const lensLight=`
uniform sampler2D solarMask;
uniform vec3 solarDisc;
float reflectionGhost(vec2 p,float r){
  float d=length(p);
  return 1.-smoothstep(.52*r,1.18*r,d);
}
vec3 optics(vec2 p,vec2 centre,vec3 light){
  vec2 delta=p-centre;
  float r2=dot(delta,delta);
  float visible=texture2D(solarMask,vec2(.5)).r;
  if(visible<.001)return vec3(0.);
  float rise=solarDisc.z;
  float amount=solarDisc.y*visible;
  float r=sqrt(r2)+.0001;
  float glare=.121*exp(-r2*4.29)+.054*exp(-r2*27.);
  float streak=exp(-abs(delta.y)*454.)*.095*exp(-abs(delta.x)*3.37);
  float broad=exp(-delta.y*delta.y*2388.-2.94*r2);
  vec3 color=light*(glare+streak+.036*broad);
  // Subtle eight-sided diffraction and two internal reflections.
  float angle=atan(delta.y,delta.x+.000001);
  float star=pow(.5+.5*cos(8.*angle+.334),19.);
  color+=light*star*(.047+.139*rise)*exp(-r*10.46);
  float distance2=dot(centre,centre);
  vec2 a=p+.487*centre;
  vec2 b=p+.891*centre;
  float shape=reflectionGhost(a,.059)+.32*reflectionGhost(b,.147);
  float arc=exp(-154.*abs(length(b)-.131));
  color+=vec3(.295,.616,.814)*(.026*shape+.012*arc)*smoothstep(.026,.23,distance2);
  return color*amount*(.472+.716*rise);
}
`
