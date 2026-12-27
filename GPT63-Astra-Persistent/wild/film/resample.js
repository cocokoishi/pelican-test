// The driver keeps a stable framebuffer while the governor changes the
// active part of it. Sampling is clamped to the last *active* texel so
// previous, larger frames never leak into bloom, the lens or the corners.
export function renderWindow(target, capacityW, capacityH, w, h, area) {
  if (target.width !== capacityW || target.height !== capacityH) target.setSize(capacityW, capacityH)
  target.viewport.set(0, 0, w, h)
  target.scissor.set(0, 0, w, h)
  target.scissorTest = w < capacityW || h < capacityH
  area?.set(w / capacityW, h / capacityH, 1 / capacityW, 1 / capacityH)
}

export const activeSampling = `
 vec2 sampleUV(vec2 uv,vec4 region){
   vec2 edge=.5*region.zw;
   return clamp(uv*region.xy,edge,region.xy-edge);
 }
`

// Reconstruct in linear light, prior to the ACES shoulder and grain.
// Group the two positive middle coefficients on each axis into a bilinear
// lookup. The four outer lobes keep fine spokes and lettering crisp.
// Clamp to the local cell to prevent a bright spoke ringing into dark water.
export const reconstruct = `
 uniform sampler2D reduced;
 uniform vec4 frameArea;
 uniform vec2 renderPixels;
 uniform float crispness;
 vec3 tap(vec2 pos){
    return texture2D(reduced,clamp(pos,vec2(.5),renderPixels-.5)*frameArea.zw).rgb;
 }
 vec3 reconstructColor(vec2 uv){
    vec2 p=uv*renderPixels-.5;
    vec2 origin=floor(p)+.5;
    vec2 f=fract(p);
    vec2 a=-.5*f*(1.-f)*(1.-f);
    vec2 b=.5*f*f*(f-1.);
    vec2 middle=1.-a-b;
    vec2 delta=f*(.5+f*(2.-1.5*f))/middle;
    vec2 centre=origin+delta;
    vec2 left=origin-1., right=origin+2.;
    vec3 top=tap(left)*a.x+tap(vec2(centre.x,left.y))*middle.x+tap(vec2(right.x,left.y))*b.x;
    vec3 bottom=tap(right)*b.x+tap(vec2(centre.x,right.y))*middle.x+tap(vec2(left.x,right.y))*a.x;
    vec3 mid=tap(centre);
    vec3 west=tap(vec2(left.x,centre.y)),east=tap(vec2(right.x,centre.y));
    vec3 strip=west*a.x+mid*middle.x+east*b.x;
    vec3 cubicValue=top*a.y+strip*middle.y+bottom*b.y;
    // Keep the local contrast correction subtle near a large luminance
    // discontinuity and in the glints on the water.
    vec3 c00=tap(origin),c10=tap(origin+vec2(1.,0.));
    vec3 c11=tap(origin+1.),c01=tap(origin+vec2(0.,1.));
    vec3 lo=min(min(c00,c10),min(c01,c11));
    vec3 hi=max(max(c00,c10),max(c01,c11));
    vec3 range=hi-lo;
    float contrast=dot(range/(hi+.063),vec3(.222,.707,.071));
    vec3 detail=mid-.25*(west+east+top+bottom);
    vec3 fringe=.017*range;
    float amount=crispness*(1.-.77*contrast);
    return clamp(cubicValue+detail*amount, max(lo-fringe,vec3(0.)),hi+fringe);
 }
`
