(() => {
'use strict';
function mount(){
 const one=(s,parent=document)=>parent.querySelector(s);
 const all=(s,parent=document)=>Array.from(parent.querySelectorAll(s));
 const pages=all('main > article');
 const title=document.title;
 const first=pages[0];
 let current=first;
 let lastFilm=first;
 const select=(e,v)=>e.setAttribute('aria-pressed',String(v));
 function close(a,focus=false){
   const screen=one('.screen',a);
   if(!screen)return;
   const v=one('video',a);
   v.pause();
   screen.classList.remove('showing');
   one('.back',a).hidden=true;
   one('.error',a).hidden=true;
   if(focus)one('.start',a).focus({preventScroll:true});
 }
 function show(id,jump){
   const target=document.getElementById(id);
   const page=target?.closest('article') || first;
   if(page!==current||target?.closest('article')&&target!==page)close(current);
   current=page;
   for(const a of pages)a.hidden=a!==page;
   if(page.classList.contains('episode'))lastFilm=page;
   one('#films').href='#'+lastFilm.id;
   for(const a of all('.mast nav a')){
     if(a.id==='films'?page.dataset.section==='films':a.hash==='#'+page.id)a.setAttribute('aria-current','page');
     else a.removeAttribute('aria-current');
   }
   document.title=page===first?title:page.dataset.name+' · Glenbervie';
   if(target&&target!==page&&target.closest('article')){
     const details=target.closest('details');if(details)details.open=true;
     target.scrollIntoView({block:'start'});return;
   }
   if(jump)one('h1',page).focus({preventScroll:true});
   window.scrollTo(0,0);
 }
 for(const a of all('a[href^="#"]')){
   if(!pages.some(p=>a.hash==='#'+p.id))continue;
   a.addEventListener('click',e=>{
     if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
     if(a.hash===location.hash){e.preventDefault();show(a.hash.slice(1),true)}
   });
 }
 window.addEventListener('hashchange',()=>{
   if(location.hash==='#main'){one('#main').focus();return}
   show(location.hash.slice(1),true);
 });
 function play(a,v,time){
   const s=one('.screen',a);
   const fail=()=>{if(s.classList.contains('showing'))one('.error',s).hidden=false};
   one('.error',s).hidden=true;
   s.classList.add('showing');one('.back',s).hidden=false;
   if(v.error)v.load();
   if(time!==undefined){
     if(v.readyState>=1)v.currentTime=time;
     else{
       v.dataset.seek=String(time);
       v.addEventListener('loadedmetadata',()=>{
         if(v.dataset.seek){v.currentTime=Number(v.dataset.seek);delete v.dataset.seek}
       },{once:true});
     }
   }else if(v.ended){v.currentTime=0}
   const attempt=v.play();
   if(attempt)attempt.catch(e=>{if(e.name!=='AbortError')fail()});
   v.focus({preventScroll:true});
   const box=s.getBoundingClientRect();
   if(box.y<0||box.bottom>window.innerHeight)s.scrollIntoView({block:'center'});
 }
 for(const a of all('.episode')){
   const v=one('video',a),screen=one('.screen',a),cinema=one('.cinema',a);
   for(const link of all('.start,.jump,.jump-inline',a)){
     link.addEventListener('click',e=>{
       if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
       if(!v.canPlayType('video/mp4'))return;
       e.preventDefault();
       play(a,v,link.hasAttribute('data-second')?Number(link.dataset.second):undefined);
     });
   }
   one('.back',a).addEventListener('click',()=>close(a,true));
   v.addEventListener('error',()=>{one('.error',a).hidden=false});
   v.addEventListener('playing',()=>{cinema.classList.add('playing');one('.error',a).hidden=true});
   v.addEventListener('pause',()=>{
     cinema.classList.remove('playing');
     const b=one('.action',a);
     b.textContent=v.ended?'Play again':v.currentTime>0?'Resume film':'Play film';
   });
   v.addEventListener('ended',()=>{one('.action',a).textContent='Play again'});
   screen.addEventListener('keydown',e=>{
     if(e.key==='Escape'&&!document.fullscreenElement){close(a,true);e.preventDefault()}
   });
 }
// photographic comparisons
function installReturn(){
 // defer full resolution plates until the reader reaches each view
 function loadImages(node){
    for(const img of all('[data-photo]',node)){
       const key=img.tagName.toLowerCase()==='image'?'href':'src';
       img.setAttribute(key,img.getAttribute('data-photo'));
       img.removeAttribute('data-photo');
    }
 }
 const observe='IntersectionObserver' in window?new IntersectionObserver(records=>{
    for(const e of records){
       if(!e.isIntersecting)continue;
       loadImages(e.target);
       observe.unobserve(e.target);
    }
 },{rootMargin:'220px 0px'}):null;
 for(const b of all('.defer-print')){
    if(observe)observe.observe(b);
    else loadImages(b);
 }
 for(const box of all('[data-book]')){
    const tabs=all('[data-view]',box),sheets=all('[data-sheet]',box);
    const zoom=one('[data-zoom]',box),mark=one('[data-ring]',box);
    const selected=tabs.findIndex(t=>t.getAttribute('aria-pressed')==='true');
    let picked=selected<0?0:selected;
    let closeup=zoom.getAttribute('aria-pressed')==='true';
    const announce=document.createElement('span');
    announce.className='screenreader';announce.setAttribute('role','status');box.append(announce);
    function refresh(){
       tabs.forEach((t,i)=>select(t,i===picked));
       sheets.forEach((s,i)=>{
          s.hidden=i!==picked;
          const svg=one('svg',s);
          svg.setAttribute('viewBox',closeup?svg.dataset.near:svg.dataset.wide);
       });
       select(zoom,closeup);
       zoom.textContent=closeup?'Whole photograph':mark?'Find the bend':'Find the cottage';
       box.classList.toggle('near',closeup);
       announce.textContent=(closeup?'Detail. ':'Full photograph. ')+one('.print-caption',sheets[picked]).textContent;
    }
    tabs.forEach((t,i)=>t.addEventListener('click',()=>{picked=i;refresh()}));
    zoom.addEventListener('click',()=>{closeup=!closeup;refresh()});
    if(mark)mark.addEventListener('click',()=>{
       const hide=box.classList.toggle('unmarked');
       select(mark,!hide);mark.textContent=hide?'Show the bend':'Hide the bend mark';
    });
    refresh();
 }
 for(const p of all('.reveal')){
    const slider=one('input[type=range]',p),buttons=all('[data-fade]',p);
    function draw(){
       const film=Number(slider.value);
       one('.film-still',p).setAttribute('opacity',String(film/100));
       buttons.forEach(b=>select(b,Number(b.dataset.fade)===film));
       const who=film===0?'Photograph · c. 1885':film===100?'Film · 0:46':(100-film)+'% photograph, '+film+'% film';
       one('.mix-label',p).textContent=who+'.';
       slider.setAttribute('aria-valuetext',who);
    }
    slider.addEventListener('input',draw);slider.addEventListener('change',draw);
    for(const b of buttons)b.addEventListener('click',()=>{slider.value=b.dataset.fade;draw()});
    draw();
 }
 const park=one('.bearings');
 if(park){
    const image=one('.park-photo .deferred-art',park);
    const map=one('.map',park);
    const captions={
       play:[image.alt,map.getAttribute('aria-label')],
       steps:['A tree and low brick wall frame steps above Anderson Park.','From close to the same spot on the map, the white arrow of the film runs a little to the left of the gold arrow of the photograph. Both point north-east.'],
       gables:['The yellow gables of the cottage appear through the trees above a glasshouse.','An arrow points south-west from the playing field across the rose garden towards the cottage, circled in gold.']
    };
    function point(b){
       const k=b.dataset.direction;
       for(const t of all('[data-direction]',park))select(t,t===b);
       for(const g of all('[data-ray]',park))g.classList.toggle('off',g.dataset.ray!==k);
       for(const q of all('[data-key]',park))q.hidden=q.dataset.key!==k;
       image.alt=captions[k][0];map.setAttribute('aria-label',captions[k][1]);
       image.removeAttribute('data-photo');
       image.src=b.dataset.image;
       if(image.hasAttribute('loading'))image.loading='eager';
       if(!park.closest('article').hidden)loadImages(park);
    }
    for(const b of all('[data-direction]',park))b.addEventListener('click',()=>point(b));
    function byLink(){
       const b=document.getElementById(location.hash.slice(1));
       if(b?.dataset.direction)point(b);
    }
    window.addEventListener('hashchange',byLink);
    byLink();
 }
 for(const a of all('.episode')){
   const jump=one('.from-here',a);
   if(jump)jump.addEventListener('click',()=>close(a));
 }
}
installReturn();
// the film has its own garden track. load one optional music part on demand.
// use the film as the clock. a score selection never needs to reload the picture.
function installSound(){
 const contextType=window.AudioContext||window.webkitAudioContext;
 const films=all('article.episode video');
 const controls=all('.score-pick');
 let ctx=null, track='', buffer=null, ticket=0, controller=null;
 let source=null, bus=null, at=0, started=0, speed=1, selected=null, preferred=false;
 const filename=v=>v.dataset.music;
 const notice=(v,text)=>{
    const el=one('.sound-state',v.closest('article'));
    el.textContent=text;
    el.hidden=!text;
 };
 function setButtons(){
    for(const box of controls){
       const v=one('video',box.closest('article'));
       select(one('[data-music-off]',box),!preferred);
       select(one('[data-music-on]',box),preferred);
       box.setAttribute('aria-busy',String(!!(preferred&&v===selected&&!buffer)));
       notice(v,preferred&&v===selected&&!buffer?'Loading music…':'');
    }
 }
 function fade(amount){
    if(!bus)return;
    const t=ctx.currentTime;
    bus.gain.cancelScheduledValues(t);
    bus.gain.setTargetAtTime(amount,t,0.015);
 }
 function hush(immediately=false){
    if(!source)return;
    const previous=source;
    if(!immediately)fade(0);
    previous.stop(ctx.currentTime+(immediately?0:0.075));
    source=null;
    bus=null;
 }
 function forget(){
    ++ticket;
    if(controller)controller.abort();
    controller=null;
    hush();
    buffer=null;
    track='';
    selected=null;
    preferred=false;
    setButtons();
 }
 function failed(v){
    forget();
    notice(v,'The music couldn’t start. The film still has its garden sounds. Tap With music to try again.');
 }
 function align(v,force=false){
    if(!preferred||v!==selected||!ctx||!buffer||track!==filename(v))return;
    if(v.paused||v.seeking||v.ended||v.readyState<2||document.hidden||v.currentTime>=buffer.duration||v.playbackRate<=0||v.muted||v.volume===0){
       hush(v.muted||v.volume===0);return;
    }
    if(ctx.state!=='running'){hush();return}
    const off=v.currentTime-(at+(ctx.currentTime-started)*speed);
    if(source&&!force&&Math.abs(off)<.15&&speed===v.playbackRate){fade(v.volume);return}
    hush();
    at=v.currentTime;
    speed=v.playbackRate;
    started=ctx.currentTime;
    source=ctx.createBufferSource();
    bus=ctx.createGain();
    bus.gain.value=0;
    source.buffer=buffer;
    source.playbackRate.value=speed;
    source.connect(bus);
    bus.connect(ctx.destination);
    source.start(started,at);
    fade(v.volume);
 }
 function wake(v){
    if(ctx.state==='running')return;
    const n=ticket;
    ctx.resume().then(()=>align(v)).catch(()=>{
       if(n===ticket&&preferred&&v===selected)failed(v);
    });
 }
 async function choose(v){
    try{
       // construct and resume from the gesture so that safari can start sound
       if(!ctx)ctx=new contextType();
       if(selected!==v)hush();
       preferred=true;
       selected=v;
       const path=filename(v);
       if(track===path){wake(v);setButtons();align(v);return}
       const n=++ticket;
       if(controller)controller.abort();
       controller=new AbortController();
       buffer=null;
       track=path;
       wake(v);
       setButtons();
       const response=await fetch(path,{signal:controller.signal,credentials:'omit'});
       if(!response.ok)throw Error('music unavailable');
       const raw=await response.arrayBuffer();
       if(ticket!==n)return;
       const decoded=await ctx.decodeAudioData(raw);
       if(ticket!==n)return;
       buffer=decoded;
       controller=null;
       setButtons();
       align(selected);
    }catch(e){
       if(e.name!=='AbortError'&&preferred&&selected===v)failed(v);
    }
 }
 for(const box of controls){
    const v=one('video',box.closest('article'));
    if(!contextType||!window.fetch||!window.AbortController||location.protocol==='file:'){
       box.hidden=true;
       continue;
    }
    const on=one('[data-music-on]',box),off=one('[data-music-off]',box);
    on.addEventListener('click',()=>choose(v));
    off.addEventListener('click',forget);
    for(const a of all('.start,.jump,.jump-inline',v.closest('article'))){
       a.addEventListener('click',e=>{if(preferred&&e.defaultPrevented)choose(v)});
    }
    let waiting=false;
    v.addEventListener('play',()=>{if(preferred)choose(v)});
    v.addEventListener('playing',()=>{
       waiting=false;
       if(preferred){wake(v);align(v)}
    });
    for(const type of ['waiting','pause','ended','seeking','emptied','error']){
       v.addEventListener(type,()=>{
          if(type==='waiting'||type==='seeking')waiting=true;
          if(v===selected)hush(type!=='pause');
       });
    }
    v.addEventListener('seeked',()=>{waiting=false;align(v,true)});
    v.addEventListener('volumechange',()=>{if(!waiting)align(v)});
    v.addEventListener('ratechange',()=>{if(!waiting)align(v,true)});
    v.addEventListener('timeupdate',()=>{if(!waiting)align(v)});
 }
 document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
       for(const v of films)if(!v.paused)v.pause();
       hush(true);
    }
 });
 window.addEventListener('pagehide',()=>hush(true));
}
installSound();

