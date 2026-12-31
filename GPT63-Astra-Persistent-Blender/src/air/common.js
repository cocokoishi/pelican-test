export const directLight=`
uniform vec3 sun;
uniform sampler2D weather;
float sat(float f){return clamp(f,0.,1.);}
float sq(float x){return x*x;}
`
export const medium=`
uniform vec3 high,low,horizon,sunColor,cloudShade,cloudLight,deep,lagoon,haze;
uniform float seconds,rangeFog,stars,eyeCloud;
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
vec3 hazeAt(vec3 d){
  float e=clamp(d.y,-.3,.74);
  vec3 f=mix(haze,horizon,.54*exp(-3.7*abs(e)));
  f=mix(f,deep,.52*smoothstep(.04,.57,-e));
  f=mix(f,low,.73*smoothstep(.1,.73,e));
  return mix(f,sunColor,.41*pow(max(0.,dot(d,sun)),6.));
}
float fogAt(float l){
  float a=l/rangeFog;
  return 1.-exp2(-1.167*(a+.21*a*a)-eyeCloud*(1.-exp(-l*.00437)));
}
vec3 aerial(vec3 color,vec3 p){
  vec3 ray=p-cameraPosition;
  float t=length(ray);
  return mix(color,hazeAt(ray/max(.001,t)),fogAt(t));
}
`
export const air=directLight+medium
