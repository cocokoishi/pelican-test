import {build} from 'esbuild'
import {readFileSync,writeFileSync,readdirSync,mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
const dev=process.argv.includes('--dev')
const bakes={
 name:'baked-data',
 setup(build){
  build.onResolve({filter:/^baked:cloud$/},()=>({path:'cloud',namespace:'data'}))
  build.onLoad({filter:/.*/,namespace:'data'},()=>{
    const list=readdirSync('assets/cloud').filter(n=>n.endsWith('.webp')).sort((a,b)=>parseInt(a)-parseInt(b))
    return {contents:'export default ['+list.map(n=>'require("./'+n+'")').join(',')+']',resolveDir:resolve('assets/cloud')}
  })
 }
}
const out=await build({
  entryPoints:['src/main.js'],plugins:[bakes],bundle:true,format:'iife',
  target:'es2022',minify:!dev,legalComments:'none',write:false,
  loader:{'.wing':'binary','.webp':'dataurl','.mp3':'dataurl','.svg':'text','.css':'text'},
  define:{__TEST__:String(dev)}
})
const js=out.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const font=(name)=>readFileSync(name).toString('base64')
const plates=Array.from({length:6},(_,i)=>{
  const file='assets/frames/leg-'+i+'.webp'
  if(dev&&!existsSync(file))return ''
  return '--still-'+i+':url(data:image/webp;base64,'+font(file)+');'
}).join('')
const style=':root{'+plates+'}'+readFileSync('src/ui/style.css','utf8')
 .replace('@LATIN@',()=>font('node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-italic.woff2'))
 .replace('@CHINESE@',()=>font('assets/display.woff2'))
const notices=['THREE-LICENSE.txt','MESH-LICENSE.md','BARLOW-LICENSE.txt','NOTO-LICENSE.txt']
  .map(file=>readFileSync(file,'utf8')).join('\n\n').replace(/<\/script/gi,'<\\/script')
const html=readFileSync('src/page.html','utf8').replace('/*STYLE*/',()=>style).replace('/*ENTRY*/',()=>js)
 .replace('</body>',()=>'<script type="text/plain" id="notices">'+notices+'</script>\n</body>')
mkdirSync('.work',{recursive:true})
const file=dev?'.work/dev.html':'index.html'
writeFileSync(file,html)
console.log(file,(Buffer.byteLength(html)/1048576).toFixed(2),'MiB')
