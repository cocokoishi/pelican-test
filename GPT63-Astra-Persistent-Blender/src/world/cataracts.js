import {gauze,softDepth} from '../render/layers.js'
import {InstancedBufferGeometry,InstancedBufferAttribute,PlaneGeometry,BufferGeometry,Float32BufferAttribute,Group,Mesh,DoubleSide,ShaderMaterial} from 'three'
import {air} from '../air/common.js'
import {domes} from '../air/radiance.js'
import {landscapeShade} from '../render/terrain-shade.js'
import {random} from '../air/noise.js'
import {cos,sin,TAU,v,mount} from './workshop.js'

// x, crest, z, plateau radius, elevation to the pendant root, lip bearing,
// fraction of the rim occupied by the stream.
export const falls=[
  [-416,327,-894,19,92,1.082,.51],
  [-379,317,-728,20,87,3.017,.42],
  [-643,319,-935,34,116,1.364,.54],
  [-627,311,-871,18,83,1.773,.27],
  [-736,329,-779,44,161,2.238,.48],
  [-842,326,-992,52,197,.917,.38]
]
const islands=[
  [-386,311,-912,8,57],[-383,302,-873,11,69],[-382,282,-849,5,37],
  [-405,291,-718,9,60],[-324,309,-813,8,73],[-318,286,-829,12,74],
  [-677,311,-854,31,121],[-713,277,-942,45,153],[-766,297,-852,28,103],
  [-857,299,-913,42,178],[-879,303,-1104,29,132],[-695,281,-1052,23,91]
]

const vertexShader=`
attribute vec4 torrent;
attribute vec2 sheet;
uniform float seconds;
varying vec3 world,norm;
varying vec4 pattern;
varying vec2 thread;
void main(){
  // Parameterise the curtain by time of flight, never by height. Distances
  // between ripples grow as the water accelerates away from the rim.
  float t=torrent.x;
  float weight=smoothstep(.025,.45,t);
  float age=t-seconds;
  float key=sheet.y;
  vec3 p=position;
  float a=age*4.763+key;
  float b=age*7.919+uv.x*3.17+key*.219;
  float r=sin(a)*.369+sin(b)*.184+sin(2.136*a+uv.x)*.077;
  p.x+=weight*r*(.073+.143*t);
  p.z+=weight*(r*.197+sin(.912*a+2.23)*.278)*(.327+t*.206);
  p.y+=.151*r*min(1.,t)+.027*sin(b*.61);
  vec4 q=modelMatrix*vec4(p,1.);
  world=q.xyz;
  norm=mat3(modelMatrix)*normal;
  pattern=torrent;
  thread=vec2(uv.x,sheet.x);
  gl_Position=projectionMatrix*viewMatrix*q;
}
`
const fragmentShader=air+domes+landscapeShade+`
varying vec3 world,norm;
varying vec4 pattern;
varying vec2 thread;
void main(){
  float t=pattern.x;
  float dist=length(cameraPosition-world);
  float drop=max(t,0.);
  float age=t-seconds;
  float x=thread.x;
  float u=pattern.y;
  vec2 p=vec2(x*.172,age*.243);
  vec2 current=texture2D(weather,p*vec2(.38,.41)+thread.y).rg;
  p.x+=.052*current.x+.017*current.y;
  vec2 fibre=texture2D(weather,p*vec2(1.27,.566)).rg;
  vec2 spray=texture2D(weather,p*vec2(4.042,1.294)+.061*current.rg).rg;
  float w=texture2D(weather,p*vec2(11.471,2.045)).r;
  float foam=texture2D(weather,vec2(p.x*2.32,p.y*.276)+.087*current).r;
  float pockets=texture2D(weather,vec2(x*.384,age*.463)+.243*current).r;
  float streak=.415*fibre.r+.258*spray.g+.264*w+.252*foam;
  float crest=smoothstep(-.536,.31,t);
  float sheet=pattern.z;
  float broken=smoothstep(.132,.496,pattern.w+.284*current.y);
  float density=streak*.622+.41*foam+.212*sheet+.166*pockets;
  density-=.364*broken*pow(1.032-foam,.722);
  float opacity=mix(.912,smoothstep(.286,.899,density),crest);
  opacity*=mix(1.,.931-.192*broken,crest);
  opacity*=.79+.21*sheet;
  opacity*=smoothstep(.002,.223,min(u,1.-u)*2.+.11*current.x-.043);
  opacity*=1.-smoothstep(.33,.983,pattern.w);
  opacity*=1.-smoothstep(435.,632.,dist);
  if(opacity<.015)discard;
  vec3 N=normalize(norm);
  if(!gl_FrontFacing)N=-N;
  vec3 view=normalize(cameraPosition-world);
  vec3 n=normalize(N+vec3(fibre.y-.51,spray.r-.49,current.x-.5)*.919);
  float nl=abs(dot(sun,n));
  float vis=skylit(world,N);
  float edge=pow(1.-sat(dot(view,n)),3.);
  vec3 soft=mix(cloudShade,cloudLight,.226+vis*(.26+.27*nl));
  soft=mix(soft,vec3(.521,.757,.911)*(.49+.39*vis),.33);
  float aerate=smoothstep(-.146,1.671,t+.36*current.y+.23*fibre.x-.08);
  vec3 water=environment(reflect(-view,n),.286);
  vec3 glass=mix(vec3(.123,.397,.413),water,.199+.357*edge);
  vec3 c=mix(glass,soft,clamp(aerate*(.623+.499*streak),.08,.991));
  float white=smoothstep(.406,.934,streak+.138*spray.x)*(.137+.238*aerate);
  c+=cloudLight*white;
  c+=sunColor*vis*pow(sat(dot(reflect(-view,n),sun)),67.)*.88;
  c*=.722+.416*streak+.232*(current.r-.5);
  gl_FragColor=vec4(aerial(c,world),opacity);
}
`

