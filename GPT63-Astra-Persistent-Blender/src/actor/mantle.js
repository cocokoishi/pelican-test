import {leadingDown} from './leading.js'
import {BufferGeometry,Float32BufferAttribute,DynamicDrawUsage,Vector3,Mesh,
  DoubleSide,ShaderMaterial} from 'three'
import {clamp,ease} from '../ride/rail.js'
import {materialLight} from './pbr.js'

const {sin,cos,PI,sqrt}=Math
const segments=72,around=42
const vertex=`
centroid varying vec3 world,N;
centroid varying vec2 surface;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*viewMatrix*p;
  world=p.xyz;
  N=mat3(modelMatrix)*normal;
  surface=uv;
}
`
const fragment=materialLight+`
centroid varying vec3 world,N;
centroid varying vec2 surface;
void main(){
  vec3 V=normalize(cameraPosition-world);
  vec3 n=normalize(N);
  if(dot(V,n)<0.)n=-n;
  float u=surface.x,v=surface.y;
  float speckle=noise(vec3(u*191.,v*54.,.19));
  float down=noise(vec3(u*459.,v*128.,speckle));
  float grain=1.-smoothstep(.0021,.011,fwidth(u));
  float fibre=cos(3071.*u+52.*v+3.7*speckle)*grain;
  vec3 white=mix(vec3(.811,.826,.848),vec3(.997,.963,.901),.53+.25*speckle);
  white*=.938+.064*down+.031*fibre;
  float shade=1.-(1.-cover(world,n))*skylit(world,n);
  float ao=.773+.204*smoothstep(.0,.269,u)-.144*v;
  vec3 lit=featherLight(linearize(white),n,V,ao,shade,.41);
  gl_FragColor=vec4(encode(lit+extra(world,n,linearize(white))),mask);
}
`

// A continuous section of plumage from the shoulder to the last metacarpal.
// Each station stores its leading point, chord, thickness and local normal.
// The coverts use this very same surface for their roots, bends and tips.
function leadingEdge(){
  const cells=Array.from({length:segments+1},()=>new Float64Array(7))
  const poles=Array.from({length:7},()=>new Float64Array(5))
  function pin(index,point,xOffset,dy,dz,chord,depth){
    const row=poles[index]
    row[0]=point.x+xOffset
    row[1]=point.y+dy
    row[2]=point.z+dz
    row[3]=chord
    row[4]=depth
  }
  const knuckle=new Vector3()
  function fit(wing,open){
    const {shoulder,elbow,wrist,tip,s}=wing
    const blend=ease(.243,.76,open)
    pin(0,shoulder,.131,-.061,-s*.154,.726,.126)
    pin(1,shoulder,.158,.004,s*.173,.81,.152)
    pin(2,elbow,.286,.034,s*.087,.831,.122)
    pin(3,wrist,.123,.037,-s*.107,.758,.101)
    pin(4,knuckle.lerpVectors(wrist,tip,.418),.134,.011,0,.616,.085)
    pin(5,knuckle.lerpVectors(wrist,tip,.872),.096,.001,0,.46,.066)
    pin(6,tip,-.027,-.021,s*.119,.035,.008)
    for(let i=0;i<=segments;i++){
      const u=i/segments
      const j=Math.min(5,Math.floor(u*6)),t=6*u-j
      const a=poles[Math.max(0,j-1)],b=poles[j],c=poles[j+1],d=poles[Math.min(6,j+2)]
      const row=cells[i]
      const w=ease(.087+.147*u,.463+.138*u,open)
      for(let k=0;k<5;k++){
        const delta=c[k]-b[k]
        const l=t*(1-t)*(1-t)*.5,r=-t*t*(1-t)*.5
        row[k]=b[k]+t*t*(3-2*t)*delta+l*(c[k]-a[k])+r*(d[k]-b[k])
      }
      row[0]=(-.166-.211*u)*(1-w)+row[0]*w
      row[1]=(1.536+.04*u)*(1-w)+row[1]*w
      row[2]=s*(.136+.13*u)*(1-w)+row[2]*w
      row[3]*=.103+.897*w
      row[4]*=.063+.937*w
    }
    for(let i=0;i<=segments;i++){
      const a=cells[Math.max(i-3,0)],b=cells[Math.min(segments,i+3)]
      const slope=clamp((b[1]-a[1])/Math.max(.039,(b[2]-a[2])*s),-.911,.911)*blend
      cells[i][5]=1/sqrt(1+slope*slope)
      cells[i][6]=-s*slope*cells[i][5]
    }
  }
  function surface(p,u,t,side,offset=0){
    const k=clamp(u)*segments,i=Math.min(segments-1,Math.floor(k))
    const a=cells[i],b=cells[i+1],v=k-i
    const X=a[0]+v*(b[0]-a[0]),Y=a[1]+v*(b[1]-a[1]),Z=a[2]+v*(b[2]-a[2])
    const chord=a[3]+v*(b[3]-a[3]),radius=a[4]+v*(b[4]-a[4])
    const y=a[5]+v*(b[5]-a[5]),z=a[6]+v*(b[6]-a[6])
    const bulge=2*sqrt(Math.max(0,t*(1-t)))*(1.18-.434*t)
    const ridge=radius*(.196*sin(PI*t)-.19*t)
    const h=ridge+side*(radius*bulge+offset)
    return p.set(X-chord*t,Y+y*h,Z+z*h)
  }
  function up(n,u){
    const row=cells[Math.round(clamp(u)*segments)]
    return n.set(0,row[5],row[6])
  }
  return {fit,surface,up,cells}
}

export function mantle(uniforms){
  const geo=new BufferGeometry(),tri=[],positions=[],uv=[]
  const sections=[leadingEdge(),leadingEdge()]
  const coords=[]
  for(let i=0;i<around;i++)coords.push([.5-.5*cos(2*PI*i/around),i<=around*.5?1:-1])
  for(let side=0;side<2;side++)for(let i=0;i<=segments;i++)for(let j=0;j<around;j++){
    const a=positions.length/3,b=(j+1)%around+a-j
    positions.push(0,0,0)
    uv.push(i/segments,coords[j][0])
    if(i){
      if(side)tri.push(a-around,b-around,a,b-around,b,a)
      else tri.push(a-around,a,b-around,b-around,a,b)
    }
  }
  const attribute=new Float32BufferAttribute(positions,3)
  attribute.setUsage(DynamicDrawUsage)
  geo.setIndex(tri)
  geo.setAttribute('position',attribute)
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  const mesh=new Mesh(geo,new ShaderMaterial({uniforms,side:DoubleSide,vertexShader:vertex,fragmentShader:fragment}))
  const shadow=new Mesh(geo,new ShaderMaterial({side:DoubleSide,colorWrite:false,
    vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'void main(){gl_FragColor=vec4(1.);}'}))
  mesh.frustumCulled=shadow.frustumCulled=false
  const down=leadingDown(sections,segments,uniforms)
  mesh.add(down.mesh)
  const p=new Vector3()
  function pose(wings,open){
    let k=0
    for(let s=0;s<2;s++){
      const section=sections[s]
      section.fit(wings[s],open)
      for(let i=0;i<=segments;i++)for(let j=0;j<around;j++){
        const [t,side]=coords[j]
        section.surface(p,i/segments,t,side)
        attribute.setXYZ(k++,p.x,p.y,p.z)
      }
    }
    down.update(ease(.263,.678,open))
    attribute.needsUpdate=true
    geo.computeVertexNormals()
  }
  return {sections,mesh,shadow,pose}
}
