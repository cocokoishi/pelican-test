// Pack the *entire* radiance field for image-based lighting. Lower directions
// are used in eye, enamel and metal reflections even when they are off screen.
// Full-resolution, log-encoded RGB preserves the neutral overcast whites.
import {readFileSync,mkdirSync,statSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {FloatType} from 'three'
import {asset} from './haven.mjs'
const out='assets/natural/'
mkdirSync(out,{recursive:true})
for(const [id,key] of [['ocean_view_lookout','sound'],['coastal_rocks','strand']]){
 const local='.work/geosurvey/'+id+'.hdr'
 const folder=existsSync(local)?local:asset(id,'hdri','4k','hdr')
 const bytes=readFileSync(folder)
 const source=new HDRLoader().setDataType(FloatType).parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
 const {width:w,height:h,data:f}=source
 const rgb=Buffer.alloc(w*h*3)
 for(let i=0;i<w*h;i++)for(let c=0;c<3;c++){
   rgb[3*i+c]=Math.round(Math.min(1.,Math.log2(1.+3.*f[4*i+c])*.2)*255.)
 }
 const file=out+key+'.webp'
 execFileSync('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',w+'x'+h,'-i','-',
   '-vcodec','libwebp','-q:v','94','-compression_level','5','-frames:v','1',file],{input:rgb})
 console.log(file,w,h,statSync(file).size)
}
