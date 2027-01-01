import {headScale,eyePivot} from './skull.js'
import {birdSurface} from './plumage.js'
import {
  Group,Vector3,Mesh,InstancedBufferGeometry,Float32BufferAttribute,DataTexture,FloatType,RGBAFormat,
  ShaderMaterial,DoubleSide
} from 'three'
import {materialLight} from './pbr.js'
import {random} from '../air/noise.js'
import {ease} from '../ride/rail.js'

const vertex=`
uniform highp sampler2D roots;
uniform float gust,clock;
// A subpixel barb may cover only one MSAA sample. Keep its pigment and
// normal inside that triangle even when the pixel centre lies outside it.
centroid varying vec4 dye;
centroid varying vec3 point;
centroid varying vec3 softNormal;
centroid varying vec3 profile;
centroid varying vec4 seedPoint;
void main(){
  int blade=gl_VertexID/(2*(FIBRE_STEPS+1));
  int u=blade*5;
  vec4 follicles=texelFetch(roots,ivec2(u,gl_InstanceID),0);
  vec4 strandSeed=texelFetch(roots,ivec2(u+1,gl_InstanceID),0);
  vec4 directionWidth=texelFetch(roots,ivec2(u+2,gl_InstanceID),0);
  binding=texelFetch(roots,ivec2(u+3,gl_InstanceID),0);
  vec4 downColor=texelFetch(roots,ivec2(u+4,gl_InstanceID),0);
  mat4 b=modelMatrix*pose();
  vec3 n=follicles.xyz;
  vec3 d=directionWidth.xyz;
  float h=position.y;
  float x=position.x;
  float rand=strandSeed.w;
  vec3 spread=normalize(cross(d,n));
  vec3 swayed=d+spread*(follicles.w*rand*.28);
  float bend=sin(h*3.1415926);
  float sway=sin(clock*9.+strandSeed.x*14.+strandSeed.y*5.6+rand*2.5);
  vec3 p=strandSeed.xyz+h*swayed;
  #if FIBRE_STEPS > 3
  // Root stiffness, an arched crest and a travelling ripple in the tip.
  float flex=h*h*(.77+.23*h);
  float pulse=clock*9.431-5.829*h+strandSeed.y*17.7;
  p=strandSeed.xyz+vec3(swayed.x*h,swayed.y*flex,swayed.z*h);
  p+=n*(.0034+follicles.w*.882*bend);
  p.y+=bend*(.024+.0117*rand)+h*h*.0114*rand;
  p.z+=bend*(.006+.012*rand)*sin(h*6.2+rand*3.71);
  p.y+=flex*(.005+gust*.023)*sin(pulse+rand*.741);
  p.z+=flex*(.002+gust*.012)*cos(pulse*1.62+.491*rand);
  #else
  float crest=.0;
  p+=n*((h+(.55+.397*crest)*bend)*follicles.w-.0016);
  p.y+=crest*(.021*bend-.064*h*h);
  p+=spread*(bend*directionWidth.w*rand*.46);
  p.y+=h*h*sway*(.139+.43*gust)*follicles.w;
  #endif
  vec3 axis=mat3(b)*spread;
  vec3 rootNormal=normalize(mat3(b)*n);
  vec3 bias=normalize(cameraPosition-(b*vec4(p,1.)).xyz);
  vec3 side=normalize(cross(mat3(b)*swayed,bias));
  // Tilt the edge blades toward the lens just enough to retain a fine
  // feather fringe at grazing angles.
  side*=sign(dot(side,axis));
  axis=mix(axis,side,.49*(1.-abs(dot(rootNormal,bias))));
  float breadth=x*max(.021,.52+.54*bend-.484*h*h);
  #if FIBRE_STEPS > 3
    breadth*=.886+.126*sin(h*9.353+rand*4.91);
  #endif
  point=(b*vec4(p,1.)).xyz+axis*(breadth*directionWidth.w);
  softNormal=normalize(rootNormal+axis*(.22*x+.103*rand)+normalize(mat3(b)*d)*(.114*h-.042));
  dye=downColor;
  profile=vec3(x,h,rand);
  seedPoint=vec4(strandSeed.xyz,step(19.5,binding.w));
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}
`

