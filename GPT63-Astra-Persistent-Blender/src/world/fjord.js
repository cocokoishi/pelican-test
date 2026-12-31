import {
  BufferAttribute,BufferGeometry,DataTexture,LinearFilter,LinearMipmapLinearFilter,
  Matrix4,RGBAFormat,RGFormat,UnsignedByteType,Vector3
} from 'three'
import {random} from '../air/noise.js'

export const reliefFrame={x:-1240,z:-572,step:.9,n:1281}
const {x:x0,z:z0,n,step:unit}=reliefFrame
const length=n-1

export async function loadRidges(uri){
  const img=new Image()
  img.src=uri
  await img.decode()
  const canvas=document.createElement('canvas')
  canvas.width=img.width
  canvas.height=img.height
  const context=canvas.getContext('2d',{willReadFrequently:true})
  context.drawImage(img,0,0)
  const surface=heightField(context.getImageData(0,0,n,n).data)
  canvas.width=canvas.height=1
  return surface
}

export function heightField(data){
  if(data.length!==n*n*4)throw Error('Incorrect fjord height field dimensions')
  const total=n*n
  const normals=new Uint8Array(total*4),water=new Uint8Array(total*2)
  const y=new Float32Array(total)
  for(let i=0;i<total;i++)y[i]=(256*data[i*4]+data[i*4+1])/144-24
  const margin=new Float32Array(total).fill(57)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=j*n+i
    const a=k>0?k-1:0,b=k<total-1?k+1:total-1
    const c=j>0?k-n:k,d=j<n-1?k+n:k
    const x=y[a]-y[b],z=y[c]-y[d]
    const s=127/Math.sqrt(x*x+z*z+4*unit*unit)
    normals[4*k]=Math.round(128+s*x)
    normals[4*k+1]=Math.round(128+s*z)
    normals[4*k+2]=Math.round((data[4*k+2]>>3)*(255/31))
    normals[4*k+3]=Math.round((data[4*k+2]&7)*(255/7))
    if(y[k]>=0)margin[k]=0
  }
  // Distance to the actual shore in grid cells. Include slant distances
  // so foam and the shallow-water shelf remain continuous around a bay.
  for(const s of [1,-1]){
    const first=s>0?1:n-2,last=s>0?n-1:0
    for(let j=first;j!==last;j+=s)for(let i=first;i!==last;i+=s){
      const k=j*n+i,b=k-s*n
      margin[k]=Math.min(margin[k],1+Math.min(margin[k-s],margin[b]),
        1.414214+Math.min(margin[b+1],margin[b-1]))
    }
  }
  for(let i=0;i<total;i++){
    const d=margin[i]*unit
    water[2*i]=Math.round(Math.min(255,10*d))
    water[2*i+1]=Math.round(Math.min(255,11+d*3.719+Math.max(0,-y[i])*5.94))
  }
  const shore=new DataTexture(water,n,n,RGFormat,UnsignedByteType)
  shore.minFilter=shore.magFilter=LinearFilter
  shore.needsUpdate=true
  const map=new DataTexture(normals,n,n,RGBAFormat,UnsignedByteType)
  map.magFilter=LinearFilter
  map.minFilter=LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  function at(x,z){
    const i=(x-x0)/unit,j=(z-z0)/unit
    if(i<0||j<0||i>=length||j>=length)return -24
    const x1=Math.floor(i),z1=Math.floor(j)
    const t=i-x1,u=j-z1,a=z1*n+x1,b=a+n
    return (1-u)*((1-t)*y[a]+t*y[a+1])+u*((1-t)*y[b]+t*y[b+1])
  }
  return {y,normals,at,shore,map}
}

const cells=256,step=2
function tile(grid,i0,j0){
  const {y,normals}=grid
  let peak=-50
  for(let j=0;j<=cells;j+=step)for(let i=0;i<=cells;i+=step){
    peak=Math.max(peak,y[(j+j0)*n+i+i0])
  }
  if(peak<-.19)return []
  const pos=[],norm=[],dye=[],uv=[],rows=cells/step+1
  function point(i,j,skirt){
    const k=(j+j0)*n+i+i0
    pos.push((i+i0)*unit+x0,y[k]-(skirt?13:0),(j+j0)*unit+z0)
    const x=normals[4*k]-128,z=normals[4*k+1]-128
    norm.push(x,Math.round(Math.sqrt(Math.max(1,127*127-x*x-z*z))),z)
    dye.push(255,255,255,30)
    uv.push((i+i0+.5)/n,(j+j0+.5)/n)
    return pos.length/3-1
  }
  for(let j=0;j<=cells;j+=step)for(let i=0;i<=cells;i+=step)point(i,j,false)
  // Common boundary vertices and skirts keep dissimilar levels watertight.
  const border=[]
  for(let j=0;j<4;j++){
    const strip=[]
    for(let i=0;i<rows;i++){
      const a=j<2?i:j===2?0:rows-1,b=j>=2?i:j===0?0:rows-1
      strip.push([a+rows*b,point(a*step,b*step,true)])
    }
    border.push(strip)
  }
  const attributes={
    position:new BufferAttribute(Float32Array.from(pos),3),
    normal:new BufferAttribute(Int8Array.from(norm),3,true),
    dye:new BufferAttribute(Uint8Array.from(dye),4),
    uv:new BufferAttribute(Float32Array.from(uv),2)
  }
  const levels=[1,2,4].map(d=>{
    const idx=[]
    for(let j=0;j<rows-1;j+=d)for(let i=0;i<rows-1;i+=d){
      const a=i+rows*j,b=a+d,c=a+rows*d,e=c+d
      if(Math.max(pos[3*a+1],pos[3*b+1],pos[3*c+1],pos[3*e+1])<-.42)continue
      const s=Math.abs(pos[3*b+1]-pos[3*c+1]),t=Math.abs(pos[3*a+1]-pos[3*e+1])
      if(s<t)idx.push(a,c,b,b,c,e)
      else idx.push(a,c,e,a,e,b)
    }
    for(const strip of border)for(let i=d;i<rows;i+=d){
      const [a,b]=strip[i-d],[c,e]=strip[i]
      if(pos[a*3+1]<-.42&&pos[c*3+1]<-.42)continue
      idx.push(a,b,c,c,b,e)
    }
    const g=new BufferGeometry()
    g.attributes={...attributes}
    g.setIndex(new BufferAttribute(Uint16Array.from(idx),1))
    g.computeBoundingBox()
    g.computeBoundingSphere()
    return g
  })
  return levels
}
export function glacialShore(world,grid){
  const anchor=new Matrix4()
  for(let j=0;j<length;j+=cells)for(let i=0;i<length;i+=cells){
    const levels=tile(grid,i,j)
    const limits=[0,126,389,1410]
    for(let k=0;k<levels.length;k++){
      if(levels[k].index.count)world.place('summit '+i+' '+j+' '+k,levels[k],anchor,limits[k+1],limits[k])
    }
  }
  if(!world.tree)return
  const r=random(821729)
  const p=new Vector3()
  for(let i=0;i<9800;i++){
    const x=-1130+748*r(),z=-374+701*r()
    const h=grid.at(x,z)
    if(h<2.7||h>87)continue
    const k=Math.floor((x-x0)/unit)+n*Math.floor((z-z0)/unit)
    const nx=grid.normals[4*k]-128,nz=grid.normals[4*k+1]-128
    if(nx*nx+nz*nz>110*110)continue
    const height=2.32+5.13*r()
    p.set(x,h-.83,z)
    world.tree(r()<.746?0:1,p,height,6.283*r(),.106*(r()-.5))
  }
}