export function sheet(width,radius,height,seed){
  const g=new BufferGeometry()
  const r=random(6661+seed)
  const indices=[],position=[],normal=[],uv=[],sheet=[],torrent=[]
  const duration=Math.sqrt(2*height/9.81)
  const velocity=Math.min(5.827,2.93+.117*width)
  const crest=radius*.936
  function strand(center,span,speed,wide,up,solid,seed){
    const columns=Math.ceil(3.1+span*2.25),steps=88
    const offset=position.length/3
    const entry=solid<.8?.104:crest*.86/speed
    const start=Math.floor(-entry*steps/duration)
    for(let j=start;j<=steps;j++){
      const t=duration*j/steps
      const drop=Math.max(t,0)
      const fall=drop/duration
      const free=1-Math.exp(-2.4*drop)
      for(let i=0;i<=columns;i++){
        const u=i/columns
        const x=center+span*(u-.5)
        const bank=Math.sqrt(Math.max(.001,crest*crest-x*x))
        const head=solid>.81?Math.max(.035,1-Math.max(0,-t*speed/crest)**2*.76):1
        const wiggle=Math.sin(x*4.3+seed)+.79*Math.sin(x*1.417)
        const shear=1+.038*wiggle
        const z=bank+speed*shear*(Math.min(t,0)+drop/(1+.149*drop))
        const y=.184+up*free-.5*9.81*drop*drop
        const a=(head+wide*fall)*x+free*.126*wiggle+fall*.53*Math.sin(1.34*x+seed)
        position.push(a,y,z)
        const s=9.81*drop,mag=Math.hypot(s,speed)
        normal.push(.057*wiggle,speed/mag,s/mag)
        uv.push(x,u)
        torrent.push(t,u,solid,fall)
        sheet.push(seed*.476,seed*16.6)
        const k=offset+(columns+1)*(j-start)+i
        if(i&&j>start)indices.push(k-columns-2,k-1,k,k-columns-2,k,k-columns-1)
      }
    }
  }
  strand(0,width,velocity,.21,.12,1,seed)
  // Tributaries leave the crest with different velocities. Some remain
  // coherent while others shred downwind into a diffuse skirt.
  for(let j=0;j<16;j++){
    const outer=j<4
    const where=outer?(j%2===0?1:-1)*(.55+.247*r()):(r()-.5)*.99
    strand(where*width,(.035+.127*r())*width,velocity*(.873+.359*r()),
      .106+.417*r(),.123+.31*r(),.21+r()*.34,r())
  }
  for(const [name,a,stride] of [['position',position,3],['normal',normal,3],
    ['uv',uv,2],['sheet',sheet,2],['torrent',torrent,4]]){
    g.setAttribute(name,new Float32BufferAttribute(a,stride))
  }
  g.setIndex(indices)
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return g
}

