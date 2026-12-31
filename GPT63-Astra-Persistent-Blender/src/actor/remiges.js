import {mantle} from './mantle.js'
import {
  BufferGeometry,Float32BufferAttribute,InstancedBufferAttribute,Matrix4,Vector3,
  ShaderMaterial,InstancedMesh,DoubleSide,DynamicDrawUsage
} from 'three'
import {materialLight} from './pbr.js'
import {random} from '../air/noise.js'
import {ease,clamp} from '../ride/rail.js'

const vertexShader=`
attribute vec4 plume,arch;
centroid varying vec2 vane;
centroid varying vec3 world,normalFlight;
flat varying vec4 type;
void main(){
  // Every blade is a curved, tapered ribbon around its central rachis.
  // The outer primaries narrow at their slots. Short coverts are rounded.
  float t=position.x,w=position.y;
  float primary=plume.x;
  float covert=plume.y;
  float phase=plume.z*19.46;
  float mid=sin(3.14159265*t);
  float edge=pow(max(.00004,sin(3.14159265*(.104+.896*t))),mix(.333,.364,covert));
  edge*=1.-primary*.391*smoothstep(.677,.94,t);
  edge*=1.+.014*sin(t*16.1+phase)+.022*cos(t*23.3+phase);
  float asym=1.+.223*w*(.754+.246*primary);
  float r=length(instanceMatrix[2].xyz);
  float curl=(.04+.064*plume.z)*mid*r;
  float cup=.193*r*(1.-w*w)*mid;
  vec3 longAxis=instanceMatrix[0].xyz;
  vec3 axis=instanceMatrix[2].xyz;
  vec3 side=normalize(axis);
  vec3 up=instanceMatrix[1].xyz;
  float twist=plume.w*r*(.031*w+.043*w*mid);
  float height=plume.w*(curl+cup-.009*t*t*t*(.13+primary));
  vec3 p=instanceMatrix[3].xyz+longAxis*t+arch.xyz*(4.*t*(1.-t));
  p+=axis*(w*asym*edge+.067*mid)+up*(height+twist);
  vec3 tangent=normalize(longAxis+4.*arch.xyz*(1.-2.*t));
  vec3 smoothN=normalize(up-tangent*dot(tangent,up));
  vec3 n=normalize(smoothN+side*(.164*w*mid-.041)+tangent*(.096*(t-.4)));
  world=(modelMatrix*vec4(p,1.)).xyz;
  normalFlight=mat3(modelMatrix)*n;
  vane=position.xy;
  type=plume;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`
const edges=`
centroid varying vec2 vane;
centroid varying vec3 world,normalFlight;
flat varying vec4 type;
void notches(){
  float t=vane.x,w=abs(vane.y);
  float q=t*31.+type.z*41.-.616*w;
  float n=fract(sin(floor(q)*81.171)*1791.46);
  if(w>.961+.023*sin(q*11.)+.016*sin(t*313.41))discard;
  if(t>.31&&w>.636+.18*n&&fract(q)<.039*n&&n>.746)discard;
}
`
const fragmentShader=materialLight+edges+`
void main(){
  notches();
  float t=vane.x,w=vane.y;
  float r=abs(w);
  vec3 V=normalize(cameraPosition-world);
  vec3 n=normalize(normalFlight);
  if(dot(n,V)<0.)n=-n;
  float crisp=1.-smoothstep(.008,.026,fwidth(t));
  float quill=.014+.029*(1.-t);
  float aa=clamp(fwidth(w),.0001,.077);
  float shaft=(1.-smoothstep(quill-aa,quill+aa,r))*(1.-smoothstep(.579,.98,t));
  float coord=t-.156*r-.02*w;
  float barbs=(.69*sin(761.*coord)+.55*sin(429.*coord+.871*r))*crisp;
  float age=type.z;
  float soft=type.y;
  float patina=noise(vec3(34.*t,4.1*w,type.z*17.3));
  float darken=smoothstep(.726,.999,r)*.141;
  vec3 dark=mix(vec3(.067,.073,.085),vec3(.31,.268,.234),.153+.411*age+.167*patina);
  vec3 light=mix(vec3(.724,.749,.761),vec3(1.,.989,.941),.61+.387*age);
  vec3 c=mix(dark,light,soft);
  c*=.829+.178*t+.069*barbs-darken+.061*patina;
  c=mix(c,vec3(.914,.831,.698),(.62-.31*soft)*shaft);
  n=normalize(n+mote(vec3(.62*t,.061*w,type.z))*.048*crisp);
  float shade=1.-(1.-cover(world,n))*skylit(world,n);
  float ao=mix(.517,.71,soft)+mix(.483,.29,soft)*smoothstep(.059,.782,t);
  float transmission=(.209+.518*soft)*(.67+.33*t);
  vec3 lit=featherLight(linearize(c),n,V,ao,shade,transmission);
  lit*=mix(.764,.924,soft)*(.947+.056*patina);
  lit+=extra(world,n,linearize(c));
  gl_FragColor=vec4(encode(lit),mask);
}
`

