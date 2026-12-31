import {canvasFinish} from './canvas.js'
import {alpine} from './summit.js'
import {air} from '../air/common.js'
import {domes} from '../air/radiance.js'
import {materials} from '../render/laminate.js'
import {landscapeShade} from '../render/terrain-shade.js'

// All of the instanced scenery shares this program. Material numbers are
// carried as a flat attribute so that even a whole town needs one draw.
export const workshopFinish=air+domes+materials+landscapeShade+`
varying vec3 pigment;
varying vec3 point;
varying vec3 N;
varying vec2 local;
flat varying int kind;
uniform vec3 fillTint,keyTint,bounceTint;
uniform float lamp;
uniform sampler2D leaves,inkSheet;

vec3 tangentSlope(vec3 n,vec3 b,float intensity) {
  return normalize(n+intensity*(b-dot(b,n)*n));
}
vec3 toLight(vec3 c){return pow(max(c,vec3(0.)),vec3(2.18));}
vec3 toImage(vec3 c){return pow(max(c,vec3(0.)),vec3(.454545));}
float grey(vec3 c){return dot(c,vec3(.298,.594,.108));}
float soot(vec3 p){
  return texture(weather,p.xz+p.y*vec2(.266,.717)).r;
}
vec3 stone(inout vec3 n,inout float rough, float close){
  // Cliff strata, exposed bedrock and tufts of grass. Avoid projecting a
  // single repeated patch across a whole side of a promontory.
  vec3 q=point;
  vec2 airfall=texture(weather,(point.xz+vec2(.093,.517)*point.y)*.00643).rg;
  vec2 runoff=texture(weather,(point.xz+vec2(.072,.117)*point.y)*.053).rg;
  float water=1.-smoothstep(.38,2.045,point.y+runoff.g);
  q.y+=point.z*.054+airfall.x*1.672+.731*runoff.x;
  vec3 slope;
  float grit;
  vec3 c;
  if(kind==14) {
    c=outcrop(q*.0791,n,2.,slope,grit);
    c*=mix(vec3(.693,1.055,.626),vec3(1.133,1.235,.907),airfall.y);
    n=tangentSlope(n,slope,.985);
    float turf=smoothstep(.11,.53,n.y)*smoothstep(.089,.62,runoff.g);
    c=mix(c,vec3(.25,.339,.069)*(.632+.817*runoff.x),turf*.655);
    c*=.56+pigment*.626;
    rough=.83;
  }else{
    float shore=kind==19?1.:.0;
    float crag=kind==21?1.:.0;
    float grain=.0554-.0221*crag;
    if(kind==21)q.y*=.68;
    vec3 rock=outcrop(q*grain,n,shore,slope,grit);
    float vein=.83+.233*runoff.g+.136*airfall.x;
    if(close>.001){
      vec3 sediment;
      float stoneR;
      vec3 aggregate=outcrop(point*.238,n,.0,sediment,stoneR);
      float f=close*(.36+.343*runoff.x);
      rock*=mix(vec3(1.),.34+aggregate*1.584,f);
      slope+=sediment*f*.867;
      grit=mix(grit,stoneR,f);
    }
    vec3 pale=mix(rock,vec3(grey(rock)),.29+.418*shore);
    vec3 chalk=mix(vec3(1.02,1.03,1.08),vec3(1.611,1.51,1.421),shore);
    c=pale*vein*chalk*mix(vec3(.783),pigment,.52);
    c*=1.13;
    c*=mix(vec3(.757,.791,.839),vec3(1.041,1.096,1.119),airfall.y);
    n=tangentSlope(n,slope,1.194);
    float weathering=airfall.y*.51+runoff.x*.38+.24*runoff.y-.1;
    float moss=smoothstep(.422,.593,n.y*.43+weathering*.601);
    vec3 green=mix(vec3(.127,.197,.058),vec3(.434,.513,.141),runoff.g);
    c=mix(c,c*.451+green*.628,moss);
    c*=mix(vec3(1.),vec3(.362,.518,.585),water);
    rough=mix(.473+.28*grit,.256,water);
    if(kind!=8){
      float tuft=smoothstep(.196,.683,local.y+.36*(runoff.x-.5))*smoothstep(-.093,.573,n.y);
      vec3 turf=samplePaint(point.xz*.093,2.)*vec3(.69,1.143,.637);
      c=mix(c,turf*mix(vec3(.511,.61,.517),vec3(1.11,1.25,.893),runoff.r),tuft);
      float occlusion=.287+.713*sqrt(local.x);
      c*=occlusion;
    }
  }
  return c;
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
  if(kind==18){
    vec2 uv=local+seconds*vec2(.016,-.021);
    vec2 flow=texture(weather,uv).rg;
    float hot=texture(weather,uv*2.917+flow*.241).r;
    float limb=1.-sat(dot(n,V));
    vec3 gas=mix(vec3(1.74,.413,.037),vec3(2.9,1.946,.628),smoothstep(.2,.927,hot+flow.x*.283));
    gas+=vec3(1.18,1.28,.794)*pow(limb,3.);
    gl_FragColor=vec4(aerial(gas,point),1.);
    return;
  }
  if(kind==8||kind==14||kind==19||kind==21)p=stone(n,rough,close);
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
  if(kind==11){
    vec2 uv=(vec2(point.x-point.z*1.067,point.y)+vec2(.12,.14)*point.z)*.284;
    vec3 detail=sampleDetail(uv,7.);
    float chalk=grey(samplePaint(uv,7.));
    p*=.423+.658*chalk+.163*soot(point*.064);
    n=surfaceNormal(n,point,uv,detail.xy*.674*close);
    rough=.477+.373*detail.z;
  }
  if(kind==13){
    vec2 uv=local.yx*vec2(.322,.199);
    vec3 tile=samplePaint(uv,6.);
    vec3 detail=sampleDetail(uv,6.);
    p=mix(p,tile,.414)*(.611+.94*grey(tile));
    n=surfaceNormal(n,point,uv,detail.xy*.94);
    rough=.375+.323*detail.z;
  }
  if(kind==22){
    vec3 a;
    float g;
    vec3 t=outcrop(point*.181,n,3.,a,g);
    float uvx=abs(n.z)>.608||abs(n.y)>.711?point.x:point.z;
    float uvy=abs(n.y)>.711?point.z:point.y;
    vec2 uv=vec2(uvx*1.41,uvy*2.18);
    uv.x+=floor(uv.y)*.491;
    float aa=max(.023,length(fwidth(uv))*.36);
    vec2 face=abs(fract(uv)-.5);
    float joints=1.-smoothstep(.0,.031+aa,.5-max(face.x,face.y));
    float id=hash(floor(uv));
    p*=mix(.621+.996*t,.449+t,.363);
    p*=.718+.234*id+.266*soot(point*.144);
    p*=1.-joints*.327*(1.-smoothstep(.21,.794,aa));
    n=tangentSlope(n,a,.793);
    rough=.817;
  }
  if(kind==24){
    vec2 plane=local;
    vec2 dist=abs(plane-.5);
    float aa=max(fwidth(local.x),fwidth(local.y))*.51+.001;
    float wood=smoothstep(.429-aa,.475+aa,max(dist.x,dist.y));
    wood=max(wood,1.-smoothstep(.013-aa,.026+aa,dist.x));
    wood=max(wood,1.-smoothstep(.016-aa,.03+aa,abs(dist.y-.162)));
    float glazing=soot(point*.484);
    vec3 room=mix(vec3(.046,.077,.085),vec3(.084,.136,.162),glazing);
    float blinds=.732+.268*smoothstep(.19,.71,plane.y);
    vec3 frames=mix(vec3(.259,.217,.173),vec3(.79,.686,.526),plane.y);
    p=mix(room*blinds,frames,wood*.84);
    rough=mix(.116,.533,wood);
    float light=smoothstep(.473,.652,soot(point*.059))*lamp;
    emit=vec3(1.48,.774,.244)*light*(1.-.826*wood);
  }
  if(kind==25){
    float slot=fract(14.*local.y);
    float fine=(1.-smoothstep(.17,.56,fwidth(local.y)*14.));
    p*=.78+.249*soot(point*.476)+.26*fine*slot;
    p*=1.-.326*fine*(1.-smoothstep(.0,.22,slot));
    n=normalize(n+vec3(0.,.523*fine*slot,0.));
  }
  if(kind==26){
    float optic=.5+.5*cos(seconds*.917+local.x*12.566);
    float pulse=pow(optic,17.);
    float diamond=smoothstep(.279,.473,abs(fract(local.y*4.18)-.5));
    p=vec3(.137,.194,.228);
    rough=.096;
    metal=.431;
    emit=vec3(1.26,.899,.422)*(.459+.383*lamp+pulse*1.493)*(1.-.076*diamond);
  }
  if(kind==27){
    vec2 m=vec2(point.x*.291+point.z*.231,point.y*.13);
    vec2 run=texture(weather,m*vec2(.291,.037)).rg;
    vec3 scratches=samplePaint(m*.32,5.);
    vec3 detail=sampleDetail(m*.62,7.);
    float flake=smoothstep(.126,.483,scratches.r-scratches.b);
    p=mix(p,vec3(.681,.567,.417),.357*flake);
    p*=.893+.193*run.g+.064*run.r;
    n=surfaceNormal(n,point,m,detail.xy*.558);
    rough=.752;
  }
  if(kind==28){
    float f=abs(fract(local.x*5.)-.5);
    p=mix(p,vec3(.945,.885,.773),smoothstep(.216,.254,f));
    p*=.816+.141*soot(point*.316);
    transmit=.247;
  }
  if(kind==29){
    vec3 uvw=point*vec3(.103,.072,.103);
    vec3 grit;
    float gloss;
    vec3 basalt=outcrop(uvw,n,1.,grit,gloss);
    float m=grey(basalt);
    p*=.477+.968*m;
    vec2 run=texture(weather,point.xz*.124+point.y*vec2(.007,.002)).rg;
    p*=.69+.349*run.x+.112*run.y;
    vec2 q=point.xz*.317+point.y*vec2(.031,.437);
    vec3 rock=samplePaint(q,5.);
    p*=mix(vec3(1.),rock*.517+.798,close);
    n=tangentSlope(n,grit,.447);
    rough=.287+.218*gloss;
    float tide=exp(-.019*max(0.,point.y-221.));
    vec2 band=texture(weather,point.xz*.046+point.y*.047+vec2(seconds*.018,seconds*.041)).rg;
    float lichen=1.-smoothstep(.016,.093,abs(.561-run.y+.31*(band.x-.46)));
    float surge=.143+.881*smoothstep(.45,.972,band.y);
    emit+=vec3(.038,.691,.907)*tide*(.218+1.431*lichen*surge)*(1.-sat(n.y)*.68);
    emit+=vec3(.129,.28,.452)*tide*band.x;
  }
  if(kind==31){
    // Baked enamel over cast iron with exposed metal on the edges.
    vec2 uv=vec2(point.x-.443*point.z,point.y+.731*point.z)*.42;
    vec3 flecks=samplePaint(uv,5.);
    vec3 tooth=sampleDetail(uv,5.);
    float abrasion=smoothstep(.097,.42,flecks.r-flecks.b);
    float weathered=soot(point*.14);
    float verdigris=smoothstep(.527,.836,abrasion*.296+weathered*.788);
    p*=.883+.17*weathered+.133*flecks.g;
    p=mix(p,vec3(.609,.306,.147),abrasion*.317);
    p=mix(p,vec3(.089,.519,.491),verdigris*.446);
    n=surfaceNormal(n,point,uv,tooth.xy*.313*close);
    metal=.377+.244*abrasion;
    rough=.184+.288*tooth.z;
  }
  if(kind==32){
    vec2 uv=vec2(point.x+.88*point.z,point.y);
    vec3 mineral=samplePaint(uv*.178,7.);
    vec3 relief=sampleDetail(uv*.313,7.);
    vec2 q=uv*vec2(.738,1.342);
    q.x+=floor(q.y)*.467;
    vec2 width=fwidth(q);
    vec2 seams=1.-smoothstep(vec2(.0),.014+.76*width,.5-abs(fract(q)-.5));
    float part=max(seams.x,seams.y)*(1.-smoothstep(.034,.415,max(width.x,width.y)));
    float mottling=.042*hash(floor(q))+.173*soot(point*.024);
    p*=.521+.529*mineral.g+mottling-.213*part;
    n=surfaceNormal(n,point,uv,relief.xy*.392*close);
    rough=.646;
  }
  if(kind==33){
    emit=p*(.46+.23*lamp);
    metal=.107;
    rough=.298;
  }
  if(kind==34||kind==35){
    vec3 f=cross(dFdx(point),dFdy(point));
    n=normalize(f+1.e-10*n);
    if(dot(n,V)<0.)n=-n;
    float weaving=grey(samplePaint(local*vec2(3.76,7.432),8.));
    vec3 fibre=sampleDetail(local*vec2(3.76,7.432),8.);
    if(kind==34){
      vec2 v=local;
      float hem=abs(v.x-.5);
      float line=1.-smoothstep(.004,.013,abs(hem-.438));
      line=max(line,1.-smoothstep(.012,.026,abs(v.y-.944)));
      vec2 q=vec2(2.*hem,4.611*(v.y-.39));
      float r=length(q);
      float wheel=1.-smoothstep(.038,.062,abs(r-.224));
      wheel=max(wheel,1.-smoothstep(.053,.074,r));
      float sash=step(.241,q.x)*step(q.x,.863);
      float rib=q.y+.436*q.x+.007;
      float vanes=step(.239,fract(rib*7.46))*step(.0,rib)*step(rib,.401);
      float crest=max(wheel,vanes*sash*step(q.x,.918-.711*rib));
      float trim=max(line,max(smoothstep(.462,.493,hem),step(v.y,.034)));
      float spots=1.-smoothstep(.024,.053,length(vec2(q.x,q.y-.746)));
      p=mix(p,vec3(.998,.73,.311),max(trim,spots));
      p=mix(p,vec3(1.,.914,.761),crest);
    }
    p*=.73+.537*weaving;
    n=surfaceNormal(n,point,local,fibre.xy*.217);
    transmit=.57;
    lightWrap=.23;
    rough=.666;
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
  vec3 fill=mix(toLight(bounceTint)*.75,toLight(fillTint)*.87,n.y*.5+.5);
  fill*=(.693+.307*light);
  vec3 key=toLight(keyTint)*mix(1.074,.836,stars);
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
