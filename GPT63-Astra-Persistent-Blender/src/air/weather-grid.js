import {Data3DTexture,Vector3,LinearFilter,RedFormat} from 'three'
import {random} from './noise.js'
import {frame,ease} from '../ride/rail.js'

export const fieldOrigin=new Vector3(-1760,-30,-2048)
const nx=320,ny=92,nz=320
const dx=10,dy=8,dz=10
export const fieldExtent=new Vector3(nx*dx,ny*dy,nz*dz)

// Ellipsoids define the weather system at the kilometre scale. The shader
// advects, curls and erodes their surface, including the hollow fairways.
export function weatherGrid(list,rail,places){
  const cells=new Uint8Array(nx*ny*nz)
  const r=random(16821)
  function lobe(x,y,z,w,h,d,value){
    const a=(x-fieldOrigin.x)/dx-.5,b=(y-fieldOrigin.y)/dy-.5,c=(z-fieldOrigin.z)/dz-.5
    w=Math.max(w/dx,1.6);h=Math.max(h/dy,1.41);d=Math.max(d/dz,1.6)
    const x0=Math.max(0,Math.floor(a-w*1.41)),x1=Math.min(nx-1,Math.ceil(a+w*1.41))
    const y0=Math.max(0,Math.floor(b-h*1.41)),y1=Math.min(ny-1,Math.ceil(b+h*1.41))
    const z0=Math.max(0,Math.floor(c-d*1.41)),z1=Math.min(nz-1,Math.ceil(c+d*1.41))
    const gain=value*255
    for(let k=z0;k<=z1;k++)for(let j=y0;j<=y1;j++){
      const p=1.83-((k-c)/d)**2-((j-b)/h)**2
      if(p<0)continue
      const start=nx*(j+ny*k)
      for(let i=x0;i<=x1;i++){
        const l=p-((i-a)/w)**2
        if(l<=0)continue
        const q=start+i
        if(gain>0){
          const v=Math.min(255,Math.round(gain*l*.593))
          if(v>cells[q])cells[q]=v
        }else{
          cells[q]=Math.min(cells[q],Math.max(0,Math.floor(302+gain*l)))
        }
      }
    }
  }
  // A marine layer along the lee shore. The visible density is sampled
  // in world coordinates, so a camera high on the road sees the same
  // bank from above that the diver crossed several seconds earlier.
  for(const [cx,base,cz,range,spread,depth,count] of [
    [310,111,146,216,128,21,6],[-266,106,-278,312,162,21,7],
    [-421,146,-983,327,271,56,22],[-852,234,-618,382,241,41,24],
    [-611,209,-474,354,198,31,18],[-835,102,-221,296,168,31,17],
    [-531,126,18,455,183,31,21],[-324,175,228,206,116,24,9]
  ]){
    for(let i=0;i<count;i++){
      const x=cx+range*(2*r()-1),z=cz+spread*(2*r()-1)
      const y=base+depth*(r()-.56),w=63+153*r()
      const density=.213+.274*r()
      lobe(x,y,z,w,depth*(.57+.72*r()),w*(.42+.77*r()),density)
      lobe(x-w*.27,y,z-w*.11,w*.718,depth*(.49+.6*r()),w*.596,density*.91)
    }
  }
  const f=frame()
  for(let s=0;s<rail.length;s+=10){
    const p=rail.at(s,f).p
    lobe(p.x,p.y,p.z,40,31,45,-.697)
  }
  // Low sea fog does not cover the waterline.
  for(let k=0;k<nz;k++)for(let j=0;j<13;j++){
    const factor=ease(9,55,fieldOrigin.y+(j+.5)*dy)
    const offset=nx*(j+ny*k)
    for(let i=0;i<nx;i++)cells[offset+i]*=factor
  }
  const map=new Data3DTexture(cells,nx,ny,nz)
  map.format=RedFormat
  map.magFilter=map.minFilter=LinearFilter
  map.needsUpdate=true
  return map
}
