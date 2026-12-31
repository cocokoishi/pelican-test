import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping,RGBAFormat,UnsignedByteType} from 'three'
import {random} from './noise.js'

// Distant wind sea. One complex transform gives two statistically
// independent heights. Their derivatives form two slope textures, with
// no favoured grid axes. No GPU readback and no additional file to load.
export function distantWaves(size=256){
  if((size&(size-1))!==0||size<64)throw Error('Expected a power-of-two swell tile')
  const n=size*size
  const rnd=random(326381)
  const data=new Float32Array(2*n),out=new Uint8Array(4*n)
  const k=i=>i>=size/2?i-size:i
  const tau=2*Math.PI
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=k(i),z=k(j)
    const f2=x*x+z*z
    if(f2===0)continue
    const w=.819*x+.574*z
    const profile=.148+.852*w*w/f2
    const window=Math.exp(-151/f2-63*(f2/n)**2)
    const power=profile*window/(f2*f2)
    const phase=rnd()*tau
    const amplitude=Math.sqrt(-Math.log(1.-rnd())*power)
    const index=(j*size+i)*2
    data[index]=amplitude*Math.cos(phase)
    data[index+1]=amplitude*Math.sin(phase)
  }
  // Both axes use the same bit permutation and complex roots.
  const order=new Uint32Array(size),roots=new Float32Array(size)
  for(let i=1;i<size;i++)order[i]=(order[i>>1]>>1)|((i&1)*(size/2))
  for(let i=0;i<size/2;i++){
    roots[i*2]=Math.cos(tau*i/size)
    roots[i*2+1]=Math.sin(tau*i/size)
  }
  for(const step of [2,2*size]){
    const line=4*size/step
    for(let j=0;j<size;j++){
      const off=j*line
      for(let i=0;i<size;i++){
        if(i>=order[i])continue
        const a=off+i*step,b=off+order[i]*step
        const re=data[a],im=data[a+1]
        data[a]=data[b];data[a+1]=data[b+1]
        data[b]=re;data[b+1]=im
      }
      for(let h=1;h<size;h*=2){
        const pitch=size/h
        for(let q=0;q<size;q+=2*h)for(let i=0;i<h;i++){
          const a=off+(q+i)*step,b=a+h*step
          const t=i*pitch
          const x=data[b]*roots[t]-data[b+1]*roots[t+1]
          const z=data[b]*roots[t+1]+data[b+1]*roots[t]
          data[b]=data[a]-x;data[b+1]=data[a+1]-z
          data[a]+=x;data[a+1]+=z
        }
      }
    }
  }
  const dif=new Float32Array(n*4)
  let total=0
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const l=2*(j*size+((i-1)&(size-1)))
    const r=2*(j*size+((i+1)&(size-1)))
    const a=2*(((j-1)&(size-1))*size+i)
    const b=2*(((j+1)&(size-1))*size+i)
    for(let k=0;k<2;k++){
      const dx=data[l+k]-data[r+k],dz=data[a+k]-data[b+k]
      total+=dx*dx+dz*dz
      const offset=4*(j*size+i)+k*2
      dif[offset]=dx
      dif[offset+1]=dz
    }
  }
  const scale=38.4/Math.sqrt(total/(4*n))
  for(let i=0;i<out.length;i++)out[i]=Math.max(0,Math.min(255,Math.round(127.5+scale*dif[i])))
  const map=new DataTexture(out,size,size,RGBAFormat,UnsignedByteType)
  map.generateMipmaps=true
  map.wrapS=map.wrapT=RepeatWrapping
  map.magFilter=LinearFilter
  map.minFilter=LinearMipmapLinearFilter
  map.anisotropy=2
  map.needsUpdate=true
  return map
}