function blade(){
  const positions=[],indices=[],steps=21,width=6
  for(let i=0;i<=steps;i++)for(let j=0;j<=width;j++){
    const k=positions.length/3
    positions.push(i/steps,2*j/width-1,0)
    if(i&&j)indices.push(k-width-2,k-1,k,k-width-2,k,k-width-1)
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(positions,3))
  g.setIndex(indices)
  return g
}
const {sin,cos,PI}=Math
const X=new Vector3(1,0,0)

function layers(){
  const list=[],r=random(339418)
  for(let s=0;s<2;s++){
    // Longer, narrower primaries spread from the wrist. The broad
    // secondaries form the dark, nearly continuous trailing edge.
    for(const [count,primary] of [[23,false],[11,true]]){
      for(let j=0;j<count;j++){
        const u=(j+.32+.33*r())/count
        const at=primary?.567+.391*u:.018+.539*u
        const width=primary?.169-.083*u+.021*sin(PI*u):.077+.017*r()
        list.push({s,layer:0,sign:1,primary,u:at,t:u,width,seed:r()})
      }
    }
    // The upper and lower coverts overlap like shingles. Only the
    // leading rows are short enough to turn around the nose of the wing.
    for(const sign of [1,-1]){
      for(const [layer,count,begin,end,width] of [
        [1,42,.384,1.063,.059],[2,49,.238,.832,.048],[3,58,.133,.636,.042],
        [4,71,.086,.428,.032],[5,92,.043,.266,.025],[6,113,.019,.156,.0176]
      ]){
        for(let i=0;i<count;i++){
          const u=(i+.424+.318*(r()-.5))/count
          const at=.017+u*(.943+.017*r())
          const start=begin+.265*begin*(r()-.5)
          const tip=end*(.912+.167*r()+.045*cos(19.421*u+layer))
          const reach=width*(.891+.216*r())
          list.push({s,sign,layer,u:at,t:u,start,end:tip,width:reach,
            seed:r(),bias:.016*(r()-.34)})
        }
      }
    }
  }
  return list
}
const Y=new Vector3(0,1,0)

