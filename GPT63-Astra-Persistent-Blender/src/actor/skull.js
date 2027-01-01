import spec from './cranium.json' with {type:'json'}
export const headScale=spec.scale
export const eyeDepth=spec.eyeDepth*spec.scale
export const eyePivot=spec.pivot
export const skullPoint=([x,y,z])=>[
  eyePivot[0]+(x-eyePivot[0])*headScale,
  eyePivot[1]+(y-eyePivot[1])*headScale,z*headScale
]
export const gapePivot=skullPoint(spec.hinge)
export const crestPivot=skullPoint(spec.nape)
// The photographic colour field is in the original corneal reference
// frame. The inverse is only required on surfaces rostral to the throat.
export const specimen=`
vec3 skullReference(vec3 p){
  const vec3 pivot=vec3(${eyePivot[0]},${eyePivot[1]},0.);
  return pivot+(p-pivot)/${headScale};
}
`
