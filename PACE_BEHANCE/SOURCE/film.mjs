import fs from 'node:fs'
import {spawnSync} from 'node:child_process'
import sharp from 'sharp'
const exe=process.env.FFMPEG||'ffmpeg'
function run(...args){
 const s=spawnSync(exe,['-v','error','-y',...args],{encoding:'utf8',maxBuffer:1024*1024})
 if(s.status!==0)throw Error(s.error||s.stderr)
}
fs.mkdirSync('review',{recursive:true})
fs.mkdirSync('film',{recursive:true})
const plan=JSON.parse(fs.readFileSync('plan.json'))
const pickup=k=>'../UPLOAD_READY/'+plan.find(d=>d.key===k).file
const fps=25,clips=[]
const encoding=['-an','-c:v','libx264','-threads','4','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','-r','25','-video_track_timescale','25000','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709']
function out(){return 'film/s'+String(clips.length).padStart(2,'0')+'.mp4'}
function record(name,path,t){clips.push({name,path,t});console.log(name,t)}
function still(name,input,seconds,how='push',pre=''){
 let count=Math.round(seconds*fps)
 let f=pre?pre+',':''
 if(how==='pan')f+="scale=1920:-2:flags=lanczos,loop=loop="+(count-1)+":size=1:start=0,setpts=N/(25*TB),crop=1920:1080:0:'(ih-oh)*(0.5-0.5*cos(PI*n/"+(count-1)+"))'"
 else f+="scale=2880:1620:force_original_aspect_ratio=increase,crop=2880:1620,zoompan=z='1.0+0.048*on/"+count+"':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d="+count+":s=1920x1080:fps=25"
 f+=',setsar=1,scale=out_color_matrix=bt709,format=yuv420p'
 const path=out()
 run('-i',input,'-vf',f,'-frames:v',String(count),...encoding,path)
 record(name,path,count/fps)
}
async function loop(key,c){
 const path=out(),gif=pickup(key)
 const info=await sharp(gif,{animated:true,limitInputPixels:false}).metadata()
 const duration=info.delay.reduce((a,b)=>a+b)/1000
 const fx="fps=25,scale=1920:1080:force_original_aspect_ratio=decrease:flags=lanczos,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:"+c+",setsar=1,scale=out_color_matrix=bt709,format=yuv420p"
 run('-ignore_loop','1','-i',gif,'-vf',fx,...encoding,path)
 record(key,path,duration)
}
still('PACE',pickup('opening'),2.8,'push','crop=2304:1296:54:0')
still('Storefront','screens/home.png',4.4,'pan')
still('Catalogue','screens/catalog.png',3.6,'pan')
await loop('detail','white')
still('Material',pickup('construction'),1.8,'push','crop=1860:1046:32:90')
still('Shoe finder',pickup('shoe_finder'),1.8,'push','crop=2032:1143:40:18')
await loop('finder','white')
still('Recommendation','screens/result.png',3.2,'pan')
still('Compare','screens/compare.png',4.3,'pan')
await loop('kit','0xe9eae5')
await loop('mobile','0xf8f8f4')
still('Finish',pickup('finish'),3.2,'push','crop=2480:1395:43:0')
fs.writeFileSync('film/order.txt',clips.map(c=>"file '"+c.path.slice(5)+"'").join('\n'))
fs.writeFileSync('timeline.json',JSON.stringify(clips,null,2))
run('-f','concat','-safe','0','-i','film/order.txt','-c','copy','film/master.mp4')
const duration=clips.reduce((n,c)=>n+c.t,0),rate=48000,frames=Math.ceil((duration+1)*rate)
const sound=Buffer.alloc(frames*4),TAU=2*Math.PI
let seed=98125,prev=0
for(let i=0;i<frames;i++){
 const t=i/rate,b=t*2,bar=Math.floor(b/4),u=b%1,v=b%.5,f=[55,65.4064,49,43.6535][bar%4],start=Math.min(1,t/1.2),end=Math.min(1,Math.max(0,(duration-.2-t)/2.75))
 const noise=((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1)
 const kick=Math.sin(TAU*(26*u+1.57*(1-Math.exp(-32*u))))*Math.exp(-12*u)*.31
 const hat=(noise-prev)*Math.exp(-48*v)*.045*(u>.48?1:.4)
 const clap=(Math.floor(b)%2?1:0)*noise*.07*Math.exp(-21*u)
 const bass=.195*Math.sin(TAU*f*(t%2))*Math.sin(Math.PI*(b%2)/2)**2
 const note=f*[4,6,8,9,12,9,8,6][Math.floor(b*2)%8],pluck=Math.sin(TAU*note*v/2)*Math.exp(-8*v)*Math.min(1,v*60)*.097
 const pad=[1,1.5,2.25].reduce((s,n)=>s+.048*Math.sin(TAU*(t%2)*f*n*2),0)*Math.sin(Math.PI*(b%4)/4)
 prev=noise
 for(let k=0;k<2;k++)sound.writeInt16LE(Math.round(32000*start*end*Math.tanh(kick+bass+hat+clap+pad+pluck*(1+.25*Math.sin(t*1.1+k*Math.PI)))),i*4+k*2)
}
fs.writeFileSync('film/original.pcm',sound)
const master='../VIDEO/PACE_1080p.mp4'
run('-i','film/master.mp4','-f','s16le','-ar','48000','-ac','2','-i','film/original.pcm','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',master)
run('-i',master,'-vf','scale=1280:720:flags=lanczos','-c:v','libx264','-crf','19','-preset','fast','-threads','4','-c:a','aac','-b:a','128k','-movflags','+faststart','../VIDEO/PACE_720p.mp4')
for(const n of [1080,720])run('-i','../VIDEO/PACE_'+n+'p.mp4','-xerror','-f','null','-')
run('-i',master,'-vf','fps=1/4,scale=320:180,tile=4x4','-frames:v','1','review/film.jpg')
console.log(duration)
