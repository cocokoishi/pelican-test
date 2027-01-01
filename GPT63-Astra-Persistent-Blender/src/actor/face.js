import {eyeDepth,headScale} from './skull.js'
// The eye socket is expressed in the rest frame of the Blender sculpture.
// Both eyelids travel over the cornea. The edge of the bottom lid rises a
// little further, and the tiny exposed tear line closes last.
export const ocularFrame=`
vec3 normalEye(float side){return normalize(vec3(.425,.127,.901*side));}
vec3 originEye(float side){return vec3(.2245,2.556,${eyeDepth}*side);}
vec3 lateralEye(float side){return normalize(vec3(.901,0.,-.425*side));}
vec3 eyeCoordinates(vec3 p){
  float s=sign(p.z);
  vec3 N=normalEye(s),u=lateralEye(s),v=cross(N,u)*s;
  vec3 q=p-originEye(s);
  return vec3(dot(q,u),dot(q,v),dot(q,N));
}
`
export const lids=ocularFrame+`
uniform float blink;
vec3 animateLid(vec3 p,float weight){
  if(blink<.0001||weight<.001)return p;
  vec3 q=eyeCoordinates(p)/${.789*headScale};
  float height=.0037+.068*q.x-.0021*(q.x*q.x/(.032*.032));
  float t=blink*weight;
  float desired=mix(q.y,height,t);
  float shell=sqrt(max(.0,.03376*.03376-q.x*q.x-desired*desired))-.014;
  float push=max(.0,shell-q.z+.00113*weight)*smoothstep(.0,.116,t);
  float side=sign(p.z);
  vec3 n=normalEye(side);
  vec3 v=cross(n,lateralEye(side))*side;
  return p+${.789*headScale}*((desired-q.y)*v+n*push);
}
`
export const face=ocularFrame+`
// Thin bare skin between the brow and the base of the culmen.
float bareSkin(vec3 p){
  vec2 q=p.xy-vec2(.2245,2.556);
  float h=q.y+.396*q.x;
  float radius=length(vec2(q.x*(q.x<.0?1.076:.62),h*(h>0.?1.144:.937)));
  float rough=noise(p*116.)*.006+noise(p*411.)*.003;
  return (1.-smoothstep(.076,.087,radius+rough))*smoothstep(.049,.09,abs(p.z));
}
vec3 orbitalSkin(vec3 p,out float wrinkle){
  vec3 uv=eyeCoordinates(p);
  float r=length(uv.xy);
  float crinkle=noise(p*101.)+.37*noise(p*214.);
  vec3 q=vec3(uv.x+.173*uv.y,uv.y-.32*uv.x,uv.z);
  float j=noise(q*vec3(467.,133.,318.));
  float grain=noise(p*618.);
  float line=1.-smoothstep(.0,.114,abs(j+.293*(crinkle-.687)-.483+.093*(grain-.45)));
  wrinkle=.123*(j-.5)-.039*line+.091*(noise(p*383.)-.5)+.052*(grain-.5);
  float rose=1.-smoothstep(.034,.084,r+.029*(crinkle-.813));
  vec3 color=mix(vec3(.954,.728,.447),vec3(.881,.516,.451),rose*.863);
  color=mix(color,vec3(.946,.788,.584),sat(.34+.23*crinkle));
  return color*(.941+.083*crinkle+.728*wrinkle);
}
vec3 irisColor(vec3 p,float detail){
  vec3 uv=eyeCoordinates(p);
  vec2 q=uv.xy/${.01925*headScale};
  float r=length(q);
  float a=atan(q.y,q.x);
  float fleck=noise(p*363.);
  float rays=sin(87.*a+.716*r+fleck*4.)+.763*sin(153.*a+1.72*r)+.29*sin(377.*a);
  float crown=smoothstep(.37,.644,r)*(1.-smoothstep(.757,.981,r));
  vec3 iris=mix(vec3(.147,.042,.033),vec3(.443,.119,.066),.373+.44*crown+.198*fleck);
  iris*=.94+.112*detail*rays+.119*fleck;
  iris+=vec3(.117,.067,.027)*pow(fleck,3.)*crown;
  iris=mix(iris,vec3(.093,.033,.026),smoothstep(.829,.995,r));
  iris=mix(iris,vec3(.49,.377,.312),smoothstep(1.01,1.197,r));
  float pupil=1.-smoothstep(.505,.572,r);
  return mix(iris,vec3(.024,.014,.018),pupil);
}
`
