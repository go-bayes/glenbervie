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
   if(page!==current)close(current);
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
   for(const link of all('.start,.jump',a)){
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
