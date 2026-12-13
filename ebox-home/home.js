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
root.classList.toggle('light',read('theme')==='light');
$('theme').onclick=()=>save('theme',root.classList.toggle('light')?'light':'dark');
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
