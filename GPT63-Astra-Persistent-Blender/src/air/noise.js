import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RGBAFormat,RepeatWrapping,UnsignedByteType} from 'three'
export function random(seed=1337){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
const mix=(a,b,w)=>a+(b-a)*w
export function weatherMap(size=512){
  const n=size*size
  const rng=random(29301)
  const data=new Uint8Array(n*4)
  const wave=new Float32Array(n),ridge=new Float32Array(n)
  for(let k=0;k<7;k++){
    const f=6<<k
    const g=Float32Array.from({length:f*f},()=>rng()-.5)
    const amp=Math.pow(.57,k)
    for(let j=0;j<size;j++){
      const y=j*f/size,q=Math.floor(y),b=q*f,c=(q+1)%f*f
      let v=y-q
      v*=v*(3-2*v)
      for(let i=0;i<size;i++){
        const x=i*f/size,p=Math.floor(x),r=(p+1)%f
        let u=x-p
        u*=u*(3-2*u)
        const o=i+j*size
        const a=mix(mix(g[b+p],g[b+r],u),mix(g[c+p],g[c+r],u),v)
        wave[o]+=amp*a
        ridge[o]+=amp*Math.abs(a)
      }
    }
  }
  for(let k=0;k<n;k++){
    const p=k*4
    data[p]=Math.min(255,Math.max(0,Math.floor(126+148*wave[k])))
    data[p+1]=Math.min(255,Math.floor(277*ridge[k]))
    data[p+2]=rng()*256
    data[p+3]=rng()*256
  }
  const texture=new DataTexture(data,size,size,RGBAFormat,UnsignedByteType)
  texture.generateMipmaps=true
  texture.magFilter=LinearFilter
  texture.minFilter=LinearMipmapLinearFilter
  texture.wrapS=texture.wrapT=RepeatWrapping
  texture.needsUpdate=true
  return texture
}
