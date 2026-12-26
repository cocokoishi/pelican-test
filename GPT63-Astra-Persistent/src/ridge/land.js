import { T } from '../shape.js'
import { curve } from './bridge.js'

// A second horizontal layer receives the boardwalk's projected shadow.
// It samples the analytic hill function, so pylons and their wakes stay
// locked to the same span as the camera passes underneath an arch.
export function groundcover(layer, scene) {
  const uniforms = {
    coord: { value: 0 },
    bend: { value: 0 },
    base: { value: 0 },
    waves: { value: Array.from({ length: 4 }, () => new T.Vector3()) },
    region: { value: 0 },
    night: { value: 0 },
    t: { value: 0 },
    haze: { value: new T.Color() },
  }
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
   varying vec3 world;
   void main(){
    world=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
    fragmentShader: `
   varying vec3 world;
   uniform float t,coord,bend,base,region,night;
   uniform vec3 waves[4],haze;
   float elevation(float x){
    float y=base+1.13;
    for(int i=0;i<4;i++)y+=waves[i].x*sin((x+coord)*waves[i].y+waves[i].z);
    return y;
   }
   float road(float x){
    float u=max(0.,abs(x)-3.);
    return bend*u*u*inversesqrt(364.+u*u);
   }
   float hash(vec2 s){
    vec3 v=fract(s.xyx*vec3(.1031,.1030,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
   }
   float cloud(vec2 p) {
    vec2 ip=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(ip),hash(ip+vec2(1,0)),f.x),mix(hash(ip+vec2(0,1)),hash(ip+vec2(1,1)),f.x),f.y);
   }
   float stripe(float u,float rad,float w){return 1.-smoothstep(rad-w,rad+w,abs(u));}
   void main(){
    vec2 p=world.xz+vec2(coord,0.);
    float d=length(world-cameraPosition);
    float fog=1.-exp(-.00035*d*d);
    float nightfall=1.-.59*night;
    float z=world.z-road(world.x);
    float px=mod(p.x+2.,4.)-2.;
    float pz=abs(z)-1.122;
    float r=length(vec2(px,pz));
    float h=elevation(world.x);
    float dx=world.x+.625*h;
    h=elevation(dx);
    float shadow=1.-smoothstep(1.55,2.09,abs(world.z+.5*h-road(world.x+.625*h)));
    // The projected piers meet the bridge shadow on the far edge.
    float pier=0.;
    for(int j=-1;j<=1;j++){
     float u=px+4.*float(j);
     float v=world.z-road(world.x-u);
     float proj=-u/.625;
     float stripDist=abs(abs(v-.8*u)-1.122);
     pier=max(pier,stripe(stripDist,.205,.129)*smoothstep(-.31,.2,proj)*(1.-smoothstep(h-.34,h+.12,proj)));
    }
    float occ=.235*max(shadow,.92*pier)+.384*(1.-smoothstep(.093,.59,r));
    bool dry=region==2.||region==3.||region==5.;
    vec3 col=vec3(.018,.068,.16);
    float alpha=occ*(1.-fog);
    if(region==2.){
      // A patchwork of cut fields, windrows, flowers and grass.
      vec2 a=mat2(.884,-.466,.466,.884)*p;
      a.x+=.56*sin(.149*a.y);
      a.y+=.853*sin(.112*a.x);
      vec2 plot=a/vec2(12.6,8.9);
      vec2 q=abs(fract(plot)-.5);
      float lane=smoothstep(.453,.489,max(q.x,q.y));
      float warm=hash(floor(plot));
      col=mix(vec3(.168,.415,.108),vec3(.93,.642,.114),smoothstep(.16,.83,warm));
      float reed=sin(a.x*10.6+.92*sin(a.y*1.18+t*.77));
      col*=.926+.067*reed+.052*sin(2.32*a.x)+.053*cloud(p*.779);
      col=mix(col,vec3(.22,.42,.099),lane);
      float ear=smoothstep(.798,.878,cloud(a*vec2(7.,3.5)+.18*cos(t)));
      col=mix(col,vec3(1.,.92,.337),ear*.77);
    }else if(region==3.){
      float s=.32*p.y+.185*p.x+.517*sin(.478*p.x)+cloud(.226*p)*1.26;
      float dune=.5+.5*sin(s);
      float ripple=.5+.5*sin(s*16.6+1.22*sin(1.21*p.x+.36*p.y));
      col=mix(vec3(.615,.21,.077),vec3(1.,.694,.311),dune);
      col*=.886+.075*cloud(p*2.68)+.06*ripple;
    }else if(region==5.){
      float n=cloud(p*.23+.031*t)+.357*cloud(p*.553-.047*t);
      col=mix(vec3(.269,.456,.807),vec3(.998,.923,.956),smoothstep(.134,1.1,n));
      occ*=.48;
    }else{
      float ripple=.377+.116*sin(t*2.82+p.x+.684*cos(t*1.163));
      float foam=stripe(r-ripple,.047,.026)+.4*stripe(r-1.663*ripple,.036,.027);
      float a=foam*.54*(1.-fog)*nightfall;
      col=mix(col,vec3(.96,1.,.95),min(1.,a/(alpha+a+.001)));
      alpha+=a;
    }
    if(dry){
      alpha=1.;
      col*=mix(vec3(1.),vec3(.238,.337,.533),night);
      col=mix(col*(1.-occ),haze,fog);
    }
    gl_FragColor=vec4(col,clamp(alpha,0.,1.));
    #include <colorspace_fragment>
   }`,
  })
  const plane = new T.Mesh(new T.PlaneGeometry(222, 222), mat)
  plane.rotation.x = -Math.PI / 2
  plane.position.y = -1.115
  plane.renderOrder = -1
  layer.add(plane)
  let current = null
  return (s, night = 0) => {
    const course = s.course
    if (current !== course) {
      current = course
      const { point } = course.road
      uniforms.base.value = point.base
      point.waves.forEach((v, i) => uniforms.waves.value[i].fromArray(v))
      uniforms.region.value = course.route.region
    }
    uniforms.haze.value.copy(scene.fog?.color || new T.Color(0xb3e6ec))
    uniforms.coord.value = s.x
    uniforms.bend.value = curve(s.x)
    uniforms.night.value = night
    uniforms.t.value = s.t
  }
}
