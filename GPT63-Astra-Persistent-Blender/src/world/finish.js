import {canvasFinish} from './canvas.js'
import {alpine} from './summit.js'
import {air} from '../air/common.js'
import {domes} from '../air/radiance.js'
import {materials} from '../render/laminate.js'
import {landscapeShade} from '../render/terrain-shade.js'

// Instanced scenery shares one material program. The flat surface ID
// selects brushed alloys, measured stone, sails or vegetation.
export const workshopFinish=air+domes+materials+landscapeShade+`
varying vec3 pigment;
varying vec3 point;
varying vec3 N;
varying vec2 local;
flat varying int kind;
uniform vec3 fillTint,keyTint,bounceTint;
uniform float lamp;
uniform sampler2D leaves,inkSheet;
uniform sampler2D chalkColor,chalkDetail,graniteColor,graniteDetail;

vec3 tangentSlope(vec3 n,vec3 b,float intensity) {
  return normalize(n+intensity*(b-dot(b,n)*n));
}
vec3 toLight(vec3 c){return pow(max(c,vec3(0.)),vec3(2.18));}
vec3 toImage(vec3 c){return pow(max(c,vec3(0.)),vec3(.454545));}
float grey(vec3 c){return dot(c,vec3(.298,.594,.108));}
float soot(vec3 p){
  return texture(weather,p.xz+p.y*vec2(.266,.717)).r;
}
${alpine}
`+canvasFinish+`
void main(){
  if(point.y<-.19)discard;
  vec3 n=normalize(N);
  vec3 eye=cameraPosition-point;
  float l=length(eye);
  vec3 V=eye/l;
  vec3 p=pigment;
  float close=1.-smoothstep(78.,227.,l);
  float rough=.667;
  float metal=0.;
  float lightWrap=.024;
  float transmit=0.;
  float ao=1.;
  vec3 emit=vec3(0.);
  if(kind==30)p=highlands(n,rough,ao,close);
  if(kind==42||kind==43){
    vec3 base,shape;
    if(kind==42){
      base=texture(chalkColor,local).rgb;
      shape=texture(chalkDetail,local).rgb;
    }else{
      base=texture(graniteColor,local).rgb;
      shape=texture(graniteDetail,local).rgb;
    }
    vec2 streak=texture(weather,point.xz*.071+point.y*vec2(.023,.053)).rg;
    float wet=1.-smoothstep(.576,4.133,point.y+1.622*streak.x);
    vec2 uv=vec2(point.x+.392*point.z,point.y-.353*point.z)*.461;
    vec3 micro=sampleDetail(uv,0.);
    n=surfaceNormal(n,point,local,(shape.xy-.5)*1.553);
    n=surfaceNormal(n,point,uv,micro.xy*.369*close);
    p=base*(.876+.212*streak.x+.092*streak.y);
    p*=1.-.325*wet;
    p*=.856+.314*grey(samplePaint(uv,0.))*close;
    rough=.269+.536*shape.z-.167*wet;
    ao=.711+.278*streak.y;
  }
  if(kind==44||kind==45){
    float id=kind==44?11.:12.;
    vec3 limestone=samplePaint(local,id);
    vec3 grain=sampleDetail(local,id);
    vec2 flow=texture(weather,point.xz*.049+point.y*vec2(.016,.106)).rg;
    float wet=1.-smoothstep(.434,1.84,point.y+.519*flow.y-.263*flow.x);
    float growth=wet*(.362+.532*flow.y);
    vec3 weed=limestone*vec3(.493,.64,.39);
    p=mix(limestone,weed,growth);
    p*=.927+.131*flow.x-.21*wet;
    n=surfaceNormal(n,point,local,grain.xy*.815);
    rough=.491+.353*grain.z-.38*wet;
    ao=.642+.337*smoothstep(.07,.881,point.y)+.061*flow.x;
  }
  if(kind==0){
    p*=.781+.392*soot(point*.19);
    rough=.752;
  }
  if(kind==1||kind==10){
    float brass=float(kind==10);
    vec2 q=point.xy*.361+point.zz*vec2(.196,.261);
    vec3 wear=samplePaint(q,5.);
    vec3 c=sampleDetail(q,5.);
    float oxide=smoothstep(.124,.6,wear.r-wear.b);
    p=mix(p,mix(vec3(.535,.341,.219),vec3(.212,.32,.29),brass),oxide*(.328-.127*brass));
    metal=.352+.563*brass;
    rough=.21+.32*c.z-.102*brass;
    n=surfaceNormal(n,point,q,c.xy*.392*close);
  }
  if(kind==2||kind==9){
    float flash=hash(floor(point.xz*.412)+floor(point.y*.475));
    float glow=lamp*(.169+1.37*smoothstep(.41,.76,flash));
    emit=p*glow+glow*vec3(1.369,.625,.147);
    metal=.353;
    rough=.121;
  }
  if(kind==3){
    vec2 uv=vec2(point.x+.461*point.z,point.y+point.z*.29)*.379;
    vec3 patina=samplePaint(uv,4.);
    vec3 detail=sampleDetail(uv,4.);
    p*=.326+patina*1.492;
    n=surfaceNormal(n,point,uv,detail.xy*.828*close);
    rough=.43+.311*detail.z;
  }
  if(kind==20){
    vec4 leaf=texture(leaves,local);
    if(leaf.a<mix(.311,.131,smoothstep(39.,237.,l)))discard;
    float growth=soot(point*.189);
    float sap=leaf.b;
    p*=.264+leaf.r*1.249+.204*growth;
    p=mix(vec3(.226,.143,.076),p,smoothstep(.043,.389,sap));
    p=mix(vec3(grey(p)),p,.721)*.893;
    n=normalize(n+vec3(leaf.g-.53,leaf.r-.39,sap-.37)*.887);
    rough=.738;
    transmit=.46;
    lightWrap=.371;
  }
  if(kind==4){
    float green=soot(point*.281);
    float fleck=soot(point*1.941);
    float leaf=texture(weather,point.xy*1.21+point.z*.85).g;
    p*=mix(vec3(.277,.465,.341),vec3(1.252,1.011,.915),green);
    p*=.468+.685*fleck+.329*leaf;
    n=normalize(n+vec3(fleck-.5,leaf-.5,green-.5)*.84);
    transmit=.274;
    lightWrap=.279;
    rough=.87;
  }
  if(kind==5||kind==12||kind==15){
    if(dot(n,V)<0.)n=-n;
    float rib=abs(fract(local.x*24.)-.5);
    p*=mix(.829,1.,smoothstep(.0,.083,rib));
    vec2 uv=local*vec2(5.37,8.379);
    vec3 detail=sampleDetail(uv,8.);
    p*=.812+.16*soot(point*.094)+.42*grey(samplePaint(uv,8.));
    n=surfaceNormal(n,point,uv,detail.xy*.286*close);
    transmit=.401;
    lightWrap=.143;
    rough=.789;
  }
  if(kind==6)emit=.32*p;
  if(kind==7)emit=(1.082+1.331*lamp)*p;
  // Salt-stained cast concrete on the backing webs and viaduct piers.
  if(kind==11||kind==13){
    vec2 plane=abs(n.x)>abs(n.z)?point.zy:point.xy;
    if(abs(n.y)>.68)plane=point.xz;
    vec2 q=plane/1.718;
    vec3 tint=samplePaint(q,7.);
    vec3 scale=sampleDetail(q,7.);
    vec2 wash=texture(weather,plane*vec2(.0437,.00381)).rg;
    float damp=1.-smoothstep(.644,3.74,point.y+wash.x);
    float section=1.-smoothstep(.0006,.0023+.37*fwidth(q.y),abs(fract(point.y/4.1)-.5));
    float streak=texture(weather,plane*vec2(.798,.01771)).g;
    n=surfaceNormal(n,point,q,scale.xy*.693*close);
    p*=mix(vec3(.641),tint*1.477,.811);
    p*=.826+.21*wash.r+.161*streak-.186*section*close-.328*damp;
    rough=.431+.462*scale.z-.19*damp;
  }
  if(kind==36||kind==37){
    p=sailcloth(p,n,V,local,kind==37);
    transmit=.671;
    lightWrap=.14;
    rough=.718;
  }else if(kind==38){
    p=topsides(p,n,rough);
    metal=.102;
  }else if(kind==39){
    vec2 uv=local*vec2(.21,.791);
    float plank=local.y*6.6;
    float calk=joinery(plank,.037);
    float butt=joinery(local.x*.523+.193*floor(plank),.005);
    float grain=.816+.476*grey(samplePaint(uv,4.));
    p*=grain*(.937+.133*hash(vec2(421.,floor(plank))))*(1.-.711*calk-.432*butt);
    vec3 knots=sampleDetail(uv,4.);
    n=surfaceNormal(n,point,uv,knots.xy*.224);
    rough=.362;
  }else if(kind==40){
    vec2 rust=texture(weather,point.xz*.681+point.y*vec2(.337,.119)).rg;
    float sea=1.-smoothstep(.051,.256,point.y-.079*rust.g);
    float salts=smoothstep(.661,.78,.169*sea+.677*rust.x+.32*rust.y);
    p=mix(p,vec3(.516,.213,.087),.661*salts);
    p*=.913+.121*rust.g-.166*sea;
    rough=.311+.143*salts-.117*sea;
    metal=.134;
  }else if(kind==41){
    float lampCycle=.5+.5*sin(seconds*2.671+local.x);
    float light=pow(lampCycle,8.);
    float rings=.67+.472*abs(sin(59.*local.y));
    emit=(.312+2.971*light)*vec3(1.,.571,.089)*rings;
    rough=.114;
  }
  if(kind==16){transmit=.42;lightWrap=.33;}
  if(kind==17)rough=.239;
  float nl=dot(n,sun);
  float nv=sat(dot(n,V));
  vec3 R=reflect(-V,n);
  float light=skylit(point,normalize(N));
  vec2 shadowUV=(point.xz-point.y*sun.xz/max(.25,sun.y)+vec2(seconds*.937,0.))*.00127;
  float cloud=mix(.73,1.,smoothstep(.165,.628,texture(weather,shadowUV).r));
  float vis=light*cloud;
  vec3 fill=projectedLight(n)*vec3(1.074,.967,.918);
  fill*=(.693+.307*light);
  vec3 key=toLight(keyTint)*.851;
  float diffus=sat((nl+lightWrap)/(1.+lightWrap));
  vec3 incident=key*vis*(diffus+transmit*sat(-nl))+fill*ao;
  vec3 albedo=toLight(p);
  vec3 c=albedo*incident*(1.-.925*metal);
  vec3 f0=mix(vec3(.037),albedo,metal);
  vec3 F=f0+(1.-f0)*pow(1.-nv,5.);
  float sharp=2./max(.0032,sq(sq(rough)));
  float glint=pow(sat(dot(n,normalize(sun+V))),sharp);
  c+=key*F*vis*glint*(sharp*.077+.39)*sat(nl*6.8+.021);
  if(rough<.54 || metal>.001){
    c+=environment(R,rough)*F*(1.-.491*rough)*(.24+.76*light);
  }else{
    c+=F*fill*(.176-.094*rough);
  }
  vec3 d=secondaryLight-point;
  c+=secondaryColor*albedo*(.216+.784*sat(dot(normalize(d),n)))/(1.+dot(d,d)*.000387);
  c+=toLight(emit);
  gl_FragColor=vec4(aerial(toImage(c),point),1.);
}
`
