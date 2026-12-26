// A shallow marine inversion. Along a rising sight line, integrate
// exp(-h / H) over the ray rather than filling the balloon envelope with
// the sea-level fog colour. The ridge, cliff cuts and forest share it.
import { T } from './space.js'
export const inversion = `
  #ifdef USE_FOG
    {
    #ifdef FOG_EXP2
      float rangeAir=length(shoreRay);
      float riseAir=clamp(shoreRay.y/42.8,0.,29.);
      float massAir=riseAir<.002?1.-.5*riseAir:(1.-exp(-riseAir))/max(.0001,riseAir);
      float weightAir=.177+.823*massAir;
      float lengthAir=max(.0,rangeAir-7.54)*fogDensity*weightAir;
      float tauAir=lengthAir*lengthAir/(1.+.698*lengthAir);
      float absorption=1.-exp(-tauAir);
      float highAir=smoothstep(.018,.271,shoreRay.y/max(1.,rangeAir));
      vec3 blueAir=mix(vec3(.823,.891,.957),vec3(.491,.647,.863),highAir);
      vec3 shoreVeil=fogColor*mix(blueAir,vec3(1.),.893*absorption*(1.-highAir));
      vec3 attenuated=mix(gl_FragColor.rgb,shoreVeil,absorption);
      float boundary=smoothstep(1076.,1591.,rangeAir);
      gl_FragColor.rgb=mix(attenuated,fogColor,boundary);
    #else
      float fogFactor=smoothstep(fogNear,fogFar,vFogDepth);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);
    #endif
    }
  #endif
`
// The inverse camera rotation includes the reflected road view. The
// difference vector is invariant when the origin moves with the rider.
export function marineAtmosphere() {
  const chunks = T.ShaderChunk
  if (chunks.fog_vertex.includes('shoreRay')) return
  const header = '\n#ifdef USE_FOG\n varying vec3 shoreRay;\n#endif\n'
  chunks.fog_pars_vertex += header
  chunks.fog_pars_fragment += header
  chunks.fog_vertex += '\n#ifdef USE_FOG\nshoreRay=mvPosition.xyz*mat3(viewMatrix);\n#endif\n'
  chunks.fog_fragment = inversion
}
