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
  for(const {center,width:w,height:h,opacity} of list){
    const {x,y,z}=center
    const weight=.895+.15*opacity
    // A flat bottom and several overlapping convective lobes.
    lobe(x,y-h*.127,z,w*.367,h*.278,w*.271,weight)
    for(let i=0;i<9;i++){
      const a=6.283*r(),k=.13+.87*r(),f=.7+.36*r()
      const u=x+w*.314*Math.cos(a)*k
      const v=y+h*(.221-.423*k+.079*r())
      const t=z+w*.274*Math.sin(a)*k
      const rad=w*(.248-.089*k)*f
      lobe(u,v,t,rad,h*(.284-.104*k)*f,rad*(.744+.403*r()),weight*.956)
    }
  }
  // Roll the upper sea of clouds beneath the sunset and night crossings.
  for(let j=0;j<41;j++){
    const x=-1210+1077*r(),z=-1410+1301*r()
    const size=57+r()*108
    lobe(x,177+r()*93,z,size,22+r()*61,size*.79,.946)
  }
  // Leave natural openings around the beacons and the first camera move.
  for(const [x,y,z,scale] of places){
    const w=26+23*scale
    lobe(x,y+12,z,w,w,w,-.559)
  }
  const f=frame()
  for(let s=0;s<rail.length;s+=9){
    const p=rail.at(s,f).p
    const w=34+19*ease(1660,1820,s)*(1-ease(1870,2110,s))
    lobe(p.x,p.y,p.z,w,w*.87,w,-.565)
  }
  // The evening updraught. Keep the inner walls dense below the rider,
  // with clear sightlines across the two channels used by the pod.
  lobe(-258,344,-957,143,74,96,-.676)
  lobe(-389,372,-872,145,79,104,-.744)
  lobe(-416,341,-825,94,59,99,-.709)
  lobe(-493,293,-797,81,68,89,-.659)
  lobe(-524,306,-866,69,74,82,-.678)
  lobe(-555,348,-882,85,101,98,-.661)
  lobe(-634,409,-820,132,82,141,-.731)
  lobe(-413,309,-898,67,85,72,-.735)
  lobe(-378,303,-743,59,78,88,-.734)
  lobe(-637,307,-890,106,79,126,-.691)
  // A depression in the cloud deck opens onto the luminous current.
  lobe(-797,245,-658,121,133,119,-.864)
  lobe(-837,271,-612,91,109,113,-.688)
  for(let i=0;i<37;i++){
    const angle=i*6.2831853/37
    const radius=129+15*Math.sin(angle*3.02)+20*r()
    const x=-797+radius*Math.cos(angle),z=-658+radius*Math.sin(angle)
    const size=24+r()*34
    lobe(x,233+r()*36,z,size,28+r()*20,size*.923,1.089)
  }
  for(let s=3565;s<3987;s+=8){
    const p=rail.at(s,f).p
    const w=31+18*ease(3647,3782,s)*(1-ease(3911,3988,s))
    lobe(p.x,p.y,p.z,w,w*.866,w,-.703)
  }
  lobe(-686,326,-278,101,91,113,-.682)
  lobe(-727,277,-239,73,86,107,-.694)
  lobe(-747,201,-211,74,87,102,-.61)
  // Banks of dawn mist retained on the flanks of the pass. The
  // inlet itself stays clear all the way to the exposed north ridge.
  lobe(-727,177,-103,149,106,114,-.739)
  lobe(-652,149,-59,165,119,125,-.853)
  lobe(-510,197,-133,196,144,151,-.817)
  lobe(-484,289,-93,154,127,131,-.861)
  lobe(-393,259,69,127,81,137,-.636)
  // Leave the tower windows and the gallery clear above the fog.
  lobe(-305,260,113,71,63,68,-.791)
  lobe(-265,254,73,69,71,76,-.772)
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
