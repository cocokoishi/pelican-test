import {BufferAttribute,BufferGeometry,Matrix4} from 'three'
import {MeshoptDecoder} from 'meshoptimizer/meshopt_decoder.module.js'
import {ease} from '../ride/rail.js'
import shelves from './ledges.json' with {type:'json'}

// Each scan has four resolutions sharing one set of UVs. Decode to a
// tangent frame in which X runs along the coast and Z points seaward.
export async function decodeSurveys(buffer){
  await MeshoptDecoder.ready
  const end=buffer.indexOf(10)
  const metadata=JSON.parse(new TextDecoder().decode(buffer.subarray(0,end)))
  let cursor=end+1
  const take=size=>buffer.subarray(cursor,(cursor+=size))
  const shapes=metadata.map(({size,min,max,total,lods},i)=>{
    const bytes=new Uint8Array(size*12)
    MeshoptDecoder.decodeVertexBuffer(bytes,size,12,take(total))
    const src=new DataView(bytes.buffer),p=new Float32Array(size*3)
    const uv=new Uint16Array(size*2),n=new Float32Array(size*3),dye=new Uint8Array(size*4).fill(255)
    for(let v=0;v<size;v++){
      const k=v*12
      p[3*v]=src.getUint16(k,true)/65535-.5
      p[3*v+1]=src.getUint16(k+2,true)/65535
      p[3*v+2]=min[2]+(max[2]-min[2])*src.getUint16(k+4,true)/65535
      let x=src.getInt8(k+6)/127,y=src.getInt8(k+7)/127
      const z=1-Math.abs(x)-Math.abs(y)
      if(z<0){
        const u=x
        x=(1-Math.abs(y))*(x<0?-1:1)
        y=(1-Math.abs(u))*(y<0?-1:1)
      }
      const scale=1/Math.hypot(x,y,z)
      n[3*v]=x*scale;n[3*v+1]=y*scale;n[3*v+2]=z*scale
      uv[2*v]=src.getUint16(k+8,true)
      uv[2*v+1]=65535-src.getUint16(k+10,true)
      dye[4*v+3]=42+i
    }
    const index=lods.map(([count,block])=>{
      const raw=size<65536?new Uint16Array(count):new Uint32Array(count)
      MeshoptDecoder.decodeIndexBuffer(new Uint8Array(raw.buffer),count,raw.BYTES_PER_ELEMENT,take(block))
      return new BufferAttribute(raw,1)
    })
    return {size,p,n,index,length:max[0]-min[0],height:max[1]-min[1],
      uv:new BufferAttribute(uv,2,true),dye:new BufferAttribute(dye,4)}
  })
  if(cursor!==buffer.length)throw Error('Damaged cliff geometry')
  return shapes
}