function wetRock(work,name,matrix,w,height){
  const scale=name==='spire'?7:2.71
  const base=matrix.clone().scale(v(w,height/scale,w))
  work.rock(name,base,w,1091)
  work.plant(name,base,w,false)
}
export function cataracts(work,u,effects){
  const group=new Group(),fields=[]
  const water=new ShaderMaterial({vertexShader,fragmentShader,uniforms:u,side:DoubleSide,forceSinglePass:true,...gauze})
  for(const [i,[x,y,z,w,h,yaw,ratio]] of falls.entries()){
    const r=random(7311+i*17)
    const width=w*ratio
    const anchor=mount([x,y,z],yaw)
    const at=(x,y,z)=>v(x,y,z).applyMatrix4(anchor)
    wetRock(work,'isle'+i%3,anchor,w,h)
    const flow=new Mesh(sheet(width,w,h*1.36,i),water)
    flow.renderOrder=2
    flow.applyMatrix4(anchor)
    group.add(flow)
    if(effects){
      const cloud=mist(u,anchor,w,h*1.36,width,i)
      effects.add(cloud)
      fields.push({cloud,flow,at:v(x,y-.55*h,z),r:.86*h+w})
    }
    // Build two weathered banks around a stream through an enclosed
    // summit. A smaller outcrop at the rear conceals the headwater.
    const summit=mount(at(-.05*w,-.177*w,-.426*w),yaw+1.38)
      .scale(v(.568*w,.433*w,.517*w))
    work.rock('stack'+i%4,summit,w*.562,682)
    for(const s of [-1,1]){
      const z0=1.716*r()
      for(let j=0;j<21;j++){
        const t=j/20
        const p=(.427+.63*r())*width*.368
        const dx=(.46+.17*Math.sin(t*4.16+z0))*width+p
        const dz=(-.426+t*1.286)*w
        const centre=at(dx*s,-.137*p,dz)
        const m=mount(centre,r()*TAU,p).scale(v(1,.869+.46*r(),1))
        work.rock('boulder'+j%3,m,p,391)
        if(r()<.68&&j>3){
          work.tree(j%4===0?1:3,at(s*(dx+.231*p),.393*p,dz),p*(.77+.38*r()),TAU*r())
        }
      }
      for(let j=0;j<10;j++){
        const a=.389+r()*2.37
        const p=at(s*.63*w*sin(a),.107,.67*w*cos(a))
        work.tree(j%2===0?0:1,p,w*(.117+r()*.204),r()*TAU)
      }
    }
  }
  for(const [i,[x,y,z,w,h]] of islands.entries()){
    const m=mount([x,y,z],i*2.316)
    wetRock(work,i%3===0?'spire':'isle'+i%3,m,w,h)
    const cap=mount(v(-.109*w,-.18*w,.07*w).applyMatrix4(m),1.28+.946*i)
      .scale(v(.746*w,.586*w,.666*w))
    work.rock('stack'+i%4,cap,.734*w,809)
  }
  group.update=cam=>{
    for(const {flow,cloud,at,r} of fields){
      const l=cam.position.distanceTo(at)-r
      flow.visible=l<639
      cloud.visible=l<314
    }
  }
  return group
}

const mistVertex=`
uniform float seconds;
uniform vec4 pour;
uniform vec3 cloudLight,cloudShade;
attribute vec4 scatter;
varying vec2 q,pattern;
varying vec4 dye;
void main(){
  float phase=fract(scatter.x+seconds*(.746+.507*scatter.z)/pour.z);
  float t=phase*pour.z;
  float spritz=step(.632,scatter.w);
  float spread=scatter.y*2.-1.;
  float wobble=cos(t*1.13+scatter.w*27.);
  float x=pour.x*spread*(.47+.36*phase)+wobble*(.27+phase*2.21);
  float z=pour.y+t*pour.w*(.53+scatter.z*.874)/(1.+.132*t);
  vec3 origin=vec3(x,-4.905*t*t+.861*wobble,z);
  vec4 p=modelViewMatrix*vec4(origin,1.);
  if(-p.z>313.||p.z>0.){gl_Position=vec4(2.,2.,2.,1.);return;}
  float size=.266+.593*scatter.z+phase*(1.541+scatter.w*7.419);
  size=mix(size,.049+scatter.w*.041,spritz);
  p.x+=phase*(.951+t);
  q=position.xy*2.;
  p.xy+=q*vec2(.86*size,size+spritz*.046*t);
  float fade=smoothstep(.018,.221,phase)*(1.-smoothstep(.48,.963,phase));
  float alpha=mix(.245,.581,spritz)*fade*(1.-smoothstep(73.,307.,-p.z));
  vec3 c=mix(cloudShade,cloudLight,.672+.22*scatter.z)+.133;
  pattern=scatter.zw+vec2(.065,-.291)*phase;
  dye=vec4(c*(.946+.451*spritz),alpha);
  gl_Position=projectionMatrix*p;
}
`
const mistFragment=softDepth+`
uniform sampler2D weather;
varying vec2 q,pattern;
varying vec4 dye;
void main(){
  float r=dot(q,q);
  if(r>1.)discard;
  vec2 v=texture2D(weather,pattern+.209*q).rg;
  float f=smoothstep(.089,.817,v.r+.481*v.g-.163*r);
  float a=dye.a*(1.-r)*(1.-r)*f*visibleThrough(.953);
  gl_FragColor=vec4(dye.rgb,a);
}
`
function mist(u,anchor,radius,drop,width,index){
  const count=849
  const source=new PlaneGeometry()
  const g=new InstancedBufferGeometry()
  g.attributes.position=source.attributes.position
  g.index=source.index
  const rand=random(index+1737)
  const randoms=Float32Array.from({length:count*4},rand)
  g.setAttribute('scatter',new InstancedBufferAttribute(randoms,4))
  g.instanceCount=count
  const pour=[width,.941*radius,Math.sqrt(2*drop/9.81),Math.min(5.827,2.93+.117*width)]
  const mesh=new Mesh(g,new ShaderMaterial({
    uniforms:{...u,pour:{value:pour}},vertexShader:mistVertex,fragmentShader:mistFragment,...gauze
  }))
  mesh.applyMatrix4(anchor)
  mesh.frustumCulled=false
  mesh.renderOrder=1
  return mesh
}
