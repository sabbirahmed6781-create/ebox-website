(()=>{
const $=id=>document.getElementById(id),root=document.documentElement;
const read=k=>{try{return localStorage.getItem('ebox-'+k)}catch{}};
function save(k,v){try{localStorage.setItem('ebox-'+k,v)}catch{}}
$('year').textContent=new Date().getFullYear();
const strings=[...document.querySelectorAll('[data-bn]')].map(el=>[el,el.textContent]);
function translate(lang){
 root.lang=lang;
 for(const [el,en] of strings)el.textContent=lang==='bn'?el.dataset.bn:en;
 $('lang').textContent=lang==='bn'?'English':'বাংলা';
}
translate(read('lang')==='bn'?'bn':'en');
$('lang').onclick=()=>{translate(root.lang==='bn'?'en':'bn');save('lang',root.lang)};
function theme(light){
 root.classList.toggle('light',light);
 const t=$('theme');
 t.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">'+(light?'<path d="M21 13A9 9 0 1 1 11 3A8 8 0 0 0 21 13Z"/>':'<circle cx="12" cy="12" r="4"/><path d="M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5"/>')+'</svg>';
 t.title=light?'Dark mode':'Light mode';t.setAttribute('aria-label',t.title);
}
theme(read('home-theme-v4')==='light');
$('theme').onclick=()=>{const next=!root.classList.contains('light');theme(next);save('home-theme-v4',next?'light':'dark')};
const slides=[...document.querySelectorAll('.slide')],dots=[...document.querySelectorAll('.pager button:not(#rotate)')];
let index=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
function display(n){
 index=n;
 slides.forEach((el,i)=>{el.classList.toggle('selected',n===i);dots[i].setAttribute('aria-pressed',String(i===n))});
}
function stop(on){
 paused=on;$('rotate').textContent=on?'▶':'❚❚';$('rotate').setAttribute('aria-label',on?'Start slideshow':'Pause slideshow');
}
stop(paused);
$('rotate').onclick=()=>stop(!paused);
dots.forEach((d,i)=>d.onclick=()=>{stop(true);display(i)});
setInterval(()=>{if(!paused&&!document.hidden&&scrollY<window.innerHeight)display((index+1)%slides.length)},6500);
const dock=[...document.querySelectorAll('.dock a')];
function mark(){let n=0;for(const i of [1,2])if(document.querySelector(dock[i].hash).getBoundingClientRect().top<innerHeight*.6)n=i;dock.forEach((a,i)=>a.classList.toggle('on',i===n))}
window.addEventListener('scroll',mark,{passive:true});mark();
function menu(open){$('links').classList.toggle('open',open);$('menu').setAttribute('aria-expanded',String(open))}
$('menu').onclick=()=>menu(!$('links').classList.contains('open'));
document.addEventListener('click',e=>{if(!$('menu').contains(e.target))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
const links=[...document.querySelectorAll('.links a')];
function active(){let current=links[0];for(const a of links)if(document.querySelector(a.hash).getBoundingClientRect().top<=115)current=a;for(const a of links)a.classList.toggle('sel',a===current)}
window.addEventListener('scroll',active,{passive:true});active();
fetch('update.json',{cache:'no-cache'}).then(r=>r.json()).then(data=>{if(/^\d+(\.\d+){1,3}$/.test(data.latestVersion))$('version').textContent='v'+data.latestVersion}).catch(()=>{});
const video=$('player'),status=$('status'),stations=[...document.querySelectorAll('[data-stream]')];
let hls,loading,attempt=0;
for(const evt of ['playing','waiting','pause','ended','error','emptied']) video.addEventListener(evt,()=>document.querySelector('.air').hidden=evt!=='playing');
function library(){
 if(window.Hls)return Promise.resolve();
 if(!loading)loading=new Promise((ok,fail)=>{const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/hls.js@1';script.onload=ok;script.onerror=()=>{loading=null;fail()};document.head.append(script)});
 return loading
}
stations.forEach(button=>button.onclick=async()=>{
 const id=++attempt;
 const message=(en,bn)=>{if(id===attempt)status.textContent=button.textContent+' · '+(root.lang==='bn'?bn:en)};
 const failed=()=>message('Unavailable. Try another channel.','অন্য চ্যানেল বেছে নিন।');
 const play=()=>{if(id===attempt)video.play().catch(()=>message('Press play to start.','প্লে চাপুন।'))};
 for(const b of stations)b.setAttribute('aria-pressed',String(b===button));
 if(hls){hls.destroy();hls=null}
 video.pause();video.removeAttribute('src');video.load();
 message('Loading…','লোড হচ্ছে…');
 video.onplaying=()=>message('Live','সরাসরি');video.onerror=failed;
 const url=button.dataset.stream;
 if(video.canPlayType('application/vnd.apple.mpegurl')){video.src=url;play();return}
 try{
 await library();if(id!==attempt)return;
 if(!Hls.isSupported())return failed();
 hls=new Hls();hls.on(Hls.Events.MANIFEST_PARSED,play);hls.on(Hls.Events.ERROR,(_,data)=>{if(data.fatal)failed()});hls.loadSource(url);hls.attachMedia(video)
 }catch{failed()}
});
})();
