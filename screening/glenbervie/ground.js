'use strict';
// the overview and the workshop share the same seven grids and triangle order.
(()=>{
const $=id=>document.getElementById(id);
const all=selector=>Array.from(document.querySelectorAll(selector));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const rad=a=>a*Math.PI/180;
const wrap=a=>((a%360)+540)%360-180;
const ink='#213349',blue='#2e459a',ochre='#a65023',gold='#ffda66',green='#455e52';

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

const canvas=$('terrain'), time=$('time');
const descriptions=[
  ['Before the road','Pine Hill reached out towards the harbour. A stream runs through the hollow below. The blue line comes from John Buchanan’s 1875 plan. The shape of the ridge is an estimate.','Reconstruction'],
  ['A way through the hill','Follow the brown line. Glenbervie Road crossed the gully on an embankment and cut through the ridge. The road’s line comes from old photographs and a survey of 1929. The hills beside it are estimates.','Reconstruction'],
  ['Lost Path into Honeyman’s Gully','The first film takes you along the gully before the field was made. Our view for this period uses the 1902 reconstruction.','Reconstruction'],
  ['The first playing field','Workers took earth from the ridge and filled the harbour end of the gully. The dashed line marks the approximate edge of the field. A hollow remained where the roses now grow.','Reconstruction'],
  ['A survey of the hollow','The blue lines follow the hollow. The surveyors drew the brown lines higher up on Pine Hill. We’ve outlined the first field at roughly its 1934 level.','Survey points'],
  ['Extending the field','The two fields met in 1935. The flat area shows a proposed level for the extension. We still have gaps in the final ground heights.','Plan and levels'],
  ['The garden and the field','The rose beds are the circles beside the field. The garden opened here in 1953. Go back to the first date and look for the stream running between the ridges.','2019–20 ground · 2025 aerial']
];
const base='/workshop/roses/';
function init([relief,profile,plan]){
 const g=relief.grid,epochs=profile.epochs.map(e=>e.id==='1875'?{...e,label:'1875'}:e),meshCache=new Map(),sites=profile.map.sites;
 let year,surface,az=-59,tilt=innerWidth>740?25:35,photoFailed=false,pending=0,mesh;
 const anchor=$('deeper');
 function link(){if(year)anchor.href=base+'?date='+year+'&view='+(az===-59?'city':'custom')+'&place=fountain&turn='+encodeURIComponent(az.toFixed(1))+'#land';}
 const fountain=sites.find(p=>p.id==='fountain');
 // centre of the pitch in the council aerial
 const field=[240,676.5];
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
 function schedule(){link();
   if(!pending)pending=requestAnimationFrame(()=>{pending=0;draw();});
 }

 function draw(){
   if(!canvas.clientWidth)return;
   const [c,w,h]=frame(canvas),a=rad(tilt);
   const ext=[[g.e,g.n],[g.e,g.north],[g.east,g.n],[g.east,g.north]];
   const corners=ext.map(u=>flat(...u));
   const width=2*Math.max(...corners.map(t=>Math.abs(t[0]))),length=2*Math.max(...corners.map(t=>Math.abs(t[1])));
   const s=Math.min((w-12)/width,(h-28)/(length*Math.sin(a)+83*Math.cos(a)));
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
   c.save();c.shadowColor='#23384638';c.shadowBlur=Math.min(w/40,29);c.shadowOffsetY=9;
   fill([base[0],base[1],base[3],base[2]],markOff?'#e5ebeb':'#bfc9c7','#9faeac',.6);c.restore();
   if(markOff){
     for(let e=50;e<g.east;e+=50)line(c,[at(e,g.n,18),at(e,g.north,18)],'#b1bece');
     for(let n=500;n<g.north;n+=50)line(c,[at(g.e,n,18),at(g.east,n,18)],'#b1bece');
   }
   if(!window.GardenSurface?.paint(c,mesh,g,uv,w,h,at,s,az,tilt,year==='2020',Boolean(drag))){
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
   if(year!=='2020'&&mesh.faces.length){
     c.strokeStyle='#1a43323a';c.lineWidth=.78;c.beginPath();
     for(const [p,q] of mesh.contours){
       const A=at(...p),B=at(...q);c.moveTo(A[0],A[1]);c.lineTo(B[0],B[1]);
     }
     c.stroke();
   }
   if(year==='1931')window.GardenSurface.survey(c,surface.points,at,w);
   for(const [e,n,z] of surface.points){
     const p=at(e,n,z);dot(c,p,year==='1931'?(w<550?1.09:1.72):(w<550?1.65:2.42),z>=76?'#813b1e':z<51?'#235866':'#b46a37');
   }
   function trace(points,col,width=2,dashes=[]){
     line(c,points,'#ffffffd9',width+2,dashes);line(c,points,col,width,dashes);
   }
   for(const o of relief.outlines){
     if(year==='2020'&&!photoFailed)continue;
     if(!o.epochs.includes(year))continue;
     trace([...o.points,o.points[0]].map(([e,n])=>ground(e,n)||(markOff?at(e,n,year==='1931'?51.7:51.9):null)),'#375244',1.7,[6,4]);
   }
   if(['1886','1905','1910'].includes(year)){
     trace(profile.map.road.map(([e,n])=>ground(e,n)),'#67442b',w>600?3.3:2.5);
   }

   if(year==='1875')trace(plan.lines.stream.map(([e,n])=>ground(e,n)),blue,2.2);
   // half a dozen dates predate these labels. show the modern sites, not invented historic buildings.
   function marker(en,text,sign,signY,level=null){
     const p=ground(...en)||(level==null?null:at(...en,level));
     if(!p)return;
     const [x,y]=p;
     const size=w<430?12:14;
     c.font='560 '+size+'px system-ui';
     const len=c.measureText(text).width/2+8;
     const X=clamp(x+sign*(w*.15+14),len+5,w-len-5),Y=clamp(y+signY*(h*.118),17,h-17);
     line(c,[[x,y],[X,Y]],ink,1.4);
     c.fillStyle='#f9fbff';c.fillRect(X-len,Y-12,len*2,24);
     words(c,text,X,Y,ink,'center',size);
     dot(c,p,w<430?4.8:5.8,markOff?'#fff':gold,ink,2);
   }
   if(markOff){
     const z=year==='1931'?51.7:51.9;
     const sign=at(...field,z)[0]>=at(fountain.e,fountain.n,z)[0]?1:-1;
     marker(field,year==='1931'?'First field':'Anderson Park',sign,-1,z);
     if(year==='1931')marker([202.13,578.4],'The hollow',-sign,1,39.9);
     else marker([fountain.e,fountain.n],'Extension',-sign,1,z);
   }else{
     const pos=ground(...field),roses=ground(fountain.e,fountain.n);
     const sign=pos[0]>=roses[0]?1:-1,vert=pos[1]<=roses[1]?-1:1;
     marker([fountain.e,fountain.n],year==='2020'?'Rose garden':'Rose garden site',-sign,-vert);
     marker(field,year==='1910'||year==='2020'?'Anderson Park':'Field site',sign,vert);
   }
   const bar=50*s;
   line(c,[[14,h-22],[14,h-17],[14+bar,h-17],[14+bar,h-22]],ink,1.9);
   words(c,'50 m',14+bar/2,h-34,ink,'center',12,true);
   const m=rad(az);
   const A=[w-35,33],delta=[-Math.sin(m),-Math.cos(m)*Math.sin(a)];
   const l=Math.hypot(...delta);
   line(c,[A,[A[0]+delta[0]*13/l,A[1]+delta[1]*13/l]],ink,1.65);
   words(c,'N',A[0]+delta[0]*22/l,A[1]+delta[1]*22/l,ink,'center',12,true);
   dot(c,A,2,ink);
 }
 const info=document.querySelector('#mini-dates .when'),wide=matchMedia('(min-width:741px)');
 function scaleInfo(){
   tilt=wide.matches?25:35;
   if(wide.matches)$('mini').append(info);
   else $('mini-dates').prepend(info);
   schedule();
 }
 wide.addEventListener('change',scaleInfo);
 const dates=epochs.map((epoch,i)=>{
   const b=document.createElement('button');b.type='button';b.textContent=i===6?'Today':epoch.label;
   b.onclick=()=>paint(i);$('mini-dates').querySelector('.years').append(b);return b;
 });
 function paint(v){
   v=clamp(v,0,dates.length-1);
   const epoch=epochs[v],entry=v===6&&photoFailed?
     ['The garden and the field','The aerial photograph didn’t load. Find the fountain and the field on the bare ground. Move back to the first date to see the stream between the ridges.','2019–20 ground survey']:descriptions[v];
   time.value=v;time.setAttribute('aria-valuetext',epoch.label);
   $('earlier').disabled=v===0;$('later').disabled=v===epochs.length-1;
   dates.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===v)));
   $('period').textContent=v===6?'Today':epoch.label;$('chapter').textContent=entry[0];
   $('changed').textContent=entry[1];$('measure').textContent=entry[2];
   canvas.setAttribute('aria-label',epoch.label+'. '+entry[1]+' Use the turn buttons to rotate.');
   year=epoch.id;surface=relief.layers[year];mesh=geometry();
   link();schedule();
 }
 $('earlier').onclick=()=>paint(+time.value-1);
 $('later').onclick=()=>paint(+time.value+1);
 time.oninput=()=>paint(+time.value);
 $('left').onclick=()=>{az=wrap(az-30);schedule()};
 $('right').onclick=()=>{az=wrap(az+30);schedule()};
 $('face').onclick=()=>{az=-59;schedule()};
 let drag=null;
 window.GardenSurface?.load(ok=>{photoFailed=!ok;canvas.dataset.photo=ok?'ready':'missing';if(year==='2020')paint(6);});
 canvas.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   drag=[e.clientX,az];canvas.setPointerCapture(e.pointerId);
 };
 canvas.onpointermove=e=>{
   if(!drag||!e.isPrimary)return;
   az=wrap(drag[1]-(e.clientX-drag[0])*.6);schedule();
 };
 canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=()=>{drag=null;schedule()};
 $('waiting').hidden=true;$('mini').hidden=false;$('mini-dates').hidden=false;
 paint(0);scaleInfo();
 const obs=new ResizeObserver(schedule);obs.observe(canvas);
}
function fail(){
 $('waiting').hidden=false;$('mini').hidden=true;$('mini-dates').hidden=true;
 $('waiting').textContent='The small model couldn’t load. Try the full study or go straight to the films.';
}
Promise.all(['relief','profile','plan'].map(async k=>{
 const r=await fetch(base+k+'.json');if(!r.ok)throw Error(k);return r.json();
})).then(init).catch(fail).finally(()=>window.dispatchEvent(new Event('reliefready')));
})();