const fragment=materialLight+birdSurface+`
centroid varying vec4 dye;
centroid varying vec3 point;
centroid varying vec3 softNormal;
centroid varying vec3 profile;
centroid varying vec4 seedPoint;
void main(){
  vec3 N=normalize(softNormal);
  vec3 V=normalize(cameraPosition-point);
  float taper=profile.y;
  float rib=abs(profile.x);
  float t=taper-rib*.095+profile.z;
  float visible=1.-smoothstep(.013,.169,fwidth(t));
  float barbs=sin(t*101.)*.044*visible+sin(t*69.)*.022*visible;
  float ao=.32+.68*dye.a;
  float occ=1.-(1.-cover(point,N))*skylit(point,N);
  float core=1.-smoothstep(.008,.088,rib);
  float fibre=.773+.231*taper+.067*profile.z-.041*rib+barbs+.062*core;
  #if FIBRE_STEPS > 3
  fibre*=.971+.096*taper;
  #endif
  #if FIBRE_STEPS > 3
  vec3 pigment=dye.rgb;
  #else
  vec3 pigment=birdColor(seedPoint.xyz,dye.rgb,seedPoint.w);
  #endif
  vec3 base=linearize(pigment);
  vec3 c=featherLight(base*fibre,N,V,ao,occ,.22+.51*taper);
  c+=extra(point,N,base);
  gl_FragColor=vec4(encode(c),mask);
}
`

