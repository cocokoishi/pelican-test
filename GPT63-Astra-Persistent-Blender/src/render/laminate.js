export const materials=`
uniform highp sampler2DArray paintAtlas;
uniform highp sampler2DArray surfaceAtlas;
vec3 samplePaint(vec2 uv,float i){
  return texture(paintAtlas,vec3(uv,i)).rgb;
}
vec3 sampleDetail(vec2 uv,float i){
  vec3 s=texture(surfaceAtlas,vec3(uv,i)).rgb;
  return vec3(s.xy*2.-1.,s.z);
}
vec3 projectionWeights(vec3 n){
  vec3 w=n*n;w*=w;
  return w/max(dot(w,vec3(1.)),.0001);
}
// World-space projection keeps the strata continuous across rock seams.
vec3 outcrop(vec3 p,vec3 n,float i,out vec3 bump,out float rough){
  vec3 w=projectionWeights(n);
  vec3 c=w.x*samplePaint(p.zy,i)+w.y*samplePaint(p.xz,i)+w.z*samplePaint(p.xy,i);
  vec3 a=w.x*sampleDetail(p.zy,i),b=w.y*sampleDetail(p.xz,i),d=w.z*sampleDetail(p.xy,i);
  bump=vec3(d.x+b.x,a.y+d.y,a.x+b.y);
  rough=a.z+b.z+d.z;
  return c;
}
// Cotangent frame for cloth, timber and metal surfaces. This works with
// tapered, skinned geometries as it derives its basis after deformation.
vec3 surfaceNormal(vec3 N,vec3 P,vec2 uv,vec2 bump){
  vec3 p1=dFdx(P),p2=dFdy(P);
  vec2 u1=dFdx(uv),u2=dFdy(uv);
  vec3 a=cross(p2,N),b=cross(N,p1);
  vec3 T=a*u1.x+b*u2.x;
  vec3 B=a*u1.y+b*u2.y;
  float inv=inversesqrt(max(max(dot(T,T),dot(B,B)),1.e-18));
  return normalize(N+(T*bump.x+B*bump.y)*inv);
}
`
