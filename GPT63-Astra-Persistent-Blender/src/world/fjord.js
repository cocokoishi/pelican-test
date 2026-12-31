import {
  BufferAttribute,BufferGeometry,DataTexture,LinearFilter,LinearMipmapLinearFilter,
  Matrix4,RGBAFormat,RGFormat,UnsignedByteType,Vector3
} from 'three'
import {random} from '../air/noise.js'

export const reliefFrame={x:-1456,z:-1632,step:1.3,n:1793}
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
  for(let i=0;i<total;i++)y[i]=(256*data[i*4]+data[i*4+1])/96-24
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
  function point(i,j){
    const k=(j+j0)*n+i+i0
    pos.push((i+i0)*unit+x0,y[k],(j+j0)*unit+z0)
    const x=normals[4*k]-128,z=normals[4*k+1]-128
    norm.push(x,Math.round(Math.sqrt(Math.max(1,127*127-x*x-z*z))),z)
    dye.push(255,255,255,30)
    uv.push((i+i0+.5)/n,(j+j0+.5)/n)
    return pos.length/3-1
  }
  for(let j=0;j<=cells;j+=step)for(let i=0;i<=cells;i+=step)point(i,j)
  // Every LOD keeps the full edge polyline, sharing the same samples
  // with its neighbours. Fan only the coarser boundary cells. This also
  // avoids downward skirts being visible as sheets along cliff faces.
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
      const top=j===0,right=i+d===rows-1,bottom=j+d===rows-1,left=i===0
      if(d!==1&&(top||right||bottom||left)){
        const m=a+(rows+1)*(d/2)
        // A submerged perimeter can be omitted only when every sample,
        // including the shared detail edge, is below the waterline.
        let peak=pos[m*3+1]
        for(let t=0;t<d;t++){
          peak=Math.max(peak,pos[(a+t)*3+1],pos[(a+t*rows)*3+1],
            pos[(e-t)*3+1],pos[(e-t*rows)*3+1])
        }
        if(peak<-.42)continue
        const fan=(l,stride,border)=>{
          const step=border?1:d
          for(let t=0;t<d;t+=step)idx.push(m,l+stride*t,l+stride*(t+step))
        }
        fan(a,rows,left);fan(c,1,bottom);fan(e,-rows,right);fan(b,-1,top)
      }else{
        if(Math.max(pos[3*a+1],pos[3*b+1],pos[3*c+1],pos[3*e+1])<-.42)continue
        const s=Math.abs(pos[3*b+1]-pos[3*c+1]),t=Math.abs(pos[3*a+1]-pos[3*e+1])
        if(s<t)idx.push(a,c,b,b,c,e)
        else idx.push(a,c,e,a,e,b)
      }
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
    const limits=[0,134,487,2070]
    for(let k=0;k<levels.length;k++){
      if(levels[k].index.count)world.place('summit '+i+' '+j+' '+k,levels[k],anchor,limits[k+1],limits[k])
    }
  }
  if(!world.tree)return
  const r=random(821729)
  const p=new Vector3()
  for(let i=0;i<38121;i++){
    const x=-1325+2038*r(),z=-1350+1851*r()
    const h=grid.at(x,z)
    if(h<2.8||h>338)continue
    const k=Math.floor((x-x0)/unit)+n*Math.floor((z-z0)/unit)
    const nx=grid.normals[4*k]-128,nz=grid.normals[4*k+1]-128
    if(nx*nx+nz*nz>102*102)continue
    const belt=.48+.23*Math.sin(.021*x+.075*z)+.31*Math.sin(.0731*x-.017*z)
    if(belt<.13||r()>.61+nx*.0021-.001*h)continue
    const height=1.847+5.933*r()
    p.set(x,h-.68,z)
    world.tree(r()<.485?1:0,p,height,6.283*r(),.116*(r()-.5))
    if(belt>.718&&height>3.3){
      const w=1.556+.91*r()
      p.x+=w
      p.z-=w
      p.y=grid.at(p.x,p.z)-.44
      if(p.y>.2)world.tree(3,p,w,w*1.787,.079)
    }
  }
}
