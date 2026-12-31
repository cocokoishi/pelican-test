// Diffuse irradiance as the first three bands of a spherical-harmonic
// projection. Directions +X, +Y are the solar azimuth and local up. Clamping
// the hottest part of the sky reserves the directional component for PCSS.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {FloatType} from 'three'
import {asset} from './haven.mjs'
const fields=[
 ['ocean_view_lookout',.65186,1.33,.933],
 ['kloppenheim_06_puresky',.61194,1.26,.655],
 ['coastal_rocks',.60108,1.73,1.04]]
function coefficients([id,phase,limit,gain]){
 const pure=id.includes('puresky')
 const key=pure?'.work/haven/'+id+'_4k.hdr':'.work/geosurvey/'+id+'.hdr'
 const bytes=readFileSync(existsSync(key)?key:asset(id,'hdri','4k','hdr'))
 const {width:w,height:h,data}=new HDRLoader().setDataType(FloatType)
   .parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
 const out=Array.from({length:9},()=>[0,0,0])
 let norm=0
 const step=8
 for(let j=0;j<h;j+=step){
  const e=((j+step/2)/h-.5)*Math.PI
  const y=-Math.sin(e),r=Math.cos(e)
  for(let i=0;i<w;i+=step){
   const s=(i+step/2)/w-phase
   const x=r*Math.cos(2*Math.PI*s),z=r*Math.sin(2*Math.PI*s)
   const index=4*((j+step/2)*w+i+step/2)
   const basis=[1,2*x,2*y,2*z,3.75*x*y,3.75*y*z,3.75*z*x,.9375*(x*x-z*z),.3125*(3*y*y-1)]
   const luma=(.241*data[index]+.687*data[index+1]+.072*data[index+2])*gain
   for(let c=0;c<3;c++){
     let v=data[index+c]*gain*Math.min(1,limit/Math.max(.01,luma))
     if(y<0)v=pure?[.142,.108,.083][c]:v*.59+[.042,.041,.040][c]
     for(let k=0;k<9;k++)out[k][c]+=v*basis[k]*r
   }
   norm+=r
  }
 }
 return out.map(row=>row.map(v=>Number((v/norm).toFixed(6))))
}
const out=fields.map(coefficients)
writeFileSync('src/air/irradiance.json',JSON.stringify(out)+'\n')
for(const [i,co] of out.entries()){
 const evalAt=(axis,sign)=>co[0].map((b,c)=>Number((b+sign*co[axis+1][c]+(1-2*axis*.5)*co[7][c]+(axis===1?2:-1)*co[8][c]).toFixed(3)))
 console.log(fields[i][0],'top',evalAt(1,1),'bottom',evalAt(1,-1),'east',evalAt(0,1),'west',evalAt(0,-1))
}
