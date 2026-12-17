import {launch,ready,file} from './browser.mjs'
import sharp from 'sharp'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const layout=JSON.parse(fs.readFileSync('layout.json')),capt=JSON.parse(fs.readFileSync('captures.json'))
const rows=layout.items.filter(d=>d.cut||d.movie)
const b=await launch(),p=await b.newPage({viewport:{width:1400,height:800},deviceScaleFactor:2})
const plan=[]
try{
await p.goto(file('book.html')+'?print')
await ready(p)
assert.equal(await p.locator('#book').evaluate(e=>e.offsetHeight),layout.height)
for(const [i,d] of rows.entries()){
 const h=(rows[i+1]?.top||layout.height)-d.top
 const base=String(i+1).padStart(2,'0')+'_'+d.key
 const record={...d,base,width:2800,height:h*2,file:base+(d.movie?'.gif':'.png')}
 plan.push(record)
 if(process.argv.length>2&&!process.argv.slice(2).includes(d.key))continue
 await p.setViewportSize({width:1400,height:h})
 const y=await p.evaluate(y=>{scrollTo(0,y);return scrollY},d.top)
 assert.equal(y,d.top)
 const shoot=async()=>{await ready(p);return p.screenshot({animations:'disabled'})}
 if(!d.movie){
 const raw=await shoot()
 const path='../UPLOAD_READY/'+record.file
 const {size}=await sharp(raw).withIccProfile('srgb').png({compressionLevel:7}).toFile(path)
 if(size>9800000){
 const jpg=path.replace('.png','.jpg')
 const len=await sharp(raw).withIccProfile('srgb').jpeg({quality:96,chromaSubsampling:'4:4:4'}).toFile(jpg)
 record.file=base+'.jpg'
 fs.renameSync(path,'review/'+base+'-source.png')
 console.log(record.file,len.size)
 }else console.log(record.file,size)
 }else{
 const panel=p.locator('[data-movie="'+d.key+'"] .view img')
 const frames=capt.state[d.key]
 fs.mkdirSync('motion/'+d.key,{recursive:true})
 for(const [j,f] of frames.entries()){
 await panel.evaluate((el,src)=>{el.src=src;return el.decode()},f.filename)
 const raw=await shoot()
 fs.writeFileSync('motion/'+d.key+'/'+j+'.png',raw)
 }
 console.log('frames',base,frames.length)
 }
 fs.writeFileSync('plan.json',JSON.stringify(plan,null,2))
}
}finally{await b.close()}