// Ray-march a horizontal transect from the water into the DEM for each
// vertical level. A mildly filtered depth profile seats the photocaptured
// overhangs on the actual model without flattening their recessed faces.
function contour(grid,x,y,z,nx,nz,width,height){
  const cols=49,rows=17,table=new Float32Array(cols*rows)
  for(let i=0;i<cols;i++){
    const t=(i/(cols-1)-.5)*width
    const x0=x+nz*t,z0=z-nx*t
    for(let k=0;k<rows;k++){
      const level=y+height*k/(rows-1)
      let a=-18,b=18
      for(let j=0;j<8;j++){
        const mid=(a+b)*.5
        if(grid.at(x0+nx*mid,z0+nz*mid)>level)a=mid
        else b=mid
      }
      table[i+cols*k]=(a+b)*.5
    }
  }
  for(let iter=0;iter<3;iter++){
    const copy=table.slice()
    for(let i=1;i<cols-1;i++)for(let k=1;k<rows-1;k++){
      const j=i+cols*k
      table[j]=.4*copy[j]+.15*(copy[j-1]+copy[j+1]+copy[j-cols]+copy[j+cols])
    }
  }
  return (a,b)=>{
    const u=(a+.5)*(cols-1),v=b*(rows-1)
    const c=Math.max(0,Math.min(cols-2,Math.floor(u)))
    const r=Math.max(0,Math.min(rows-2,Math.floor(v)))
    const j=c+r*cols,k=j+cols,s=u-c,g=v-r
    return (1-g)*(table[j]+s*(table[j+1]-table[j]))+g*(table[k]+s*(table[k+1]-table[k]))
  }
}
function overlay(shape,grid,[,x,y,z,nx,nz,width,height]){
  const {size,p,n,index,uv,dye}=shape
  const pos=new Float32Array(3*size),norm=new Int8Array(3*size)
  const depth=contour(grid,x,y,z,nx,nz,width,height)
  const xs=width/shape.length,ys=height/shape.height
  const relief=.676*Math.sqrt(xs*ys)
  for(let i=0;i<size;i++){
    const j=3*i,a=p[j],b=p[j+1],r=p[j+2]
    const edge=ease(.484,.365,Math.abs(a))*ease(.939,.693,b)*(y<0?1:ease(.034,.213,b))
    const ht=depth(a,b)-3.72+(7.37+r*relief)*edge
    pos[j]=x+nz*width*a+nx*ht
    pos[j+1]=y+height*b
    pos[j+2]=z-nx*width*a+nz*ht
    const tangent=n[j]/xs,up=n[j+1]/ys,out=n[j+2]/relief
    const s=127/Math.hypot(tangent,up,out)
    norm[j]=Math.round(s*(nz*tangent+nx*out))
    norm[j+1]=Math.round(s*up)
    norm[j+2]=Math.round(s*(-nx*tangent+nz*out))
  }
  const position=new BufferAttribute(pos,3),normal=new BufferAttribute(norm,3,true)
  return index.map((set,k)=>{
    const g=new BufferGeometry()
    g.attributes={position,normal,uv,dye}
    g.setIndex(set)
    g.computeBoundingBox();g.computeBoundingSphere()
    return g
  })
}
export function littoral(world,grid,scans){
  const anchor=new Matrix4()
  for(const [index,placement] of shelves.entries()){
    const [shape,,y]=placement
    const levels=overlay(scans[shape],grid,placement)
    if(y<0)world.tidelands.push({g:levels[2],anchor})
    const bounds=[0,56,164,374,748]
    for(const [k,g] of levels.entries())world.place('rock survey '+index+' '+k,g,anchor,bounds[k+1],bounds[k])
  }
}

// Isolated, measured reefs are registered in a unit footprint. Submerge
// the cut edges and slide a separate wave contour through the final mesh.
export function installReefs(world,scans){
  const groups=scans.map(({size,p,n,uv,index,length,height},variant)=>{
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity]
    for(let i=0;i<3*size;i++){
      const k=i%3
      min[k]=Math.min(min[k],p[i]);max[k]=Math.max(max[k],p[i])
    }
    const depth=max[2]-min[2],center=(max[2]+min[2])*.5
    const pos=new Float32Array(3*size),normal=new Int8Array(3*size),pigment=new Uint8Array(4*size).fill(255)
    const tide=variant?.331:.499
    for(let v=0;v<size;v++){
      const j=3*v
      const a=pos[j]=2*p[j]
      const c=pos[j+2]=(p[j+2]-center)*2/depth
      const r=Math.max(Math.abs(a),Math.abs(c))
      const sink=ease(.792,1,r)
      pos[j+1]=(p[j+1]-tide)/(1-tide)-sink*.571
      const x=n[j]*length*.5,y=n[j+1]*height*(1-tide),z=n[j+2]*depth*.5
      const s=127/Math.hypot(x,y,z)
      normal[j]=Math.round(x*s);normal[j+1]=Math.round(y*s);normal[j+2]=Math.round(z*s)
      pigment[v*4+3]=44+variant
    }
    const attributes={position:new BufferAttribute(pos,3),normal:new BufferAttribute(normal,3,true),
      dye:new BufferAttribute(pigment,4),uv}
    return index.map(ids=>{
      const g=new BufferGeometry()
      g.attributes={...attributes}
      g.setIndex(ids)
      g.computeBoundingBox();g.computeBoundingSphere()
      return g
    })
  })
  world.tidelands??=[]
  world.reef=(variant,anchor,r)=>{
    const levels=groups[variant]
    world.tidelands.push({g:r>3?levels[2]:levels[3],anchor})
    const ranges=[0,4+2.638*r,9+6.65*r,39+15*r,121+29*r]
    for(let i=0;i<levels.length;i++)world.place('foreshore '+variant+' '+i,levels[i],anchor,ranges[i+1],ranges[i])
  }
}
