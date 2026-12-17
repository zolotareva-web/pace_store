import {launch,ready,file} from './browser.mjs'
import sharp from 'sharp'
const b=await launch(),p=await b.newPage({viewport:{width:1010,height:790},deviceScaleFactor:2})
try{
await p.goto(file('covers.html'));await ready(p)
const images=[]
for(const [i,n] of ['01_city','02_terra','03_track'].entries()){
 const a=await p.locator('section').nth(i).screenshot()
 await sharp(a).withIccProfile('srgb').png().toFile('../COVERS/'+n+'.png')
 images.push({input:await sharp(a).resize(202,158).png().toBuffer(),top:0,left:i*214})
}
await sharp({create:{width:630,height:158,channels:3,background:'#f8f8f4'}}).composite(images).png().toFile('../PREVIEW/covers.png')
}finally{await b.close()}
