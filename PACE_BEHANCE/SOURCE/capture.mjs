import fs from 'node:fs'
import {launch,server,ready,delay} from './browser.mjs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const {url,stop}=await server(),b=await launch(),stats={},errors=[]
const state={},dims={}
let p,name,clip,dir
async function start(route,w,h,touch=false){
 if(p)await p.close()
 p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:2,isMobile:touch,hasTouch:touch,locale:'ru-RU',reducedMotion:'no-preference'})
 p.on('pageerror',e=>errors.push(String(e)))
 p.setDefaultTimeout(7500)
 await go(route)
}
async function go(route){await p.goto(url+route);await p.waitForSelector('main');await ready(p)}
async function settle(){await p.waitForTimeout(70);await ready(p);await p.evaluate(async()=>{await Promise.allSettled(document.getAnimations().map(a=>a.finished))})}
const L=s=>p.locator(s),B=(n,r=p)=>r.getByRole('button',{name:n,exact:true})
async function snap(key,rect){
 await settle()
 let raw=await p.screenshot({clip:rect,animations:'disabled'})
 let {width,height}=await sharp(raw).metadata()
 stats[key]=[width/2,height/2]
 await sharp(raw).png().toFile('screens/'+key+'.png')
 await sharp(raw).resize(470).jpeg().toFile('review/'+key+'.jpg')
}
function cut(label,w,h,x=0,y=0){
 name=label;dir='frames/'+label;clip={width:w,height:h,x,y}
 fs.mkdirSync(dir,{recursive:true});state[label]=[];dims[label]=[w,h]
}
async function frame(pt=null,hold=95,instant=false){
 if(!instant)await settle()
 const index=state[name].length,filename=dir+'/'+String(index).padStart(2,'0')+'.png'
 let raw=await p.screenshot({clip})
 const {width,height}=await sharp(raw).metadata()
 assert.equal(width,clip.width*2);assert.equal(height,clip.height*2)
 fs.writeFileSync(filename,raw)
 await sharp(raw).resize(390).jpeg().toFile('review/'+name+index+'.jpg')
 state[name].push({filename,pt,hold})
}
async function act(target,hold=90,touch=false){
 const r=await target.boundingBox()
 if(!r)throw Error('Invisible control')
 let x=r.x+r.width*.61,y=r.y+r.height*.54
 const pt=[Math.round(x-clip.x),Math.round(y-clip.y)]
 if(pt[0]<0||pt[1]<0||pt[0]>=clip.width||pt[1]>=clip.height)throw Error('Outside crop '+pt)
 if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y)
 await frame(pt,hold)
}
async function motion(target){
 const a=await target.boundingBox()
 await p.evaluate(()=>{window.pauseDrawer=true;const m=new MutationObserver(()=>{const d=document.querySelector('dialog');if(d){for(const x of d.getAnimations()){x.pause();x.currentTime=0}m.disconnect()}});m.observe(document.body,{childList:true,subtree:true})})
 await p.touchscreen.tap(a.x+a.width/2,a.y+a.height/2)
 await L('dialog').waitFor()
 await ready(p)
 for(const t of [50,120,190,250,300]){
 await p.evaluate(t=>{for(const x of document.querySelector('dialog').getAnimations()){x.pause();x.currentTime=t}},t)
 await frame(null,t===300?145:7,true)
 }
 await p.evaluate(()=>document.querySelector('dialog').getAnimations().forEach(x=>x.finish()))
}
try{
await start('/',1440,1600)
await snap('home',{x:0,y:0,width:1440,height:1410})
await B('Следующая коллекция').click()
await snap('track',{x:0,y:0,width:1440,height:742})
await B('Следующая коллекция').click()
await snap('trail',{x:0,y:0,width:1440,height:742})
await start('/catalog/shoes',1350,1500)
await snap('catalog',{x:0,y:0,width:1350,height:1320})
await go('/catalog/wear')
await snap('wear',{x:0,y:0,width:1350,height:1320})
await start('/product/tempo-03',1232,1040)
await snap('detail')
cut('detail',1232,752,0,131)
await frame(null,85)
for(const i of [1,2,3,4,0])await act(L('.thumbs button').nth(i),i===4?110:74)
await act(L('.buy .swatches button').nth(1),90)
await act(L('.buy .swatches button').nth(0),55)
await act(B('42'),102)
await snap('selected')
await B('Добавить в корзину').click()
await snap('basket')
console.log('detail captured')
await start('/finder',1260,1000)
cut('finder',710,760,0,74)
await frame(null,70)
for (const [k,i] of [5,2,0,0,6,2].entries()){
 await act(L('.options button').nth(i),65)
 if(k<5)await act(B('Далее'),60)
}
await B('Показать результат').click()
await L('.result').waitFor()
await snap('result',{x:0,y:0,width:1260,height:890})
assert.match(await L('.result').innerText(),/Glide 02/)
await B('Сравнить модели').click()
await L('.compareItem').first().waitFor()
await p.setViewportSize({width:1260,height:1930})
await snap('compare',{x:0,y:0,width:1260,height:1510})
console.log('finder captured')
await start('/kit',1260,960)
cut('kit',1260,938)
await frame(null,110)
for(const i of [2,3,4,5,0])await act(L('.tabs button').nth(i),125)
await snap('kit')
await start('/journal',1250,1330)
await snap('journal')
await start('/journal/surfaces',768,1024,true);await snap('tablet')
await start('/',390,844,true);await snap('phoneHome')
await go('/finder');await snap('phoneFinder')
await go('/catalog/shoes');await snap('phoneCatalog')
await go('/product/flow-01');await snap('phonePdp')
cut('mobile',390,844)
await frame(null,85)
await p.evaluate(()=>window.scrollTo(0,395))
await frame(null,80)
await act(B('42'),100,true)
await motion(B('Добавить в корзину'))
await L('dialog').getByText('Оформить заказ').tap()
await p.waitForURL('**/checkout')
await frame(null,108);await snap('phoneOrder')
await B('Заполнить примером').tap()
await p.evaluate(()=>window.scrollTo(0,820))
await frame(null,112)
await B('Сохранить заказ').tap();await p.waitForURL('**/order/*')
await frame(null,135);await snap('phoneReceipt')
await go('/account');await snap('phoneAccount')
await go('/journal');await snap('phoneJournal')
await start('/kit',390,844,true);await snap('phoneKit')
await start('/catalog/gear',390,844,true);await snap('phoneGear')
await start('/journal/first-pair',390,844,true);await snap('phoneRead')
}finally{
 fs.writeFileSync('captures.json',JSON.stringify({stats,dims,state,errors},null,2))
 console.log(Object.keys(stats),Object.entries(state).map(([k,v])=>[k,v.length]),errors)
 await b.close();stop()
}