// the camera was sampled every quarter second from the approved approach.
// once we reach the old photograph we keep the last physical position.
function installLocator(){
 const map=one('#pine-today');
 const film=one('#loc-view'),today=one('#loc-now'),eye=one('#map-eye');
 const time=one('#loc-time'),clock=one('#loc-clock'),go=one('#loc-play');
 const stops=all('[data-when]',map),note=one('#loc-caption');
 const route=[[116.5,588.75,29.9],[116.59,588.62,30.61],[116.81,588.3,31.37],[117.12,587.84,32.18],[117.46,587.33,33.07],[117.79,586.82,34.02],[118.14,586.28,35.04],[118.52,585.69,36.12],[118.93,585.05,37.27],[119.37,584.35,38.47],[119.83,583.62,39.73],[120.34,582.85,41.04],[120.87,582.05,42.37],[121.44,581.23,43.72],[122.04,580.4,45.06],[122.68,579.56,46.37],[123.34,578.71,47.64],[124.03,577.87,48.86],[124.74,577.03,50.02],[125.47,576.2,51.11],[126.22,575.38,52.1],[126.98,574.59,52.99],[127.76,573.83,53.76],[128.53,573.09,54.4],[129.31,572.38,54.9],[130.1,571.69,55.26],[130.91,571.01,55.47],[131.72,570.35,55.55],[132.55,569.69,55.48],[133.4,569.03,55.27],[134.25,568.38,54.92],[135.11,567.73,54.44],[135.98,567.08,53.83],[136.85,566.42,53.1],[137.72,565.75,52.25],[138.6,565.08,51.29],[139.47,564.39,50.24],[140.34,563.7,49.1],[141.21,562.99,47.89],[142.07,562.26,46.63],[142.92,561.51,45.33],[143.76,560.74,44.0],[144.6,559.95,42.68],[145.41,559.14,41.37],[146.22,558.31,40.09],[147.0,557.45,38.86],[147.77,556.57,37.67],[148.51,555.66,36.55],[149.24,554.72,35.49],[149.94,553.77,34.49],[150.63,552.8,33.56],[151.3,551.81,32.7],[151.96,550.8,31.9],[152.61,549.77,31.16],[153.25,548.74,30.49],[153.88,547.68,29.88],[154.5,546.61,29.32],[155.12,545.53,28.8],[155.74,544.43,28.29],[156.35,543.31,27.81],[156.96,542.19,27.36],[157.57,541.05,26.94],[158.17,539.9,26.57],[158.77,538.74,26.26],[159.37,537.57,26.02],[159.98,536.4,25.84],[160.59,535.22,25.74],[161.2,534.03,25.72],[161.82,532.85,25.78],[162.44,531.66,25.91],[163.08,530.47,26.13],[163.72,529.29,26.42],[164.38,528.1,26.76],[165.05,526.93,27.14],[165.73,525.75,27.51],[166.43,524.58,27.84],[167.13,523.42,28.11],[167.85,522.26,28.31],[168.58,521.11,28.42],[169.31,519.97,28.42],[170.05,518.83,28.3],[170.8,517.7,28.04],[171.55,516.57,27.66],[172.3,515.45,27.15],[173.07,514.34,26.53],[173.83,513.23,25.81],[174.59,512.12,25.03],[175.34,511.02,24.21],[176.07,509.91,23.38],[176.79,508.79,22.58],[177.48,507.66,21.81],[178.15,506.51,21.12],[178.79,505.35,20.51],[179.4,504.17,19.99],[179.98,502.98,19.56],[180.54,501.77,19.23],[181.08,500.56,19.0],[181.6,499.34,18.85],[182.1,498.11,18.78],[182.6,496.88,18.78],[183.08,495.64,18.87],[183.56,494.4,19.03],[184.03,493.16,19.28],[184.5,491.91,19.61],[184.96,490.67,20.01],[185.42,489.42,20.48],[185.88,488.17,21.01],[186.35,486.93,21.59],[186.81,485.68,22.21],[187.28,484.44,22.87],[187.75,483.19,23.57],[188.23,481.95,24.3],[188.71,480.71,25.07],[189.2,479.48,25.87],[189.7,478.24,26.7],[190.2,477.01,27.56],[190.72,475.79,28.45],[191.23,474.56,29.37],[191.76,473.34,30.32],[192.3,472.12,31.28],[192.85,470.91,32.25],[193.42,469.68,33.24],[194.01,468.43,34.23],[194.64,467.16,35.22],[195.3,465.88,36.18],[195.99,464.61,37.1],[196.71,463.35,37.96],[197.45,462.11,38.73],[198.21,460.9,39.4],[198.99,459.73,39.97],[199.77,458.6,40.43],[200.55,457.51,40.8],[201.32,456.48,41.08],[202.07,455.5,41.28],[202.79,454.59,41.41],[203.47,453.74,41.5],[204.11,452.95,41.54],[204.71,452.22,41.55],[205.28,451.52,41.52],[205.83,450.84,41.46],[206.36,450.2,41.38],[206.87,449.58,41.27],[207.36,448.98,41.15],[207.84,448.4,41.01],[208.31,447.83,40.87],[208.76,447.29,40.72],[209.21,446.75,40.56],[209.64,446.22,40.4],[210.07,445.7,40.24],[210.5,445.19,40.09],[210.93,444.68,39.94],[211.36,444.17,39.81],[211.78,443.66,39.69],[212.22,443.15,39.59],[212.66,442.63,39.52],[213.11,442.1,39.49],[213.56,441.56,39.49],[214.03,441.01,39.54],[214.52,440.45,39.62],[215.02,439.86,39.73],[215.54,439.25,39.87],[216.07,438.63,40.04],[216.62,437.99,40.24],[217.17,437.35,40.48],[217.72,436.7,40.75],[218.28,436.06,41.04],[218.82,435.42,41.37],[219.36,434.79,41.71],[219.88,434.17,42.06],[220.38,433.58,42.43],[220.86,433.01,42.8],[221.32,432.46,43.16],[221.75,431.95,43.52],[222.14,431.48,43.86],[222.51,431.04,44.17],[222.86,430.62,44.46],[223.22,430.19,44.71],[223.58,429.75,44.93],[223.94,429.33,45.12],[224.26,428.93,45.26],[224.56,428.57,45.37],[224.81,428.27,45.44],[225.01,428.03,45.48],[225.13,427.88,45.5],[225.18,427.82,45.5]];
 const end=note.textContent;
 let frame=0,requested=null,modern=false;
 const label=t=>'0:'+String(Math.floor(t)).padStart(2,'0');
 function draw(t){
    const loc=modern?[210,440,54]:route[Math.min(route.length-1,Math.round(t*4))];
    eye.setAttribute('transform','translate('+loc[0]+' '+loc[1]+') rotate('+loc[2]+')');
    const next=t>=59.96?'1:00':label(t);
    const value=modern?'Today':next;
    if(clock.textContent!==value)clock.textContent=value;
    time.value=t;
    time.setAttribute('aria-valuetext',modern?'The steps today':next+' of one minute');
    for(const btn of stops){
       const x=btn.dataset.when;
       const current=modern?x==='today':x==='0'?t<.4:x==='46'?t>=46&&t<49:x==='53'&&t>=52.25;
       select(btn,current);
    }
    const caption=modern?'The steps on 16 September 2026, photographed by Joseph Bulbulia. The arrow has moved to the nearby position of the modern photograph.':
       t<4?'Our first steps begin among the trees west of the fountain, near the high ground recorded in 1931.':
       t<38?'Follow the gold dot along the ridge. The trees in the film are the young pines we have tried to place in the 1880s.':
       t<46?'Watch the line of the grass above the path. It falls a little before the next rise.':
       t<49?end:
       t<52.25?'The ground stays still as the photograph comes through. Look for the tips of the young pines.':
       'Thorndon, from Botanical Gardens, about 1885. The film draws back to show the edges of the negative. New Zealand Maritime Museum, 2012.0.14094.';
    if(note.textContent!==caption)note.textContent=caption;
 }
 function picture(on){
    modern=on;
    film.hidden=on;
    today.hidden=!on;
    go.textContent=on?'Play walk':film.paused?'Play walk':'Pause walk';
 }
 function seek(t){
    film.pause();picture(false);
    requested=t;
    draw(t);
    if(film.readyState>0)apply();
    else if(film.networkState!==2){film.preload='metadata';film.load()}
 }
 function apply(){
    if(requested===null||modern)return;
    const t=requested;
    requested=null;
    film.currentTime=Math.min(t,film.duration-.042);
 }
 function sync(){
    if(!modern&&requested===null&&!film.seeking)draw(film.ended?60:film.currentTime);
 }
 function tick(){
    if(film.paused||modern||map.hidden)return;
    const i=Math.floor(film.currentTime*4);
    if(i!==frame){frame=i;sync()}
    requestAnimationFrame(tick);
 }
 function toggle(){
    if(!film.paused){film.pause();return}
    if(modern||film.ended||Number(time.value)>=59.75||(!film.currentSrc&&requested===null))seek(0);
    else picture(false);
    film.muted=true;
    const attempt=film.play();
    if(attempt)attempt.catch(e=>{if(e.name!=='AbortError')note.textContent='Use Watch with sound below to open the film separately.'});
 }
 go.addEventListener('click',toggle);
 time.addEventListener('input',()=>seek(Number(time.value)));
 for(const b of stops)b.addEventListener('click',()=>{
    if(b.dataset.when==='today'){
       film.pause();requested=null;picture(true);draw(46);
    }else seek(Number(b.dataset.when));
 });
 film.addEventListener('play',()=>{go.textContent='Pause walk';tick()});
 film.addEventListener('pause',()=>{go.textContent='Play walk';sync()});
 film.addEventListener('loadedmetadata',apply);
 film.addEventListener('seeked',sync);
 film.addEventListener('ended',sync);
 film.addEventListener('error',()=>{note.textContent='The picture could not load here. Follow Watch with sound to open the film.'});
 window.addEventListener('hashchange',()=>{if(map.hidden)film.pause()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)film.pause()});
 draw(46);
}
installLocator();


