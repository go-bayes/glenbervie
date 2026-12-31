'use strict';
const $=id=>document.getElementById(id);
const all=selector=>Array.from(document.querySelectorAll(selector));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const rad=a=>a*Math.PI/180;
const wrap=a=>((a%360)+540)%360-180;
const ink='#213349',blue='#2e459a',ochre='#a65023',gold='#ffda66',green='#455e52';
const px=(v)=>Number.isFinite(v)?Math.round(v*10)/10+' m':'—';
const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const tidy=s=>s.replaceAll(' × ',' by ').replace(/\bQ\b/g,'the photograph stop').replace(/\bX\b/g,'the harbour lookout').replace(/\bH\b(?!\.)/g,'the high ground');
function btn(box,text,fn,id){
  const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;
  if(id!==undefined)b.dataset.id=id;
  box.append(b);return b;
}
function choose(box,f){
  all(box+' button').forEach(b=>b.setAttribute('aria-pressed',String(f(b))));
}
function frame(el){
  const w=el.clientWidth,h=el.clientHeight,d=Math.min(2,window.devicePixelRatio||1);
  if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){
    el.width=Math.round(w*d);el.height=Math.round(h*d);
  }
  const c=el.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
  c.lineCap=c.lineJoin='round';c.font='13px system-ui';return [c,w,h];
}
function line(c,points,col,width=1,dashes=[]){
  let started=false;c.strokeStyle=col;c.lineWidth=width;c.setLineDash(dashes);c.beginPath();
  for(const p of points){
    if(!p)started=false;
    else {if(started)c.lineTo(p[0],p[1]);else c.moveTo(p[0],p[1]);started=true;}
  }
  c.stroke();c.setLineDash([]);
}
function dot(c,p,r,col,border='',lw=1.4){
  c.beginPath();c.arc(p[0],p[1],r,0,2*Math.PI);c.fillStyle=col;c.fill();
  if(border){c.strokeStyle=border;c.lineWidth=lw;c.stroke();}
}
function words(c,msg,x,y,style=ink,align='center',size=13,white=false){
  c.font='550 '+size+'px system-ui';c.textAlign=align;c.textBaseline='middle';
  if(white){c.lineWidth=3;c.strokeStyle='#fff';c.strokeText(msg,x,y);}
  c.fillStyle=style;c.fillText(msg,x,y);
}
async function readData(key){
  if(window.studyData?.[key])return window.studyData[key];
  const r=await fetch(key+'.json');
  if(!r.ok)throw Error(key);
  return r.json();
}
function mount([relief,profile,routes,plan,parts]){
 const g=relief.grid,epochs=profile.epochs,table=profile.sections,sites=profile.map.sites.slice();
 sites.push({id:'field',e:240,n:676.5,note:'The middle of the pitch on the 2025 aerial photograph.'},
   {id:'W',e:91.5,n:507.28,bearing:63.49,note:'One of the six positions we tested for the Wesley Road photograph. It fits the skyline and the bend in the road. The other good fits are on the same hillside.'},
   {id:'end',e:218,n:733,note:'The walk in our earlier film stops here.'},
   {id:'pavilion',e:316,n:682,note:'The pavilion stands by the side of the playing field, close to the estimated camera position.'},
   {id:'herbs',e:121.54,n:648.87,note:'The path by the herb garden is on the part of the ridge you can still walk.'},
   {id:'hollow',e:202.13,n:578.4,note:'On the low contour in 1931, about 22 metres south-east of today’s fountain. The floor of the gully was even lower.'},
   {id:'rise',e:135.4,n:653.4,note:'A point on the December 1931 contour at 290 feet. We think the bare rise in the March photograph is close to this spot. The summit itself is harder to place.'});
 const names={field:'Anderson Park',pavilion:'Pavilion',rise:'290 ft contour',hollow:'Hollow in 1931',herbs:'Herb garden',H:'High ground',Q:'Pine Hill photograph',X:'Harbour lookout',low:'Dip on the walk',end:'End of the Pine Hill walk',R:'Cutting',turn:'Glenbervie Road bend',fountain:'Fountain',cottage:'Ranger’s Cottage',W:'Wesley Road view',M:'May 1902, looking out',D:'Davis, looking out',I:'May 1902, looking in'};
 const epochNames=['1875','1886','c. 1905','c. 1910','1931','1934–35','Today'];
 const kinds=['Reconstruction','Reconstruction','1902 reconstruction','Reconstruction','Survey points','Proposed level','Laser survey'];
 const placeNotes={I:'We favour a spot just west of the pavilion. The short gold stroke shows how the estimate varies along one possible path.',M:'A candidate position for the May view out, about 60 metres south of the cottage. The cottage lay off to the left.',D:'One possible position for Davis, near the bend that also fits the other outward view. The individual spots remain uncertain.',X:'Our best estimate for the viewpoint of the painting attributed to Harry Gore. It could be 10 to 15 metres out.',end:'The walk in our earlier film stops here, about 10 metres west of the harbour lookout.',Q:'The camera pauses here for the photograph in the Maritime Museum. The exact spot is uncertain.',R:'The centre of the modelled cutting. Before the road, the marker shows its future position.',low:'From this hollow the walker climbs again towards the harbour lookout. Beyond that, we think the ridge fell away towards the town.'};
 const trackDates={gully:2,'pine-hill':0,'glenbervie-road':1};
 const trackNames={gully:'Gully walk','pine-hill':'Pine Hill to Gore','glenbervie-road':'Glenbervie Road'};
 const trackColours={gully:'#17468c','pine-hill':'#952d45','glenbervie-road':'#724119'};
 const views={hill:[147,43,'Tinakori Hill side'],city:[-59,innerWidth>950?25:35,'From the city side'],cottage:[34,innerWidth>950?35:42,'From the cottage side'],plan:[0,90,'North up']};
 const aliases={before:0,road:1,park:3,today:6};
 let cutOnMap=null,lastPeriod=0,current=0,surface,year,mesh,az,tilt,site='fountain',pick=null,cut='gully',row=632,shot='G',detail=false,pin=false;
 let selected='none',seconds=0,mode='city',pending=0,vertices=[];
 const meshCache=new Map(),flags=['marks','curves','outline','transect','oldPaths'];
 for(const id of ['fountain','field','pavilion','cottage','herbs','I','M','D','W','Q','low','end','X','H','R','turn','rise','hollow']){
   $('site').add(new Option(names[id],id));
 }
 const picked=new Option('Selected ground point','picked');picked.disabled=true;$('site').add(picked);
 const point=()=>site==='picked'?pick:sites.find(s=>s.id===site);
 function layerAt(id){return relief.layers[id];}
 function zAt(i){
   return Number.isFinite(surface.z[i])?surface.z[i]*g.unit:null;
 }
 function height(e,n){
   const i=(e-g.e)/g.step,j=(n-g.n)/g.step;
   if(i<0||j<0||i>g.nx-1||j>g.ny-1)return null;
   const a=Math.min(Math.floor(i),g.nx-2),b=Math.min(Math.floor(j),g.ny-2),s=b*g.nx+a,x=i-a,y=j-b;
   const z=[s,s+1,s+g.nx,s+g.nx+1].map(zAt);
   if(z.some(t=>t===null))return null;
   return x>=y?z[0]*(1-x)+z[1]*(x-y)+z[3]*y:z[0]*(1-y)+z[2]*(y-x)+z[3]*x;
 }
 function geometry(){
   if(meshCache.has(year))return meshCache.get(year);
   const nodes=[],faces=[],contours=[],sides=[];
   for(let j=0;j<g.ny;j++)for(let i=0;i<g.nx;i++){
     const index=j*g.nx+i;
     nodes.push([g.e+i*g.step,g.n+j*g.step,zAt(index)]);
   }
   function face(a,b,c){
     const P=nodes[a],Q=nodes[b],R=nodes[c];
     const dzx=(Q[2]-P[2])*(R[1]-P[1])-(Q[1]-P[1])*(R[2]-P[2]);
     const dzy=(Q[0]-P[0])*(R[2]-P[2])-(Q[2]-P[2])*(R[0]-P[0]);
     const z0=g.step*g.step;
     const norm=Math.hypot(dzx,dzy,z0);
     const shade=(.43*dzx-.41*dzy+.8*z0)/norm;
     const h=(P[2]+Q[2]+R[2])/3;
     const t=clamp((h-23)/67,0,1),s=68*(shade-.69);
     const rgb=[148+70*t+s,175+45*t+s,195-13*t+s];
     const colour='rgb('+rgb.map(x=>clamp(Math.round(x),0,255)).join(',')+')';
     faces.push({a,b,c,colour,mid:[(P[0]+Q[0]+R[0])/3,(P[1]+Q[1]+R[1])/3]});
     const lo=Math.min(P[2],Q[2],R[2]),hi=Math.max(P[2],Q[2],R[2]);
     for(let z=Math.ceil(lo/10)*10;z<hi;z+=10){
       const pairs=[];
       for(const [p,q] of [[P,Q],[Q,R],[R,P]]){
         if((p[2]<=z)===(q[2]<=z))continue;
         const a=(z-p[2])/(q[2]-p[2]);
         pairs.push([p[0]+a*(q[0]-p[0]),p[1]+a*(q[1]-p[1]),z]);
       }
       if(pairs.length===2)contours.push(pairs);
     }
   }
   for(let j=0;j<g.ny-1;j++)for(let i=0;i<g.nx-1;i++){
     const a=j*g.nx+i,b=a+1,c=b+g.nx,d=a+g.nx;
     if([a,b,c,d].every(k=>nodes[k][2]!==null)){face(a,b,c);face(a,c,d);}
   }
   for(let j=0;j<g.ny;j++)for(let i=0;i<g.nx;i++){
     const p=j*g.nx+i;
     if((j===0||j===g.ny-1)&&i+1<g.nx)sides.push([p,p+1]);
     if((i===0||i===g.nx-1)&&j+1<g.ny)sides.push([p,p+g.nx]);
   }
   const data={nodes,faces,contours,sides};meshCache.set(year,data);return data;
 }
 function flat(e,n){
   const a=rad(az);return [(e-247)*Math.cos(a)-(n-638)*Math.sin(a),(e-247)*Math.sin(a)+(n-638)*Math.cos(a)];
 }
 function schedule(){
   if(!pending)pending=requestAnimationFrame(()=>{pending=0;draw();});
 }
 const stories=window.GardenAtlas.stories;
 const intro=['1875','1886','c. 1905','c. 1910','1931','1934–35','Today'];
 const cameraTitles={W:'From the slopes of Druid Hill',I:'Into the Gardens',D:'Davis looking out',M:'Looking towards town'};
 const cameraNotes={W:'We favour a spot uphill from the cottage, looking across to Wesley Road. Our trial camera is about 50 metres west of the cottage.',I:'The arrow looks from near today’s pavilion towards the cottage, about 230 metres away.',D:'The arrow looks towards town. Davis probably stood near a bend about 60 metres south of the cottage. He probably took the photograph after early December 1886.',M:'The arrow looks towards town from a bend about 60 metres south of the cottage. That’s close to the position we favour for Davis.'};
 const imageTarget={I:'inPhoto',M:'mayOut',D:'davis'};
 let zoom=1,hits=[],photoFailed=false;
 // field references are whole photographs, with credits outside the image.
 const pictures={
   today:['anderson-from-steps','The garden and field from the steps','Herb Garden steps · 2020','J. Bulbulia','/pictures/anderson-from-steps.webp'],
   field:['anderson-park','The playing field with the cottage across the grass','The field · April 2026','J. Bulbulia','/pictures/anderson-park.webp'],
   I:['gully-1902','The path into the Gardens below the cottage gables','Looking in · May 1902','Anstey · CCL-Arch892-087-001','#inPhoto'],
   M:['out','The gully looking towards the road and town','Looking out · May 1902','Anstey · CCL-Arch892-087-005','#mayOut'],
   D:['davis-700','The road beyond the open floor of the gully','Davis · probably late 1886 or later','Alexander Turnbull Library · 1/2-230699-G','#davis'],
   W:['wesley','View across Honeyman’s Gully towards the cathedral and Wesley Road','Wesley Road · date uncertain','Wellington City Libraries · 50010-417','../wesley/#camera'],
   postcard:['field-700','Postcard of the field and exposed rock','The first field · c. 1910','Alexander Turnbull Library · PAColl-4601-01','#firstpark'],
   march:['march-700','The stepped hillside in March 1932 with the cottage on the left','The cut · March 1932','Alexander Turnbull Library · EP-2485-1/2-G','#march'],
   works:['works-700','Freshly tipped earth below the cottage in the September photograph','The fill · September 1932','Alexander Turnbull Library · 1/2-088316-G','#september']
 };
 function card(){
   const target=isCamera()?site:['field','D','I','postcard','march','works',site==='field'?'field':'today'][current];
   const [file,desc,title,credit,href]=pictures[target];
   const ref=$('photograph');
   const holder=matchMedia('(min-width: 1050px) and (min-height:620px)').matches?$('cardSlot'):$('cardRail');
   if(ref.parentElement!==holder)holder.append(ref);
   if(ref.dataset.key!==target){
     ref.dataset.key=target;
     $('viewImage').alt=desc;$('viewImage').src=target==='W'?'../wesley/wesley.jpg':'/pictures/'+file+'.webp';
     $('imageTitle').textContent=title;
     $('imageBy').textContent=credit;
     $('imageOpen').href=href;
   }
   ref.hidden=selected!=='none'||(zoom>1&&holder===$('cardSlot'));
   choose('#cameraShelf',b=>b.dataset.lens===site&&isCamera());
 }
 const angles=document.querySelector('#land .angles'),stand=angles.parentElement;
 let wasFocus;
 function large(on){
   const box=$('mapScreen'),button=$('expand');
   box.classList.toggle('big',on);
   document.documentElement.classList.toggle('inMap',on);
   button.textContent=on?'Close':'Full view';
   button.setAttribute('aria-pressed',String(on));
   button.setAttribute('aria-label',on?'Close full view':'Enlarge map to fill this window');
   if(on){
     wasFocus=document.activeElement;
     box.append(angles);
     box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','The gully through time');
   }else{
     stand.prepend(angles);
     for(const key of ['role','aria-modal','aria-label'])box.removeAttribute(key);
   }
   for(const el of all('body > :not(main),main > :not(#land),#land > :not(#mapScreen)'))el.inert=on;
   if(on)button.focus({preventScroll:true});
   else (wasFocus||button).focus({preventScroll:true});
   schedule();
 }
 $('expand').onclick=()=>large(!$('mapScreen').classList.contains('big'));
 addEventListener('keydown',e=>{if(e.key==='Escape'&&$('mapScreen').classList.contains('big'))large(false);});
 $('imageOpen').addEventListener('click',()=>{if($('mapScreen').classList.contains('big'))large(false);});
 all('[data-lens]').forEach(b=>b.onclick=()=>{
   const same=site===b.dataset.lens&&isCamera();
   if(same){markSite('fountain');return;}
   scene(b.dataset.lens==='W'?1:2,b.dataset.lens==='W'?'plan':mode||'city',b.dataset.lens);
 });
 const modernZ=p=>{
   const x=(p.e-g.e)/g.step,y=(p.n-g.n)/g.step;
   if(x<0||y<0||x>g.nx-1||y>g.ny-1)return null;
   const a=Math.min(Math.floor(x),g.nx-2),b=Math.min(Math.floor(y),g.ny-2);
   const i=b*g.nx+a,u=x-a,v=y-b;
   const z=relief.layers['2020'].z;
   return g.unit*((1-Math.max(u,v))*z[i]+Math.max(u-v,0)*z[i+1]+Math.max(v-u,0)*z[i+g.nx]+Math.min(u,v)*z[i+g.nx+1]);
 };
 function observed(p){
   if(year==='1935'&&p.turf!=null)return p.turf;
   if(p.z!=null)return p.z;
   if(year==='1931'&&p.id==='hollow')return 39.86;
   if(year==='1931')return surface.points.find(([e,n])=>Math.abs(e-p.e)<.01&&Math.abs(n-p.n)<.01)?.[2]??null;
   return height(p.e,p.n);
 }
 const isCamera=()=>Object.hasOwn(cameraNotes,site)&&selected==='none';
 function displaySite(p,v){
   const title=site==='picked'?'Chosen spot':names[site];
   const now=modernZ(p);
   const diff=v==null||now==null?null:Math.round(v-now);
   const when=current===6?'Today':intro[current];
   const gap=v===null;
   const turf=current===5&&p.turf!=null;
   const source=turf?'1934 survey':current===6?'Survey':current===5?'Plan':current===4?'Survey':'Estimate';
   const level=turf?'April 1934 turf':current===5?'Proposed level':current===4?'1931 survey':current===6?'Laser survey':'Reconstruction';
   const close=diff!==null&&Math.abs(diff)<(current<4?2:1);
   const comparison=diff===null||current===6?'About '+Math.round(v)+' m above sea level':close?'Change in height uncertain':(current<4?'Roughly ':'About ')+Math.abs(diff)+' m '+(diff<0?'lower':'higher')+' than today';
   const note=gap?'Open ring at today’s height':current===6?comparison:source+' · '+comparison.replace(/^(Roughly |About )/,'');
   $('pinLabel').textContent=title;
   $('pinDelta').textContent=note;
   $('readout').classList.toggle('missing',gap);
   $('height').textContent=gap?'No level here on the '+(year==='1931'?'1931 survey':'1934 plan'):level+' · '+(year==='1931'?px(v):'about '+Math.round(v)+' m');
   const extra=gap?' The open ring uses today’s height to help locate the spot. The old sheet gives us no level here.':'';
   $('siteInfo').textContent=(placeNotes[site]||p.note||'')+extra;
   $('spot').textContent='E '+(p.e+g.e0).toFixed(0)+'   N '+(p.n+g.n0).toFixed(0)+(gap?' · no reading':(' · '+px(v)+' above sea level'+(year==='1931'||turf?' on the survey.':' on the six-metre grid.')));
   const camera=isCamera();
   const story=stories[current].slice();
   if(current===6&&!$('aerial').checked){
     story[1]=(photoFailed?'The aerial photograph didn’t load. ':'')+'Find the fountain and Anderson Park on the level ground. Slide back to see the hollow beneath the field.';
     story[2]='2019–20 survey · bare ground';
   }
   $('sceneDate').textContent=camera?(site==='D'?'Davis · probably late 1886 or later':site==='W'?'Wesley Road · date uncertain':'May 1902')+' / '+story[2]:story[2];
   $('story').textContent=camera?cameraTitles[site]:story[3];
   $('caption').textContent=camera?cameraNotes[site]+' The arrow gives an estimated direction only.'+(site==='W'||current!==2?' The ground shown here is for comparison.':''):story[4];
   $('sceneLink').href=camera?(site==='W'?pictures.W[4]:'#'+imageTarget[site]):'#'+story[5];
   $('sceneLink').textContent=camera?(site==='W'?'Try the six positions →':'See this photograph ↓'):story[6]+' ↓';
   $('cue').textContent=camera?'Estimated view. '+cameraNotes[site]:story[1];
   $('relief').setAttribute('aria-label',when+'. '+$('cue').textContent+' '+title+'. '+note+'.');
   $('swap').textContent=current===6?intro[lastPeriod]:'Today';
   $('nearer').disabled=zoom>=3;
   $('farther').disabled=zoom<=1;
   $('land').dataset.period=year;
   $('land').dataset.camera=camera?site:'';
   $('land').dataset.route=selected;card();
 }
 function markSite(id){
   site=id;cutOnMap=null;$('site').value=id;
   const p=point();
   displaySite(p,observed(p));schedule();
 }
 function zoomTo(x){zoom=clamp(x,1,3);card();$('nearer').disabled=zoom>=3;$('farther').disabled=zoom<=1;schedule();}
 $('nearer').onclick=()=>zoomTo(zoom+.5);
 $('farther').onclick=()=>zoomTo(zoom-.5);
 $('fit').onclick=()=>{zoomTo(1);resetView('city');};
 $('swap').onclick=()=>setYear(current===6?lastPeriod:6);
 function scene(index,view,id){
   routesOn('none');zoomTo(1);resetView(view);setYear(index);markSite(id);
   $('land').scrollIntoView({block:'start'});
   $('year').focus({preventScroll:true});
 }
 for(const a of all('a[data-camera],a[data-scene]'))a.onclick=e=>{
   if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
   e.preventDefault();
   const t=a.dataset.camera?['2','city',a.dataset.camera]:a.dataset.scene.split(',');
   scene(+t[0],t[1],t[2]);
   jump(a.href);
 };
 function draw(){
   if(!$('relief').clientWidth)return;
   $('viewLink').href=viewAddress();
   const [c,w,h]=frame($('relief')),a=rad(tilt);
   const ext=[[g.e,g.n],[g.e,g.north],[g.east,g.n],[g.east,g.north]];
   const corners=ext.map(u=>flat(...u));
   const width=2*Math.max(...corners.map(t=>Math.abs(t[0]))),length=2*Math.max(...corners.map(t=>Math.abs(t[1])));
   const s=Math.min((w-14)/width,(h-(w>=840?32:72))/(length*Math.sin(a)+68*Math.cos(a)))*zoom;
   const pivot=point()||{e:247,n:638};
   const [dx,dy]=flat(pivot.e,pivot.n);
   const k=zoom>1?Math.min(.98,1-1/(zoom*zoom)):0;
   const lift=(observed(pivot)??modernZ(pivot)??51)-55;
   const sx=dx*k,sy=k*(dy*Math.sin(a)+lift*Math.cos(a));
   const centre=h/2+2;
   const ypos=(dy*Math.sin(a)+lift*Math.cos(a)-sy)*s;
   const clearance=$('readout').offsetHeight+(w<560?19:28);
   const oy=clamp(centre-ypos,35,h-clearance)+ypos;
   function at(e,n,z){
     const [x,y]=flat(e,n);
     return [w/2+(w>=1050&&innerHeight>=620&&zoom===1&&selected==='none'?w*.045:0)+s*(x-sx),oy-s*(y*Math.sin(a)+(z-55)*Math.cos(a)-sy),y];
   }
   const ground=(e,n)=>{const z=height(e,n);return z===null?null:at(e,n,z);};
   const uv=mesh.nodes.map(([e,n,z])=>z===null?null:at(e,n,z));
   const markOff=year==='1931'||year==='1935';
   function fill(poly,col,edge,stroke=.7){
     c.beginPath();poly.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
     c.fillStyle=col;c.fill();
     if(edge){c.strokeStyle=edge;c.lineWidth=stroke;c.stroke();}
   }
   const base=ext.map(([e,n])=>at(e,n,18));
   c.save();c.shadowColor='#23384638';c.shadowBlur=Math.min(w/40,29);c.shadowOffsetY=9;
   fill([base[0],base[1],base[3],base[2]],markOff?'#e5ebeb':'#bfc9c7','#9faeac',.6);c.restore();
   if(markOff){
     for(let e=50;e<g.east;e+=50)line(c,[at(e,g.n,18),at(e,g.north,18)],'#b1bece');
     for(let n=500;n<g.north;n+=50)line(c,[at(g.e,n,18),at(g.east,n,18)],'#b1bece');
   }
   if(!window.GardenSurface?.paint(c,mesh,g,uv,w,h,at,s,az,tilt,year==='2020'&&$('aerial').checked,Boolean(gesture))){
   const side=(A,B)=>{
     if(!uv[A]||!uv[B])return;
     const t=at(mesh.nodes[A][0],mesh.nodes[A][1],18),u=at(mesh.nodes[B][0],mesh.nodes[B][1],18);
     fill([t,u,uv[B],uv[A]],'#98aabc','#98aabc');
   };
   for(const [A,B] of mesh.sides)side(A,B);
   const order=mesh.faces;
   for(const f of order)f.depth=uv[f.a][2]+uv[f.b][2]+uv[f.c][2];
   order.sort((A,B)=>B.depth-A.depth);
   for(const f of order){
     const col=f.colour;
     fill([uv[f.a],uv[f.b],uv[f.c]],col,col,.83);
   }
   }
   if(($('curves').checked||current<=3)&&mesh.faces.length){
     c.strokeStyle=$('curves').checked?'#143f3d80':'#1c48372b';c.lineWidth=$('curves').checked ? .95:.74;c.beginPath();
     for(const [p,q] of mesh.contours){
       const A=at(...p),B=at(...q);c.moveTo(A[0],A[1]);c.lineTo(B[0],B[1]);
     }
     c.stroke();
   }
   vertices=mesh.nodes.flatMap(([e,n,z],i)=>z===null?[]:[{e,n,z,p:uv[i]}]);
   if(year==='1931')window.GardenSurface.survey(c,surface.points,at,w);
   for(const [e,n,z] of surface.points){
     const p=at(e,n,z);dot(c,p,year==='1931'?(w<550?1.09:1.72):(w<550?1.65:2.42),z>=76?'#813b1e':z<51?'#235866':'#b46a37');
     vertices.push({e,n,z,p,turf:year==='1935'});
   }
   function trace(points,col,width=2,dashes=[]){
     line(c,points,'#ffffffd9',width+2,dashes);line(c,points,col,width,dashes);
   }
   if($('outline').checked)for (const o of relief.outlines){
     if(year==='2020'&&$('aerial').checked&&!photoFailed)continue;
     if(!o.epochs.includes(year))continue;
     trace([...o.points,o.points[0]].map(([e,n])=>ground(e,n)||(markOff?at(e,n,year==='1931'?51.7:51.9):null)),'#375244',1.7,[6,4]);
   }
   if(['1886','1905','1910'].includes(year)){
     trace(profile.map.road.map(([e,n])=>ground(e,n)),'#67442b',w>600?3.3:2.5);
   }
   if($('transect').checked){
     const path=cut==='across'?Array.from({length:g.nx},(_,i)=>[g.e+i*g.step,row]):table.find(v=>v.id===cut).points.map(p=>p.slice(1));
     trace(path.map(([e,n])=>ground(e,n)||at(e,n,modernZ({e,n})??51)),blue,2,[5,3]);
   }
   if($('oldPaths').checked){
     const geo=pts=>pts.map(([e,n])=>ground(e,n));
     trace(geo(plan.lines.heavy),'#485f48',1.6);
     for(const id of ['stream','A'])trace(geo(plan.lines[id]),'#224ba2',1.9);
     trace(geo(plan.lines.pine),'#994605',2.6,[.7,5]);
   }
   const onscreen=selected==='all'?routes.tracks:routes.tracks.filter(t=>t.id===selected);
   for(const track of onscreen){
     const road=track.id==='glenbervie-road',breaks=track.breaks||[];
     const samples=[];
     for(const [t,e,n]of track.points){
       if(breaks.some(([a,b])=>t===b))samples.push(null);
       samples.push(ground(e,n));
     }
     trace(samples,trackColours[track.id],selected==='all'?2.6:3.5,road?[8,3]:[]);
   }
   if(cutOnMap){
     const t=cutOnMap,a=rad(t.bearing);
     trace(t.levels.map(([d])=>ground(t.e+Math.cos(a)*d,t.n-Math.sin(a)*d)),blue,2.7);
   }
   if(year==='1875'&&!$('oldPaths').checked)trace(plan.lines.stream.map(([e,n])=>ground(e,n)),blue,2.2);
   const p=point(),pv=observed(p),main=at(p.e,p.n,pv??modernZ(p)??51);
   canvas.dataset.marker=JSON.stringify(main.slice(0,2));
   hits=[];
   let ray=null;
   if(isCamera()){
     const b=rad(p.bearing || 0);
     const origin=main,end=at(p.e+111*Math.sin(b),p.n+111*Math.cos(b),pv??modernZ(p)??51);
     if(site==='I' ){
       const wall =sites.find(v=>v.id==='cottage');
       const dest=ground(wall.e,wall.n);
       if(dest)trace([main,dest],ink,1.6,[4,5]);
       const span=[[297.39,682.88],[304.66,685.91],[310.14,689.66]].map(([e,n])=>ground(e,n));
       trace(span,'#bd8625',5);
     }
     ray=[origin,end];
     window.GardenAtlas.bearing(c,origin,end);
   }
   if($('marks').checked){
     const modern=current===6,compact=w<520;
     const title={
       ...names,field:modern||current===5?'Anderson Park':current>2?'First field':'Park site',
       cottage:compact?'Cottage':'Ranger’s cottage',fountain:modern?(compact?'Fountain':'Rose garden fountain'):'Fountain site',
       W:compact?'Camera':'Wesley Road view',I:compact?'Looking in':'Camera looking in',M:'Looking out',D:'Davis',low:'Dip in the walk',
       X:'Harbour lookout',end:'End of the walk',Q:site==='Q'?'Pine Hill photo':'Pine Hill',rise:'290 ft contour',hollow:'Hollow in 1931',picked:'Chosen spot',
       herbs:'Herb garden',turn:compact?'Road bend':'Glenbervie Road',R:current===0?'Future cutting':'Cutting'
     };
     const order=isCamera()?[site,'cottage','turn']:[site,'cottage','field','fountain'];
     if(current===0&&!isCamera())order.splice (1,0,'Q');
     if(current===4&&!isCamera())order.splice(2,0,'rise');
     if(current<=3&&!isCamera())order.push('Q');
     if(current>0&&current<=3)order.push('turn');
     if(current>0&&current<=2&&!isCamera()&&mode==='cottage')order.splice(2,0,'turn');
     if(modern&&!isCamera())order.push('herbs','pavilion');
     if(selected==='pine-hill'||$('oldPaths').checked)order.splice(1,0,'Q','X','low','end');
     if(selected==='glenbervie-road')order.splice(1,0,'turn','R');
     const list=[];
     for(const id of new Set(order)){
       const v=id==='picked'?pick:sites.find(z=>z.id===id);
       if(!v)continue;
       const z=observed(v),pos=at(v.e,v.n,z??modernZ(v)??51);
       if(list.some(t=>Math.hypot(pos[0]-t.p[0],pos[1]-t.p[1])<(id==='cottage'?12:21)))continue;
       if(list.length>=(compact?4:6))break;
       list.push({id,p:pos,label:title[id],open:z===null});
     }
     const box=$('photograph').getBoundingClientRect(),pane=canvas.getBoundingClientRect();
     const cardArea=box.width&&$('photograph').parentElement===$('cardSlot')?{x:box.left-pane.left,y:box.top-pane.top,w:box.width,h:box.height}:null;
     window.GardenAtlas.names(c,w,h,list,site,hits,cardArea,ray);
     canvas.dataset.pins=hits.filter((v,i)=>i%2===0).map(t=>t.id).join(' ');
   }
   else canvas.dataset.pins='';
   dot(c,main,w<450?7:8.3,pv===null?'#fff':gold,ink,2.1);
   if(pv!==null)dot (c,main,2.1,ink);
   if(onscreen.length===1){
     const t=onscreen[0],hit=where(t,seconds);
     if(hit){
       const [e,n,b]=hit,pos=ground(e,n);
       if(pos){
         if(b!==null){
           const ray=at(e+51*Math.sin(rad(b)),n+51*Math.cos(rad(b)),height(e,n));
           trace([pos,ray],ink,2);
           dot(c,ray,2.7,ink);
         }
         dot(c,pos,7.5,trackColours[t.id],'#fff',2.8);
       }
     }
   }
   const north=flat(247,639),arrow=Math.atan2(-north[1]*Math.sin(a),north[0]);
   const compass=d=>[w-29+d*Math.cos(arrow),h-32+d*Math.sin(arrow)];
   dot(c,compass(0),24,'#ffffffe6');
   line(c,[compass(-13),compass(4)],ink,2.2);dot(c,compass(3),2.5,ink);
   words(c,'N',...compass(13),ink,'center',12);
   $('scale').style.width=50*s+'px';
 }
 function resetView(name){
   mode=name;[az,tilt]=views[name];$('bearing').value=az;$('tilt').value=tilt;reframe();
 }
 function reframe(){
   choose('#land .angles',b=>b.dataset.view===mode);
   $('viewTag').textContent=views[mode]?.[2]||'Turned view';
   schedule();
 }
 all('[data-view]').forEach(b=>b.onclick=()=>resetView(b.dataset.view));
 for(const id of ['bearing','tilt'])$(id).oninput=()=>{
   mode='';az=+$('bearing').value;tilt=+$('tilt').value;reframe();
 };
 let gesture;
 const canvas=$('relief');
 canvas.onpointerdown=ev=>{
   if(!ev.isPrimary||ev.button!==0)return;
   canvas.setPointerCapture(ev.pointerId);gesture=[ev.clientX,ev.clientY,az,tilt,false];
 };
 canvas.onpointermove=ev=>{
   if(!gesture||!ev.isPrimary)return;
   const [x,y,a,b]=gesture;
   if(!gesture[4]&&Math.hypot(ev.clientX-x,ev.clientY-y)<5)return;
   gesture[4]=true;mode='';
   az=wrap(Math.round(a-(ev.clientX-x)*.56));if(ev.pointerType!=='touch')tilt=clamp(Math.round(b+(ev.clientY-y)*.28),15,90);
   $('bearing').value=az;$('tilt').value=tilt;reframe();
 };
 canvas.onpointercancel=canvas.onlostpointercapture=()=>{if(gesture){gesture=null;schedule();}};
 canvas.onpointerup=ev=>{
   if(!gesture||!ev.isPrimary)return;
   const moved=gesture[4];gesture=null;if(moved){schedule();return;}
   const r=canvas.getBoundingClientRect() ,x=ev.clientX-r.left,y=ev.clientY-r.top;
   const label=hits.find(t=>x>=t.x&&x<t.x+t.w&&y>=t.y&&y<t.y+t.h);
   if(label){markSite(label.id);return;}
   let found=null,best=year==='1931'?12:15;
   for(const v of vertices){
     const d=Math.hypot(v.p[0]-x,v.p[1]-y);
     if(d<best){found=v;best=d;}
   }
   if(!found)return;
   pick={e:found.e,n:found.n,z:found.z,turf:found.turf?found.z:null,note:year==='1931'?'One reading of the 1931 survey.':'Tap a different place or move the slider to compare these coordinates.'};
   markSite('picked');
 };
 $('site').onchange=()=>markSite($('site').value);
 function where(track,t){
   if(track.breaks?.some(([a,b])=>a<t&&t<b))return null;
   const steps=track.points,i=steps.findIndex(p=>p[0]>=t);
   const [end,e,n,,b]=steps[i<0?steps.length-1:i];
   if(i<=0)return [e,n,b];
   const [start,E,N,,B]=steps[i-1],p=(t-start)/(end-start);
   return [E+(e-E)*p,N+(n-N)*p,B===null||b===null?null:(B+p*wrap(b-B)+360)%360];
 }
 function scrub(t){
   if(cutOnMap&&Math.abs(cutOnMap.time-t)>.11){cutOnMap=null;if(site==='picked'&&pick){pick.note='The same plan position. Use the section buttons to place a line here again.';$('siteInfo').textContent=pick.note;}}
   seconds=t;const track=routes.tracks.find(q=>q.id===selected);
   if(!track)return;
   const q=where(track,t);
   $('progress').value=t;$('progress').setAttribute('aria-valuetext',stamp(t));$('beat').textContent=stamp(t);
   choose('#stops',b=>Math.abs(+b.dataset.id-t)<.11);
   const end=q?height(q[0],q[1])===null?'This part of the route is beyond the displayed ground.':
     'E '+Math.round(q[0])+'   N '+Math.round(q[1])+(q[2]===null?'':' · looking '+String(Math.round(q[2])%360).padStart(3,'0')+'°'):'Two shots overlap here. The viewpoints are about 71 metres apart.';
   $('routeNote').textContent=end+' '+tidy(track.note);
   $('film').href='../../#'+selected;
   $('film').hidden=false;
   schedule();
 }
 function routesOn(id){
   selected=id;const track=routes.tracks.find(q=>q.id===id);
   choose('#routes',b=>b.dataset.id===id);
   $('scrubber').hidden=!track;
   if(track){
     const start={'gully':'I','pine-hill':'Q','glenbervie-road':'turn'};
     setYear(trackDates[id],true);markSite(start[id]);
     const max=track.points.at(-1)[0];
     $('progress').max=max;$('stops').replaceChildren();
     for(const stop of track.stops)btn($('stops'),stamp(stop.t)+' '+tidy(stop.label),()=>scrub(stop.t),stop.t);
     scrub(0);
   }else if(id==='all'){
     setYear(2,true);$('routeNote').textContent='';
   }
   $('overview').hidden=id!=='all';
   displaySite(point(),observed(point()));
   schedule();
 }
 $('progress').oninput=()=>scrub(+$('progress').value);
 for(const [id,title]of Object.entries({none:'No film',...trackNames,all:'Together'})){
   btn($('routes'),title,()=>routesOn(id),id);
 }
 function legend(){
   const L=['Symbols mark the same places through time. An open ring uses today’s height where there’s no old reading. Routes, bearings and labels are drawn over the land, including parts behind a hill.'];
   if($('oldPaths').checked)L.push('1875 plan positions · blue stream, brown dots on Pine Hill Path, green Glenbervie and Serpentine paths. Symbols persist only for comparison.');
   if($('outline').checked&&current>=3)L.push(current===6?($('aerial').checked?'The aerial photograph shows the field and pitch markings.':'Dashes mark the field and later pitch markings.'):current===5?'Dashes trace the proposed field edge at about 52 m.':current===4?'Dashes locate the first field at around 52 m, using turf levels from April 1934.':'Dashes indicate the approximate first field.');
   if(current>=1&&current<=3)L.push('Brown marks the carriage road.');
   if($('transect').checked)L.push('Blue dashes mark the selected section. Across gaps we use today’s height.');
   L.push('Local metres east and north of E1,748,000 N5,428,000 in NZTM2000. The model uses the same scale in all three directions.');
   $('legend').textContent=L.join(' ');
 }
 for(const id of [...flags,'aerial'])$(id).onchange=()=>{
   if(id==='aerial'&&current===6)displaySite(point(),observed(point()));
   legend();schedule();
 };
 function setYear(i,keep=false){
   if(i!==0&&!keep)$('oldPaths').checked=false;
   if(!keep&&selected !=='none'&&i!==current)routesOn('none');
   i=clamp(i,0,epochs.length-1);current=i;year=epochs[i].id;
   if(i<6)lastPeriod=i;
   surface=layerAt(year);mesh=geometry();
   if(pick){pick.z=null;pick.note='The same spot on the ground. Use the slider to compare its height.';}
   const e=epochs[i],when=epochNames[i];
   $('prev').disabled=i===0;$('next').disabled=i===epochs.length-1;
   for(const id of ['year','period']){$(id).value=i;$(id).setAttribute('aria-valuetext',when);}
   $('landtitle').textContent=when;$('shortDate').textContent=when;
   $('kind').textContent=kinds[i];$('year').style.setProperty('--part',(i/6*100)+'%');
   $('about').textContent=surface.note;
   choose('#years',b=>+b.dataset.id===current);
   legend();markSite(site);section();
 }
 epochNames.forEach((label,i)=>{
   const b=btn($('years'),label,()=>setYear(i),i);
   b.setAttribute('aria-label',label);b.dataset.short=['1875','1886','c. 1905','c. 1910','1931','1934–35','Today'][i];
   b.style.left=(i*100/6)+'%';
 });
 $('prev').onclick=()=>setYear(current-1);$('next').onclick=()=>setYear(current+1);
 for(const id of ['year','period'])$(id).oninput=()=>setYear(+$(id).value);
 function graph(el,xRange,yRange,lines,marks,obs,xticks,yticks){
   const [c,w,h]=frame(el),small=w<515;
   const x=t=>42+(w-65)*(t-xRange[0])/(xRange[1]-xRange[0]);
   const y=t=>h-26-(h-55)*(t-yRange[0])/(yRange[1]-yRange[0]);
   for(const v of yticks){
     words(c,v+' m',36,y(v),'#536174','right',small?11:12);
     line(c,[[x(xRange[0]),y(v)],[x(xRange[1]),y(v)]],'#d5dce5');
   }
   for(const v of xticks)words(c,v+' m',x(v),h-10,ink,'center',small?11:12);
   let last=-100;
   for(const [i,label]of marks){
     if(x(i)-last<35)continue;
     last=x(i);
     line(c,[[x(i),25],[x(i),h-27]],'#8995a6',.85,[2,5]);
     words(c,label,clamp(x(i),label.length*3.7+3,w-label.length*3.7-3),12,ink,'center',small?11:12);
   }
   for(const [pts,colour,width,dash]of lines){
     line(c,pts.map(([d,v])=>Number.isFinite(v)?[x(d),y(v)]:null),colour,width,dash);
   }
   for(const [d,v]of obs)dot(c,[x(d),y(v)],4.6,ochre,'white');
 }
 const cuts={gully:'Set off from the present fountain towards the opposite slope. In 1931 a surveyor drew the same contour on both sides of a narrow hollow.',ridge:'Follow the walk from the high ground to the photograph stop, down into the dip and up towards the harbour lookout. The section runs straight on to the cutting.',across:'Face north. Pine Hill is on the left and the city ridge on the right. Move your section north to see how the hollow bends between them.'};
 function section(){
   const across=cut==='across',ridge=cut==='ridge';
   $('rows').hidden=!across;
   choose('#rows',b=>+b.dataset.id===row);
   choose('#sect',b=>b.dataset.cut===cut);
   $('sectionLead').textContent=cuts[cut];
   const sec=table.find(s=>s.id===cut),which=sec?.lines[year];
   let ps=across?Array.from({length:g.nx},(_,i)=>[g.step*i,g.e+i*g.step,row]):sec.points;
   const values=id=>across?ps.map(([d],i)=>{const v=(id===year?surface:relief.layers[id]).z[g.nx*((row-g.n)/g.step)+i];return [d,Number.isFinite(v)?v*g.unit:null];}):
        ps.map(([d],i)=>[d,sec.lines[id].z[i]]);
   const now=year==='2020',modern=$('compare').checked&&!now;
   const obs=across?[]:sec.observations.filter(o=>o.epoch===year).map(o=>[ps[o.i][0],o.z]);
   const currentLine=values(year),hasLine=currentLine.some(([d,v])=>v!==null);
   // the gully label follows the early floor, which bends between the ridges
   const early=across?relief.layers['1875'].z.slice(g.nx*((row-g.n)/g.step)):[];
   const deep=across?ps.reduce((a,p,i)=>p[0]>48&&p[0]<372&&Number.isFinite(early[i])&&early[i]<early[a]?i:a,Math.round(207/g.step)):0;
   const lg=across?[[48,'West'],[ps[deep][0],'Gully'],[372,'East']]:sec.marks.map(m=>[ps[m.i][0],({R:'Road',H:'High',Q:'Photo',X:'End'}[m.label]||m.label)]);
   const ls=[];
   if(modern)ls.push([values('2020'),green,2,[6,5]]);
   if(hasLine)ls.push([currentLine,blue,2.9,[]]);
   const xmax=Math.ceil(ps.at(-1)[0]);
   const ymax=across?100:ridge?90:65,ymin=across?20:ridge?25:25;
   const ticks=across?[0,100,200,300,400]:ridge?[0,60,120,180,240].filter(t=>t<=xmax):[0,15,30,45,60].filter(t=>t<=xmax);
   graph($('profile'),[0,xmax],[ymin,ymax],ls,lg,obs,ticks,across?[20,40,60,80,100]:ridge?[30,45,60,75,90]:[25,35,45,55,65]);
   $('compare').disabled=now;
   $('sectionKey').textContent=kinds[current];$('sectionKey').hidden=!hasLine;
   $('pointsKey').hidden=!obs.length;$('modernKey').hidden=!modern;
   $('sectionNote').textContent=tidy(across?'West to east at local N '+row+' m. '+(hasLine?surface.note:'No measured line along this section.'):which.note)+' Heights and ground distance use separate scales. Unknown levels stay blank.';
   $('learn').textContent=across?'The eastern crest turns as the ground falls. Its position here comes from a model. Six-metre spacing can make the bottom of the gully look narrower than it is.':ridge?'This line follows the ridge. The walk runs beside the crest and moves farther from it towards the end. Beyond the walk, the slope rising past the cutting belongs to the other side of the road.':'At about 22 and 36 metres from the fountain, the 1931 contour sat roughly 12 metres below today’s ground. Both readings belong to the same line on one sheet. The floor between them lay lower still. We have no reading for the bottom.';
 }
 $('compare').onchange=section;
 for(const [i,t]of relief.cuts.entries())btn($('rows'),['Behind the roses','By the fountain','Edge of the field','Over the pitch','Towards the road','At the north end'][i]||'Further north',()=>{row=t.n;section();schedule();},t.n);
 all('[data-cut]').forEach(b=>b.onclick=()=>{cut=b.dataset.cut;section();schedule();});
 $('lineLink').onclick=()=>{$('transect').checked=true;legend();resetView('plan');};
 function variant(){
   choose('#shapes',b=>b.dataset.shape===shot);
   // both slopes start at the lookout and end at the older fence. the test is at the top of the 1886 cutting, the last old ground the photograph can show.
   const choices={G:{x:870,y:1315,n:'Gentle, then steeper',z:68.3},H:{x:868,y:1350,n:'Steep, then up',z:65.5}};
   const v=choices[shot];
   const shapes={G:[[0,70.7],[4,69.9],[8,69.2],[12,68.3],[20,66],[28,63.8]],H:[[0,70.7],[10,66.2],[20,62.7],[28,63.8]]};
   const rest=Object.keys(shapes).filter(k=>k!==shot).map(k=>[shapes[k],'#8b98a7',1.3,[3,4]]);
   graph($('saddle'),[0,28],[61,73],[...rest,[shapes[shot],blue,3,[]]],[[0,'Lookout'],[12,'Cutting'],[28,'Fence']],[[12,v.z]],[0,12,20,28],[62,65,68,71]);
   $('variant').textContent=v.n+' · '+px(v.z)+' at the top of the cutting. The dashed line follows the other slope. Both are estimates.';
   $('print').setAttribute('viewBox',detail?'610 1080 780 645':'0 0 2650 2189');
   $('detail').textContent=detail?'Whole photograph':'Enlarge the cutting';
   $('guide').replaceChildren();$('pin').setAttribute('aria-pressed',String(pin));$('pin').textContent=pin?'Hide the test point':'Show the test point';
   if(pin){
     for(const colour of [ink,gold]){
       const ring=document.createElementNS('http://www.w3.org/2000/svg','circle');
       const size=detail?1:2.8;
       for(const [key,value]of Object.entries({cx:v.x,cy:v.y,r:17*size,fill:'none',stroke:colour,'stroke-width':(colour===ink?9:5)*size}))ring.setAttribute(key,value);
       $('guide').append(ring);
     }
   }
 }
 all('[data-shape]').forEach(b=>b.onclick=()=>{shot=b.dataset.shape;pin=true;detail=true;variant();});
 $('detail').onclick=()=>{detail=!detail;variant();};
 $('pin').onclick=()=>{pin=!pin;variant();};
 const srcs=$('sourcesList');
 for(const txt of new Set([...profile.credits,...relief.credits,...routes.credits,...plan.credits])){
   const p=document.createElement('p');p.className='small';p.textContent=tidy(txt);srcs.append(p);
 }
 const links=document.createElement('ul');
 for(const [title,url]of profile.references){
   if(!url.startsWith('https://'))continue;
   const a=document.createElement('a'),li=document.createElement('li');
   a.textContent=title;a.href=url;li.append(a);links.append(li);
 }
 srcs.append(links);
 $('loading').hidden=true;all('.interactive').forEach(e=>e.hidden=false);
 let slice=5;
 function pathProfile(){
   const sample=parts.stations[slice];
   const near=(list,offset)=>list.find(p=>p[0]===offset);
   const asLines=data=>[[data,blue,2.8,[]]];
   const sides=sample.levels;
   const [,base]=near(sides,0);
   const describe=v=>Math.abs(v)<.05?'level':px(Math.abs(v))+(v<0?' lower':' higher');
   graph($('bankProfile'),[-30,30],[35,85],asLines(sides),[[-19,'Tinakori'],[0,'You'],[19,'Gully']],[[0,base]],[-24,-12,0,12,24],[40,50,60,70,80]);
   $('whereStep').textContent=stamp(sample.time)+' in the film. At your feet the model gives '+px(base)+'. Look 12 metres to each side. On the left the ground is '+describe(near(sides,-12)[1]-base)+'. On the right it’s '+describe(near(sides,12)[1]-base)+'.';
   choose('#trackCuts',b=>+b.dataset.id===slice);
   if($('levels').open)graph($('longProfile'),[0,131],[48,83],asLines(parts.along),[[0,'Photo'],[67.13,'Dip'],[130.14,'End']],[[sample.d,base]],[0,30,60,90,120],[50,60,70,80]);
 }
 for(const [i,q]of parts.stations.entries()){
   btn($('trackCuts'),q.label.startsWith('+')?q.label.slice(1)+' m':({Q:'Photo',Dip:'Low point',X:'End'}[q.label]||q.label),()=>{slice=i;pathProfile();},i);
 }
 $('levels').ontoggle=pathProfile;
 $('locateStep').onclick=()=>{
   const step=parts.stations[slice];
   routesOn('pine-hill');resetView('plan');
   pick={e:step.e,n:step.n,note:'Across the Pine Hill walk at '+stamp(step.time)+'. The blue line crosses your route. This height comes from the relief.'};
   markSite('picked');cutOnMap=step;scrub(step.time);schedule();
 };
 new ResizeObserver(pathProfile).observe($('bankProfile'));pathProfile();
 window.GardenSurface?.load(ok=>{
   photoFailed=!ok;canvas.dataset.photo=ok?'ready':'missing';
   if(!ok){$('aerial').checked=false;$('aerial').disabled=true;$('about').textContent+=' Aerial unavailable. Showing the bare ground.';}
   if(current===6){displaySite(point(),observed(point()));legend();schedule();}
 });
 // only write history for a deliberate jump. scrubbing the film leaves the back button alone.
 const clocks=[0,46,115.54,194],stopsOnHill=['H','Q','low','end'];
 let spotIndex=1,loadedSearch=location.search;
 function viewAddress(){
   const q=new URLSearchParams({date:year,view:mode||'custom',place:site});
   if(!mode){q.set('turn',az.toFixed(1));q.set('tilt',tilt.toFixed(1));}
   if(zoom>1)q.set('zoom',String(zoom));
   if(selected!=='none')q.set('film',selected);
   if(selected!=='none'&&selected!=='all')q.set('t',seconds.toFixed(2));
   if(site==='picked'&&pick){q.set('e',pick.e.toFixed(2));q.set('n',pick.n.toFixed(2));}
   if(cutOnMap)q.set('slice',String(parts.stations.indexOf(cutOnMap)));
   if($('oldPaths').checked)q.set('paths','1875');
   if($('transect').checked){q.set('cut',cut);q.set('row',String(row));}
   for(const id of ['marks','curves','outline','aerial']){
     if($(id).checked!==$(id).defaultChecked)q.set(id,$(id).checked?'on':'off');
   }
   return '?'+q.toString()+'#land';
 }
 function jump(href){
   if(location.protocol!=='file:'){
     if(new URL(href,location.href).href!==location.href)history.pushState({land:true},'',href);
     loadedSearch=location.search;
   }
   $('land').scrollIntoView({block:'start'});
   $('year').focus({preventScroll:true});
 }
 function loadScene(){
   const q=new URLSearchParams(location.search);
   const chosen=q.get('date')||location.hash.slice(1),place=q.get('place');
   const index=epochs.findIndex(t=>t.id===chosen);
   const fallback=!place||['X','end'].includes(place)?0:['I','M','D'].includes(place)?2:place==='W'?1:6;
   const initial=Object.hasOwn(aliases,chosen)?aliases[chosen]:fallback;
   const number=(k,def)=>q.has(k)&&Number.isFinite(+q.get(k))?+q.get(k):def;
   const view=q.get('view');
   selected='none';site='fountain';cutOnMap=null;
   resetView(Object.hasOwn(views,view)?view:'city');
   if(view==='custom'){
     mode='';az=wrap(number('turn',az));tilt=clamp(number('tilt',tilt),15,90);
     $('bearing').value=az;$('tilt').value=tilt;reframe();
   }
   setYear(index<0?initial:index);
   const name=q.get('film'),film=routes.tracks.find(t=>t.id===name);
   routesOn(film||name==='all'?name:'none');
   if(film&&q.has('t'))scrub(clamp(number('t',0),0,+$('progress').max));
   if(Object.hasOwn(names,place))markSite(place);
   else if(place==='picked'){
     const e=number('e',NaN),n=number('n',NaN);
     if(e>=g.e&&e<=g.east&&n>=g.n&&n<=g.north){
       pick={e,n,note:'The same spot on the ground. Use the slider to compare its height.'};
       markSite('picked');
       const part=number('slice',-1);
       if(name==='pine-hill'&&Number.isInteger(part)&&parts.stations[part]&&Math.abs(parts.stations[part].time-seconds)<.11){
         slice=part;cutOnMap=parts.stations[part];pathProfile();
       }
     }
   }
   for(const id of ['marks','curves','outline','aerial']){
     $(id).checked=(q.has(id)?q.get(id)==='on':$(id).defaultChecked)&&!$(id).disabled;
   }
   $('oldPaths').checked=q.get('paths')==='1875';
   if($('oldPaths').checked&&[...stopsOnHill,'X'].includes(site))spotIndex=site==='X'?3:stopsOnHill.indexOf(site);
   $('transect').checked=Object.hasOwn(cuts,q.get('cut'));
   if($('transect').checked){
      cut=q.get('cut');
      if(relief.cuts.some(v=>v.n===number('row',-1)))row=number('row',row);
   }
   zoomTo(number('zoom',1));legend();section();
 }
 loadScene();
 variant();
 const palette={stream:'#224ba2',A:'#224ba2',pine:'#994605',heavy:'#485f48',walk:'#902854'};
 const pLabels=['Above the roses','Photograph stop','Hollow on the walk','End of the walk'];
 function paths(){
   const [c,w,h]=frame($('lines'));
   const s=Math.min((w-26)/324,(h-35)/342);
   const en=(e,n)=>[w/2+(e-198)*s,h/2-(n-596)*s];
   const layer=relief.layers['1875'];
   for(let n=0;n<g.ny-1;n++)for(let i=0;i<g.nx-1;i++){
     const e=g.e+i*g.step,N=g.n+n*g.step,index=n*g.nx+i;
     const [x,y]=en(e,N),z=layer.z[index]*g.unit;
     const grade=g.unit*(layer.z[index+g.nx]-layer.z[index+1]);
     c.fillStyle='rgba(77,111,131,'+clamp(.034+(.004*(78-z))+.0075*grade,0,.27)+')';
     c.fillRect(x,y-s*6,s*6+.4,s*6+.4);
   }
   const raw=plan.lines,show=key=>$(key).checked;
   const walk=routes.tracks.find(t=>t.id==='pine-hill').points.map(t=>t.slice(1,3));
   const draw=(id,ps,size,dash=[])=>{
     const xy=ps.map(p=>en(...p));
     line(c,xy,'white',size+2,dash);line(c,xy,palette[id],size,dash);
   };
   if(show('river')){draw('stream',raw.stream,2.8);draw('A',raw.A,1.9);}
   if(show('longPath'))draw('heavy',raw.heavy,2);
   if(show('pinePath'))draw('pine',raw.pine,3.1,[.5,5.8]);
   if(show('highPath'))draw('walk',walk,3);
   $('follow').href='?date=1875&view=plan&film=pine-hill&paths=1875&place='+stopsOnHill[spotIndex]+'&t='+clocks[spotIndex]+'#land';
   const q=plan.samples[spotIndex];
   line(c,[en(...q.start),en(...q.stream)],ink,1.5,[5,4]);
   if(show('pinePath'))dot(c,en(...q.dots),6,ochre,'white',2);
   if(show('river'))dot(c,en(...q.stream),3.5,blue,'white',1);
   const pickLabels=['High ground','Photograph','Hollow','End'];
   for(const [i,p]of plan.samples.entries()){
     const [x,y]=en(...p.start),active=i===spotIndex;
     const tag=pickLabels[i],L=w>450?14:12;
     const offset=i===3?-12:i===2?1:12;
     const sign=i===0&&x<98?1:-1;
     const labelX=clamp(x+sign*(w>450?76:49),50,w-50),labelY=clamp(y+offset,14,h-18);
     line(c,[[x,y],[labelX,labelY]],ink,1.15);
     dot(c,[x,y],active?6.7:3.9,active?gold:'#fff',ink,1.75);
     words(c,tag,labelX,labelY,active?ink:'#415064','center',L,true);
   }
   words(c,'N',w-23,16);line(c,[[w-23,43],[w-23,26]],ink,1.6);dot(c,[w-23,26],2.5,ink);
   line(c,[[15,h-15],[15+50*s,h-15]],ink,2.5);words(c,'50 m',15,h-29,ink,'left',12);
   const slice=window.GardenSlices[spotIndex];
   const titles=['Above the rose garden','Where we stop for the photograph','In the hollow on the walk','At the end of the walk'];
   const stage=titles[spotIndex];
   $('slopePlace').textContent=stage;
   const lower=Math.round(q.startZ-q.pathZ[0]),above=Math.round(q.pathZ[0]-q.streamZ[0]);
   $('fraction').textContent='About '+lower+' metres below the walker';
   const near=above<1?'almost level with the stream':'about '+above+' metres above the stream';
   const rest=[
     'Here the path is still well up the side of the hill.',
     'At the photograph stop that puts the path roughly a third of the way up the hillside.',
     'The film has come down from the crest. The path on the plan is still below it.',
     'The film climbs again. Buchanan’s dotted line is down in the gully.'
   ];
   $('percent').textContent='In this reconstruction the path is '+near+'. '+rest[spotIndex];
   window.GardenAtlas.cross($('slope'),slice,show,stage);
   choose('#stations',b=>+b.dataset.id===spotIndex);
 }
 for(const [i,n]of pLabels.entries())btn($('stations'),n,()=>{spotIndex=i;paths();},i);
 for(const name of ['highPath','pinePath','river','longPath'])$(name).onchange=paths;
 $('follow').onclick=e=>{
   if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
   e.preventDefault();zoomTo(1);routesOn('pine-hill');$('oldPaths').checked=true;
   $('transect').checked=false;legend();resetView('plan');markSite(stopsOnHill[spotIndex]);scrub(clocks[spotIndex]);
   jump(viewAddress());
 };
 for(const id of ['lineLink','locateStep','viewLink']){
   $(id).addEventListener('click',e=>{
     if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
     e.preventDefault();jump(viewAddress());
   });
 }
 new ResizeObserver(paths).observe($('lines'));
 new ResizeObserver(paths).observe($('slope'));
 paths();
 new ResizeObserver(()=>{card();schedule();section();variant();}).observe($('pane'));
 const arrive=()=>{
   const target=location.hash.slice(1);
   if(!target||!$(target))return;
   $(target).scrollIntoView();
 };
 let moved=false;
 for(const type of ['pointerdown','touchstart','keydown','wheel'])addEventListener(type,()=>moved=true,{once:true,passive:true});
 const settle=()=>requestAnimationFrame(()=>{if(!moved)arrive();});
 settle();document.fonts.ready.then(settle);
 addEventListener('popstate',()=>{
   if(loadedSearch===location.search)return;
   loadedSearch=location.search;
   if($('mapScreen').classList.contains('big'))large(false);
   loadScene();paths();
 });
}
Promise.all(['relief','profile','routes','plan','sections'].map(readData)).then(mount).catch(error=>{
 $('loading').hidden=false;$('loading').textContent='The model could not open. Reload to try again. The historical notes are available below.';
 console.error(error);
});
