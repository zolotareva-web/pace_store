import fs from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {launch,ready,file,delay} from './browser.mjs'
const plan=JSON.parse(fs.readFileSync('plan.json'))
const b=await launch()
const report={browser:b.version(),viewports:[],motion:[],joins:[],errors:[]}
const err=p=>{p.on('pageerror',e=>report.errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})}
const open=async(url,width,height,dpr=1,motion=false)=>{
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:dpr,reducedMotion:motion?'no-preference':'reduce'})
 err(p)
 await p.goto(file(url.split('?')[0])+(url.includes('?')?'?print':''),{timeout:60000})
 await ready(p)
 return p
}
async function pixels(p,y){
 assert.equal(await p.evaluate(y=>{scrollTo(0,y);return scrollY},y),y)
 return sharp(await p.screenshot()).removeAlpha().raw().toBuffer()
}
try{
 const original=await open('book.html?print',1400,72,2)
 const out=await open('../PREVIEW/index.html',1400,72,2)
 for(const d of plan.slice(1)){
 const [a,z]=await Promise.all([pixels(original,d.top-36),pixels(out,d.top-36)])
 let delta=0,large=0
 for(let k=0;k<a.length;k++){let v=Math.abs(a[k]-z[k]);delta+=v;if(v>8)large++}
 report.joins.push({at:d.file,sourceY:d.top*2,meanDelta:+(delta/a.length).toFixed(4),channelsOver8:large})
 }
 console.log(report.joins.map(d=>d.at+':'+d.meanDelta).join(' '))
 await original.close();await out.close()
 for(const w of [1400,768,390,320]){
 const p=await open(w===390?'../START.html':'../PREVIEW/index.html',w,w<780?844:900,1,true)
 const stat=await p.evaluate(()=>{
 const imgs=[...document.images],rs=imgs.map(i=>i.getBoundingClientRect())
 return {width:innerWidth,height:document.body.scrollHeight,count:imgs.length,overflow:document.documentElement.scrollWidth-innerWidth,maxGap:Math.max(...rs.slice(1).map((r,i)=>Math.abs(r.top-rs[i].bottom))),decoded:imgs.every(i=>i.complete&&i.naturalWidth===2800),gif:imgs.filter(i=>i.currentSrc.endsWith('.gif')).length}
 })
 console.log(stat);report.viewports.push(stat)
 assert.ok(stat.decoded&&stat.gif===4&&stat.count===18&&!stat.maxGap&&!stat.overflow)
 for(const [i,d] of plan.entries()){
 await p.locator('img').nth(i).evaluate(e=>e.scrollIntoView({block:'center'}))
 if(w===390&&d.movie){
 const loc=p.locator('img').nth(i)
 await delay(250)
 const a=await loc.screenshot()
 fs.writeFileSync('review/390-'+d.key+'.png',a)
 let changed=false
 for(let attempt=0;attempt<4&&!changed;attempt++){
 await delay(750)
 changed=!(await loc.screenshot()).equals(a)
 }
 report.motion.push({name:d.key,changed})
 console.log(d.key,changed)
 }
 }
 await p.close()
 }
 const edit=await open('book.html',1400,900,1,true)
 await edit.waitForFunction(()=>Array.from(document.querySelectorAll('[data-movie]')).every(n=>n.style.backgroundImage))
 report.sourceAnimation=await edit.evaluate(()=>document.querySelectorAll('[data-movie]').length)
 await edit.close()
}finally{
 fs.writeFileSync('../DOCUMENTATION/browser.json',JSON.stringify(report,null,2))
 await b.close()
}
assert.ok(!report.errors.length)
assert.ok(report.joins.every(j=>j.meanDelta<3))
assert.ok(report.motion.every(j=>j.changed))
console.log('Verified',report.browser)
