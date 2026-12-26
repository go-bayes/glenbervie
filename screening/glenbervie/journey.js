'use strict';

(() => {
  // independent landmarks follow the shots. a dissolve has no single direction.
  const chapters = {
    gully: [
      [0,'Bowen Street end of Anderson Park','The old path ran well below today’s grass, near the pavilion. Look for the cottage high among the trees.'],
      [8,'Looking back towards the road','The camera turns. The old road crossed the hollow near the bend in today’s Bowen Street.'],
      [21,'Facing into the garden again','The track heads towards the site of the Rose Garden. Look up for the two white gables.'],
      [32,'A change of viewpoint','The next shot begins farther along the gully. The two views overlap here.'],
      [34,'Below the playing field','The camera is farther along the old path. Earth now fills this part of the gully.'],
      [70,'Looking up to the cottage','The two white gables belong to the ranger’s cottage, which still stands above the garden.'],
      [101,'Anderson Park today','The film returns to the grass. Look for the same white gables among the trees.']
    ],
    'pine-hill': [
      [0,'Above the Rose Garden','The camera starts on Pine Hill, west of today’s fountain, and heads towards the Herb Garden steps.'],
      [46,'Near the Herb Garden steps','The old photograph looks along a ridge that once reached out above part of Anderson Park.'],
      [72,'Beyond the photograph','The walk continues along the reconstructed ridge, onto ground cut away to make the park.'],
      [116,'On the Tinakori side','The path dips off the crest towards Tinakori Road, then turns towards the harbour.'],
      [176,'High above the field','This is one possible view towards the harbour. The painter’s exact position is unknown.'],
      [197.17,'The painted view','The walk ends with a painting attributed to Harry Gore. Look for the little observatory on the nearer ridge.']
    ],
    'glenbervie-road': [
      [0,'From town towards Tinakori Road','This part of the journey follows an earlier course of today’s Bowen Street. The road has changed width, line and level.'],
      [24,'Above the pavilion end of the park','The road bends above the entrance to Honeyman’s Gully. Today the playing field lies beside the bend.'],
      [31,'Looking into Honeyman’s Gully','The camera turns towards the trees. The gully walk begins just below this stretch of road.'],
      [55,'Back along the road','The drive continues towards Tinakori Road. The playing field is on the left today.'],
      [64,'Through the cutting','The road passes through the old western ridge, beside the north-western corner of today’s park.'],
      [93,'Tinakori Road','The climb ends at the junction with Tinakori Road, where Bowen Street meets it today.']
    ]
  };

  // north up. local easting and northing share the park model’s metre grid.
  function plan() {
    return `<svg viewBox="24 4 451 405" role="img" aria-label="Approximate camera route on a modern plan of Anderson Park. North is up.">
      <rect x="24" y="4" width="451" height="405" fill="#edece1"/>
      <path d="M25 407V274L139 166 190 138 321 192 340 259 208 409Z" fill="#ccd8bf"/>
      <path d="M40 410 98 333 110 286 149 235 173 257 123 408ZM259 412l60-96 57 35-15 58" fill="#b4c7a6"/>
      <g class="street">
        <path d="M24 284 181 121 292 5M181 121Q228 142 303 172Q334 186 347 169L435 8"/>
        <path d="M90 0 175 87M26 120 83 179M172 120 68 15M355 187 412 244M314 237 396 358 461 394"/>
      </g>
      <path d="M131 202 184 153 310 209 310 231 317 232 250 301 132 213Z" fill="#a2bf97" stroke="#7b9e71" stroke-width="2"/>
      <g fill="none" stroke="#f8f8ed" stroke-width="1.6" transform="rotate(36 225 227)">
        <rect x="156" y="190" width="134" height="74"/><path d="M223 190v74"/><circle cx="223" cy="227" r="11"/>
      </g>
      <g fill="none" stroke="#fffdf4" stroke-width="5"><path d="M117 260 149 278 205 320 236 341"/><circle cx="184" cy="314" r="29"/><circle cx="184" cy="314" r="15"/></g>
      <path fill="#80583e" d="M310 212h13v17h-13ZM131 375h12v10h-12Z"/>
      <circle fill="#427e8a" cx="184" cy="314" r="5"/>
      <path stroke="#203b34" stroke-width="3" d="M116 250h10m-10 5h10m-10 5h10"/>
      <g class="cartography">
        <text x="53" y="227" transform="rotate(-46 53 227)">Tinakori Rd</text>
        <text x="208" y="116" transform="rotate(21 208 116)">Bowen St</text>
        <text x="241" y="216" text-anchor="middle" class="lawn">Anderson</text>
        <text x="241" y="235" text-anchor="middle" class="lawn">Park</text>
        <text x="337" y="231">Pavilion</text>
        <text x="105" y="259" text-anchor="end">Steps</text>
        <text x="221" y="336">Rose Garden</text>
        <text x="151" y="389">Cottage</text>
        <text x="60" y="70" text-anchor="middle">N</text>
      </g>
      <path d="M60 16 50 48 60 42 70 48Z" fill="#1b363a"/>
      <path class="path-base"/><path class="path-line"/>
      <g class="camera"><path class="bearing" d="M0-35 11-5 0-10 -11-5Z" fill="#a62b17" stroke="#fff" stroke-width="2"/><circle r="7.5" fill="#a62b17" stroke="white" stroke-width="3"/></g>
    </svg>
    <p class="map-key"><span aria-hidden="true">↑</span> Camera facing · Approximate route on today’s streets and park</p>`;
  }
  function drawPath(map,track) {
    const data=track.points.map(([t,x,y],i)=>{
      const move=!i || track.breaks?.some(([a,b])=>track.points[i-1][0]<=a && t>=b);
      return (move?'M':'L')+x+' '+(905-y);
    }).join(' ');
    map.querySelectorAll('.path-base,.path-line').forEach(p=>p.setAttribute('d',data));
  }

  function position(map,track,t) {
    const dot=map.querySelector('.camera');
    const gap=track.breaks?.some(([a,b])=>t>=a && t<b);
    const points=track.points;
    const end=t>points.at(-1)[0];
    dot.style.display=(gap || end)?'none':'';
    map.querySelector('.map-key').textContent=gap ? 'The camera changes here. The gap marks the two shots.' :
      end ? 'The line ends where the reconstructed journey finishes.' : 'The arrow shows where the camera faces. The route is approximate.';
    if (gap || end) return;
    const index=Math.max(0,points.findIndex(p=>p[0]>=t));
    const [s,x,y,,a]=points[Math.max(0,index-1)];
    const [u,X,Y,,b]=points[index];
    const r=u===s ? 0 : (t-s)/(u-s);
    const heading=a===null || b===null ? null : a+r*((b-a+540)%360-180);
    dot.querySelector('.bearing').style.display=heading===null?'none':'';
    dot.setAttribute('transform','translate('+(x+(X-x)*r)+' '+(905-y-(Y-y)*r)+') rotate('+(heading||0)+')');
  }

  let tracks;
  function loadTracks() {
    if (!tracks) tracks=fetch('/workshop/roses/routes.json').then(r=>{
      if (!r.ok) throw Error('Route unavailable');
      return r.json();
    }).then(data=>data.tracks);
    return tracks;
  }

  let preference='text';
  const guides=[];
  for (const reel of document.querySelectorAll('.reel')) {
    const id=reel.id;
    const movie=reel.querySelector('video');
    const panel=reel.querySelector('.bearings');
    const wrap=panel.querySelector('.cue-body');
    const map=panel.querySelector('.cue-map');
    const heading=panel.querySelector('.cue-text b');
    const body=panel.querySelector('.cue-text p');
    const trace=reel.querySelector('.route-links a');
    const buttons=[...panel.querySelectorAll('[data-guide]')];
    const choices=chapters[id];
    const duration={gully:121.5,'pine-hill':210.167,'glenbervie-road':105}[id];
    let time=0,active=-1,track;
    // the native player can show place cues in full screen, too.
    if (movie.addTextTrack && window.VTTCue) {
      const subtitles=movie.addTextTrack('subtitles','Present-day landmarks','en-NZ');
      subtitles.mode='hidden';
      choices.forEach(([start,name,text],i)=>{
        const finish=choices[i+1]?.[0] ?? duration;
        subtitles.addCue(new VTTCue(start,Math.min(finish,start+7),name));
      });
      subtitles.mode='disabled';
    }
    function setTime(t) {
      time=t;
      let index=0;
      while (index+1<choices.length && choices[index+1][0]<=t) index++;
      if (index!==active) {
        active=index;
        heading.textContent=choices[index][1];
        body.textContent=choices[index][2];
      }
      trace.setAttribute('href','/workshop/roses/?film='+id+'&t='+Number(Math.min(t,duration-.05).toFixed(2))+'#land');
      if (track && !map.hidden && preference==='map') position(map,track,t);
    }
    function mode(selected) {
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.guide===selected)));
      wrap.hidden=selected==='off';
      map.hidden=selected!=='map';
      reel.classList.toggle('map-on',!map.hidden);
      if (map.hidden) return;
      if (track) {position(map,track,time);return}
      map.textContent='Loading the route…';
      loadTracks().then(all=>{
        track=all.find(t=>t.id===id);
        map.innerHTML=plan();
        drawPath(map,track);
        position(map,track,time);
      }).catch(()=>{
        track=null;
        tracks=null;
        map.textContent='The map couldn’t load. The landmarks are described below.';
      });
    }
    guides.push(mode);
    panel.querySelector('[role="group"]').hidden=false;
    buttons.forEach(b=>b.onclick=()=>{
      preference=b.dataset.guide;
      guides.forEach(fn=>fn(preference));
      if (preference!=='off') requestAnimationFrame(()=>{
        if (matchMedia('(max-width:740px)').matches) alignTop(movie);
        else if (preference==='map') alignTop(reel);
      });
    });
    function follow() {
      if (!reel.hidden && !reel.closest('#films').hidden) setTime(movie.currentTime);
    }
    for (const event of ['timeupdate','seeked','seeking','ended']) movie.addEventListener(event,follow);
    function saveTime() {
      if (reel.hidden || reel.closest('#films').hidden || !movie.paused || !movie.readyState) return;
      const url=new URL(location.href);
      if (movie.currentTime>0 && !movie.ended) url.searchParams.set('t',Number(movie.currentTime.toFixed(2)));
      else url.searchParams.delete('t');
      url.hash=id;
      if (url.href!==location.href) {
        try {history.replaceState(history.state,'',url.href)} catch { /* a local file viewer may limit url changes */ }
      }
    }
    movie.addEventListener('pause',saveTime);
    movie.addEventListener('seeked',saveTime);
    trace.addEventListener('click',()=>{
      movie.pause();
      saveTime();
    });
    function visit() {
      if (reel.hidden || reel.closest('#films').hidden) return;
      const requested=Number(new URLSearchParams(location.search).get('t'));
      setTime(requested>0 && requested<duration ? requested : movie.currentTime);
    }
    document.addEventListener('visit',visit);
    visit();
  }
})();
