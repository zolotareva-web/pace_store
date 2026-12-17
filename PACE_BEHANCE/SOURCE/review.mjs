import {launch,ready,file} from './browser.mjs'
import sharp from 'sharp'
import fs from 'node:fs'
fs.mkdirSync('review',{recursive:true})
const pass=process.argv[2]||'v1',browser=await launch()
try{
 const p=await browser.newPage({viewport:{width:1400,height:1200},deviceScaleFactor:1})
 p.on('pageerror',e=>console.log('Error',String(e)));p.on('requestfailed',r=>console.log('not loaded',r.url()))
 await p.goto(file('book.html')+'?print')
 await ready(p)
 const layout=await p.evaluate(()=>{let b=document.querySelector('#book');return {width:b.offsetWidth,height:b.offsetHeight,items:[...b.children].map(d=>{let v=d.querySelector('.view');return {key:d.dataset.movie||d.dataset.cut||d.className,top:d.offsetTop,h:d.offsetHeight,cut:!!d.dataset.cut,movie:!!d.dataset.movie,rect:v?[v.offsetLeft,v.offsetTop,v.offsetWidth,v.offsetHeight]:null}}),wide:[...document.querySelectorAll('p,h1,h2,h3,.specimen')].filter(e=>e.scrollWidth>e.clientWidth+6||e.getBoundingClientRect().right>1400).map(e=>e.innerText)}})
 fs.writeFileSync('layout.json',JSON.stringify(layout,null,2))
 console.log(layout.height,layout.wide)
 const layers=[]
 for(let y=0;y<layout.height;y+=1200){
 const h=Math.min(1200,layout.height-y)
 const s=await p.evaluate(y=>{scrollTo(0,y);return scrollY},y)
 const shot=await p.screenshot({animations:'disabled'})
 layers.push({input:await sharp(shot).extract({left:0,top:y-s,width:1400,height:h}).png().toBuffer(),top:y,left:0})
 }
 const buf=await sharp({create:{width:1400,height:layout.height,channels:3,background:'white'}}).composite(layers).png().toBuffer()
 const full=sharp(buf)
 await full.clone().resize(240).jpeg({quality:90}).toFile('review/'+pass+'.jpg')
 const edges=[0,...layout.items.filter(e=>['first','storefront','identity','catalogue','productHead','construction','shoe_finder','match','comparison','essentials','kit','responsive','mobile','journal','finish'].includes(e.key)).map(e=>e.top),layout.height]
 for(let i=0;i<edges.length-1;i++)await full.clone().extract({top:edges[i],left:0,width:1400,height:edges[i+1]-edges[i]}).resize(680).jpeg({quality:90}).toFile('review/'+pass+'-'+i+'.jpg')
}finally{await browser.close()}