export function flightFeathers(uniforms){
  const feathers=layers()
  const g=blade(),meta=[]
  const back=mantle(uniforms)
  for(const f of feathers)meta.push(f.primary?1:0,f.layer?1:0,f.seed,f.sign)
  g.setAttribute('plume',new InstancedBufferAttribute(new Float32Array(meta),4))
  const curve=new InstancedBufferAttribute(new Float32Array(feathers.length*4),4)
  curve.setUsage(DynamicDrawUsage)
  g.setAttribute('arch',curve)
  const material=new ShaderMaterial({uniforms,vertexShader,fragmentShader,side:DoubleSide})
  const mesh=new InstancedMesh(g,material,feathers.length)
  const depthMaterial=new ShaderMaterial({vertexShader,fragmentShader:edges+`
    void main(){notches();gl_FragColor=vec4(1.);}`,side:DoubleSide,colorWrite:false})
  const shadow=new InstancedMesh(g,depthMaterial,feathers.length)
  mesh.add(back.mesh)
  shadow.add(back.shadow)
  mesh.frustumCulled=shadow.frustumCulled=false
  mesh.visible=shadow.visible=false
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  shadow.instanceMatrix=mesh.instanceMatrix

  const root=new Vector3(),span=new Vector3(),axis=new Vector3(),up=new Vector3()
  const across=new Vector3(),normal=new Vector3(),middle=new Vector3()
  const matrix=new Matrix4(),base=new Vector3(),end=new Vector3(),extreme=new Vector3()
  function flightEdge(out,u,wing,section,seed,time){
    const {s,wrist,tip,beat,lift}=wing
    const primary=u>.565
    const jitter=.0137*sin(9.146*time-3.237*u+seed*.94)+.041*(seed-.5)
    if(!primary){
      const t=clamp(u/.565)
      section.surface(out,u,.991,0)
      out.x=-.921-.162*sin(t*2.418)+jitter
      out.y-=.026+.071*t+.094*beat*t-jitter
      out.z+=s*(.094*t+.023*sin(t*2.742))
      return
    }
    const t=clamp((u-.565)/.391)
    const theta=.964*t+.571*t*t
    const spread=.132+1.461*sin(theta)*(1.-.141*t**12)
    span.subVectors(tip,wrist)
    span.x=0
    span.normalize()
    out.copy(wrist).addScaledVector(span,spread)
    out.x=wrist.x-(1.248-.098*t)*cos(theta)-.038*t+.67*jitter
    const flex=.038*sin(11.7*time+2.921*t-3.173*u)+.022*sin(seed*5.)
    out.y+=-.103+.274*t*t+.104*lift+.021*beat*t+.886*jitter+.683*flex*t
    out.z+=s*jitter*.517
  }
  function pose(wings,open,time){
    mesh.visible=shadow.visible=open>.091
    if(!mesh.visible)return
    back.pose(wings,open)
    for(let i=0;i<feathers.length;i++){
      const f=feathers[i],wing=wings[f.s],section=back.sections[f.s]
      const {u,seed,width,layer,primary,sign}=f
      const {s}=wing
      const w=layer?ease(.092,.448+.056*u,open):ease(.163+.229*u,.628+.213*u,open)
      const lift=ease(.311,.973,open)
      section.up(up,u)
      if(!layer){
        section.surface(root,u,.361,0)
        flightEdge(end,u,wing,section,seed,time)
        // A primary first extends along the arm, then flexes up at its end.
        middle.lerpVectors(root,end,.5)
        middle.addScaledVector(up,(primary?-.046+.028*seed-.052*f.t:.024+.016*seed)*lift)
        if(primary)middle.x-=.05*sin(PI*f.t)*lift
      }else{
        const pull=layer===1?.057:.019
        const to=Math.min(.997,u+(f.bias+pull)*(.6+.391*u))
        const tip=f.end
        const centre=.5*(f.start+Math.min(.998,tip))
        const depth=.001+.00116*(layer-1)
        section.surface(root,u,f.start,sign,-.009-.005*seed)
        section.surface(middle,.5*(u+to),centre,sign,depth)
        section.surface(end,to,Math.min(.993,tip),sign,.0031+depth)
        if(layer===1){
          // Ivory tips overlap the exposed dark fan, leaving the
          // outermost primaries free to separate.
          flightEdge(extreme,u,wing,section,seed,time)
          const reach=clamp(.046+ease(.302,.922,u)*.162+.472*(tip-1.))
          const far=ease(.54,.952,u)
          end.lerp(extreme,reach)
          end.addScaledVector(up,-.009*far*sign)
        }
        middle.addScaledVector(up,(.004+.006*seed)*sign)
      }
      // Bend is the offset of the middle station from a straight shaft.
      middle.sub(base.lerpVectors(root,end,.5)).multiplyScalar(w)
      end.lerp(base.copy(root).addScaledVector(X,-.018),1-w)
      axis.subVectors(end,root)
      normal.copy(up).lerp(Y,1-w)
      across.crossVectors(normal,axis).normalize().multiplyScalar(s)
      normal.crossVectors(axis,across).multiplyScalar(s).normalize()
      const tilt=(layer?.141:.079)*(seed-.5)+.071*sin(6.22*u+seed)
      span.copy(axis).normalize()
      across.applyAxisAngle(span,tilt)
      normal.applyAxisAngle(span,tilt)
      const size=width*(.05+.95*w)
      const fringe=layer?1.-.332*ease(.887,.989,u):1.
      across.multiplyScalar(size*fringe)
      curve.setXYZW(i,middle.x,middle.y,middle.z,layer)
      matrix.makeBasis(axis,normal,across).setPosition(root)
      mesh.setMatrixAt(i,matrix)
    }
    mesh.instanceMatrix.needsUpdate=curve.needsUpdate=true
  }
  return {mesh,shadow,pose,count:feathers.length,back,feathers}
}
