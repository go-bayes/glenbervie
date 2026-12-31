'use strict';
(()=>{
 const stories=[
   ['Before the road','Follow the blue line of the stream between Pine Hill and the ridge on the city side.','1875 plan · reconstructed ground','A stream under the field','The blue line follows the Wai Piro as John Buchanan drew it. Look uphill on the garden side. A spur of Pine Hill reached well into the space where people play cricket today.','paths','Where did Pine Hill Path run?'],
   ['1886','The brown line crosses the hollow on a bank of earth, then cuts through the ridge.','The new road · reconstructed ground','The first crossing','A carriage could now get through to Tinakori Road. At the bend by the gully there was a new entrance to the Gardens. Our best guides to the road’s height are two photographs of 1885 to 1887 and a survey of 1929.','inward','Find the entrance to the gully'],
   ['About 1905','A path led off the bend in Glenbervie Road and down into the gully. The field was still to come.','The 1902 photographs · reconstructed ground','The path into the Gardens','From the site of the pavilion, the path led into a wooded gully. We used the two May 1902 photographs to reconstruct this view. There had already been tipping below the road. We don’t know how far it reached.','pictures','Compare all three photographs'],
   ['About 1910','The dashed line shows the first field. The ground still drops away at the rose garden end.','The first field · reconstructed ground','One end was level','Workers cut through the spur and tipped the earth into the harbour end of the gully. Beyond the new field, a hollow remained below the cottage for another twenty years.','firstpark','Find the cut on the postcard'],
   ['1931','The blue lines trace the hollow below the cottage. Follow the brown ones up Pine Hill.','December 1931 · surveyed contours','The other end was still a hollow','We think the bare rise above the steps in the March 1932 photograph is the one on the December survey. The dashed outline shows the first field at roughly its 1934 height.','march','See the March 1932 photograph'],
   ['1934–35','The extension reached across the last hollow to the foot of the hill.','1934 plan · proposed heights','A second playing field','The men extended the playing ground towards the cottage. The photograph shows the work in 1932. By September 1935 the fields had joined. The council plan gives the intended level. We don’t have a final height for every part of it.','september','Follow the men and the trucks'],
   ['Today','Look for the round rose beds beside Anderson Park. Drag the slider back to find the gully beneath them.','2019–20 survey · 2025 aerial','From the fountain to the field','The rose beds and the pitch look as if they’ve always shared the same stretch of level ground. They sit over two parts of the gully, filled a generation apart. The cottage on the hillside overlooks both.','works','See how the park was made']
 ];
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const ink='#152736',blue='#284780',gold='#ffdc70';
 // leave the centre of the ground clear. labels use short leaders with collision tests.
 function names(c,w,h,list,active,clicks,tall,ray){
   const boxes=[],leaders=[];
   const narrow=w<610;
   const pinH=narrow?24:28;
   const bounds=([x,y])=>x>1&&y>1&&x<w-1&&y<h-1;
   const inBox=(p,b,g=0)=>p[0]>b.x-g&&p[0]<b.x+b.w+g&&p[1]>b.y-g&&p[1]<b.y+b.h+g;
   const overlap=(a,b)=>a.x+a.w+4>b.x&&a.x<b.x+b.w+4&&a.y+a.h+3>b.y&&a.y<b.y+b.h+3;
   const small=narrow?11.5:13.5;
   boxes.push({x:0,y:0,w:narrow?135:195,h:55},{x:w-(narrow?147:75),y:0,w:narrow?147:75,h:46},{x:w-55,y:0,w:55,h:202},{x:0,y:h-(narrow?51:56),w:Math.min(w-59,380),h:58},{x:w-60,y:h-62,w:60,h:62});
   if(tall)boxes.push(tall,{x:0,y:62,w:150,h:56});
   const pins=list.filter(d=>d&&bounds(d.p));
   const targets=[];
   // leave the arrowhead and shaft clear in the four camera views
   const path=ray?Array.from({length:15},(_,i)=>[0,1].map(k=>ray[0][k]+(ray[1][k]-ray[0][k])*(i+1)/15)):[];
   for(const item of pins){
     const {p,id,label,open}=item,hit=id===active;
     const [x,y]=p;
     const size=small+(hit ? .85:0);
     c.font='600 '+size+'px system-ui';
     const span=Math.ceil(c.measureText(label).width/2)+(narrow?7:9);
     const dir=x<w/2?-1:1,up=y<h/2?-1:1;
     let best=null,cost=Infinity;
     const mx=Math.min(116,w*.075)+span;
     for(const r of [1,.54,1.54,2.12]){
       for(const [dx,dy]of [[dir*mx,up*42],[dir*mx,-up*46],[dir*.44*mx,up*69],[0,up*65],[dir*mx,0],[-dir*mx,up*43],[-dir*mx,-up*42],[0,-up*63]]){
         const cx=clamp(x+dx*r,span+6,w-span-6),cy=clamp(y+dy*r,15,h-15);
         const b={x:cx-span,y:cy-pinH/2,w:span*2,h:pinH};
         if(boxes.some(a=>overlap(a,b))||inBox(p,b,14))continue;
         if(pins.some(({p})=>inBox(p,b,8)))continue;
         if(path.some(v=>inBox(v,b,8)))continue;
         const q=[clamp(x,b.x+5,b.x+b.w-5),clamp(y,b.y+3,b.y+b.h-3)];
         let score=Math.abs(Math.hypot(q[0]-x,q[1]-y)-(narrow?25:48));
         // don't run a leader through a neighbouring marker or obscure it with a later label
         for(const other of pins){
           if(item===other)continue;
           const ex=q[0]-x,ey=q[1]-y;
           const t=clamp(((other.p[0]-x)*ex+(other.p[1]-y)*ey)/(ex*ex+ey*ey||1),0,1);
           if(Math.hypot(x+t*ex-other.p[0],y+t*ey-other.p[1])<12)score+=115;
         }
         if(ray&&hit){
           const ax=ray[1][0]-x,ay=ray[1][1]-y;
           if((q[0]-x)*ax+(q[1]-y)*ay>0)score+=26;
         }
         if((cx-x)*dir<0)score+=16;
         if((cy-y)*up<0)score+=9;
         const mid=t=>[x*(1-t)+q[0]*t,y*(1-t)+q[1]*t];
         for(const t of [.2,.4,.6,.8])if(boxes.some(a=>inBox(mid(t),a,1)))score+=50;
         for(const v of leaders){
           for(const t of [.25,.5,.75])if(inBox([v.p[0]*(1-t)+v.q[0]*t,v.p[1]*(1-t)+v.q[1]*t],b,2))score+=90;
           const turn=(l,k,m)=>(k[0]-l[0])*(m[1]-l[1])-(m[0]-l[0])*(k[1]-l[1]);
           if(turn(v.p,v.q,p)*turn(v.p,v.q,q)<0&&turn(p,q,v.p)*turn(p,q,v.q)<0)score+=125;
         }
         if(score<cost){cost=score;best={p,q,b,id,label,hit,size,open};}
       }
     }
     if(!best||(!hit&&id!=='cottage'&&cost>73))continue;
     boxes.push(best.b);leaders.push(best);
   }
   c.save();
   for(const {p,q,open}of leaders){
     c.setLineDash(open?[3,3]:[]);
     c.beginPath();c.moveTo(...p.slice(0,2));c.lineTo(...q);
     c.strokeStyle='#ffffffba';c.lineWidth=3.2;c.stroke();
     c.strokeStyle=ink;c.lineWidth=1.2;c.stroke();
   }
   c.setLineDash([]);
   for(const {p,b,id,label,hit,size,open}of leaders){
     c.beginPath();
     if(c.roundRect)c.roundRect(b.x,b.y,b.w,b.h,4);else c.rect(b.x,b.y,b.w,b.h);
     c.fillStyle=hit?gold:'#fffffff5';c.fill();
     c.strokeStyle=hit?ink:'#34425655';c.lineWidth=hit?1.3:.8;c.stroke();
     c.fillStyle=ink;c.font='600 '+size+'px system-ui';c.textAlign='center';c.textBaseline='middle';
     c.fillText(label,b.x+b.w/2,b.y+b.h/2);
     targets.push({id,x:b.x,y:b.y,w:b.w,h:b.h});
     if(!hit){
       c.beginPath();c.arc(p[0],p[1],4,0,Math.PI*2);
       c.fillStyle=open?'#fff':ink;c.fill();c.strokeStyle=open?ink:'#fff';c.lineWidth=1.7;c.stroke();
     }
     targets.push({id,x:p[0]-9,y:p[1]-9,w:18,h:18});
   }
   c.restore();clicks.push(...targets);
 }
 // locator bearing only. the arrow lies on the map and says nothing about occlusion.
 function bearing(c,origin,end){
   const dx=end[0]-origin[0],dy=end[1]-origin[1];
   const L=Math.hypot(dx,dy);if(L<8)return;
   c.save();c.translate(...origin.slice(0,2));c.rotate(Math.atan2(dy,dx));
   const d=Math.min(14,L/3);
   c.beginPath();c.moveTo(0,-2);c.lineTo(L-d,-2);c.lineTo(L-d,-d*.43);c.lineTo(L,0);
   c.lineTo(L-d,d*.43);c.lineTo(L-d,2);c.lineTo(0,2);c.closePath();
   c.strokeStyle='#fff';c.lineWidth=3;c.stroke();c.fillStyle=blue;c.fill();
   c.restore();
 }
 function cross(canvas,slice,enabled,title){
   const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,window.devicePixelRatio||1);
   if(!w||!h)return;
   canvas.width=w*d;canvas.height=h*d;
   const c=canvas.getContext('2d');c.scale(d,d);
   const {walk,path,water,points,fits}=slice;
   const small=w<420;
   const scale=Math.min((w-(small?50:76))/123,(h-78)/57);
   const x=m=>w/2+(m-(water[0]/2))*scale;
   const y=z=>h-38-(z-28)*scale;
   const label=(t,X,Y,colour,align='center',size=small?12:14)=>{
     c.font='600 '+size+'px system-ui';c.fillStyle=colour;c.textAlign=align;c.textBaseline='middle';
     const l=c.measureText(t).width/2+4;
     c.fillText(t,align==='center'?clamp(X,l,w-l):X,Y);
   };
   const line=(arr,ink,width=1.2,dash=[])=>{
     c.beginPath();for(const [X,Y]of arr)c.lineTo(X,Y);c.setLineDash(dash);c.lineWidth=width;c.strokeStyle=ink;c.stroke();c.setLineDash([]);
   };
   const pin=(p,col,r=4.8)=>{
     c.beginPath();c.arc(x(p[0]),y(p[1]),r,0,2*Math.PI);
     c.fillStyle=col;c.fill();c.lineWidth=1.6;c.strokeStyle='#fff';c.stroke();
   };
   const ridge=points.map(([m,z])=>[x(m),y(z)]);
   const foot=h-30;
   const grad=c.createLinearGradient(0,0,0,foot);
   grad.addColorStop(0,'#dedbc1');grad.addColorStop(1,'#8ba69a');
   c.beginPath();for(const p of ridge)c.lineTo(...p);c.lineTo(ridge.at(-1)[0],foot);c.lineTo(ridge[0][0],foot);c.closePath();
   c.fillStyle=grad;c.fill();line(ridge,'#365d55',2);
   if(enabled('highPath')){
     const p=[0,walk];
     line([[x(0),y(walk)],[x(0),y(walk)-18]],'#902854');
     label('Film walk',x(0),y(walk)-29,'#802048');pin(p,'#902854');
   }
   if(enabled('pinePath')){
     for(const [m,z]of fits)line([[x(m),y(z)-5],[x(m),y(z)+5]],'#a74e1e',1.3);
     const a=x(path[0]),b=y(path[1]);
     const dx=path[0]<45?29:7;
     const Y=Math.max(29,Math.min(y(water[1])-56,b-37));
     line([[a,b],[a+dx,Y]],'#994605',1.3);
     label('Pine Hill Path',a+dx,Y-10,'#803706');pin(path,'#994605',5.5);
   }
   if(enabled('river')){
     const xx=x(water[0]),yy=y(water[1]);
     line([[xx,yy],[xx+10,yy-16]],'#2d509a');
     label('Stream',xx+13,yy-26,'#204692');pin(water,'#224ba2');
   }
   const l=x(-6);
   line([[l,foot+9],[l,foot+14],[l+scale*20,foot+14],[l+scale*20,foot+9]],ink,1.6);
   label('20 m',l+scale*20+6,foot+14,ink,'left',12);
   label('Equal scales',w-6,foot+14,'#435463','right',12);
   canvas.setAttribute('aria-label',title+'. The path crosses about '+Math.round(walk-path[1])+' metres below the high walk and '+Math.round(path[1]-water[1])+' metres above the stream in this placement.');
 }
 window.GardenAtlas={names,bearing,stories,cross};
})();
