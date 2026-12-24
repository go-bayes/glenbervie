'use strict';
const $=id=>document.getElementById(id);
const all=selector=>Array.from(document.querySelectorAll(selector));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const rad=a=>a*Math.PI/180;
const wrap=a=>((a%360)+540)%360-180;
const ink='#213349',blue='#2e459a',ochre='#a65023',gold='#ffda66',green='#455e52';
const px=(v)=>Number.isFinite(v)?Math.round(v*10)/10+' m':'—';
const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const tidy=s=>s.replaceAll(' × ',' by ');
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
 const bank=relief.shelf;
 sites.push({id:'bank',e:bank.e,n:bank.n,note:'A place to test the shape of the western slope beneath the trees.'});
 const names={bank:'Western bank',H:'High ground',Q:'Pine Hill photograph',X:'Possible Gore lookout',low:'Dip on the walk',R:'Cutting',turn:'Road bend',fountain:'Fountain',cottage:'Ranger’s Cottage',M:'May 1902, looking out',D:'Davis, looking out',I:'May 1902, looking in'};
 const epochNames=['Before 1885','1886','c. 1905','c. 1910','1931','1934–35','2019–20'];
 const kinds=['Reconstruction','1891 road trial','1902 trial','Field trial','Survey points','Design & turf','Laser survey'];
 const placeNotes={I:'The trial position lies near today’s pavilion. The photographer looked south-west to the ranger’s cottage. The short gold stroke shows how the estimates vary along one assumed path.',M:'A candidate position for the May view out, about 62 metres south of the cottage. The cottage lay in front of the photographer.',D:'One possible position for Davis, near the bend that also fits the other outward view. The individual spots remain uncertain.',X:'The trial viewpoint for the painting attributed to Harry Gore. The cutting lies beyond it.',Q:'The camera pauses here for the photograph in the Maritime Museum. The exact spot is uncertain.',R:'The centre of the modelled cutting. Before the road, the marker shows its future position.',low:'The walker drops to this point before climbing towards X. The dip beyond X is a separate question.'};
 const trackDates={gully:2,'pine-hill':0,'glenbervie-road':1};
 const trackNames={gully:'Gully walk','pine-hill':'Pine Hill to Gore','glenbervie-road':'Glenbervie Road'};
 const trackColours={gully:'#17468c','pine-hill':'#952d45','glenbervie-road':'#724119'};
 const views={hill:[147,43,'Tinakori Hill side'],city:[-67,39,'From the city'],cottage:[34,29,'From the cottage side'],plan:[0,90,'North up']};
 const aliases={before:0,road:1,park:3,today:6};
 let cutOnMap=null,current=0,surface,year,mesh,az,tilt,site='X',pick=null,cut='gully',row=632,shot='G',detail=false,pin=false;
 let selected='none',seconds=0,mode='hill',pending=0,vertices=[];
 const meshCache=new Map(),flags=['marks','curves','dispute','outline','transect','oldPaths'];
 for(const id of ['X','Q','low','R','turn','bank','cottage','H','fountain','I','M','D']){
   $('site').add(new Option((id.length===1?id+' · ':'')+names[id],id));
 }
 const picked=new Option('Selected ground point','picked');picked.disabled=true;$('site').add(picked);
 const point=()=>site==='picked'?pick:sites.find(s=>s.id===site);
 function layerAt(id){
   const original=relief.layers[id];
   if(!$('shelf').checked||!bank.years.includes(id))return original;
   const z=original.z.slice();
   for(const [index,v]of bank.higher)z[index]=v;
   return {...original,z,disputed:[...original.disputed,...bank.disputed]};
 }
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
   const disputed=new Set(surface.disputed);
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
     faces.push({a,b,c,colour,flag:disputed.has(a)||disputed.has(b)||disputed.has(c),mid:[(P[0]+Q[0]+R[0])/3,(P[1]+Q[1]+R[1])/3]});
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
   const data={nodes,faces,contours,sides,disputed};meshCache.set(year,data);return data;
 }
 function flat(e,n){
   const a=rad(az);return [(e-247)*Math.cos(a)-(n-638)*Math.sin(a),(e-247)*Math.sin(a)+(n-638)*Math.cos(a)];
 }
 function schedule(){
   if(!pending)pending=requestAnimationFrame(()=>{pending=0;draw();});
 }
 function markSite(id){
   site=id;cutOnMap=null;$('site').value=id;
   $('slopeTest').hidden=site!=='bank'||!bank.years.includes(year);
   if(site!=='bank'&&$('shelf').checked){
     $('shelf').checked=false;meshCache.clear();surface=layerAt(year);mesh=geometry();legend();section();
     if(pick)pick.z=null;
   }
   const p=point(),v=p.z??height(p.e,p.n);
   $('height').textContent=v===null?'No level here':(p.z!=null?'':'About ')+px(v);
   $('siteInfo').textContent=placeNotes[site]||p.note;
   $('spot').textContent='E '+p.e.toFixed(0)+'   N '+p.n.toFixed(0)+' · '+(p.z!=null?'Selected sample':v===null?'Outside this record':'6 m display grid');
   schedule();
 }
 function draw(){
   if(!$('relief').clientWidth)return;
   const [c,w,h]=frame($('relief')),a=rad(tilt);
   const ext=[[g.e,g.n],[g.e,g.north],[g.east,g.n],[g.east,g.north]];
   const corners=ext.map(u=>flat(...u));
   const width=2*Math.max(...corners.map(t=>Math.abs(t[0]))),length=2*Math.max(...corners.map(t=>Math.abs(t[1])));
   const s=Math.min((w-22)/width,(h-52)/(length*Math.sin(a)+78*Math.cos(a)));
   function at(e,n,z){
     const [x,y]=flat(e,n);
     return [w/2+s*x,h/2+9-s*(y*Math.sin(a)+(z-55)*Math.cos(a)),y];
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
   fill([base[0],base[1],base[3],base[2]],'#d2dce7','#adbdcf');
   if(markOff){
     for(let e=50;e<g.east;e+=50)line(c,[at(e,g.n,18),at(e,g.north,18)],'#b1bece');
     for(let n=500;n<g.north;n+=50)line(c,[at(g.e,n,18),at(g.east,n,18)],'#b1bece');
   }
   const side=(A,B)=>{
     if(!uv[A]||!uv[B])return;
     const t=at(mesh.nodes[A][0],mesh.nodes[A][1],18),u=at(mesh.nodes[B][0],mesh.nodes[B][1],18);
     fill([t,u,uv[B],uv[A]],'#98aabc','#98aabc');
   };
   for(const [A,B] of mesh.sides)side(A,B);
   const order=mesh.faces;
   for(const f of order)f.depth=uv[f.a][2]+uv[f.b][2]+uv[f.c][2];
   order.sort((A,B)=>B.depth-A.depth);
   const conflict=$('dispute').checked;
   for(const f of order){
     const col=conflict&&f.flag?'#ca8658':f.colour;
     fill([uv[f.a],uv[f.b],uv[f.c]],col,col,.83);
   }
   if($('curves').checked&&mesh.faces.length){
     c.strokeStyle='#1537575e';c.lineWidth=.78;c.beginPath();
     for(const [p,q] of mesh.contours){
       const A=at(...p),B=at(...q);c.moveTo(A[0],A[1]);c.lineTo(B[0],B[1]);
     }
     c.stroke();
   }
   vertices=mesh.nodes.flatMap(([e,n,z],i)=>z===null?[]:[{e,n,z,p:uv[i]}]);
   for(const [e,n,z] of surface.points){
     const p=at(e,n,z);dot(c,p,w<550?1.25:2.05,ochre);
     vertices.push({e,n,z,p});
   }
   function trace(points,col,width=2,dashes=[]){
     line(c,points,'#ffffffd9',width+2,dashes);line(c,points,col,width,dashes);
   }
   if($('outline').checked)for(const o of relief.outlines){
     if(!o.epochs.includes(year))continue;
     trace([...o.points,o.points[0]].map(([e,n])=>ground(e,n)||at(e,n,51.9)),'#3a5747',1.8,[6,4]);
   }
   if(['1886','1905','1910'].includes(year)){
     trace(profile.map.road.map(([e,n])=>ground(e,n)),'#67442b',w>600?3.3:2.5);
   }
   if($('transect').checked){
     const path=cut==='across'?Array.from({length:g.nx},(_,i)=>[g.e+i*g.step,row]):table.find(v=>v.id===cut).points.map(p=>p.slice(1));
     trace(path.map(([e,n])=>ground(e,n)||at(e,n,18)),blue,2,[5,3]);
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
   if(site==='I'){
     const guide=([e,n])=>ground(e,n)||at(e,n,18);
     const path=[[297.39,682.88],[304.66,685.91],[310.14,689.66]].map(guide);
     trace(path,'#c18317',6);
     const wall=sites.find(v=>v.id==='cottage');
     trace([path[1],guide([wall.e,wall.n])],ink,1.7,[4,4]);
   }
   const p=point(),main=ground(p.e,p.n)||(p.z!=null?at(p.e,p.n,p.z):at(p.e,p.n,18));
   if($('marks').checked){
     const used=[main],compact=w<520;
     const labels=[['Q','Q'],['X','X'],['cottage',compact?'Cottage':'Ranger’s Cottage'],['fountain','Fountain'],['R','Cutting'],['I','1902 in'],['M','Out'],['turn','Bend']];
     const lbox=[];
     for(const [e,n,msg]of [[320,555,'Eastern ridge'],[110,694,'Western ridge']]){
       const v=ground(e,n);
       if(!v||Math.abs(v[0]-main[0])<47&&Math.abs(v[1]-main[1])<22)continue;
       const x=clamp(v[0],44,w-44);
       if(!compact||mode==='plan'||mode==='hill'){
         words(c,msg,x,v[1],ink,'center',compact?10:13,true);
         lbox.push({x,y:v[1],span:45});
       }
     }
     for(const [id,msg]of labels){
       if(site===id||(compact&&['turn','I','M'].includes(id)))continue;
       const p=sites.find(z=>z.id===id);
       const v=ground(p.e,p.n)||at(p.e,p.n,18);
       if(used.some(([x,y])=>Math.hypot(v[0]-x,v[1]-y)<20))continue;
       const span=Math.ceil(msg.length*(compact?3.6:4.1))+5;
       const x=clamp(v[0],span,w-span);
       let y=v[1];
       if(msg.length>1){
         dot(c,v,3.1,ink,'white');
         y-=14;
         if(lbox.some(q=>Math.abs(q.y-y)<15&&Math.abs(q.x-x)<q.span+span))y+=28;
         if(Math.abs(y-main[1])<18&&Math.abs(x-main[0])<span+13)continue;
       }else dot(c,v,10,'#fbfdff',ink,1);
       lbox.push({x,y,span});words(c,msg,x,y,ink,'center',compact?11:13,true);used.push(v);
     }
   }
   if(p.z==null&&height(p.e,p.n)===null)dot(c,main,11,'#fff',ink);
   else dot(c,main,11.5,gold,ink,2);
   words(c,site.length===1?site:'•',main[0],main[1],ink,'center',14);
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
   choose('#land .tools:has([data-view])',b=>b.dataset.view===mode);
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
   if(!ev.isPrimary)return;
   canvas.setPointerCapture(ev.pointerId);gesture=[ev.clientX,ev.clientY,az,tilt,false];
 };
 canvas.onpointermove=ev=>{
   if(!gesture||!ev.isPrimary)return;
   const [x,y,a,b]=gesture;
   if(!gesture[4]&&Math.hypot(ev.clientX-x,ev.clientY-y)<5)return;
   gesture[4]=true;mode='';
   az=wrap(Math.round(a-(ev.clientX-x)*.56));tilt=clamp(Math.round(b+(ev.clientY-y)*.28),15,90);
   $('bearing').value=az;$('tilt').value=tilt;reframe();
 };
 canvas.onpointercancel=()=>{gesture=null;};
 canvas.onpointerup=ev=>{
   if(!gesture||!ev.isPrimary)return;
   const moved=gesture[4];gesture=null;if(moved)return;
   const r=canvas.getBoundingClientRect(),x=ev.clientX-r.left,y=ev.clientY-r.top;
   let found=null,best=year==='1931'?12:15;
   for(const v of vertices){
     const d=Math.hypot(v.p[0]-x,v.p[1]-y);
     if(d<best){found=v;best=d;}
   }
   if(!found)return;
   pick={e:found.e,n:found.n,z:found.z,note:year==='1931'?'One reading of the 1931 survey.':'Tap a different place or move the slider to compare these coordinates.'};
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
   $('routeNote').textContent=end+' '+track.note;
   $('film').href='../../#'+selected;
   $('film').hidden=selected!=='gully';
   schedule();
 }
 function routesOn(id){
   selected=id;const track=routes.tracks.find(q=>q.id===id);
   choose('#routes',b=>b.dataset.id===id);
   $('scrubber').hidden=!track;
   if(track){
     setYear(trackDates[id],true);
     const max=track.points.at(-1)[0];
     $('progress').max=max;$('stops').replaceChildren();
     for(const stop of track.stops)btn($('stops'),stamp(stop.t)+' '+stop.label,()=>scrub(stop.t),stop.t);
     scrub(0);
   }else if(id==='all'){
     setYear(2,true);$('routeNote').textContent='';
   }
   $('overview').hidden=id!=='all';
   schedule();
 }
 $('progress').oninput=()=>scrub(+$('progress').value);
 for(const [id,title]of Object.entries({none:'No film',...trackNames,all:'Together'})){
   btn($('routes'),title,()=>routesOn(id),id);
 }
 function legend(){
   const L=[];
   if($('oldPaths').checked)L.push('1875 plan positions · blue stream, brown dots on Pine Hill Path, green Glenbervie and Serpentine paths. Symbols persist only for comparison.');
   if($('dispute').checked)L.push(mesh.disputed.size?'Rust marks samples where the earlier park model differs by at least 2 m. Other ground can still be wrong.':'No comparison with an earlier surface at this stop.');
   if($('outline').checked&&current>=3)L.push(current===6?'Dashes mark the field and later pitch markings.':current===5?'Dashes follow the proposed field edge.':'Dashes indicate the approximate first field.');
   if(current>=1&&current<=3)L.push('Brown marks the carriage road.');
   if($('transect').checked)L.push('Blue dashes mark the selected section. Across gaps they drop to the reference plane.');
   L.push('Local metres east and north of E1,748,000 N5,428,000 in NZTM2000. The model uses the same scale in all three directions.');
   $('legend').textContent=L.join(' ');
 }
 for(const id of flags)$(id).onchange=()=>{legend();schedule();};
 function setYear(i,keep=false){
   if(i!==0&&!keep)$('oldPaths').checked=false;
   if(!keep&&selected !=='none'&&i!==current)routesOn('none');
   current=i;year=epochs[i].id;
   if(!bank.years.includes(year)&&$('shelf').checked){$('shelf').checked=false;meshCache.clear();}
   surface=layerAt(year);mesh=geometry();
   if(pick){pick.z=null;pick.note='The same plan coordinates on a different surface.';}
   const e=epochs[i],when=epochNames[i];
   $('prev').disabled=i===0;$('next').disabled=i===epochs.length-1;
   for(const id of ['year','period']){$(id).value=i;$(id).setAttribute('aria-valuetext',when);}
   $('landtitle').textContent=when;$('shortDate').textContent=when;
   $('kind').textContent=kinds[i];$('story').textContent=e.title;$('caption').textContent=e.note;
   $('about').textContent=surface.note;
   choose('#years',b=>+b.dataset.id===current);
   legend();markSite(site);section();
 }
 $('shelf').onchange=()=>{meshCache.clear();setYear(current,true);};
 epochNames.forEach((label,i)=>btn($('years'),label,()=>setYear(i),i));
 $('prev').onclick=()=>setYear(current-1);$('next').onclick=()=>setYear(current+1);
 for(const id of ['year','period'])$(id).oninput=()=>setYear(+$(id).value);
 function graph(el,xRange,yRange,lines,marks,obs,xticks,yticks){
   const [c,w,h]=frame(el),small=w<515;
   const x=t=>37+(w-60)*(t-xRange[0])/(xRange[1]-xRange[0]);
   const y=t=>h-26-(h-55)*(t-yRange[0])/(yRange[1]-yRange[0]);
   for(const v of yticks){
     words(c,v+' m',31,y(v),'#536174','right',small?11:12);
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
 const cuts={gully:'Set off from the present fountain towards the opposite slope. In 1931 a surveyor drew the same contour on both sides of a narrow hollow.',ridge:'From the high ground, follow the camera to Q, down into the dip and up to X. Here the walk ends. The section runs straight on to the cutting.',across:'Face north. Pine Hill is on the left and the city ridge on the right. Move your section north to see how the hollow bends between them.'};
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
   const lg=across?[[48,'West'],[207,'Gully'],[372,'East']]:sec.marks.map(m=>[ps[m.i][0],m.label==='R'?'Cut':m.label]);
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
   $('sectionNote').textContent=(across?'West to east at local N '+row+' m. '+(hasLine?surface.note:'No measured line along this section.'):which.note)+' Heights and ground distance use separate scales. Unknown levels stay blank.';
   $('learn').textContent=across?'The eastern crest turns as the ground falls. Its position here comes from a model. Six-metre spacing can make the bottom of the gully look narrower than it is.':ridge?'The filmed track was graded separately. Around the dip it differs from the early relief by several metres. Beyond X the uphill slope after the cut belongs to the other bank.':'At about 22 and 36 metres from the fountain, the 1931 contour sat roughly 12 metres below today’s ground. Both readings belong to the same line on one sheet. The floor between them lay lower still. We have no reading for the bottom.';
 }
 $('compare').onchange=section;
 for(const t of relief.cuts)btn($('rows'),'N '+t.n,()=>{row=t.n;section();schedule();},t.n);
 all('[data-cut]').forEach(b=>b.onclick=()=>{cut=b.dataset.cut;section();schedule();});
 $('lineLink').onclick=()=>{$('transect').checked=true;legend();resetView('plan');};
 function variant(){
   choose('#shapes',b=>b.dataset.shape===shot);
   const choices={G:{x:941,y:1309,n:'Gradual fall',z:68.7},H:{x:937,y:1382,n:'Hollow and rise',z:63},P:{x:940,y:1324,n:'Earlier model',z:67.5}};
   const v=choices[shot],pts=table.find(t=>t.id==='ridge');
   const i=pts.marks.find(t=>t.label==='X').i;
   const prior=pts.points.slice(i,i+28).map(([d],k)=>[d-pts.points[i][0],pts.lines['1875'].z[i+k]]);
   const shapes={G:[[0,71],[10,69.8],[20,68.7],[27,67.9]],H:[[0,71],[10,66.5],[20,63],[27,63.9]],P:prior};
   const rest=Object.keys(shapes).filter(k=>k!==shot).map(k=>[shapes[k],'#8b98a7',1.3,[3,4]]);
   graph($('saddle'),[0,27],[61,73],[...rest,[shapes[shot],blue,3,[]]],[[0,'X'],[20,'Test']],[[20,v.z]],[0,10,20,27],[62,65,68,71]);
   $('variant').textContent=v.n+' · '+px(v.z)+' at the test point. The other two profiles are dashed. These are trials. The ground height has not been measured here.';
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
   const asLines=data=>[ [data.map(([d,,v])=>[d,v]),green,2,[6,5]],[data.map(([d,v])=>[d,v]),blue,2.8,[]] ];
   const sides=sample.levels;
   const [,base,old]=near(sides,0);
   const describe=v=>Math.abs(v)<.05?'level':px(Math.abs(v))+(v<0?' lower':' higher');
   graph($('bankProfile'),[-30,30],[35,85],asLines(sides),[[-19,'Tinakori'],[0,'You'],[19,'Gully']],[[0,base]],[-24,-12,0,12,24],[40,50,60,70,80]);
   $('whereStep').textContent=stamp(sample.time)+' in the film. The ground at your feet is '+px(base)+', compared with '+px(old)+' in the relief. Look 12 metres to each side. On the left the ground is '+describe(near(sides,-12)[1]-base)+'. On the right it’s '+describe(near(sides,12)[1]-base)+'.';
   choose('#trackCuts',b=>+b.dataset.id===slice);
   if($('levels').open)graph($('longProfile'),[0,131],[48,83],asLines(parts.along),[[0,'Q'],[67.13,'Dip'],[130.14,'X']],[[sample.d,base]],[0,30,60,90,120],[50,60,70,80]);
 }
 for(const [i,q]of parts.stations.entries()){
   btn($('trackCuts'),q.label.startsWith('+')?q.label.slice(1)+' m':q.label,()=>{slice=i;pathProfile();},i);
 }
 $('levels').ontoggle=pathProfile;
 $('locateStep').onclick=()=>{
   const step=parts.stations[slice];
   routesOn('pine-hill');resetView('plan');
   pick={e:step.e,n:step.n,note:'Across the Pine Hill walk at '+stamp(step.time)+'. The blue line crosses your route. This height comes from the relief.'};
   markSite('picked');cutOnMap=step;scrub(step.time);schedule();
 };
 function cameraPlace(i){
   routesOn('none');setYear(i);resetView('plan');markSite('I');
 }
 $('seeIn').onclick=()=>cameraPlace(2);
 $('seeNow').onclick=()=>cameraPlace(6);
 new ResizeObserver(pathProfile).observe($('bankProfile'));pathProfile();
 const query=new URLSearchParams(location.search);
 const chosen=query.get('date')||location.hash.slice(1);
 const index=epochs.findIndex(t=>t.id===chosen);
 resetView(Object.hasOwn(views,query.get('view'))?query.get('view'):'hill');
 setYear(index<0?(Object.hasOwn(aliases,chosen)?aliases[chosen]:0):index);
 if(Object.hasOwn(names,query.get('place')))markSite(query.get('place'));
 const name=query.get('film');
 routesOn(routes.tracks.some(t=>t.id===name)||name==='all'?name:'none');
 if(name&&query.has('t'))scrub(clamp(+query.get('t')||0,0,+$('progress').max));
 variant();
 let spotIndex=1;
 const palette={stream:'#224ba2',A:'#224ba2',pine:'#994605',heavy:'#485f48',walk:'#902854'};
 const pLabels=['H · South','Q · Photo','Dip','X · Lookout'];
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
   const q=plan.samples[spotIndex];
   line(c,[en(...q.start),en(...q.stream)],ink,1.5,[5,4]);
   if(show('pinePath'))dot(c,en(...q.dots),6,ochre,'white',2);
   if(show('river'))dot(c,en(...q.stream),3.5,blue,'white',1);
   for(const [i,p]of plan.samples.entries()){
     const [x,y]=en(...p.start);
     const label=i===2?'Dip':p.station;
     dot(c,[x,y],label==='Dip'?13:10,i===spotIndex?gold:'#fff',ink);
     words(c,label,x,y,ink,'center',12);
   }

   words(c,'N',w-23,16);line(c,[[w-23,43],[w-23,26]],ink,1.6);dot(c,[w-23,26],2.5,ink);
   line(c,[[15,h-15],[15+50*s,h-15]],ink,2.5);words(c,'50 m',15,h-29,ink,'left',12);
   const vals=q.percent;
   $('fraction').textContent=Math.round(vals[1])+'–'+Math.round(vals[2])+'% of the rise';
   $('percent').textContent='Along this line the high walk is at about '+Math.round(q.startZ)+' m. The dots are at '+Math.round(q.pathZ[0])+' m and the stream at '+Math.round(q.streamZ[0])+' m in the central trial. The range compares six map alignments, measuring up from the trough to the highest ground on the line.';
   choose('#stations',b=>+b.dataset.id===spotIndex);
 }
 for(const [i,n]of pLabels.entries())btn($('stations'),n,()=>{spotIndex=i;paths();},i);
 for(const name of ['highPath','pinePath','river','longPath'])$(name).onchange=paths;
 $('follow').onclick=()=>{routesOn('pine-hill');$('oldPaths').checked=true;legend();resetView('plan');markSite(['H','Q','low','X'][spotIndex]);scrub([0,46,115.54,194][spotIndex]);};
 new ResizeObserver(paths).observe($('lines'));
 paths();
 new ResizeObserver(()=>{schedule();section();variant();}).observe($('pane'));
 if(location.hash&&document.getElementById(location.hash.slice(1)))requestAnimationFrame(()=>$(location.hash.slice(1)).scrollIntoView());
}
Promise.all(['relief','profile','routes','plan','sections'].map(readData)).then(mount).catch(error=>{
 $('loading').hidden=false;$('loading').textContent='The model could not open. Reload to try again. The historical notes are available below.';
 console.error(error);
});
