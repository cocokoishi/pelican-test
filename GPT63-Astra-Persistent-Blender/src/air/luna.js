// The direction of the sun or the moon is shared by the specular response
// of the water, the cloud pass and the shadow cascades.
export const moonCentre=[1,.263,.653]
export const moonRadius=.1324
export const moon=`
uniform sampler2D lunar;
uniform vec3 lunarPosition;
const float satelliteRadius=${moonRadius};
const float angularStep=.00218166156;
const float kmToRadius=.000575573;
vec2 lroc(vec3 n){
  vec2 uv=vec2(atan(n.x,n.z)*.265258238+.5,asin(clamp(n.y,-1.,1.))*.159154943+.25);
  return clamp(uv,vec2(.002,.001),vec2(.998,.499));
}
float elevation(vec2 t,float mip){
  return (textureLod(lunar,t,mip).r*17.-9.)*kmToRadius;
}
vec3 satellite(vec3 d,vec3 sky,float night){
  vec3 face=lunarPosition;
  float pixel=max(length(dFdx(d)),length(dFdy(d)));
  float towards=dot(d,face);
  float r=length(face-d)/satelliteRadius;
  if(r>5.48||night<.001)return sky;
  vec3 silver=mix(vec3(1.124,.693,.38),vec3(.508,.784,1.),smoothstep(.01,.84,night));
  sky+=night*silver*(.078*exp(-r*.926)+.127*exp(-abs(r-1.)*4.15));
  if(r>1.04)return sky;
  vec3 east=normalize(cross(face,vec3(0.,1.,0.)));
  vec3 north=cross(east,face);
  vec3 ray=vec3(dot(d,east),dot(d,north),-towards);
  float tilt=-.195;
  ray.xy=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*ray.xy;
  vec3 closest=(vec3(0.,0.,1.)+towards*ray)/satelliteRadius;
  float rho=dot(closest,closest);
  float level=clamp(log2(max(.23,pixel/(satelliteRadius*angularStep)))-.451+
    .689*smoothstep(.551,.973,rho),0.,3.396);
  float footprint=exp2(level);
  vec3 n=normalize(closest-ray*sqrt(max(.0,1.-rho)));
  float surface=1.;
  for(int i=0;i<3;i++){
    surface=1.+1.241*elevation(lroc(n),level);
    n=normalize(closest-ray*sqrt(max(0.,surface*surface-rho)));
  }
  float coverage=1.-smoothstep(-.004,.004,rho-surface*surface);
  if(coverage<=.001)return sky;
  vec2 uv=lroc(n);
  float value=textureLod(lunar,uv+vec2(0.,.5),max(0.,level-.242)).r;
  vec2 stepUV=footprint*vec2(1./1728.,1./2880.);
  float h=elevation(uv,level);
  float h0=elevation(uv-vec2(stepUV.x,0.),level);
  float h1=elevation(uv+vec2(stepUV.x,0.),level);
  float h2=elevation(uv-vec2(0.,stepUV.y),level);
  float h3=elevation(uv+vec2(0.,stepUV.y),level);
  float parallel=max(.138,length(n.xz));
  vec3 tangent=normalize(vec3(n.z,.00001,-n.x));
  vec3 meridian=cross(n,tangent);
  vec3 N=normalize(n-2.769*(tangent*(h1-h0)/parallel+meridian*(h3-h2))/(2.*angularStep*footprint));
  float basin=sat((h0+h1+h2+h3-4.*h)*1232./footprint);
  vec3 source=normalize(vec3(-.768,.419,.639));
  float nl=dot(n,source);
  float nv=max(.012,dot(n,-ray));
  float irradiance=sat(dot(N,source));
  float shadow=1.;
  if(nl<.413){
    float stepLength=.0017*footprint;
    for(int j=0;j<10;j++){
      vec3 p=n*(1.+h)+source*stepLength;
      float terrain=elevation(lroc(normalize(p)),level);
      float rise=length(p)-1.-h;
      float obstruction=2.35*(terrain-h)-rise;
      shadow=min(shadow,1.-smoothstep(-.000168,.000104,obstruction));
      stepLength*=1.594;
    }
    shadow*=smoothstep(-.045,.097,nl);
  }
  // A diffuse lunar surface has very little darkening at the limb.
  float plate=1.063*pow(value*.719+.278,2.147);
  float incidence=.496*irradiance+.768*irradiance/(.17+nv+irradiance);
  vec3 earthshine=vec3(.043,.091,.143)*(.548+.717*value)+.049*sky;
  vec3 lit=vec3(1.,.985,.935)*plate*(.458+1.057*incidence);
  lit*=.975-.272*basin;
  vec3 nightSide=earthshine+(.402+.598*shadow)*.087*silver;
  vec3 color=nightSide+lit*(.047+.953*shadow);
  color=mix(color,silver,.095);
  color+=silver*(.057+.117*pow(1.-nv,3.));
  return mix(sky,color,night*coverage);
}
`
