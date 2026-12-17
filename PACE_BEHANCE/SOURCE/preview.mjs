import fs from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
sharp.cache(false)
const plan=JSON.parse(fs.readFileSync('plan.json'))
const desc=[
'PACE, an independent running store. Two runners in the morning sun and the desktop campaign.',
'The Russian storefront leads from a running campaign to four shoe models.',
'Cyrillic lettering in Unbounded, interface text in Golos Text and measurements in IBM Plex Mono.',
'Six running shoes in profile, from everyday training to technical trails.',
'Catalogue filters check whether the selected size is available in each colour of Flow 01.',
'Tempo 03 product page. Inspect the outsole and mesh, change colour and choose a size.',
'Tempo 03 mesh and midsole. A 31 mm heel and a 25 mm forefoot give a 6 mm drop.',
'A runner on a blue track introduces the six questions in the shoe finder.',
'The runner chooses a marathon on asphalt, soft cushioning, EU 42 and a budget of 20,000 roubles.',
'The store filters by surface, price and stock, then recommends Glide 02 based on the answers.',
'Glide, Flow and Drift compared by size, cushioning, materials and construction.',
'An overhead view of running gear introduces the kit builder.',
'The kit builder changes the outfit and recalculates the total for different runs.',
'A first-run kit with four pieces and an itemised price of 22,660 roubles.',
'Mobile home, shoe finder and catalogue screens on a cobalt running track.',
'Mobile checkout for a pair of Flow 01 in EU 42, from size selection to order confirmation.',
'PACE Journal on tablet and phone. A comparison of road and trail shoes beside the journal index.',
'A trail runner in the mountains. PACE. Every runner has a pace.'
]
assert.equal(plan.length,desc.length)
for(const dir of ['review','../PREVIEW/stills','../DOCUMENTATION'])fs.mkdirSync(dir,{recursive:true})
const checks=[],pieces=[]
let total=0,width=900,body=''
const scale=y=>Math.round(y*width/2800)
for(const [i,d] of plan.entries()){
 const file='../UPLOAD_READY/'+d.file
 const bytes=fs.readFileSync(file)
 const m=await sharp(bytes,{animated:true,limitInputPixels:false}).metadata()
 assert.equal(d.width,2800)
 assert.equal(d.width,m.width)
 assert.equal(m.pageHeight||m.height,d.height)
 assert.equal(total,d.top*2)
 assert.ok(bytes.length<10e6)
 const c={file:d.file,width:m.width,height:d.height,top:total,byteLength:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),alt:desc[i]}
 if(d.movie){
 assert.equal(m.loop,0)
 assert.ok(m.pages>1)
 c.frames=m.pages;c.seconds=m.delay.reduce((a,b)=>a+b)/1000;c.loop=m.loop
 await sharp(bytes).png().toFile('../PREVIEW/stills/'+d.key+'.png')
 const t=spawnSync(process.env.FFMPEG||'ffmpeg',['-v','error','-y','-ignore_loop','1','-i',file,'-xerror','-vf','fps=1,scale=360:-2,tile=3x4','-frames:v','1','-q:v','2','review/'+d.key+'-sheet.jpg'],{encoding:'utf8'})
 if(t.status!==0)throw Error(t.error||t.stderr)
 }else assert.ok(m.hasProfile)
 checks.push(c)
 const img='<img src="_UP_/'+d.file+'" width="2800" height="'+d.height+'" alt="'+desc[i]+'">'
 body+=d.movie?'<picture><source media="(prefers-reduced-motion: reduce)" srcset="_PR_/stills/'+d.key+'.png">'+img+'</picture>':img
 const top=scale(total)
 total+=d.height
 pieces.push({left:0,top,input:await sharp(bytes).resize(width,scale(total)-top,{fit:'fill'}).png().toBuffer()})
 console.log(d.file,bytes.length,c.frames||1,c.seconds||0)
}
const html='<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>PACE — Every runner has a pace</title><style>*{margin:0;padding:0;border:0}body{background:#e9eae5}main{max-width:1400px;margin:0 auto;background:white;line-height:0}picture,img{display:block;width:100%;height:auto;vertical-align:top}</style></head><body><main>'+body+'</main></body></html>'
fs.writeFileSync('../PREVIEW/index.html',html.replaceAll('_UP_','../UPLOAD_READY').replaceAll('_PR_','.'))
fs.writeFileSync('../START.html',html.replaceAll('_UP_','UPLOAD_READY').replaceAll('_PR_','PREVIEW'))
const buf=await sharp({create:{width,height:scale(total),channels:3,background:'white'}}).composite(pieces).withIccProfile('srgb').jpeg({quality:95,chromaSubsampling:'4:4:4'}).toBuffer()
fs.writeFileSync('../PREVIEW/longread.jpg',buf)
await sharp(buf).resize(180).jpeg({quality:90}).toFile('review/full.jpg')
for(let i=0;i<5;i++){
 const top=Math.round(i*scale(total)/5),h=Math.round((i+1)*scale(total)/5)-top
 await sharp(buf).extract({left:0,top,width,height:h}).resize(540).jpeg({quality:92}).toFile('review/final-'+i+'.jpg')
}
fs.writeFileSync('../DOCUMENTATION/files.json',JSON.stringify({width:2800,total,bytes:checks.reduce((a,b)=>a+b.byteLength,0),checks},null,2))
fs.writeFileSync('../DOCUMENTATION/order.md','# Порядок загрузки и альтернативные описания\n\nВ редакторе сохрани порядок сверху вниз. Тексты под именами файлов можно использовать для описания изображений в поле Alt Text. Не добавляй их между фрагментами.\n\n'+checks.map(c=>'**'+c.file+'** · '+c.width+' × '+c.height+' · '+(c.byteLength/1e6).toFixed(2)+' МБ'+(c.seconds?' · '+c.seconds+' с':'')+'\n\n'+c.alt).join('\n\n')+'\n')
console.log('Full',total,'preview',width,scale(total))
