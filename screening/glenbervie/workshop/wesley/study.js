"use strict"
const $=id=>document.getElementById(id), z=v=>Number(v).toFixed(1)
const readings=[
  'Leave out the far shore, the hills and both houses. The cathedral and road put us on the slope above the cottage. The broad roof lands almost on its mark. The smaller one comes out too low.',
  'Add the far shore and the faint skyline. The camera moves about three metres. The broad roof lands a little too far left and low. The smaller one is still too low. This makes a good place to start looking on the ground.',
  'Use the broad roof as well. We move about three metres towards the cottage and that roof fits closely. The smaller one still comes out too low. That building has probably changed since.',
  'We can also get a close match from the line traced as Junction Path. The bend comes a little too far left. The path is worth a look and its precise alignment remains uncertain.',
  'Try standing at the cottage. Even after adjusting the camera, the bend falls well to the left of its mark. The cathedral, bend and houses work better higher up.',
  'Stand at the photographic pause in the Pine Hill film. The bend slides too far right and both buildings move well away from their marks. This view is probably from farther back along the ridge.'
]
const obs=[[737,1233],[808,936.5],[905.5,888],[1935.4,874.7],[2313,894]]
let current=1, mode=0
const views=['Ridge','Crossing','Houses','Roof','Full scan']
const captions=['Look from the pale line on the left to the church tower above it, then across to the two roofs on the right.','Trace the second strip coming up behind the embankment. Look for the church tower at upper right.','We think the larger roof on the left belongs to a house on Wesley Road. Ward’s survey shows a smaller building nearby. Trees hide much of both walls.','The ranger’s cottage lies far closer to the camera. The ellipse shows where to look for its roof, using the selected camera.','The complete scan, including the washed-out sky and foreground. The dark mass below the houses matters as much as the skyline.']
function buttons(id,items,select,index){
 $(id).replaceChildren(...items.map((v,i)=>{let b=document.createElement('button');b.textContent=v;b.type='button';b.setAttribute('aria-pressed',i===index);b.onclick=()=>{select(i);$(id).children[i].focus({preventScroll:true})};return b}))
}
function line(a,b,c,w,d=''){return '<line x1="'+a[0]+'" x2="'+b[0]+'" y1="'+a[1]+'" y2="'+b[1]+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>'}
function dot(a,r,c,edge='#fff',width=4){return '<circle cx="'+a[0]+'" cy="'+a[1]+'" r="'+r+'" stroke="'+edge+'" stroke-width="'+width+'" fill="'+c+'"/>'}
function ring(a,r){return dot(a,r,'none','#222',r/3)+dot(a,r,'none','#f5c744',r*2/9)}
function label(x,y,t,size=24,c='#202d3a',align='start'){return '<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="600" fill="'+c+'" text-anchor="'+align+'" stroke="#f7f8f5" stroke-width="6" stroke-linejoin="round" paint-order="stroke">'+t+'</text>'}
function draw(){
 let t=m.trials[current],g=t.gable
 let crop=g?Math.max(0,Math.min(1967,g[0][0]-550)):1550
 let box=[[0,640,3067,1132],[0,810,1070,760],[1516,701,1137,637],[crop,1050,1100,895],[0,0,3067,2038]][mode]
 $('photo').setAttribute('viewBox',box.join(' '))
 let s=box[2]/3067,a='',scale=mode===0||mode===4?1:.54
 for(const o of obs)a+=ring(o,36*scale)
 for (let [x,y] of [t.bend,...t.church,t.roof1,t.roof2]){
    let r=25*scale
    for(let [c,w]of [['#fff',17],['#006195',10]])a+=line([x-r,y],[x+r,y],c,w*scale)+line([x,y-r],[x,y+r],c,w*scale)
 }
 let roofIn=g&&g[0][0]>0&&g[0][0]<3067&&g[0][1]<2038
 if(roofIn) a+='<ellipse cx="'+g[0][0]+'" cy="'+(g[0][1]+g[1][1])/2+'" rx="'+Math.min(339,15500/t.near)+'" ry="153" fill="none" stroke="white" stroke-width="7" stroke-dasharray="21 19"/>'
 $('pins').innerHTML=$('marks').checked?a:''
 let words=captions[mode]
 if(mode===3&&!roofIn)words=g?'The selected trial puts the cottage outside this part of the view.':'A viewer standing at the cottage cannot test its own roof.'
 else if(mode===3&&!$('marks').checked)words='The shrubs below the houses could hide the cottage. Show marks to see where the model places its roof.'
 $('photo').setAttribute('aria-label',views[mode]+'. '+words)
 if($('caption').textContent!==words)$('caption').textContent=words
 buttons('views',views,i=>{mode=i;draw()},mode)
 buttons('cases',m.trials.map(v=>v.name),i=>{current=i;draw()},current)
 let r=mk(t.xy), c=mk(m.front),off=r[1]<24
 let rshow=off?[r[0],30]:r
 let u=mk(t.at550),slope=(u[0]-r[0])/(u[1]-r[1])
 let a1=off?'':line(r,[r[0]-r[1]*slope,0],'#b64d28',5)+line(r,c,'#344552',3,'6 9')
 let spread=m.trials.slice(0,3).filter(q=>q!==t).map(q=>dot(mk(q.xy),6,'#2e6486','#fff',2)).join('')
 $('stations').innerHTML=a1+dot(mk(m.druid),10,'#202d3a')+dot(c,10,'#202d3a')+dot(mk(m.start),10,'#202d3a')+
  label(85,484,'Druid Hill',25)+label(593,355,'Cottage',24)+label(349,50,'Pine walk start',23,'#202d3a','end')+
  dot(rshow,12,'#b64d28')+spread+(off?label(r[0]+18,38,'↑ Pine Hill',21):'')
 $('tag').textContent='Test '+(current+1)+' of 6  ·  '+t.name
 $('metrics').textContent=current===4?'At the modern front edge':t.near+' m from the cottage · looking '+Math.round(t.camera[3])+'° from grid north'
 $('result').textContent=readings[current]
 $('numbers').innerHTML=[['Druid Hill mark',t.druid+' m away'],['Pine walk start',t.start+' m away'],['Nearest track',t.path[2]+' · '+Math.round(t.path[0])+' m'],['Modelled eye',z(t.camera[2])+' m above datum']].map(v=>'<dt>'+v[0]+'</dt><dd>'+v[1]+'</dd>').join('')
 $('maphint').innerHTML=(off?'Pine Hill is beyond the top of the plan. ':'Red is the trial camera. The thin dotted line runs to the cottage. ')+ 'Small blue dots mark the other leading positions. Distances are horizontal. <a href="https://www.openstreetmap.org/?mlat='+t.latlon[0]+'&amp;mlon='+t.latlon[1]+'#map=18/'+t.latlon[0]+'/'+t.latlon[1]+'">Approximate point on today’s map</a>.'
}
function mk(a){return [4*(a[0]+15),4*(599-a[1])]}
function poly(pts,c,w,dash=''){return '<polyline points="'+pts.map(a=>a.join(',')).join(' ')+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'}
let trails=''
for(let q of Object.values(m.today))trails+=poly(q.map(mk),'#345a78',4)
for(let q of Object.values(m.old))trails+=poly(q.map(mk),'#fff7e3',6,'11 10')+poly(q.map(mk),'#995216',3,'11 10')
$('paths').innerHTML=trails+line([28,105],[28,45],'#242c35',4)+label(28,33,'N',22,'#232d37','middle')+line([36,539],[136,539],'#232d37',6)+label(146,547,'25 m',22)
$('audit').innerHTML='<tr><th>Observed</th><td>737</td><td>1,935</td><td>2,313</td></tr>'+m.trials.map(t=>'<tr><td>'+t.name+'</td><td>'+[t.bend,t.roof1,t.roof2].map(d=>Math.round(d[0])).join('</td><td>')+'</td></tr>').join('')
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
 $('finding').textContent='About '+Math.round(p.station/10)*10+' metres out from the camera, the new ground rises about '+String(Math.round(-2*p.delta)/2).replace('.5','½')+' metres above the line to the old road.'
}
$('marks').onchange=draw
draw();section()


// both views retain the catalogue scans' proportions. the drawing marks were measured on a different enlargement.
const sheetPoint=(x,y)=>[.565898*x-.000103*y-1.791,.000103*x+.565898*y+9.89];
function pictureMarks(){
 const show=$('pairMarks').checked;
 $('photolabels').innerHTML=show?ring(obs[2],46):'';
 $('artlabels').innerHTML=show?ring(sheetPoint(1370,812),12):'';
}
$('pairMarks').onchange=pictureMarks;
pictureMarks();
const plates=[
 ['Thorndon',[18,16,1069,761],'Find the square tower above the trees. Follow the shoreline out towards the harbour. The artist shows more of the slope than we can see in the photograph.'],
 ['The tower',[489,369,458,296],'Find the west gable and the top of the square tower behind the trees. Use the distance between them to judge how far it is to the water.'],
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
 if(plate<=1)a=ring(sheetPoint(1370,812),radius);
 $('drawingMarks').innerHTML=$('showDrawing').checked?a:'';
 $('showDrawing').parentElement.hidden=plate>1;
 buttons('plates',plates.map(x=>x[0]),i=>{plate=i;displayPlate()},plate)
}
$('showDrawing').onchange=displayPlate;
displayPlate();

function accessStudy(){
 // paired shares within five metres, in per cent, for uniform and 15, 5 and 2 metre decay
 const shares=[
  [[39.9,30.7],[50.4,37.9],[66.0,52.1],[82.4,72.2]],
  [[10.8,29.6],[28.1,38.0],[52.7,55.5],[75.3,81.8]]
 ]
 const assumptions=[
  'Every patch of ground starts with equal weight.',
  'A walk nearby helps, even from 15 metres away.',
  'Weight falls away more quickly, over about 5 metres.',
  'Give the most weight to spots right beside the path.'
 ]
 let walks=0,strength=0
 function update(){
  for(const [id,choice] of [['walkSet',walks],['preference',strength]]){
   Array.from($(id).children).forEach((b,i)=>b.setAttribute('aria-pressed',i===choice))
  }
  $('accessAssumption').textContent=assumptions[strength]
  $('shareTitle').textContent='Share of weight within 5 m of '+(walks?'Junction Path':'a mapped walk')
  const [prior,photo]=shares[walks][strength]
  $('priorShare').textContent=Math.round(prior)+'%'
  $('photoShare').textContent=Math.round(photo)+'%'
  $('priorBar').setAttribute('width',prior)
  $('photoBar').setAttribute('width',photo)
 }
 buttons('walkSet',['Mapped walks','Junction only'],i=>{walks=i;update()},walks)
 buttons('preference',['None','Slight','Moderate','Strong'],i=>{strength=i;update()},strength)
 update()
 $('accessControls').hidden=false
}
accessStudy()
