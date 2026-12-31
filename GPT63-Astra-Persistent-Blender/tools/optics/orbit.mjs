// GPU atlases derived from NASA's CGI Moon Kit and Deep Star Maps 2020.
// The two sources and the artist credits are documented in ASSETS.md.
import {mkdirSync,readFileSync,existsSync,writeFileSync,statSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
const dir='.work/orbit',store='assets/sky'
mkdirSync(dir,{recursive:true})
mkdirSync(store,{recursive:true})
function raw(name,tag,Type){
  const path=dir+'/'+name
  const source='https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/'+
    (name.endsWith('.exr')?'a004800/a004851/':'a004700/a004720/')+name
  if(!existsSync(path))execFileSync('curl',['--fail','-L','--retry','3',source,'-o',path])
  const digest=createHash('sha256').update(readFileSync(path)).digest('hex')
  if(digest!==tag)throw Error('Unexpected file contents for '+name)
  const b=execFileSync('ffmpeg',['-loglevel','error','-threads','2','-i',path,'-f','rawvideo','-'],{maxBuffer:180000000})
  return new Type(b.buffer,b.byteOffset,b.byteLength/Type.BYTES_PER_ELEMENT)
}
const unit=x=>Math.min(1,Math.max(0,x))
const u8=n=>Math.round(255*unit(n))
function webp(name,w,h,rgb,q,mode='rgb24'){
  const path=store+'/'+name+'.webp'
  execFileSync('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt',mode,'-s',w+'x'+h,
    '-i','-','-vcodec','libwebp','-q:v',String(q),'-compression_level','6','-frames:v','1',path],{input:rgb})
  console.log(path,Math.round(statSync(path).size/1024),'KiB')
}

function selene(){
  const topography=raw('ldem_16_uint.tif','45a2b32d56e81ed30db07fead8abc842b249b6511219d9ca2c53f81bc2dc5d62',Uint16Array)
  const reflectance=raw('lroc_color_16bit_srgb_4k.tif','9731fa8af425b6c2f88f277ecca82bf8c603f3743894f64ed7b25c5bfefa22ff',Uint16Array)
  const h=1440,w=1728
  // 216° longitude about the sub-Earth point for a little libration.
  // The intensity and elevation planes are separate to prevent the
  // loss of normal detail from half-resolution chroma coding.
  const planes=Buffer.alloc(2*w*h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const p=x+w*y
    let depth=0,light=0
    for(let j=0;j<2;j++)for(let k=0;k<2;k++){
      const u=.2+.6*(x*2+k+.5)/(w*2)
      const v=(y*2+j+.5)/(h*2)
      const l=(Math.floor(v*2048)*4096+Math.floor(u*4096))*3
      const z=Math.floor(v*2880)*5760+Math.floor(u*5760)
      light+=(.31*reflectance[l]+.58*reflectance[l+1]+.11*reflectance[l+2])/65535
      depth+=(topography[z]-20000)*.0005
    }
    planes[p]=u8((light*.25-.36)/.64)
    planes[p+w*h]=u8((depth*.25+9.)/17.)
  }
  webp('luna',w,h*2,planes,97,'gray')
}
function galaxy(){
  const rawRGB=raw('starmap_2020_4k_gal.exr','bce1d2c364720fd13ebbfaf1d444404a96b7cb4d7d8ddc88d44447358552361a',Float32Array)
  const w=4096,h=2048,n=w*h
  const light=new Float32Array(n)
  let peak=0
  for(let i=0;i<n;i++){
    const l=.299*rawRGB[i+2*n]+.588*rawRGB[i]+.113*rawRGB[i+n]
    light[i]=l
    peak=Math.max(peak,l)
  }
  const stars=[]
  for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
    const i=y*w+x,l=light[i]
    if(l<.13)continue
    if(l<light[i+1]||l<light[i-1]||l<light[i-w]||l<light[i+w])continue
    let a=0,b=0,c=0,bright=0,r=0,g=0,blue=0
    for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
      const p=i+j*w+k,q=Math.max(0,light[p]-l*.197)
      a+=q*k;b+=q*j;c+=q;bright=Math.max(bright,light[p])
      r+=q*rawRGB[p+2*n];g+=q*rawRGB[p];blue+=q*rawRGB[p+n]
    }
    if(bright>l||l<c*.229)continue
    const u=(x+.5+a/c)/w,v=(y+.5+b/c)/h
    const gMag=Math.log(1+2.76*c)/Math.log(18)
    const m=Math.max(r,g,blue,.0001)
    stars.push([u,v,gMag,Math.sqrt(r/m),Math.sqrt(g/m),Math.sqrt(blue/m)])
  }
  stars.sort((a,b)=>b[2]-a[2])
  const count=Math.min(8270,stars.length)
  const table=Buffer.alloc(count*8)
  for(let i=0;i<count;i++){
    const [u,v,l,r,g,b]=stars[i]
    table.writeUInt16LE(Math.round(u*65535),8*i)
    table.writeUInt16LE(Math.round(v*65535),8*i+2)
    table.set([u8(l),u8(r),u8(g),u8(b)],8*i+4)
  }
  writeFileSync(store+'/stars.wing',table)
  console.log(stars.length,'candidate stars, peak',peak.toFixed(2),'selected',count)
  // The unresolved Milky Way retains its low-frequency dust lanes.
  // Isolated peaks are clipped here and drawn separately as point sources
  // to preserve their angular size when the camera zooms.
  const out=Buffer.alloc(3*n/4)
  for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
    const a=y*w+x,b=3*(a/(w*2)|0)*(w/2)+3*x/2
    for(let k=0;k<3;k++){
      let q=0
      for(let j=0;j<4;j++){
        const p=a+(j%2)+(j>>1)*w
        const v=rawRGB[p+(k+2)%3*n]
        q+=v/(1+5.81*light[p])
      }
      out[b+k]=u8(Math.log(1+q*23.5)/2.52)
    }
  }
  webp('galaxy',w/2,h/2,out,92)
}
selene()
galaxy()