// every comparison works as a sequence of stills when scripts are off
for(const b of all('[data-clue]')){
 const picks=all('[data-pick]',b),sheets=all('[data-choice]',b);
 const zoom=one('[data-grow]',b),locate=one('[data-locate]',b);
 const mix=one('#bend-photo',b),which=one('[data-which]',b);
 let focus=true,chosen=0,model=1;
 const update=()=>{
    picks.forEach((p,i)=>select(p,i===chosen));
    sheets.forEach((p,i)=>{
       p.hidden=i!==chosen;
       const svg=one('svg',p);
       svg.setAttribute('viewBox',focus?svg.dataset.near:svg.dataset.whole);
    });
    select(zoom,focus);
    zoom.textContent=focus?'Full view':'Look closer';
    if(mix){
       const amount=Number(mix.value);
       which.textContent=picks[model].textContent;
       one('.echo',sheets[model]).setAttribute('opacity',amount/100);
       mix.setAttribute('aria-valuetext',amount===100?'Photograph':amount===0?which.textContent:
           which.textContent+' with '+amount+'% photograph');
    }
    const status=one('[role=status]',b),caption=one('.print-caption',sheets[chosen]).textContent;
    if(status.textContent!==caption)status.textContent=caption;
 };
 for(const [i,p] of picks.entries())p.addEventListener('click',()=>{
    chosen=i;
    if(mix){
       if(i)model=i;
       mix.value=i?0:100;
    }
    update();
 });
 if(mix)mix.addEventListener('input',()=>{chosen=mix.value==='100'?0:model;update()});
 zoom.addEventListener('click',()=>{focus=!focus;update()});
 if(locate)locate.addEventListener('click',()=>{
    const off=b.classList.toggle('unmarked');
    select(locate,!off);locate.textContent=off?'Show mark':'Hide mark';
 });
 update();
 // preload matching frames together only when the reader approaches this comparison
 const reveal=()=>{
    for(const im of all('image[data-photo]',b)){
       im.setAttribute('href',im.dataset.photo);
       im.removeAttribute('data-photo');
    }
 };
 if('IntersectionObserver' in window){
    const view=new IntersectionObserver(list=>{
       if(list.some(e=>e.isIntersecting)){reveal();view.disconnect()}
    },{rootMargin:'180px 0px'});
    view.observe(b);
 }else reveal();
}


 const marks={IN:{},OUT:{}};
 const guides={IN:{A:[.664413587,.484990605],B:[.470095008,.382265784],C:[.812551522,.312071754]},OUT:{A:[.463294579,.367791599],B:[.272813931,.271192381]}};
 const refs={IN:'CCL-Arch892-087-001',OUT:'CCL-Arch892-087-005'};
 let pick='A',shown=false,other=false;
 const ns='http://www.w3.org/2000/svg';
 function element(name,attr){
   const node=document.createElementNS(ns,name);
   for(const k of Object.keys(attr))node.setAttribute(k,attr[k]);
   return node;
 }
 function ring(plate,key,position,ours){
   const svg=one('svg',plate),b=svg.viewBox.baseVal;
   const x=b.width*position[0],y=b.height*position[1];
   const light=ours?'#ffda62':'#ffffff';
   const g=element('g',{transform:'translate('+x+' '+y+')'});
   const r=ours?22:36;
   for(const [width,colour] of [[12,'#152336'],[6,light]])g.append(element('circle',{r:r,fill:'none',stroke:colour,'stroke-width':width}));
   const dir=ours?1:-1;
   const offset=(x+dir*74<32||x+dir*74>b.width-32)?-dir:dir;
   const tag=element('g',{transform:'translate('+(offset*70)+' '+(y<64?60:-44)+')'});
   tag.append(element('circle',{r:32,fill:light,stroke:'#152336','stroke-width':4}));
   const t=element('text',{'text-anchor':'middle',y:15});
   t.textContent=key;tag.append(t);g.append(tag);svg.append(g);
 }
 function paint(){
   for(const button of all('[data-pick]'))select(button,pick===button.dataset.pick);
   select(one('#showMarks'),shown);
   one('#showMarks').textContent=shown?'Hide our marks':'Show our marks';
   one('#key').hidden=!shown;
   one('#otherMark').hidden=!shown;
   select(one('#otherMark'),other);
   one('#otherMark').textContent=other?'Return to B':'Try C instead of B';
   const result=[];
   for(const p of all('[data-plate]')){
     const k=p.dataset.plate;
     one('svg',p).replaceChildren();
     if(shown){
       const rival=other&&k==='IN'?'C':'B';
       ring(p,'A',guides[k].A,true);ring(p,rival,guides[k][rival],true);
     }
     for(const [name,pos]of Object.entries(marks[k])){
       ring(p,name,pos,false);
       result.push((k==='IN'?'In ':'Out ')+name+' · '+Math.round(pos[0]*100)+'%, '+Math.round(pos[1]*100)+'%');
     }
     p.setAttribute('aria-label',(k==='IN'?'Towards the cottage':'Towards the road')+'. Mark '+pick+'. Tap, press Enter or use arrow keys. Hold Shift for larger steps.');
   }
   one('#marksRead').textContent=result.length?result.join('　/　'):'Your rings will be white.';
   one('#noteState').textContent='';
   one('#copyFallback').hidden=true;
 }
 for(const p of all('[data-plate]')){
   const k=p.dataset.plate;
   p.tabIndex=0;
   p.setAttribute('role','button');
   const clamp=x=>Math.min(1,Math.max(0,x));
   p.addEventListener('click',e=>{
     const b=p.getBoundingClientRect();
     marks[k][pick]=e.detail===0?marks[k][pick]||[.5,.5]:[clamp((e.clientX-b.left)/b.width),clamp((e.clientY-b.top)/b.height)];
     paint();
   });
   p.addEventListener('keydown',e=>{
     const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],Enter:[0,0],' ':[0,0]};
     if(!Object.hasOwn(move,e.key))return;
     e.preventDefault();
     const point=marks[k][pick]||[.5,.5];
     marks[k][pick]=point.map((x,i)=>clamp(x+move[e.key][i]*(e.shiftKey?.04:.005)));
     paint();
   });
 }
 for(const b of all('[data-pick]'))b.onclick=()=>{pick=b.dataset.pick;paint()};
 one('#resetMarks').onclick=()=>{marks.IN={};marks.OUT={};paint()};
 one('#showMarks').onclick=()=>{shown=!shown;paint()};
 one('#otherMark').onclick=()=>{other=!other;paint()};
 function note(){
   const lines=['Glenbervie · Two trees','Samuel Anstey collection, Christchurch City Libraries · May 1902','My suggested marks, in percentages from the left and top of each complete picture.','A = spreading, B = narrow. These are proposed correspondences.'];
   for(const [k,ref]of Object.entries(refs)){
     lines.push('',ref+(k==='IN'?' · Towards the cottage':' · Towards the road'));
     for(const name of ['A','B']){
        const m=marks[k][name];
        lines.push(name+'   '+(m?m.map(z=>(z*100).toFixed(2)+'%').join(', '):'unmarked'));
     }
   }
   lines.push('','My observation',one('#observation').value.trim()||'—','','For private review. Please ask before publishing.');
   return lines.join('\n');
 }
 const status=one('#noteState');
 one('#observation').oninput=()=>{status.textContent='';one('#copyFallback').hidden=true};
 one('#takeNote').onclick=()=>{
   const u=URL.createObjectURL(new Blob([note()],{type:'text/plain;charset=utf-8'}));
   const a=document.createElement('a');
   a.href=u;a.download='glenbervie-two-trees.txt';document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(u),30000);
   status.textContent='Check your downloads or use Copy as text.';
 };
 one('#copyNote').onclick=async()=>{
   const text=note();
   try{await navigator.clipboard.writeText(text);status.textContent='Your note is on the clipboard.'}
   catch{
     const t=one('#copyFallback');t.value=text;t.hidden=false;t.focus();t.select();
     status.textContent='Select the text below and copy it.';
   }
 };
 paint();
 document.body.classList.add('ready');
 show(location.hash.slice(1),false);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});
else mount();
})();
