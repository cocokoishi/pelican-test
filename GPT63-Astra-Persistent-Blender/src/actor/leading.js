import {DataTexture,FloatType,Float32BufferAttribute,RGBAFormat,Mesh,DoubleSide,
  InstancedBufferAttribute,InstancedBufferGeometry,ShaderMaterial} from 'three'
import {random} from '../air/noise.js'
import {materialLight} from './pbr.js'

const vertex=`
attribute vec4 follicle;
uniform sampler2D wingSections;
uniform float splay,clock,gust;
centroid varying vec4 tuft;
centroid varying vec3 P,N;
void main(){
  float wing=sign(follicle.x);
  int row=wing>0.?2:0;
  float t=position.y,w=position.x;
  float f=follicle.z;
  float rnd=follicle.w;
  float a=follicle.y;
  float s=sign(a);
  float reach=(.62+.67*rnd)*splay;
  float r=sin(clock*7.26-14.17*follicle.x+4.62*a);
  float flick=gust*t*t*r;
  float theta=a+s*(.082+.267*f+.052*flick)*t*reach;
  float u=abs(follicle.x)+(.012+.029*rnd)*t*reach;
  float width=.0029+.0034*f;
  u+=w*width*(.701+.483*sin(3.14*t)-.596*t*t)*splay;
  float v=clamp(u,.0001,.9999)*float(STATIONS);
  int j=int(v);
  float q=fract(v);
  vec4 A=mix(texelFetch(wingSections,ivec2(j,row),0),texelFetch(wingSections,ivec2(j+1,row),0),q);
  vec4 B=mix(texelFetch(wingSections,ivec2(j,row+1),0),texelFetch(wingSections,ivec2(j+1,row+1),0),q);
  vec3 lift=vec3(0.,B.yz);
  float r1=sin(theta),r2=cos(theta),x=.5-.5*r2;
  float bend=(1.18-.434*x);
  float depth=B.x*(.196*sin(3.141593*x)-.19*x+bend*r1);
  float slope=B.x*((.61575*cos(3.141593*x)-.19-.434*r1)*r1*.5+bend*r2);
  vec3 norm=normalize(lift*(A.w*.5*r1)+vec3(slope,0.,0.));
  float rise=-.0023+t*.0081+(.0098*f+.0059*rnd)*sin(2.71*t)+.005*flick;
  vec3 p=A.xyz-vec3(x*A.w,0.,0.)+lift*depth+norm*(rise*splay);
  vec3 tip=norm+vec3(.034*rnd,.043*f,.149*w+.084*rnd-.04);
  N=mat3(modelMatrix)*tip;
  P=(modelMatrix*vec4(p,1.)).xyz;
  tuft=vec4(w,t,rnd,f);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}
`
const fragment=materialLight+`
centroid varying vec4 tuft;
centroid varying vec3 P,N;
void main(){
  float w=abs(tuft.x);
  float u=tuft.y;
  vec3 V=normalize(cameraPosition-P);
  vec3 n=normalize(N);
  float q=u-w*.187;
  float detail=1.-smoothstep(.015,.131,fwidth(q));
  float fine=.081*sin(q*141.+4.*tuft.z)*detail;
  float vein=1.-smoothstep(.012,.117,w);
  float fibre=.827+.188*u+.078*tuft.z+.047*vein+fine-.076*w;
  vec3 base=mix(vec3(.743,.774,.812),vec3(1.,.971,.907),.49+.509*tuft.w);
  float shade=1.-(1.-cover(P,n))*skylit(P,n);
  vec3 c=featherLight(linearize(base)*fibre,n,V,.841+.157*u,shade,.28+.316*u);
  gl_FragColor=vec4(encode(c+extra(P,n,linearize(base))),mask);
}
`

// Project the short feathers on the exact animated cross sections.
// All roots share a small four-row texture, updated only during flight.
export function leadingDown(sections,segments,uniforms){
  const count=44608
  const size=segments+1
  const data=new Float32Array(size*16)
  const field=new DataTexture(data,size,4,RGBAFormat,FloatType)
  const g=new InstancedBufferGeometry(),vertices=[],indices=[]
  for(let i=0;i<=4;i++){
    vertices.push(-1,i/4,0,1,i/4,0)
    const q=2*i
    if(i)indices.push(q-2,q-1,q,q-1,q+1,q)
  }
  const seeds=new Float32Array(count*4),r=random(720628)
  for(let i=0;i<count;i++){
    seeds[4*i]=(i%2?1:-1)*(.011+.932*r())
    seeds[4*i+1]=(r()-.5)*2.68
    seeds[4*i+2]=r()
    seeds[4*i+3]=r()
  }
  g.setIndex(indices)
  g.setAttribute('position',new Float32BufferAttribute(vertices,3))
  g.setAttribute('follicle',new InstancedBufferAttribute(seeds,4))
  g.instanceCount=count
  const splay={value:0}
  const m=new ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,side:DoubleSide,
    defines:{STATIONS:segments},uniforms:{...uniforms,splay,wingSections:{value:field}}})
  const mesh=new Mesh(g,m)
  mesh.frustumCulled=false
  function update(w){
    mesh.visible=w>.01
    if(!mesh.visible)return
    splay.value=w
    for(let wing=0;wing<2;wing++)for(let j=0;j<size;j++){
      const cell=sections[wing].cells[j]
      let k=wing*size*8+j*4
      data[k]=cell[0]
      data[k+1]=cell[1]
      data[k+2]=cell[2]
      data[k+3]=cell[3]
      k+=size*4
      data[k]=cell[4]
      data[k+1]=cell[5]
      data[k+2]=cell[6]
    }
    field.needsUpdate=true
  }
  return {mesh,update}
}
