import {medium} from '../air/common.js'
import {materialLight} from './pbr.js'
import {ensemble} from './ensemble.js'
import {undulate} from './breach.js'
import bottlenose from '../../assets/surf.wing'

const skin=materialLight+medium+`
centroid varying vec3 rest,normalAt,localNormal,world;
centroid varying vec4 dye;
centroid varying vec2 grain;
flat varying int part;
uniform float markings,unitLength,flight;
uniform bool openSea;
void main(){
  // In the mirrored view the virtual eye is underwater.
  if(openSea&&cameraPosition.y<0.&&world.y<-.024)discard;
  vec3 N=normalize(normalAt),V=normalize(cameraPosition-world);
  vec3 P=rest+markings*vec3(.631,1.287,.574);
  float pixel=max(length(dFdx(rest)),length(dFdy(rest)));
  float detail=1.-smoothstep(.0011,.0053,pixel);
  float shade=1.-skylit(world,N);
  float ao=.096+.904*dye.a;
  vec3 paint=dye.rgb;
  float coat=.386,rough=.197,wax=.042;
  if(part<4){
    float wash=noise(P*5.892);
    float fleck=noise(P*21.19);
    float pore=noise(P*119.);
    float stipple=noise(P*261.);
    float blend=.638*wash+.462*fleck+.187*pore;
    float patina=smoothstep(.759,.967,blend);
    float scratch=noise(P*vec3(13.,256.,329.)+P.x*vec3(0.,137.,22.));
    float scar=smoothstep(.837,.959,scratch)*smoothstep(.557,.803,fleck)*detail;
    vec3 slate=mix(vec3(.813,.791,.795),vec3(1.097,1.046,.986),.5+.5*sin(markings*2.56));
    paint*=slate*(.973+.054*wash+.063*fleck+.029*pore);
    paint+=patina*vec3(.051,.053,.061)+.096*scar;
    if(part==0){
      float fluke=1.-smoothstep(-.861,.21,rest.x);
      float flank=.391+.138*exp(-sq((rest.x-.681)/.556))+.061*fluke;
      float d=grain.y-flank-.032*(wash-.5)-.008*pore;
      float cape=1.-smoothstep(-.038,.063,d);
      float band=exp(-311.*sq(d-.121));
      paint*=1.-.163*cape+.042*band;
      float stripe=exp(-sq((rest.y+.111-(rest.x-.679)*.341)/.048));
      paint*=1.-.28*stripe*smoothstep(.536,.794,rest.x)*(1.-smoothstep(1.003,1.089,rest.x));
      float brow=exp(-sq((rest.y-.046-.011*sin((rest.x-.93)*14.))/.027));
      paint*=1.-.31*brow*smoothstep(.883,1.017,rest.x)*(1.-smoothstep(1.229,1.343,rest.x));
      float line=smoothstep(.929,1.016,rest.x)*(1.-smoothstep(1.11,1.341,rest.x));
      float socket=exp(-sq((rest.y-.003)/.033));
      paint*=1.-.23*socket*line;
    }
    // The reflected light is split by individual beads of water. Place
    // them in rest coordinates so they stick to the animal in the turn.
    float film=.000119*pore+.000071*stipple;
    float drops=0.;
    if(detail>.001){
      vec2 q=vec2(rest.x,rest.y+.677*rest.z);
      vec2 cells=scaleCells(q*52.1+markings);
      float bead=smoothstep(.617,.841,cells.x)*smoothstep(.693,.935,cells.y);
      drops=bead*detail;
      film+=bead*.00119;
    }
    N=emboss(world,N,film*unitLength,.211+.789*detail);
    float wet=.607+.391*abs(flight);
    rough=.203+.054*wash+.018*fleck-.059*drops;
    coat=.146+.168*wet+.09*drops;
  }else if(part==4){
    rough=.361;
    coat=.183;
  }else{
    rough=.11;
    coat=.772;
  }
  vec3 albedo=linearize(paint);
  vec3 color=pbr(albedo,N,V,ao,shade,.0,rough,wax,coat);
  // Interreflection from the sea reaches the underside of the flippers.
  float rim=pow(1.-sat(dot(N,V)),3.31);
  color+=linearize(lagoon)*albedo*(.113+.369*sat(.67-N.y))*ao;
  color+=.096*linearize(cloudLight)*rim*sat(dot(N,sun)+.234);
  gl_FragColor=vec4(aerial(encode(color),world),1.);
}
`

export async function dolphinStudio(u,openSea=false){
  const make=await ensemble(u,bottlenose,skin,2.09)
  return (size,seed)=>{
    const {mesh,shadow,uniforms,bone,detail}=make(size,{
      markings:{value:seed},flight:{value:0},openSea:{value:openSea}
    })
    function animate({phase=0,t=0,lod=0,rest=false}={}){
      uniforms.flight.value=t
      if(rest)for(const m of Object.values(bone))m.identity()
      else undulate(bone,{phase,t})
      detail(lod)
    }
    return {mesh,shadow,bone,animate}
  }
}
