import {directLight} from '../air/common.js'
import {landscapeShade} from '../render/terrain-shade.js'
import {domes} from '../air/radiance.js'
import {shadow} from '../render/shade.js'

export const materialLight=directLight+shadow+domes+landscapeShade+`
uniform vec3 keyTint,fillTint,bounceTint;
uniform vec3 headlight,beam,transverse;
uniform float lamp,blink,mask;
const float pi=3.14159265;
float fifth(float x){return x*x*x*x*x;}
float noise(vec3 p){
  vec3 l=floor(p),f=fract(p);
  f*=f*(3.-2.*f);
  vec2 uv=l.xy+f.xy+l.z*vec2(37.,17.);
  float g=textureLod(weather,(uv+.5)/512.,0.).b;
  float h=textureLod(weather,(uv+vec2(37.5,17.5))/512.,0.).b;
  return mix(g,h,f.z);
}
vec2 scaleCells(vec2 p){
  vec2 id=floor(p);
  vec2 uv=fract(p);
  float m=8.,n=8.,tone=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 shift=vec2(x,y);
    vec3 q=fract((id+shift).xyx*vec3(.12923,.11987,.14243));
    q+=dot(q,q.yzx+29.19);
    vec2 f=fract((q.xx+q.yz)*q.zy);
    vec2 delta=shift+.5+.731*(f-.5)-uv;
    float d=dot(delta,delta);
    if(d<m)tone=f.x;
    n=min(n,max(m,d));
    m=min(m,d);
  }
  return vec2(sqrt(n)-sqrt(m),tone);
}
vec3 emboss(vec3 P,vec3 n,float h,float strength){
  vec3 a=dFdx(P),b=dFdy(P);
  vec3 e=cross(b,n),f=cross(n,a);
  float det=dot(a,e);
  vec3 slope=sign(det)*(e*dFdx(h)+f*dFdy(h))/max(1.e-14,abs(det));
  return normalize(n-strength*slope/(1.+.528*length(slope)));
}
vec3 linearize(vec3 c){return pow(max(c,vec3(.0)),vec3(2.16));}
vec3 encode(vec3 light){return pow(max(light,vec3(.0)),vec3(.454545));}
vec3 directTint(){return linearize(keyTint)*vec3(.786,.785,.783);}
vec3 softSky(vec3 n){
  vec3 E=projectedLight(n)*vec3(1.121,1.002,.919);
  vec3 floorColor=linearize(bounceTint);
  // A narrow band under the body is occupied by the darker bridge deck.
  return mix(E,floorColor,.376*sq(max(0.,-n.y)));
}
vec3 featherLight(vec3 color,vec3 N,vec3 V,float ao,float shade,float veil){
  float nv=sat(dot(N,V)),nl=dot(N,sun);
  vec3 key=directTint();
  float lightBehind=pow(sat(.5-.5*dot(V,sun)),3.);
  float grazing=pow(1.-nv,3.57);
  float front=sat((.234+nl)/1.234);
  float direct=1.-.877*shade;
  // Broad diffuse lobe plus a forward scattering fringe. Do not turn
  // the shaded outline into a uniform white halo.
  vec3 fill=softSky(N)*(.805+.176*ao);
  vec3 c=color*(fill*(.118+.882*ao)+direct*key*(.873*front+.063*veil))*(.721+.279*ao);
  c+=grazing*(key*(.029+lightBehind*.56*direct)*(.51+.49*veil)+fill*.071)*ao;
  c+=.139*key*color*veil*lightBehind*direct;
  return c;
}
vec3 fresnel(vec3 f0,float cosT){return f0+(1.-f0)*fifth(1.-sat(cosT));}
vec3 ggx(vec3 L,vec3 V,vec3 N,vec3 f0,float rough){
  vec3 H=normalize(L+V);
  float nl=sat(dot(L,N)),nv=max(.004,dot(V,N)),nh=sat(dot(H,N));
  float a=sq(max(.065,rough));
  float a2=a*a;
  float D=a2/(pi*sq(nh*nh*(a2-1.)+1.));
  float smith=.5/(nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2)+.0002);
  return fresnel(f0,dot(H,V))*D*smith*nl;
}
vec3 pbr(vec3 base,vec3 N,vec3 V,float ao,float shade,float metal,float rough,float wax,float coat){
  vec3 L=sun;
  vec3 tint=directTint();
  vec3 f0=mix(vec3(.039),base,metal);
  float nv=sat(dot(N,V)),nl=dot(N,L);
  vec3 incident=softSky(N)*ao;
  incident+=wax*vec3(.112,.052,.019)*(.32+.68*sat(1.-nl));
  float diffuse=sat((nl+wax*.419)/(1.+wax*.419));
  incident+=tint*diffuse*(1.-shade*.932);
  vec3 reflected=environment(reflect(-V,N),rough);
  vec3 F=fresnel(f0,nv)*(.99-.29*rough);
  vec3 col=(1.-metal)*base*(.94-.22*coat)*incident;
  col+=reflected*F*ao;
  vec3 spark=ggx(L,V,N,f0,rough);
  if(coat>.0){
    col+=coat*fresnel(vec3(.052),nv)*environment(reflect(-V,N),.13)*ao;
    spark+=coat*ggx(L,V,N,vec3(.061),.115);
  }
  col+=pi*tint*spark*(1.-shade)*.856;
  col+=wax*base*tint*.29*sq(sat(.51-.49*dot(V,L)))*(.29+.71*sat(-nl))*(1.-.51*shade);
  return col*(.579+.421*ao);
}
vec3 mote(vec3 p){
  return textureLod(weather,(p.xz+p.y*vec2(.782,.372))*1.447,0.).rga-.5;
}
vec3 extra(vec3 P,vec3 n,vec3 albedo){
  vec3 d=secondaryLight-P;
  vec3 accent=secondaryColor*albedo*(.29+.71*sat(dot(normalize(d),n)))/(1.+dot(d,d)*.000426);
  if(lamp>.011){
    vec3 up=cross(transverse,beam);
    vec3 q=headlight-P;
    vec3 road=q+beam*.67-up*.677;
    float bounce=sat(dot(n,normalize(road))*.796+.216)/(.77+dot(road,road));
    float pool=sat(dot(n,normalize(q))*.77+.256)/(.36+dot(q,q));
    float spillage=1.-.7*sat(dot(normalize(q),beam));
    accent+=vec3(1.,.499,.177)*albedo*(.36*bounce+.219*pool*spillage)*lamp*lamp;
    vec3 V=normalize(cameraPosition-P);
    float rim=sq(1.-sat(dot(n,V)));
    float ray=sat(dot(n,vec3(-.576,.426,.694))*.691+.348);
    vec3 pole=vec3(.026,.246,.197)*(.478+.522*ray);
    accent+=pole*(.171*albedo+.47*rim*ray)*skyWeights.z;
    accent+=vec3(.696,.421,.217)*.119*(.27+rim)*albedo*lamp*lamp;
  }
  return accent;
}
`
