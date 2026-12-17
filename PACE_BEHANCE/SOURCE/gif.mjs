import sharp from 'sharp'
import fs from 'node:fs'
import assert from 'node:assert/strict'
sharp.cache(false)
const caps=JSON.parse(fs.readFileSync('captures.json'))
const plan=JSON.parse(fs.readFileSync('plan.json'))
const pair=n=>[n&255,n>>>8&255]
const cursor=await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="70" height="90" viewBox="0 0 70 90"><path d="M7 6L58 53 35 54 46 77 32 83 21 59 6 76Z" stroke-linejoin="round" fill="#17191C" stroke="white" stroke-width="4"/></svg>')).ensureAlpha().raw().toBuffer()
// Read the lossless LZW data and colour table of a single libvips GIF.
// Each updated rectangle gets its own palette, with disposal set to retain.
function block(buf,x,y,time){
 const has=buf[10]&128,g=buf[10]&7
 let size=has?3*(2<<g):0,at=13+size,pal=buf.subarray(13,at),pow=g
 while(buf[at]===33){at+=2;while(buf[at])at+=1+buf[at];at++}
 assert.equal(buf[at],44)
 const desc=buf[at+9],wh=buf.subarray(at+5,at+9)
 at+=10
 if(desc&128){pow=desc&7;size=3*(2<<pow);pal=buf.subarray(at,at+size);at+=size}
 assert.ok(size)
 const start=at++
 while(buf[at])at+=1+buf[at]
 return Buffer.concat([Buffer.from([33,249,4,4,...pair(time),0,0,44,...pair(x),...pair(y),...wh,128|pow|(desc&64)]),pal,buf.subarray(start,at+1)])
}
const draw=(pixels,width,pt)=>{
 if(!pt)return
 const x=pt[0]-6,y=pt[1]-6
 for(let r=0;r<90;r++)for(let c=0;c<70;c++){
 const j=(r*70+c)*4,alpha=cursor[j+3]/255
 if(!alpha)continue
 const i=((y+r)*width+x+c)*3
 for(let k=0;k<3;k++)pixels[i+k]=Math.round(pixels[i+k]*(1-alpha)+cursor[j+k]*alpha)
 }
}
function diff(a,b,w,h){
 if(!a)return [0,0,w,h]
 let left=w,right=0,top=h,bottom=0
 for(let y=0;y<h;y++){
 const start=y*w*3,end=start+w*3
 if(a.subarray(start,end).equals(b.subarray(start,end)))continue
 if(y<top)top=y;bottom=y
 for(let i=0;i<left*3;i++)if(a[start+i]!==b[start+i]){left=Math.floor(i/3);break}
 for(let i=w*3-1;i>=right*3;i--)if(a[start+i]!==b[start+i]){right=Math.floor(i/3);break}
 }
 return left===w?[0,0,1,1]:[left,top,right-left+1,bottom-top+1]
}
async function encode(d,dither){
 const {width:w,height:h,key}=d,screen={width:w,height:h,channels:3},seq=caps.state[key]
 const mobile=key==='mobile'
 const pieces=[Buffer.from('GIF89a'),Buffer.from([...pair(w),...pair(h),240,0,0,255,255,255,0,0,0,33,255,11]),Buffer.from('NETSCAPE2.0'),Buffer.from([3,1,0,0,0])]
 let prev=null
 const map=seq.map((f,i)=>{
 if(mobile)return null
 if(i===0)return [(d.rect[0]+(key==='detail'?290:155))*2,(d.rect[1]+(key==='detail'?520:180))*2]
 return [(d.rect[0]+f.pt[0])*2,(d.rect[1]+f.pt[1]-(key==='detail'?22:0))*2]
 })
 const encodeRect=async(a,x,y,width,height,hold,effort=3)=>{
 const buf=await sharp(a,{raw:{width,height,channels:3}}).gif({colours:256,effort,dither}).toBuffer()
 const rectangle=block(buf,x,y,hold)
 // Restore the exact CSS background where palette quantization rounded it.
 // Only the opening rectangle touches both edges of the composition.
 if(x===0&&y===0&&width===w&&height===h){
 const canvas=a.subarray(0,3)
 const colors=2<<(rectangle[17]&7)
 let best=Infinity,index=0
 for(let j=18;j<18+colors*3;j+=3){
 const error=Math.abs(rectangle[j]-canvas[0])+Math.abs(rectangle[j+1]-canvas[1])+Math.abs(rectangle[j+2]-canvas[2])
 if(error<best){best=error;index=j}
 }
 assert.ok(best<5)
 canvas.copy(rectangle,index)
 }
 pieces.push(rectangle)
 }
 const crop=(a,x,y,r,t)=>{
 const buf=Buffer.allocUnsafe(r*t*3)
 for(let row=0;row<t;row++){const idx=((row+y)*w+x)*3;a.copy(buf,row*r*3,idx,idx+r*3)}
 return buf
 }
 for(const [i,f] of seq.entries()){
 const raw=await sharp('motion/'+key+'/'+i+'.png').removeAlpha().raw().toBuffer()
 assert.equal(raw.length,w*h*3)
 let pt=map[i],target=map[(i+1)%map.length]
 const shot=Buffer.from(raw);draw(shot,w,pt)
 const [x,y,r,t]=diff(prev,shot,w,h)
 const hold=mobile?f.hold:Math.max(38,f.hold-16)
 await encodeRect(crop(shot,x,y,r,t),x,y,r,t,hold)
 if(!mobile){
 let steps=Math.min(11,Math.max(6,Math.round(Math.hypot(target[0]-pt[0],target[1]-pt[1])/90)))
 for(let j=1;j<=steps;j++){
 const u=j/steps,v=u*u*(3-2*u)
 const dest=target.map((n,k)=>Math.round(n*v+map[i][k]*(1-v)))
 const left=Math.min(pt[0],dest[0])-9,top=Math.min(pt[1],dest[1])-9
 const ww=Math.abs(pt[0]-dest[0])+80,hh=Math.abs(pt[1]-dest[1])+100
 assert.ok(left>=0&&top>=0&&left+ww<=w&&top+hh<=h)
 const patch=crop(raw,left,top,ww,hh)
 draw(patch,ww,[dest[0]-left,dest[1]-top])
 await encodeRect(patch,left,top,ww,hh,j===steps?13:5,1)
 pt=dest
 }
 }
 prev=raw;draw(prev,w,target)
 }
 pieces.push(Buffer.from([59]))
 const out=Buffer.concat(pieces)
 if(out.length>9850000&&dither>.01)return encode(d,0)
 const meta=await sharp(out,{animated:true,limitInputPixels:false}).metadata()
 assert.equal(meta.loop,0);assert.equal(meta.pageHeight,h);assert.ok(meta.pages>=seq.length)
 fs.writeFileSync('../UPLOAD_READY/'+d.file,out);fs.writeFileSync('motion/'+key+'.gif',out)
 console.log(key,meta.pages,meta.delay.reduce((a,b)=>a+b)/1000,out.length)
}
for(const d of plan.filter(d=>d.movie))if(process.argv.length===2||process.argv.includes(d.key))await encode(d,.25)
