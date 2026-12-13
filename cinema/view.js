window.eboxCinema=function({root,nav,page,token,name}){
const style=document.createElement('link');style.rel='stylesheet';style.href='/cinema/view.css';root.append(style);
const apiBase='https://sabbir-ahmed.tail14a4f4.ts.net';
let epoch=0,stop=()=>{},cache={};
const el=(p,t,s='',cls='')=>{const v=document.createElement(t);v.className=cls;v.textContent=s;p.append(v);return v};
function btn(p,s,fn,cls=''){const b=el(p,'button',s,cls);b.onclick=fn;return b}
async function get(path){
 const r=await fetch(apiBase+path,{headers:{Authorization:'Bearer '+token},referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(35000)});
 if(!r.ok)throw Error(({401:'Please log in again.',403:'This title is restricted.',404:'This video is not available.',415:'This video format is not supported.'})[r.status]||'The media server is unavailable.');
 return r.json()
}
function leave(){epoch++;stop();stop=()=>{};nav[2].classList.remove('on');nav[3].classList.remove('on')}
function scene(type){
 leave();nav.forEach((b,i)=>b.classList.toggle('on',i===(type==='movies'?2:3)));
 page.replaceChildren();scrollTo(0,0);page.hidden=false;document.body.classList.remove('profile');
 return el(page,'section','','cin')
}
function error(box,e,fn){box.replaceChildren();el(box,'p',e instanceof TypeError?'Cannot connect to the media server. Check your network.':e.message);btn(box,'Retry',fn,'pill primary')}
function progress(key){try{return +localStorage.getItem('ebox-vod:'+name+':'+key)||0}catch{return 0}}
function artwork(box,item){
 const wrap=el(box,'div','','artwork');el(wrap,'span',item.title);
 if(item.poster){const img=el(wrap,'img');img.loading='lazy';img.alt='';img.referrerPolicy='no-referrer';img.onerror=()=>img.remove();img.src=apiBase+item.poster}
}
async function browse(type,query='',count=36,y=0){
 const box=scene(type),id=epoch,isMovie=type==='movies',title=isMovie?'Movies':'Series';
 const line=el(box,'div','','line');el(line,'h2',title);btn(line,'↻ Refresh',()=>{delete cache[type];browse(type,query)});
 const input=el(box,'input');input.type='search';input.placeholder='Search '+title.toLowerCase()+', language or genre';input.value=query;
 const info=el(box,'p','Loading…'),grid=el(box,'div','','posters'),more=btn(box,'Show more',()=>{},'pill');more.hidden=true;
 try{
 const items=cache[type]||await get('/catalog/'+type);if(epoch!==id)return;cache[type]=items;
 function draw(){
  const term=input.value.trim().toLowerCase(),list=items.filter(x=>[x.title,x.language,x.genres,x.year].join(' ').toLowerCase().includes(term));
  grid.replaceChildren();info.textContent=list.length+' titles';more.hidden=count>=list.length;
  for(const item of list.slice(0,count)){
   const card=btn(grid,'',()=>{const pos=scrollY;const back=()=>browse(type,input.value,count,pos);if(isMovie)play(type,item,back);else seasons(item,back)},'poster');
   artwork(card,item);el(card,'b',item.title);el(card,'small',[item.year,item.language,isMovie&&progress('movies/'+item.id)>5?'Resume':''].filter(Boolean).join(' · '));
  }
 }
 input.oninput=()=>{count=36;draw()};more.onclick=()=>{count+=36;draw()};draw();scrollTo(0,y)
 }catch(e){if(epoch===id)error(grid,e,()=>browse(type,query))}
}
async function seasons(item,back,selected){
 const box=scene('series'),id=epoch;btn(box,'← Series',back,'return');el(box,'h2',item.title);
 const tabs=el(box,'div','','row'),episodes=el(box,'div','Loading seasons…');let request=0;
 try{
 const seasonsList=await get('/seasons/'+encodeURIComponent(item.id));if(id!==epoch)return;
 if(!seasonsList.length){episodes.textContent='No seasons available.';return}
 async function load(n){
 const attempt=++request;episodes.textContent='Loading episodes…';for(const t of tabs.children)t.classList.toggle('primary',t.dataset.id===String(n));
 try{
 const list=await get('/episodes/'+encodeURIComponent(item.id)+'/'+n);if(epoch!==id||request!==attempt)return;episodes.textContent=list.length?'':'No episodes available.';
 list.forEach((ep,i)=>btn(episodes,'▶  '+ep.title+(progress('episode/'+ep.id)>5?'  ·  Resume':''),()=>play('series',ep,()=>seasons(item,back,n),list,i,item.title+' · S'+n),'episode'))
 }catch(e){if(epoch===id&&request===attempt)error(episodes,e,()=>load(n))}
 }
 for(const n of seasonsList)btn(tabs,'Season '+n,()=>load(n),'pill').dataset.id=n;
 load(selected??seasonsList[0])
 }catch(e){if(epoch===id)error(episodes,e,()=>seasons(item,back))}
}
async function play(type,item,back,list=[],i=0,label=''){
 const box=scene(type),id=epoch,key=(type==='movies'?'movies/':'episode/')+item.id;
 btn(box,'← '+(label||'Movies'),back,'return');el(box,'h2',item.title);
 const v=el(box,'video');v.controls=true;v.playsInline=true;v.preload='metadata';
 const msg=el(box,'p','Loading video…');let last=0;
 const remember=()=>{try{if(v.currentTime>3)localStorage.setItem('ebox-vod:'+name+':'+key,v.ended?0:Math.floor(v.currentTime))}catch{}};
 stop=()=>{remember();v.onerror=null;v.pause();v.removeAttribute('src');v.load();window.removeEventListener('pagehide',remember)};
 window.addEventListener('pagehide',remember);
 v.ontimeupdate=()=>{if(Math.abs(v.currentTime-last)>5){last=v.currentTime;remember()}};
 v.onended=remember;v.onpause=remember;
 v.onloadedmetadata=()=>{const t=progress(key);if(t>5&&t<v.duration-8)v.currentTime=t};
 v.onplaying=()=>msg.textContent='';v.onerror=()=>msg.textContent='Playback failed. Check your connection or try another browser or title.';
 const controls=el(box,'div','','line');btn(controls,'Retry',()=>play(type,item,back,list,i,label));
 if(list[i+1])btn(controls,'Next episode →',()=>play(type,list[i+1],back,list,i+1,label));
 try{const data=await get('/play/'+key);if(epoch!==id)return;
 v.src=apiBase+data.path;v.play().catch(()=>{if(!v.error)msg.textContent='Press play to start.'})
 }catch(e){msg.textContent=e instanceof TypeError?'Cannot connect to media server.':e.message}
}
return {browse,leave}
};
