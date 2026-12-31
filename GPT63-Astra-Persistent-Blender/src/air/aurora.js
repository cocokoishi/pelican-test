import {DoubleSide,Mesh,BufferGeometry,Float32BufferAttribute,ShaderMaterial} from 'three'
import {luster} from '../render/layers.js'

// Folded emission curtains, registered in world space. Adjacent field
// lines lean toward a common magnetic zenith. The lower boundary is
// sharper than the diffuse high-altitude emissions.
const vertexShader=`
uniform sampler2D weather;
uniform float seconds;
varying vec3 field;
varying vec3 view;
varying vec2 fuzz;
void main(){
  float layer=position.z;
  float height=position.y;
  float a=position.x;
  float t=seconds*.163;
  float clock=t+layer*3.141;
  float phase=clock*.473+2.219*a;
  float lobe=sin(3.217*a+clock*.652+layer);
  float eddy=cos(a*8.23+phase+clock*.38);
  vec2 fold=textureLod(weather,vec2(.168*a,.0121*t)+layer*.439,1.52).rg;
  float k=sin(23.19*a-t*.581+1.994*eddy);
  float angle=a+.063*eddy+.008*k+.013*(fold.r-.5);
  float r=1273.+294.*lobe+194.*sin(a*4.131+.476*t+layer)+158.*eddy+80.*k;
  float y=652.+128.*cos(2.238*a+layer-t*.183)+99.*lobe-76.*eddy;
  float lengthScale=791.+176.*cos(phase*.1-a*2.82);
  if(layer>.5){
    r=939.+138.*sin(2.127*a+t*.461)+114.*eddy+43.*k;
    y=913.+143.*lobe-47.*eddy;
    lengthScale=846.;
    angle+=.71;
  }
  if(layer>1.5){
    r=1798.+141.*sin(a*2.587+.341*t)+89.*eddy+21.*k;
    y=527.+64.*lobe+51.*eddy;
    lengthScale=636.;
  }
  y+=23.*(fold.y-.67)+8.79*k;
  vec3 base=vec3(-739.+r*cos(angle),y,-552.+r*sin(angle));
  float alt=(height-.124)*lengthScale;
  vec3 north=normalize(vec3(-.186-.016*sin(clock*.367),1.,-.191));
  vec3 p=base+alt*north;
  field=vec3(a,height,layer);
  view=p-cameraPosition;
  fuzz=vec2(fold.x,lobe);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`
const fragmentShader=`
uniform sampler2D weather;
uniform float seconds,stars;
uniform vec3 lunarPosition;
varying vec3 field;
varying vec3 view;
varying vec2 fuzz;
void main(){
  float a=field.x,v=field.y,k=field.z;
  float wind=seconds*.031;
  vec2 st=vec2(.582*a+wind*.181+5.233*k,wind*.336-.012*v);
  vec2 gleam=texture2D(weather,st).rg;
  vec2 spike=texture2D(weather,st*vec2(3.193,1.13)+.047*gleam.x).rg;
  float silk=texture2D(weather,st*vec2(11.19,.324)+.078*spike.y).r;
  float fine=texture2D(weather,vec2(a*14.173+wind*.72,.143*wind)).g;
  float beam=.497*gleam.r+.27*spike.x+.136*silk+.111*fine;
  float column=.271+.667*smoothstep(.171,.749,beam)+.29*pow(fine,4.);
  float edge=.137-.014*gleam.x+.015*spike.y+.031*(.5-fuzz.x);
  float high=max(.0,v-edge);
  float thick=.066+.083*gleam.y+.028*spike.y;
  float air=smoothstep(-thick,.04,v-edge)*exp(-high*(5.77-2.93*beam));
  air*=1.-smoothstep(.579,.992,v);
  float shimmer=pow(max(.0,fine*silk),2.)*1.031;
  float flare=(.674+.294*cos(a*3.963+.766*wind+3.354*k)+.24*fuzz.y);
  float strength=.947*(.19+.811*pow(max(.0,fuzz.x),.86))*max(.039,flare);
  strength*=smoothstep(0.,.176,a+3.74)*(1.-smoothstep(3.386,3.637,a));
  strength*=k<.5?1.:k<1.5?.612:.563;
  vec3 d=normalize(view);
  strength*=smoothstep(.024,.189,d.y)*smoothstep(.442,.964,stars);
  strength*=.37+.63*smoothstep(.128,.418,length(d-lunarPosition));
  vec3 normal=cross(dFdx(view),dFdy(view));
  float grazing=abs(dot(normal,d))/max(1.e-6,length(normal));
  strength*=smoothstep(.0,.176,grazing);
  float h=smoothstep(.126,.589,v+.375*(.47-gleam.r));
  vec3 base=mix(vec3(.048,.912,.519),vec3(.032,.621,.886),smoothstep(.1,.96,fuzz.x-.23*fuzz.y));
  vec3 tint=mix(base,vec3(.523,.202,.673),h);
  vec3 magenta=vec3(.644,.078,.33)*exp(-25.*abs(v-edge+.019))*.194;
  vec3 emission=(tint+magenta)*strength*air*(column+shimmer);
  gl_FragColor=vec4(emission*1.673,1.);
}
`

export function polarLights(u){
  const geometry=new BufferGeometry()
  const positions=[],index=[]
  const n=1812
  for(let layer=0;layer<3;layer++){
    for(let i=0;i<=n;i++){
      const a=-3.74+7.377*i/n
      const offset=positions.length/3
      positions.push(a,0,layer,a,1,layer)
      if(i>0)index.push(offset-2,offset-1,offset,offset,offset-1,offset+1)
    }
  }
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
  geometry.setIndex(index)
  const mat=new ShaderMaterial({
    uniforms:u,vertexShader,fragmentShader,side:DoubleSide,forceSinglePass:true,...luster
  })
  const aurora=new Mesh(geometry,mat)
  aurora.frustumCulled=false
  aurora.renderOrder=-6
  return aurora
}
