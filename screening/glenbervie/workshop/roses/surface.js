'use strict';
// shared surface for the opening page and the detailed study, drawn at true scale
(()=>{
 const limit=(a,l,h)=>Math.max(l,Math.min(h,a));
 const photo=new Image(), tiles=[];
 let sent=false,saved;
 function load(done){
   if(sent)return;
   sent=true;
   photo.onload=()=>{
     try{
       const el=document.createElement('canvas');
       const ctx=el.getContext('2d',{willReadFrequently:true});
       for(const k of [1,2,4,8]){
         const w=el.width=photo.width/k,h=el.height=photo.height/k;
         ctx.drawImage(photo,0,0,w,h);
         tiles.push({w,h,p:ctx.getImageData(0,0,w,h).data});
       }
     }catch(e){tiles.length=0;}
     done(tiles.length>0);
   };
   photo.onerror=()=>done(false);
   photo.src='/pictures/gardens-2025.webp';
 }
 // brightness represents slope facing a lamp above the reader's left shoulder.
 // a shallow bowl gets less light than a spur. no vegetation or depths are inferred.
 function normals(mesh,g){
   const rows=g.ny,cols=g.nx,V=mesh.nodes;
   mesh.shade=V.map(([e,n,z],i)=>{
     if(z===null)return null;
     const y=Math.floor(i/cols),x=i%cols;
     function dh(dx,dy){
       if(x+dx<0||x+dx>=cols||y+dy<0||y+dy>=rows)return 0;
       const a=V[i+dx+cols*dy][2];
       return a===null?0:(a-z)/g.step;
     }
     const E=(dh(1,0)-dh(-1,0))*.5,N=(dh(0,1)-dh(0,-1))*.5;
     const q=1/Math.hypot(E,N,1);
     let closed=0;
     for(const [u,v]of [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]]){
       let horizon=0;
       for(const k of [1,2,4,7,11])horizon=Math.max(horizon,dh(u*k,v*k)/k);
       closed+=Math.atan(horizon/Math.hypot(u,v));
     }
     return [E*q,N*q,q,closed*.125,(e-g.e)/(g.east-g.e),(g.north-n)/(g.north-g.n)];
   });
   // a vertical edge shows the extent of the survey, never a surveyed cliff.
   mesh.prisms=[];
   for(const [a,b]of mesh.sides){
     if(!mesh.shade[a]||!mesh.shade[b])continue;
     const [e,n]=V[a],[E,N]=V[b];
     const i=V.length+mesh.prisms.length*2;
     mesh.prisms.push({a,b,i,e,n,E,N});
   }
 }
 function paint(ctx,mesh,g,uv,w,h,at,s,az,tilt,usePhoto,busy){
   if(!mesh.faces.length)return false;
   const drape=usePhoto&&tiles.length>0,ratio=Math.min(busy ? .86:2,window.devicePixelRatio||1,Math.sqrt((busy?485000:2150000)/(w*h)));
   const W=Math.round(w*ratio),H=Math.round(h*ratio);
   if(W<2||H<2)return false;
   const key=[W,H,w,h,s,az,tilt,drape,uv.find(Boolean)?.[0],uv.find(Boolean)?.[1]].join('|');
   if(saved?.mesh===mesh&&saved.key===key){ctx.drawImage(saved.el,0,0,w,h);return true;}
   if(!mesh.shade)normals(mesh,g);
   const el=saved?.el||document.createElement('canvas');
   if(el.width!==W||el.height!==H){el.width=W;el.height=H;}
   const off=el.getContext('2d');
   const pixel=off.createImageData(W,H),out=pixel.data;
   const range=new Float32Array(W*H);range.fill(Infinity);
   const angle=az*Math.PI/180,co=Math.cos(angle),si=Math.sin(angle);
   // the light is fixed in the frame even when the ground turns.
   const pts=uv.map((p,i)=>{
     if(!p)return null;
     const [E,N,up,closed,u,v]=mesh.shade[i];
     const z=mesh.nodes[i][2];
     const light=(E*co-N*si)*.55-(E*si+N*co)*.46+up*.79;
     const shadow=58*(closed-.10);
     const k=limit((z-22)/68,0,1),high=Math.max(0,k-.54);
     const A=(light-.69)*86-shadow;
     const r=85+101*k+74*high+A;
     const b=128+23*k+19*high+A;
     const t=141+46*k+53*high+A;
     const lum=limit(.98+.22*(light-.66)-.19*(closed-.14),.73,1.12);
     return [p[0]*ratio,p[1]*ratio,p[2]-.00001*z,r,t,b,u,v,lum];
   });
   const tile=tiles[limit(Math.floor(Math.log2(4/(ratio*s))),0,tiles.length-1)];
   const tw=tile?.w,th=tile?.h,tex=tile?.p;
   // rasterise the two measured triangles per cell with a common depth buffer.
   function face(i,j,k,paintPhoto){
     const a=pts[i],b=pts[j],c=pts[k];
     const u=b[0]-a[0],v=c[0]-a[0],x=b[1]-a[1],y=c[1]-a[1],den=u*y-v*x;
     if(Math.abs(den)<.00001)return;
     const l=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),r=Math.min(W,Math.ceil(Math.max(a[0],b[0],c[0])));
     const top=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),bottom=Math.min(H,Math.ceil(Math.max(a[1],b[1],c[1])));
     const B=y/den,C=-x/den,d=(l+.5-a[0])/den;
     for(let py=top;py<bottom;py++){
       const dy=(py+.5-a[1])/den;
       let m=d*y-dy*v,n=dy*u-d*x;
       for(let px=l;px<r;px++,m+=B,n+=C){
         const f=1-m-n;
         if(m<-.000001||n<-.000001||f<-.000001)continue;
         const idx=py*W+px;
         const z=f*a[2]+m*b[2]+n*c[2];
         if(z>range[idx])continue;
         range[idx]=z;
         const o=4*idx;
         if(paintPhoto){
           const tx=limit((f*a[6]+m*b[6]+n*c[6])*tw-.5,0,tw-1.001),ty=limit((f*a[7]+m*b[7]+n*c[7])*th-.5,0,th-1.001);
           const ix=tx|0,iy=ty|0,j=(iy*tw+ix)*4;
           const dx=tx-ix,dy=ty-iy,lv=f*a[8]+m*b[8]+n*c[8];
           for(let ch=0;ch<3;ch++){
             const t=j+ch,tt=t+tw*4;
             out[o+ch]=lv*((1-dy)*(tex[t]*(1-dx)+tex[t+4]*dx)+dy*(tex[tt]*(1-dx)+tex[tt+4]*dx));
           }
         }else{
           // fixed, faint print grain
           const noise=((Math.imul(idx^(idx>>>5),0x45d9f3b)>>>24)-128)*.024;
           out[o]=f*a[3]+m*b[3]+n*c[3]+noise;
           out[o+1]=f*a[4]+m*b[4]+n*c[4]+noise;
           out[o+2]=f*a[5]+m*b[5]+n*c[5]+noise;
         }
         out[o+3]=255;
       }
     }
   }
   for(const {a,b,c}of mesh.faces)face(a,b,c,drape);
   for(const {a,b,i,e,n,E,N}of mesh.prisms){
     const base=(e,n)=>{const p=at(e,n,18);return [ratio*p[0],ratio*p[1],p[2],91,104,108];};
     const shade=e===E?si:co;
     const cap=p=>[p[0],p[1],p[2],154+23*shade,162+24*shade,156+19*shade];
     pts[i]=base(e,n);pts[i+1]=base(E,N);
     const A=pts[a],B=pts[b];pts[a]=cap(A);pts[b]=cap(B);
     face(i,i+1,b,false);face(i,b,a,false);
     pts[a]=A;pts[b]=B;
   }
   off.putImageData(pixel,0,0);
   saved={el,key,mesh};
   ctx.drawImage(el,0,0,w,h);
   return true;
 }
 // each chain follows one line on the december sheet. avoid bridging unsurveyed space.
 const chains=[[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18],[19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59],[60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113],[114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166],[167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207],[208,209,210,211,212,213,214,215,216,217,218,219,220],[221,222,223,224,225,226,227],[228,229,230,231,232,233,234,235,236,237,238,239,240,241,242,243,244,276,277,278,279,280,281,282,283,284,285,286,287,288],[258,259,260,261,262,263,264,265,266,267,268,269,270,271,272,273,274,275,305,306,307,308,309,310,311,312,313,314,315],[289,290,291,292,293,294,295,296,297,298,299,300,301,302,303,304,750,751,752,753,754,755],[316,317,318,319,320,321,322,323,324,325,326,327,328,329,330,331,332,333,334,335,336,337,338,339,340,341,342,343,344],[345,346,347,348,349,350,351,352,353,354,355,356,357,358,359,360,361,362,363,364,365,366,367,368,369,370,371,372,373,374,375,376,377,378,379,380,381,382],[383,384,385,386,387,388,389,390,391,392,393,394,395,396,397,398,399,400,401,402,403,404,405,406,407,408,409,410,411,412,413,414,415,416,417,418,419,420,421,422,423,424],[425,426,427,428,429,430,431,432,433,434,435,436,437,438,439,440,441,442,443,444,445,446,447,448,449,450,451,452,453,454,455,456,457,458,459,460,461,462,463,464,465,466,467,468],[469,470,471,472,473,474,475,476,477,478,479,480,481,482,483,484,485,486,487,488,489,490,491,492,493,494,495,496,497,498,499,500,501,502,503,504,505,506,507,508,509,510,511],[512,513,514,515,516,517,518,519,520,521,522,523,524,525,526,527,528,529,530,531,532,533,534,535,536,537,538,539,540,541,542,543,544,545,546,547,548],[549,550,551,552,553,554,555,556,557,558,559,560,561,562,563,564,565,566,567,568,569,570,571,572,573,574,575,576,577,578,579,580,581],[582,583,584,585,586,587,588,589,590,591,592,593,594,595,596,597,598,599,600,601,602,603,604,605,606,607,608,609,610,611,612,613,614,615,616,617,618,619,620,621,622,623,624,625,626,627],[628,629,630,631,632,633,634,635,636,637,638,639,640],[641,642,643,644,645,646,647,648,649,650,651,652,653,654,655,656,657,658,659,660,661,662],[663,664,665,666,667,668,669,670,671,672,673,674,675,676,677,678,679,680,681,682,683,684,685],[686,687,688,689,690,691,692,693,694,695,696,697,698,699,700,701,702,703,704,705,706,707,708],[709,710,711,712,713,714,715,716,717,718,719,720,721,722,723,724,725,726,727],[728,729,730,731,732,733,734],[735,736,737,738,739,740,741,742,743,744,745,746,747,748,749],[756,757,758,759,760,761,762,763,764,765],[766,767,768,769,770,771,772],[773,774,775,776,777],[778,779,780,781],[782,783,784,785,786,787],[788,789,790,791,792],[793,794,795,796,797],[798,799,800,801,802,803,804],[245,246,247,248,249,250,251,252,253,254,255,256,257],[805,806,807,808,809,810,811,812,813,814,815,816,817,818,819,820,821,822,823,824,825,826,827,828,829,830,831,832,833,834],[835,836,837,838,839,840,841,842,843,844,845,846,847,848,849,850,851,852,853,854,855,856,857,858,859,860,861,862,863,864,865,866,867,868,869,870,871,872,873,874,875,876,877,878,879,880]];
 function survey(c,points,at,w){
   if(points.length!==881)return;
   c.save();c.lineCap='round';c.lineJoin='round';
   for(const [id,row] of chains.entries()){
     const z=points[row[0]][2];
     c.lineWidth=w<520?1.05:1.55;
     c.strokeStyle=id>33?'#39566bb5':z<51?'#276b86bd':z>=76?'#80391bb3':'#ad6035b5';
     if(id>=34)c.setLineDash([4,3]);
     c.beginPath();
     for(const i of row){const [u,v]=at(...points[i]);c.lineTo(u,v);}
     c.stroke();
   }
   c.restore();
 }
 window.GardenSurface={load,paint,survey};
})();