// Reproject the grooming field into the tangent plane of each triangle.
// Each follicle inherits both skin weights from the nearest corner.
export function groom(model,light,articulate){
  const rnd=random(925318)
  const attrs=model.geometry.attributes
  const idx=model.geometry.index.array
  const ids=Object.fromEntries(Object.keys(model.bone).map((x,i)=>[x,i]))
  const p=new Vector3(),a=new Vector3(),b=new Vector3(),c=new Vector3()
  const t=new Vector3(),f=new Vector3(),n=new Vector3(),g=new Vector3()
  const d=new Vector3(),e=new Vector3(),h=new Vector3()
  const {position:coords,normal,binding,pigment}=attrs
  const roots=[],norms=[],direction=[],joints=[],color=[]
  const mix=(A,B,C,X,Y,Z)=>A*X+B*Y+C*Z
  for(let i=0;i<idx.length;i+=3){
    const ia=idx[i],ib=idx[i+1],ic=idx[i+2]
    const surface=binding.getW(ia)
    if(surface!==1&&surface!==20)continue
    const vane=surface===20
    a.fromBufferAttribute(coords,ia);b.fromBufferAttribute(coords,ib);c.fromBufferAttribute(coords,ic)
    const area=t.subVectors(b,a).cross(f.subVectors(c,a)).length()*.5
    if(!area)continue
    d.fromBufferAttribute(normal,ia);e.fromBufferAttribute(normal,ib);h.fromBufferAttribute(normal,ic)
    const bone=binding.getX(ia)
    const thigh=bone===ids.legL||bone===ids.legR||bone===ids.thighL||bone===ids.thighR
    const count=Math.floor(area*(vane?4100:thigh?21400:27200)+rnd())
    for(let k=0;k<count;k++){
      let u=rnd(),v=rnd()
      if(u+v>1){u=1-u;v=1-v}
      const w=1-u-v
      const ao=mix(pigment.getW(ia),pigment.getW(ib),pigment.getW(ic),u,v,w)
      if(ao<.26)continue
      p.copy(a).multiplyScalar(u).addScaledVector(b,v).addScaledVector(c,w)
      n.copy(d).multiplyScalar(u).addScaledVector(e,v).addScaledVector(h,w).normalize()
      let length=.046+.048*rnd(), width=.0028+.0067*rnd(), lift=.005+.013*rnd()
      const side=Math.sign(p.z)
      if(vane){
        if(n.z*side<.08)continue
        if(p.x<-.886||p.x>.392)continue
        length=.036+.051*rnd()
        lift=.0024+.008*rnd()
        width=.001+.0018*rnd()
        g.set(p.x>.128?1:-1,-.43+.17*Math.sin(p.y*19+p.x*8),.09*side)
      }else if(thigh){
        g.set(bone===ids.legL||bone===ids.legR?-.76:.46,-1,.083*side)
        length=.022+.054*rnd()
        lift=.005+.011*rnd()
        width=.0013+.00188*rnd()
      }else if(p.y>2.056){
        // Paint a continuous combing direction from the lower neck, over
        // the cheek and along the nape. The short hairs taper into
        // the edge of the bare mask instead of ending in a hard circle.
        const x=(p.x-eyePivot[0])/headScale,y=(p.y-eyePivot[1])/headScale+.396*x
        const orbit=Math.hypot(x*(x<0?1.076:.62),y*(y>0?1.144:.937))
        if(orbit<.071+rnd()*.009&&Math.abs(p.z)>.052)continue
        const cx=x+.555,cy=.171-y+.396*x
        const left=.461+.571*(cy-.123)-.014*Math.sin((cy-.124)*21)
        const cap=.112+2.19*(cx-.559)**2
        const clear=Math.min(cx-left,cy-cap,.298-.214*(cx-.55)-cy)
        if(clear>rnd()*.009-.004&&Math.abs(p.z)>.012)continue
        if(cx>.631&&cy>.143&&cy<.383&&Math.abs(p.z)>.031)continue
        const behind=ease(.104,-.172,p.x)
        const short=ease(-.008,.04,-clear)
        const face=ease(2.24,2.523,p.y+.046*Math.sin(p.x*14.))
        const tow=.29+.71*short
        const head=(.014+.015*rnd()+Math.pow(behind,1.51)*(.012+.041*rnd()))*tow
        const temple=ease(.109,.068,orbit)
        length=(head*face+(.024+.032*rnd())*(1-face))*(1-.63*temple)
        lift=(.003+.009*rnd()+behind*.0092*rnd())*(1-.68*temple)
        width=.0013+.0019*rnd()+.0001*behind
        length*=.825;lift*=.859;width*=.847
        if(x>-.039){length*=.661;lift*=.637}
        if(p.y>2.586&&p.x>.061){length*=.771;lift*=.69}
        const brow=ease(2.469,2.688,p.y)
        const stream=ease(2.205,2.62,p.y)
        const mantle=ease(2.056,2.156,p.y)
        const neck=-.221-.177*mantle-.73*face
        const ridge=ease(.149,-.057,p.x)*face
        g.set(neck,-.966+.529*stream+.721*brow-.137*ridge,(.144-.11*stream)*side)
      }else{
        const slope=ease(-.46,.146,p.x)
        if(p.y>1.824&&p.x<-.12&&n.y<0)continue
        if(Math.abs(p.z)>.241&&p.x<-.08&&p.y>1.403&&p.y<1.693)continue
        if(p.x>.311&&Math.abs(p.z)>.188)continue
        g.set(-1+.723*slope,-.412-.89*slope,.116*side)
        length=.047+.058*rnd()
        width=.00173+.00282*rnd()
        lift=.006+.014*rnd()
        if(p.x>.015&&Math.abs(p.z)>.286){
          g.set(.79,-.629,.016*side)
          length=.028+.037*rnd()
          lift*=.43;width*=.48
        }
        if(p.y>1.755) {
          const shrink=1.-.49*ease(1.767,1.954,p.y)
          length*=shrink;lift*=shrink;width*=shrink
        }
      }
      const clump=Math.sin(27*p.x+31*p.y-22*p.z)+Math.sin(53*p.z+10*p.y)
      g.x+=.097*(rnd()-.5)+.036*clump
      g.z+=.237*(rnd()-.5)+.056*clump
      g.y+=.177*(rnd()-.5)
      g.projectOnPlane(n).setLength(length)
      if(g.lengthSq()<.00000006)continue
      const j=u>v&&u>w?ia:v>w?ib:ic
      roots.push(p.x,p.y,p.z,2*rnd()-1)
      norms.push(n.x,n.y,n.z,lift)
      direction.push(g.x,g.y,g.z,width)
      joints.push(binding.getX(j),binding.getY(j),binding.getZ(j),binding.getW(j))
      for(let k=0;k<3;k++)color.push(Math.round(mix(pigment.array[4*ia+k],pigment.array[4*ib+k],pigment.array[4*ic+k],u,v,w)))
      color.push(Math.round(255*ao))
    }
  }
  // The long, loose occipital feathers flex on their own joint. A narrow
  // bundle of filaments provides the wisps between the sculpted shafts.
  const back=roots.length/4
  for(let i=0;i<3182;i++){
    const a=(rnd()-.5)*2.487,phase=rnd(),s=Math.sin(a),c=Math.cos(a)
    const base=.009+.108*(rnd()-.5)
    const z=.159*s
    const l=.078+.121*rnd()**1.581
    roots.push(.2245+(base-.2245)*headScale,2.556+(-.079+.168*c+.021*(phase-.34))*headScale,z*headScale,rnd()*2-1)
    norms.push(-.394,.777*c,.734*s,.011+.017*rnd())
    direction.push(-l,-.044-.102*phase-l*.146+.11*(rnd()-.412),.027*s+.053*(rnd()-.5),.00024+.00074*rnd()**2)
    joints.push(ids.crest,ids.crest,0,21)
    color.push(242,225+Math.round(17*rnd()),211+Math.round(19*rnd()),221+Math.round(33*rnd()))
  }
  const streams=[norms,roots,direction,joints,color]
  const count=roots.length/4
  function batch(first,last,segments){
    const block=256,rows=Math.ceil((last-first)/block)
    const payload=new Float32Array(rows*block*20)
    const slots=Array.from({length:last-first},(_,i)=>i+first)
    // Random, deterministic thinning. At distance the density falls evenly
    // across the whole surface rather than disappearing by body part.
    for(let i=slots.length-1;i>0;i--){
      const j=Math.floor((i+1)*rnd())
      const t=slots[i];slots[i]=slots[j];slots[j]=t
    }
    for(let i=0;i<rows*block;i++){
      if(i>=slots.length){
        payload[i*20+1]=1
        payload[i*20+8]=.01
        continue
      }
      const j=slots[i]*4
      for(let f=0;f<5;f++){
        for(let k=0;k<4;k++)payload[i*20+4*f+k]=streams[f][j+k]*(f===4?1/255:1)
      }
    }
    const atlas=new DataTexture(payload,block*5,rows,RGBAFormat,FloatType)
    atlas.needsUpdate=true
    const geo=new InstancedBufferGeometry()
    const positions=[],indices=[]
    for(let i=0;i<block;i++)for(let k=0;k<=segments;k++){
      positions.push(-1,k/segments,0,1,k/segments,0)
      const q=i*2*(segments+1)+k*2
      if(k>0)indices.push(q-2,q-1,q,q-1,q+1,q)
    }
    geo.setAttribute('position',new Float32BufferAttribute(positions,3))
    geo.setIndex(indices)
    geo.instanceCount=rows
    const uniforms={roots:{value:atlas},...light}
    const material=new ShaderMaterial({uniforms,
      defines:{GROOM:1,JOINT_COUNT:model.palette.length,FIBRE_STEPS:segments},
      vertexShader:articulate.replace('attribute vec4 binding;','vec4 binding;')+vertex,
      fragmentShader:fragment,side:DoubleSide})
    const mesh=new Mesh(geo,material)
    mesh.frustumCulled=false
    return {mesh,detail:n=>{geo.instanceCount=Math.ceil(rows*n)}}
  }
  const down=batch(0,back,3)
  const wisps=batch(back,count,9)
  const mesh=new Group()
  mesh.add(down.mesh,wisps.mesh)
  return {mesh,count,detail(n){
    down.detail(n)
    wisps.detail(Math.sqrt(n))
  }}
}
