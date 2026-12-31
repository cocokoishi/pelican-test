import {DataTexture,RGFormat,UnsignedByteType,LinearFilter,Vector3} from 'three'

// A horizontal slice of the actual rocks. The red channel holds unsigned
// distance to the waterline. The green channel approximates the shelf depth.
export function tideChart(shoals,objects,n=1536){
  const d=new Float32Array(n*n),shelf=new Uint8Array(n*n)
  d.fill(1e4)
  shelf.fill(255)
  const scale=n/1024
  const x0=-152,z0=-934
  for(const [x,z,r] of shoals){
    const cx=(x-x0)*scale,cz=(z-z0)*scale
    const reach=(r+112)*scale
    const maxX=Math.min(n-1,Math.ceil(cx+reach))
    const maxZ=Math.min(n-1,Math.ceil(cz+reach))
    for(let j=Math.max(0,Math.floor(cz-reach));j<=maxZ;j++){
      for(let i=Math.max(0,Math.floor(cx-reach));i<=maxX;i++){
        const l=Math.sqrt((i-cx)**2+(j-cz)**2)/scale-r
        shelf[i+j*n]=Math.min(shelf[i+j*n],Math.max(0,Math.round(38+l*2.07)))
      }
    }
  }
  const a=new Vector3(),b=new Vector3(),c=new Vector3()
  const pos=new Vector3(),from=new Vector3(),to=new Vector3()
  function edge(p,q){
    if((p.y>0)===(q.y>0))return 0
    pos.lerpVectors(p,q,p.y/(p.y-q.y))
    pos.x=(pos.x-x0)*scale
    pos.z=(pos.z-z0)*scale
    if(from.y===-1)from.set(pos.x,0,pos.z)
    else to.set(pos.x,0,pos.z)
    return 1
  }
  for(const {g,anchor} of objects){
    const p=g.attributes.position
    const idx=g.index.array
    for(let i=0;i<idx.length;i+=3){
      a.fromBufferAttribute(p,idx[i]).applyMatrix4(anchor)
      b.fromBufferAttribute(p,idx[i+1]).applyMatrix4(anchor)
      c.fromBufferAttribute(p,idx[i+2]).applyMatrix4(anchor)
      if((a.y>0)===(b.y>0)&&(b.y>0)===(c.y>0))continue
      from.y=-1
      if(edge(a,b)+edge(b,c)+edge(c,a)!==2)continue
      const l=Math.ceil(from.distanceTo(to)*2)+1
      for(let j=0;j<=l;j++){
        pos.lerpVectors(from,to,j/l)
        const x=Math.round(pos.x),z=Math.round(pos.z)
        if(x>=0&&z>=0&&x<n&&z<n){
          const dist=Math.sqrt((pos.x-x)**2+(pos.z-z)**2)
          d[x+n*z]=Math.min(d[x+n*z],dist)
        }
      }
    }
  }
  // Two-pass chamfer transform (orthogonal, diagonal and knight moves).
  for(const sign of [1,-1]){
    const row=sign*n,start=sign>0?2:n-3,end=sign>0?n-2:1
    for(let j=start;j!==end;j+=sign)for(let x=start;x!==end;x+=sign){
      const i=x+n*j
      const u=Math.min(d[i-row],d[i-sign])
      const v=Math.min(d[i-row-sign],d[i-row+sign])
      const w=Math.min(d[i-2*row-sign],d[i-2*row+sign],d[i-row-2*sign],d[i-row+2*sign])
      d[i]=Math.min(d[i],u+1,v+1.4142,w+2.2361)
    }
  }
  const map=new Uint8Array(n*n*2)
  for(let i=0;i<d.length;i++){
    map[2*i]=Math.min(255,Math.round(10*d[i]/scale))
    map[2*i+1]=shelf[i]
  }
  const texture=new DataTexture(map,n,n,RGFormat,UnsignedByteType)
  texture.minFilter=texture.magFilter=LinearFilter
  texture.needsUpdate=true
  return texture
}
