// Convert Poly Haven radiance fields into GPU-ready log-radiance panoramas.
// Only the upper hemisphere is required. The sun remains unclipped up to
// ~21 stops relative to middle grey in the source. Its small disc and glare
// are evaluated separately in the runtime sky.
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {FloatType} from 'three'
import {readFileSync,existsSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const cache='.work/haven'
mkdirSync(cache,{recursive:true})
mkdirSync('assets/sky',{recursive:true})
const domes=[
  ['kloofendal_48d_partly_cloudy_puresky','day',1.025],
  ['kloppenheim_06_puresky','amber',.655],
  ['qwantani_night_puresky','blue',.419]
]
for(const [name,key,gain] of domes){
 const path=cache+'/'+name+'_4k.hdr'
 if(!existsSync(path))execFileSync('curl',['--fail','-L','-o',path,
    'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/'+name+'_4k.hdr'])
 const file=readFileSync(path)
 const {width:w,height:h,data}=new HDRLoader().setDataType(FloatType)
   .parse(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength))
 const rgb=Buffer.alloc(w*h/2*3)
 let peak=0,x=0,y=0
 for(let i=0;i<w*h/2;i++){
   for(let j=0;j<3;j++){
     const a=data[4*i+j]
     if(a>peak){peak=a;x=(i%w+.5)/w;y=(Math.floor(i/w)+.5)/h}
     rgb[i*3+j]=Math.round(Math.min(1,Math.log2(1+3*a*gain)/5)*255)
   }
 }
 console.log(name,'hotspot',x,90-180*y)
 execFileSync('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',w+'x'+h/2,'-i','-',
   '-vcodec','libwebp','-q:v',key==='blue'?'98':'94','-compression_level','6','-frames:v','1','assets/sky/'+key+'.webp'],{input:rgb})
}
