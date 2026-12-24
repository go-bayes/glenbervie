"use strict"
const $=id=>document.getElementById(id), z=v=>Number(v).toFixed(1)
const readings=[
  'Set both houses aside. The cathedral and road put us on the shoulder. The roofs are predicted a little too far left and low.',
  'Add the faint skyline. The two roofs now come closer to the right places. This makes a good place to start looking on the ground.',
  'Use both house positions as well. We move towards the cottage. Even this fit puts the two roofs closer together than they appear in the photograph.',
  'We can also get a close match from the line traced as Junction Path. The bend comes too far left. The path is worth a look and its precise alignment remains uncertain.',
  'Try standing at the cottage. Even after adjusting the camera, the bend falls well to the left of its mark. The cathedral, bend and houses work better higher up.',
  'Stand at the photographic pause in the Pine Hill film. The bend slides too far right and both buildings move well away from their marks. This view is probably from farther back along the ridge.'
]
const obs=[[726,1233],[810,931],[906,895],[1923,877],[2313,894]]
let current=1, mode=0
const views=['Ridge','Crossing','Houses','Roof','Full scan']
const captions=['Look from the flat road on the left to the church tower above it, then across to the two roofs on the right.','Trace the second strip coming up behind the embankment. Look for the church tower at upper right.','The larger Wesley Road roof is on the left. Ward’s survey shows a smaller building nearby. Trees hide much of both walls.','The ranger’s cottage lies far closer to the camera. The ellipse shows where to look for its roof, using the selected camera.','The complete scan, including the washed-out sky and foreground. The dark mass below the houses matters as much as the skyline.']
function buttons(id,items,select,index){
 $(id).replaceChildren(...items.map((v,i)=>{let b=document.createElement('button');b.textContent=v;b.type='button';b.setAttribute('aria-pressed',i===index);b.onclick=()=>{select(i);$(id).children[i].focus({preventScroll:true})};return b}))
}
function line(a,b,c,w,d=''){return '<line x1="'+a[0]+'" x2="'+b[0]+'" y1="'+a[1]+'" y2="'+b[1]+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>'}
function dot(a,r,c,edge='#fff',width=4){return '<circle cx="'+a[0]+'" cy="'+a[1]+'" r="'+r+'" stroke="'+edge+'" stroke-width="'+width+'" fill="'+c+'"/>'}
function label(x,y,t,size=24,c='#202d3a',align='start'){return '<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="600" fill="'+c+'" text-anchor="'+align+'" stroke="#f7f8f5" stroke-width="6" stroke-linejoin="round" paint-order="stroke">'+t+'</text>'}
function draw(){
 let t=m.trials[current],g=t.gable
 let crop=g?Math.max(0,Math.min(1967,g[0][0]-550)):1550
 let box=[[0,620,3067,1100],[0,810,1070,760],[1516,701,1137,637],[crop,1050,1100,895],[0,0,3067,2038]][mode]
 $('photo').setAttribute('viewBox',box.join(' '))
 let s=box[2]/3067,a='',scale=mode===0||mode===4?1:.54
 for(const o of obs)a+=dot(o,36*scale,'none','#222',12*scale)+dot(o,36*scale,'none','#f5c744',8*scale)
 for (let [x,y] of [t.bend,...t.church,t.roof1,t.roof2]){
    let r=25*scale
    for(let [c,w]of [['#fff',17],['#006195',10]])a+=line([x-r,y],[x+r,y],c,w*scale)+line([x,y-r],[x,y+r],c,w*scale)
 }
 let roofIn=g&&g[0][0]>0&&g[0][0]<3067&&g[0][1]<2038
 if(roofIn) a+='<ellipse cx="'+g[0][0]+'" cy="'+(g[0][1]+g[1][1])/2+'" rx="'+Math.min(339,15500/t.near)+'" ry="153" fill="none" stroke="white" stroke-width="7" stroke-dasharray="21 19"/>'
 $('pins').innerHTML=$('marks').checked?a:''
 $('caption').textContent=mode===3&&!roofIn?(g?'The selected trial puts the cottage outside this part of the view.':'A viewer standing at the cottage cannot test its own roof.'):captions[mode]
 buttons('views',views,i=>{mode=i;draw()},mode)
 buttons('cases',m.trials.map(v=>v.name),i=>{current=i;draw()},current)
 let r=mk(t.xy), c=mk(m.front),off=r[1]<24
 let rshow=off?[r[0],30]:r
 let u=mk(t.at550),slope=(u[0]-r[0])/(u[1]-r[1])
 let a1=off?'':line(r,[r[0]-r[1]*slope,0],'#b64d28',5)+line(r,c,'#344552',3,'6 9')
 let spread=m.trials.slice(0,3).map(q=>dot(mk(q.xy),6,'#2e6486','#fff',2)).join('')
 $('stations').innerHTML=a1+spread+dot(mk(m.druid),10,'#202d3a')+dot(c,10,'#202d3a')+dot(mk(m.start),10,'#202d3a')+
  label(85,484,'Druid Hill',25)+label(593,355,'Cottage',24)+label(349,50,'Pine walk start',23,'#202d3a','end')+
  dot(rshow,12,'#b64d28')+(off?label(r[0]+18,38,'↑  To Pine Hill',21):'')
 $('tag').textContent='Test '+(current+1)+' of 6  ·  '+t.name
 $('metrics').textContent=current===4?'At the modern front edge':t.near+' m from the cottage · looking '+Math.round(t.camera[3])+'° from grid north'
 $('result').textContent=readings[current]
 $('numbers').innerHTML=[['Druid Hill mark',t.druid+' m away'],['Pine walk start',t.start+' m away'],['Nearest track',t.path[2]+' · '+Math.round(t.path[0])+' m'],['Modelled eye',z(t.camera[2])+' m above datum']].map(v=>'<dt>'+v[0]+'</dt><dd>'+v[1]+'</dd>').join('')
 $('maphint').innerHTML=(off?'Pine Hill is beyond the top of the plan. ':'Red is the trial camera. The thin dotted line runs to the cottage. ')+ 'The three small dots are the first three fits. Distances are horizontal. <a href="https://www.openstreetmap.org/?mlat='+t.latlon[0]+'&amp;mlon='+t.latlon[1]+'#map=18/'+t.latlon[0]+'/'+t.latlon[1]+'">Approximate point on today’s map</a>.'
}
function mk(a){return [4*(a[0]+15),4*(599-a[1])]}
function poly(pts,c,w,dash=''){return '<polyline points="'+pts.map(a=>a.join(',')).join(' ')+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'}
let trails=''
for(let q of Object.values(m.today))trails+=poly(q.map(mk),'#345a78',4)
for(let q of Object.values(m.old))trails+=poly(q.map(mk),'#fff7e3',6,'11 10')+poly(q.map(mk),'#995216',3,'11 10')
$('paths').innerHTML=trails+line([28,105],[28,45],'#242c35',4)+label(28,33,'N',22,'#232d37','middle')+line([36,539],[136,539],'#232d37',6)+label(146,547,'25 m',22)
$('audit').innerHTML='<tr><th>Observed</th><td>726</td><td>1,923</td><td>2,313</td></tr>'+m.trials.map(t=>'<tr><td>'+t.name+'</td><td>'+[t.bend,t.roof1,t.roof2].map(d=>Math.round(d[0])).join('</td><td>')+'</td></tr>').join('')
function section(){
 let p=m.trials[1].diag,h=z=>292-3*(z-10),x=i=>56+i*1.78
 let path=a=>a.map((z,i)=>[x(i),h(z)]),i=p.pick
 let s=''
 for(let y of [20,40,60,80])s+=line([56,h(y)],[700,h(y)],'#d3d7dc',1)+label(44,h(y)+6,y,18,'#5a666f','end')
 s+=poly(path(p.now),'#115582',6)+poly(path(p.old),'#77664e',4,'9 7')+poly(path(p.line),'#bd4723',3)
 s+=line([x(i),h(p.line[i])],[x(i),h(p.now[i])],'#bd4723',6)+dot([x(i),h(p.now[i])],6,'#bd4723','#fff',2)
 s+=label(54,32,'Camera',21)+label(684,136,'Anderson Park',22,'#115582','end')+label(518,267,'1902',21,'#77664e')+label(703,245,'Road',20,'#ab3518','end')
 s+=label(56,321,'0 m',19)+label(686,321,Math.round(p.length)+' m',19,'#23334a','end')+label(312,75,'Sightline',20,'#ab3518')
 $('section').innerHTML=s
 $('finding').textContent='About '+Math.round(p.station/10)*10+' metres out from the camera, the new ground rises about '+Math.round(-p.delta)+' metres above the line to the old road.'
}
$('marks').onchange=draw
draw();section()

// both views retain the catalogue scans' proportions. the drawing marks were measured on a different enlargement.
const sheetPoint=(x,y)=>[.565898*x-.000103*y-1.791,.000103*x+.565898*y+9.89];
const gold='#ffcf50',navy='#214982',ink='#171d29',halo='#f7f9ff';
function ring(p,r){
 return dot(p,r,'none',ink,.31*r)+dot(p,r,'none',gold,.185*r)
}
function plus([x,y],r){
 const stroke=(c,k)=>line([x-r,y],[x+r,y],c,k)+line([x,y-r],[x,y+r],c,k)
 return stroke(halo,.5*r)+stroke(navy,.26*r)
}
function pictureMarks(){
 const show=$('pairMarks').checked;
 $('photolabels').innerHTML=show?ring(obs[3],42)+ring(obs[4],42)+plus(obs[2],46):'';
 $('artlabels').innerHTML=show?ring(sheetPoint(1130,965),13)+ring(sheetPoint(1320,1015),13)+plus(sheetPoint(1370,812),12):'';
}
$('pairMarks').onchange=pictureMarks;
pictureMarks();
const trial=m.sketch.Shoulder, camera=m.sketch.Wesley;
const plates=[
 ['Thorndon',[18,16,1069,761],'Follow the two gold rings to St Mary’s. The crosses show where the two roofs would fall from the southern trial point. We lined up the church, harbour and hills before drawing the crosses.'],
 ['Two roofs',[489,369,458,296],'The drawing puts the broad roof left of the west gable and the small one below the nave. The crosses fall a little to the left and low. We could be looking at the same pair.'],
 ['Left bank',[50.36,450.85,398.28,299.33],'The small roof in the ring is near the foot of the bank. The cross tests a rectangle in Ward’s 1891 survey. The shape, height and use of that building are unknown.'],
 ['Karori Road',[1091,19.56,904,609],'The second picture looks across old Karori Road, now Glenmore Street. The high ground falls to the right. We would look north from the western walks, perhaps near Kiwi Path or West Path. We haven’t matched a railing or a house.'],
 ['Whole sheet',[0,0,2000,1467],'Four views of the garden. The first looks towards Thorndon, the second over Karori Road, the third towards Karori and the fourth at the main entrance on Tinakori Road.']
]
let plate=0;
function displayPlate(){
 let [name,box,words]=plates[plate],radius=plate===0?16:11;
 $('print').setAttribute('viewBox',box.join(' '));
 $('print').setAttribute('aria-label',name+'. '+words);
 $('sheetCaption').textContent=words;
 let a='';
 if(plate<=1){
  a+=ring(sheetPoint(1130,965),radius)+ring(sheetPoint(1320,1015),radius);
  for(let xy of trial.roofs)a+=plus(sheetPoint(...xy),radius*.92)
 }else if(plate===2){
  a+=ring(sheetPoint(600,1089),12)+plus(sheetPoint(637,1058),10);
 }
 $('drawingMarks').innerHTML=$('showDrawing').checked?a:'';
 $('showDrawing').parentElement.hidden=plate>2;
 buttons('plates',plates.map(x=>x[0]),i=>{plate=i;displayPlate()},plate)
}
$('showDrawing').onchange=displayPlate;
displayPlate();
// the bearing display is a plan calculation. it makes no claim about intermediate visibility.
const pos=(x,y)=>[64+(x-5)*1.08,419-(y-270)*1.08]
const point=p=>pos(...p)
const ray=(a,b,q)=>[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q]
const bearing=(p,t)=>Math.atan2(t[0]-p[0],t[1]-p[1])*180/Math.PI
const shift=$('metres'), marks=m.targets;
function plan(p){
 let q=point(p),from=point(camera.xy),to=point(trial.xy),c=point(m.front);
 let l=point(marks.big),s=point(marks.small),church=point(marks.church);
 let top=ray(q,church,(q[1]-14)/(q[1]-church[1]));
 let a='';
 for(let k=0;k<=350;k+=50){
   a+=line(pos(k,300),pos(k,650),'#d7deeb',1)+line(pos(0,k+300),pos(350,k+300),'#d7deeb',1)
 }
 a+=line(from,to,'#707d91',3,'5 6')+line(q,l,'#aa7217',2.7)+line(q,s,'#aa7217',2.7)+line(q,top,navy,3);
 a+=dot(l,7,gold,ink,2)+dot(s,7,gold,ink,2)+dot(from,7,ink)+dot(to,7,ink)+dot(c,6,'#505a6b');
 a+=label(428,82,'Broad',18)+label(430,116,'Small',18);
 a+=label(176,126,'Cottage',18)+label(61,193,'Photo',19)+label(183,393,'Drawing trial',19);
 a+=label(top[0]+(top[0]<300?27:-31),30,'To St Mary’s',18,navy,top[0]<300?'start':'end');
 a+=line([31,84],[31,37],ink,3)+label(31,27,'N',18,ink,'middle');
 a+=line([30,427],[138,427],ink,4)+label(84,415,'100 m',18,ink,'middle');
 a+=dot(q,11,'#a74324',halo,3);
 $('north').innerHTML=a;
}
function move(v){
 shift.value=v;let walked=+shift.value;
 $('walked').textContent=walked+' m';
 let p=ray(camera.xy,trial.xy,walked/192);
 const tower=bearing(p,marks.church);
 const rel=target=>bearing(p,marks[target])-tower;
 const g=rel('west'),u=rel('big'),w=rel('small');
 const xx=theta=>128+theta*18;
 const at=x=>Math.abs(x)<.05?'Level':Math.abs(x).toFixed(1)+'° '+(x<0?'left':'right');
 let a='';
 for(let row of [96,172]){
   a+=line([34,row],[618,row],'#c1c9d6',2)
 }
 a+='<rect x="'+xx(g)+'" y="53" width="'+(xx(0)-xx(g))+'" height="151" fill="#d8e3f6"/>';
 a+=line([128,46],[128,204],navy,3)+label(128,27,'Tower',22,navy,'middle');
 a+=line([xx(g),55],[xx(g),204],'#7389a8',1.6,'3 3');
 for(let [k,x,name] of [[96,u,'Broad roof'],[172,w,'Small roof']]){
   a+=dot([xx(x),k],12,gold,ink,3);
   a+=label(xx(x)+(x>12?-26:26),k+7,name+' · '+at(x),23,ink,x>12?'end':'start')
 }
 $('parallax').innerHTML=a;
 $('order').textContent=u<0&&w<0?'Both roofs are left of the tower, as in the drawing.':u<0?'The broad roof has crossed. The small roof is still on the right.':'Both roofs are right of the tower, as in the photograph.';
 $('parallax').setAttribute('aria-label','Broad roof '+at(u)+'. Small roof '+at(w)+'.')
 shift.setAttribute('aria-valuetext',walked+' metres. Broad roof '+at(u)+'. Small roof '+at(w)+'.')
 $('west').setAttribute('aria-pressed',walked===0);
 $('south').setAttribute('aria-pressed',walked===192);
 plan(p)
}
$('west').onclick=()=>move(0);
$('south').onclick=()=>move(192);
shift.oninput=()=>move(shift.value);
move(shift.value);
