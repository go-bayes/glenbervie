'use strict';
const reels = [...document.querySelectorAll('.reel')];
const picker = document.querySelector('.programme nav');
const links = [...picker.querySelectorAll('a')];
function show(hash) {
  const selected = reels.find(r => '#' + r.id === hash);
  if (!selected && !['', '#films'].includes(hash)) return false;
  const visible = selected || reels[0];
  for (const reel of reels) {
    if (reel !== visible) reel.querySelector('video').pause();
    reel.hidden = reel !== visible;
  }
  for (const link of links) {
    if (link.hash === '#' + visible.id) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  return true;
}
for (const reel of reels) {
  const film = reel.querySelector('video');
  const cover = reel.querySelector('.cover');
  film.controls = false;
  cover.hidden = false;
  let cue = null;
  function applyCue() {
    if (cue !== null && film.readyState) {
      film.currentTime = cue;
      cue = null;
    }
  }
  function playAt(t) {
    cue = t;
    reel.querySelector('.warning')?.remove();
    if (!film.hasAttribute("src")) film.src = film.dataset.film;
    else if (film.error) film.load();
    cover.hidden = true;
    film.controls = true;
    applyCue();
    const run = film.play();
    if (run) run.catch(() => { film.controls = true; });
    film.focus({preventScroll:true});
    const pos = film.getBoundingClientRect();
    if (pos.top < 0 || pos.bottom > window.innerHeight) film.scrollIntoView({block:'center'});
  }
  film.addEventListener('loadedmetadata',applyCue);
  film.addEventListener('play',() => {cover.hidden = true; film.controls = true;});
  film.addEventListener('error',() => {
    if (reel.querySelector('.warning')) return;
    const note = document.createElement('p');
    note.className = 'warning';
    note.setAttribute('role','alert');
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.textContent = 'Try again';
    const last = cue ?? film.currentTime;
    retry.addEventListener('click', () => playAt(last));
    note.append('The film couldn’t load. ',retry,' ',reel.querySelector('.direct').cloneNode(true));
    reel.querySelector('.frame').after(note);
  });
  cover.addEventListener('click',() => playAt(0));
  for (const mark of reel.querySelectorAll('[data-at]')) {
    mark.addEventListener('click',event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      playAt(Number(mark.dataset.at));
    });
  }
}
picker.hidden = false;
let listed = false;
const programme = document.getElementById('films');
const view = document.getElementById('present');
const caption = document.getElementById('view-label');
const angles = document.querySelector('.angles');
const sides={
  roses:[view.getAttribute('src'),view.alt,caption.textContent],
  ridge:['/pictures/anderson-from-steps.webp','Anderson Park and its pavilion occupy a flat field. Part of the rose garden is on the right. Beyond the trees is Wellington Harbour.','From the steps near the Herb Garden, 28 March 2020. Look to the right of the field for the curve of the rose beds.'],
  field:['/pictures/anderson-park.webp','A grassy playing field, with the two pale gables of the ranger’s cottage among the trees on the far hillside.','From Anderson Park, looking back towards the ranger’s cottage. 3 April 2026.']
};
for (const button of angles.querySelectorAll('button')) button.onclick=()=>{
  const key=button.dataset.side;
  [view.src,view.alt,caption.textContent]=sides[key];
  view.width=key==='field'?1760:1440;
  view.height=key==='field'?1320:key==='roses'?1076:1080;
  for (const x of angles.children) x.setAttribute('aria-pressed',String(x===button));
};
angles.hidden=false;
const aliases = {'#pine':'#pine-hill','#gore':'#lost-hill','#road':'#glenbervie-road','#printed-view':'#pine-hill','#anderson-park':'#gully','#long-walk':'#lost-hill'};
function enter(first=false) {
  const hash = aliases[location.hash] || location.hash;
  if (hash==='#pictures') document.getElementById('pictures').open=true;
  if (hash==='#films' && listed) {
    programme.scrollIntoView();
    return;
  }
  if (show(hash)) {
    listed=true;
    if(hash) {
      programme.scrollIntoView();
      if (!first) document.querySelector('.reel:not([hidden]) h2').focus({preventScroll:true});
    }
  } else {
    if (!listed) {show('#gully');listed=true;}
    for (const reel of reels) reel.querySelector('video').pause();
    const target=document.getElementById(hash.slice(1));
    if (first && target) target.scrollIntoView();
  }
}
// the relief is added above the films once its grids load. keep deep links in place
// until the visitor deliberately moves away.
let moved=false, pending=0;
function disengage(){moved=true}
for (const eventName of ['pointerdown','wheel','touchstart','keydown']) window.addEventListener(eventName,disengage,{passive:true});
function placeLink(){
  if (moved || !location.hash) return;
  const h=aliases[location.hash]||location.hash;
  const node=(h==='#films'||reels.some(r=>'#'+r.id===h))?programme:document.getElementById(h.slice(1));
  node?.scrollIntoView({behavior:'instant',block:'start'});
}
function afterLayout(){
  if(moved||pending||!location.hash)return;
  pending=requestAnimationFrame(()=>{pending=0;placeLink()});
}
enter(true);
window.addEventListener('hashchange',()=>{moved=false;enter();afterLayout()});
window.addEventListener('load',afterLayout,{once:true});
window.addEventListener('reliefready',afterLayout,{once:true});
document.fonts.ready.then(afterLayout);
document.fonts.addEventListener('loadingdone',afterLayout);
if('ResizeObserver' in window){
  const observer=new ResizeObserver(afterLayout);
  for(const block of document.querySelectorAll('main>section'))observer.observe(block);
}
window.addEventListener('pagehide',()=>reels.forEach(r=>r.querySelector('video').pause()));

// horizontal bearings of north edge, rear edge and observatory. H, K and X.
{
  const trials=[
    [81.0375,86.0112,69.6611,'From the high ridge, the observatory falls well to the left.'],
    [84.9113,90.4638,79.2062,'Closer to the harbour, the observatory is still on the left.'],
    [91.0500,97.7700,103.0600,'At the harbour lookout the observatory comes out on the right, about one degree farther than in the painting.']
  ];
  const figure=document.getElementById('align');
  const buttons=[...figure.querySelectorAll('button')];
  const x=(a,b,c)=>194+69*(c-a)/(b-a);
  // measured across the earlier reproduction, from the left edge of the image.
  figure.querySelector('#paintPoint').setAttribute('cx',x(1654,1872,2015));
  const test=(i)=>{
    const [a,b,c,words]=trials[i], p=x(a,b,c);
    const label=figure.querySelector('#watch');
    figure.querySelector('#trialPoint').setAttribute('cx',p);
    figure.querySelector('#stand').textContent=buttons[i].textContent;
    label.setAttribute('x',p);
    label.setAttribute('text-anchor',p<50?'start':p>290?'end':'middle');
    figure.querySelector('#angle-answer').textContent=words;
    buttons.forEach((button,j)=>button.setAttribute('aria-pressed',String(i===j)));
  };
  buttons.forEach((b,i)=>b.onclick=()=>test(i));
  test(2);
  figure.hidden=false;
}
