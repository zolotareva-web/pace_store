import {chromium} from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import {pathToFileURL} from 'node:url'
export const launch=()=>chromium.launch({headless:true,executablePath:process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(s=>fs.existsSync(s)),args:['--force-color-profile=srgb','--font-render-hinting=none']})
export const file=n=>pathToFileURL(path.resolve(n)).href
export const delay=ms=>new Promise(r=>setTimeout(r,ms))
export async function server(){
const base=path.resolve('website/dist')
const s=http.createServer((req,res)=>{
 let name=path.resolve(base,'.'+new URL(req.url,'http://localhost').pathname)
 if(!name.startsWith(base+path.sep)||!fs.existsSync(name)||!fs.statSync(name).isFile())name=path.join(base,'index.html')
 res.setHeader('content-type',({'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.woff2':'font/woff2','.svg':'image/svg+xml'})[path.extname(name)]||'application/octet-stream')
 fs.createReadStream(name).pipe(res)
})
await new Promise(r=>s.listen(0,'127.0.0.1',r));return {url:'http://127.0.0.1:'+s.address().port,stop:()=>s.close()}
}
export async function ready(p){await p.evaluate(async()=>{for(const i of document.images)i.loading='eager';await Promise.all([document.fonts.ready,...Array.from(document.images,i=>i.decode())]);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})}

