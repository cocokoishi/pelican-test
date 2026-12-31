import {
  Vector3,Mesh,InstancedBufferGeometry,Float32BufferAttribute,DataTexture,FloatType,RGBAFormat,
  ShaderMaterial,DoubleSide
} from 'three'
import {materialLight} from './pbr.js'
import {random} from '../air/noise.js'
import {ease} from '../ride/rail.js'

const vertex=`
uniform highp sampler2D roots;
uniform float gust,clock;
varying vec4 dye;
varying vec3 point;
varying vec3 softNormal;
varying vec3 profile;
void main(){
  int blade=gl_VertexID>>3;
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
  float crest=step(.14,length(d));
  p+=n*((h+(.55+.397*crest)*bend)*follicles.w-.0016);
  p.y+=crest*(.021*bend-.064*h*h);
  p+=spread*(bend*directionWidth.w*rand*.46);
  p.y+=h*h*sway*(.139+.43*gust)*follicles.w;
  vec3 axis=mat3(b)*spread;
  vec3 rootNormal=normalize(mat3(b)*n);
  vec3 bias=normalize(cameraPosition-(b*vec4(p,1.)).xyz);
  vec3 side=normalize(cross(mat3(b)*swayed,bias));
  // Tilt the edge blades toward the lens just enough to retain a fine
  // feather fringe at grazing angles.
  side*=sign(dot(side,axis));
  axis=mix(axis,side,.49*(1.-abs(dot(rootNormal,bias))));
  float breadth=x*max(.035,.49+.58*bend-.412*h*h);
  point=(b*vec4(p,1.)).xyz+axis*(breadth*directionWidth.w);
  softNormal=normalize(rootNormal+axis*(.22*x+.103*rand)+normalize(mat3(b)*d)*(.114*h-.042));
  dye=downColor;
  profile=vec3(x,h,rand);
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}
`

const fragment=materialLight+`
varying vec4 dye;
varying vec3 point;
varying vec3 softNormal;
varying vec3 profile;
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
  float fibre=.838+.164*taper+.076*profile.z-.032*rib+barbs+.061*core;
  vec3 base=linearize(dye.rgb);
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
    const thigh=bone===ids.legL||bone===ids.legR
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
        g.set(.37,-1,.083*side)
        length=.022+.054*rnd()
        lift=.005+.011*rnd()
        width=.0016+.00233*rnd()
      }else if(p.y>2.326){
        // Keep bill, orbital patch, lens and strap unobstructed.
        const x=p.x-.2245,y=p.y-2.556+.396*x
        if(Math.hypot(x*(x<0?1.076:.62),y*(y>0?1.144:.937))<.078&&Math.abs(p.z)>.052)continue
        const band=p.y-2.607-.385*(p.x-.101)
        const long=ease(.094,-.115,p.x)
        const short=ease(-.026,.051,Math.abs(band))
        length=(.012+.013*rnd()+Math.pow(long,1.65)*(.026+.084*rnd()))*(.31+.69*short)
        lift=.002+.009*rnd()+long*.024*rnd()
        width=.001+.0023*rnd()+.0014*long
        if(p.x>.188){length*=.61;lift*=.62}
        if(p.y>2.586&&p.x>.063){length*=.79;lift*=.67}
        g.set(-1,p.y>2.58?.076:-.617,.018*side)
      }else if(p.y>1.99){
        g.set(-.304,-1,.144*side)
        length=.023+.033*rnd()
        width=.002+.0029*rnd()
        lift=.004+.008*rnd()
      }else{
        const slope=ease(-.46,.146,p.x)
        if(p.y>1.792&&p.x>-.063&&p.x<.245&&Math.abs(p.z)<.195)continue
        if(Math.abs(p.z)>.241&&p.x<-.08&&p.y>1.403&&p.y<1.693)continue
        if(p.x>.311&&Math.abs(p.z)>.188)continue
        g.set(-1+.546*slope,-.28-.89*slope,.146*side)
        length=.049+.075*rnd()
        width=.0034+.0051*rnd()
        lift=.006+.014*rnd()
        if(p.x>.015&&Math.abs(p.z)>.286){
          g.set(.79,-.629,.016*side)
          length=.028+.037*rnd()
          lift*=.43;width*=.48
        }
        if(p.y>1.755) {
          const shrink=1.-.72*ease(1.767,1.862,p.y)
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
  for(let i=0;i<2736;i++){
    const a=(rnd()-.5)*2.24,phase=rnd(),s=Math.sin(a),c=Math.cos(a)
    const base=.088+.066*(rnd()-.5)
    const z=.159*s
    const l=.164+.221*rnd()**1.74
    roots.push(base,2.501+.204*c+.041*(phase-.34),z,rnd()*2-1)
    norms.push(-.36,.78*c,.62*s,.014+.023*rnd())
    direction.push(-l,-.048-l*.169+.115*(rnd()-.38),.026*s+.051*(rnd()-.5),.00073+.0026*rnd()**2)
    joints.push(ids.crest,ids.crest,0,21)
    color.push(247,242+Math.round(5*rnd()),229+Math.round(11*rnd()),221+Math.round(33*rnd()))
  }
  const fields={follicles:new Float32Array(norms),strandSeed:new Float32Array(roots),
    directionWidth:new Float32Array(direction),binding:new Uint8Array(joints),downColor:new Uint8Array(color)}
  const count=roots.length/4
  // Stratify the density levels so that dropping a level does not remove
  // entire body parts. Seeded order keeps repeated exports identical.
  for(let i=count-1;i>0;i--){
    const j=Math.floor((i+1)*rnd())
    for(const field of [fields.follicles,fields.strandSeed,fields.directionWidth,fields.binding,fields.downColor])
      for(let k=0;k<4;k++){
        const val=field[i*4+k]
        field[i*4+k]=field[j*4+k]
        field[j*4+k]=val
      }
  }
  // One instance carries 256 strips. Tiny one-strip instances otherwise
  // spend most of a wavefront idle on many GPUs. Share the same vertex
  // and index streams across batches, fetch the moving roots in the VS.
  const block=256,rows=Math.ceil(count/block)
  const payload=new Float32Array(rows*block*20)
  const streams=Object.values(fields)
  for(let i=0;i<rows*block;i++){
    const j=Math.min(count-1,i)*4
    for(let f=0;f<5;f++){
      for(let k=0;k<4;k++)payload[i*20+4*f+k]=streams[f][j+k]*(f===4?1/255:1)
    }
  }
  const atlas=new DataTexture(payload,block*5,rows,RGBAFormat,FloatType)
  atlas.needsUpdate=true
  const geo=new InstancedBufferGeometry()
  const positions=[],indices=[]
  for(let i=0;i<block;i++)for(let k=0;k<=3;k++){
    positions.push(-1,k/3,0,1,k/3,0)
    const q=i*8+k*2
    if(k>0)indices.push(q-2,q-1,q,q-1,q+1,q)
  }
  geo.setAttribute('position',new Float32BufferAttribute(positions,3))
  geo.setIndex(indices)
  geo.instanceCount=rows
  const uniforms={roots:{value:atlas},joints:{value:model.palette},...light}
  const material=new ShaderMaterial({uniforms,defines:{JOINT_COUNT:model.palette.length},
    vertexShader:articulate.replace('attribute vec4 binding;','vec4 binding;')+vertex,
    fragmentShader:fragment,side:DoubleSide})
  const mesh=new Mesh(geo,material)
  mesh.frustumCulled=false
  return {mesh,count,detail:n=>{geo.instanceCount=Math.ceil(rows*n)}}
}
