const book=document.querySelector('#book')
const assortment=[['Flow','Daily runs',262],['Glide','Long distances',286],['Tempo','Speed sessions',218],['Race','Race day',194],['Terra','Technical trails',305],['Drift','Easy runs',226]]
const g=document.querySelector('.shoes')
if(g)g.innerHTML=assortment.map(([model,task,grams],i)=>'<div class="pair"><span class="mono">0'+(i+1)+'</span><img src="website/public/img/'+i+'-0.webp" alt="'+model+'"/><div><strong>'+model+' 0'+(i+1)+'</strong><span>'+task+'</span></div></div>').join('')
if(!location.search.includes('print')){
function fit(){document.documentElement.style.setProperty('--s',Math.min(1,document.documentElement.clientWidth/1400));book.style.zoom=Math.min(1,document.documentElement.clientWidth/1400)}
fit();addEventListener('resize',fit)
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)for(const d of document.querySelectorAll('[data-movie]')){const im=d.querySelector('.view img');const url='motion/'+d.dataset.movie+'.gif';let m=new Image();m.onload=()=>{d.style.backgroundImage='url('+url+')';for(const el of d.children)el.style.visibility='hidden'};m.src=url}
}
