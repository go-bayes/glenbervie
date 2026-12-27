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
  let entry = 0;
  const playLabel=cover.childNodes[1];
  const preview = (time) => {
    entry=time;
    cue=time;
    cover.hidden=false;
    film.controls=false;
    playLabel.textContent = time>0 ? 'Play from '+Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0')+' ' : 'Play film ';
    if (time>0 && !film.hasAttribute('src')) {
      film.preload='metadata';
      film.src=film.dataset.film;
    }
    applyCue();
  };
  document.addEventListener('visit',event=>{
    if(event.detail.panel!=='films' || reel.hidden) return;
    const desired=Number(new URLSearchParams(location.search).get('t'));
    const duration={gully:121.5,'pine-hill':210.167,'glenbervie-road':105}[reel.id];
    if (Number.isFinite(desired) && desired>0 && desired<duration) {
      if (!film.paused) film.pause();
      preview(desired);
    } else if (!film.hasAttribute('src') || film.ended || !cover.hidden) preview(0);
  });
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
    if (matchMedia('(max-width:740px)').matches) alignTop(film);
    else if (pos.top < 80 || pos.bottom > window.innerHeight) film.scrollIntoView({block:'center'});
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
    note.append('The film couldn’t load. ',retry,' ',reel.querySelector('.route-links .direct').cloneNode(true));
    reel.querySelector('.frame').after(note);
  });
  cover.addEventListener('click',() => playAt(entry));
  for (const mark of reel.querySelectorAll('[data-at]')) {
    mark.addEventListener('click',event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      playAt(Number(mark.dataset.at));
    });
  }
}
picker.hidden = false;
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
const aliases = {'#pine':'#pine-hill','#gore':'#pine-hill','#road':'#glenbervie-road','#printed-view':'#pine-hill','#anderson-park':'#gully','#long-walk':'#pine-hill'};
const screens = [...document.querySelectorAll('main.wrap > section,main.wrap > article')];
const sections = {
  'gully-field':'then', land:'then', letter:'stories', garden:'stories',
  'two-trees':'workshop', outward:'workshop', davis:'workshop', angles:'workshop'
};
const nextLinks = {
  'gully-field':[['#home','See the ridge today'],['#gully','Walk the gully']],
  land:[['#gully-field','Time roller'],['#films','Choose a film']],
  films:[['#gully-field','Compare the ground'],['#places','Visit the places']],
  letter:[['#stories','All stories'],['#gully','Walk the gully']],
  garden:[['#people','People'],['#stories','All stories']],
  workshop:[['#places','Places'],['#stories','Stories']],
  places:[['#people','People'],['#stories','Stories']],
  people:[['#places','Places'],['#stories','Stories']],
  stories:[['#home','Home'],['#workshop','Visit the workshop']],
  outward:[['#workshop','Workshop'],['#two-trees','The two trees']],
  davis:[['#workshop','Workshop'],['#outward','The views out']],
  'two-trees':[['#workshop','Workshop'],['#outward','The views out']],
  angles:[['#workshop','Workshop'],['#pine-hill','Watch Pine Hill']]
};
const more = document.querySelector('.more-nav');
const topbar = more.parentElement;
const mainNav = document.getElementById('main-nav');
const next = document.getElementById('onward');
const initialTitle = document.title;
function menu(open) {
  topbar.classList.toggle('is-open',open);
  more.setAttribute('aria-expanded',String(open));
}
more.hidden = false;
topbar.classList.add('enhanced');
more.onclick = event => {
  const open=more.getAttribute('aria-expanded')!=='true';
  menu(open);
  if (open && event.detail===0) mainNav.querySelector('a').focus({preventScroll:true});
};
document.addEventListener('keydown',event=>{
  if (event.key==='Escape' && topbar.classList.contains('is-open')) {
    menu(false);
    more.focus();
  }
});
document.addEventListener('click',event=>{
  if (!topbar.contains(event.target) || event.target.closest('a')) menu(false);
});
topbar.addEventListener('focusout',event=>{
  if (event.relatedTarget && !topbar.contains(event.relatedTarget)) menu(false);
});

// one view per address. retain the older film and photograph links.
function alignTop(item) {
  const bar=document.querySelector('.site-head');
  const inset=getComputedStyle(bar).position==='sticky' ? bar.offsetHeight+10 : 8;
  window.scrollTo(0,window.scrollY+item.getBoundingClientRect().top-inset);
}
function enter(first=false, restore=null) {
  const hash = aliases[location.hash] || location.hash;
  const target = document.getElementById(hash.slice(1));
  const inFooter = target?.closest('footer');
  const panel = target?.closest('main.wrap > section,main.wrap > article') || screens[0];
  const film = panel===programme;
  const category = sections[panel.id] || panel.id;
  const inner = target && target!==panel && !film && !inFooter;
  screens.forEach(screen=>{screen.hidden=screen!==panel});
  if (film) show(hash==='#films' ? '#gully' : hash);
  else reels.forEach(reel=>reel.querySelector('video').pause());
  if (target?.closest('details')) target.closest('details').open=true;
  for(const link of mainNav.children) {
    if(link.dataset.screen===category)link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  const heading = film ? panel.querySelector('.reel:not([hidden]) h2') : panel.querySelector('h1,h2');
  const name=heading?.textContent || 'Glenbervie';
  document.title = panel.id==='home' ? initialTitle : name+' · Glenbervie';
  next.replaceChildren();
  next.hidden = !(panel.id in nextLinks);
  for (const [href,label] of nextLinks[panel.id] || []) {
    const link=document.createElement('a');
    link.href=href;
    link.textContent=label;
    next.append(link);
  }
  document.dispatchEvent(new CustomEvent('visit',{detail:{panel:panel.id,hash}}));
  const dest=(inFooter || inner) ? target : heading;
  if (!first && dest && restore===null) {
    dest.tabIndex=-1;
    dest.focus({preventScroll:true});
  }
  if (restore!==null) window.scrollTo(0,restore);
  else if (inner || inFooter) alignTop(target);
  else window.scrollTo(0,0);
}
if ('scrollRestoration' in history) history.scrollRestoration='manual';
document.addEventListener('click',event=>{
  const link=event.target.closest('a[href]');
  if (!link || event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return;
  const dest=link.getAttribute('href');
  if (!dest.startsWith('#') && !dest.startsWith('?')) return;
  const url=new URL(dest,location.href);
  if (dest.startsWith('#')) url.search='';
  if (!document.getElementById(url.hash.slice(1)) && !aliases[url.hash]) return;
  event.preventDefault();
  if (url.href!==location.href) {
    try {
      history.replaceState({y:window.scrollY},'',location.href);
      history.pushState(null,'',url.href);
    } catch {
      location.assign(url.href);
      return;
    }
  }
  enter();
});
let lastPop;
window.addEventListener('popstate',event=>{
  lastPop=location.href;
  enter(false,event.state?.y ?? null);
});
window.addEventListener('hashchange',()=>{
  if (lastPop!==location.href) enter();
  lastPop=null;
});
enter(true);
// native fragment scrolling can happen after the initial route is selected.
let untouched=true;
function disengage(){untouched=false}
for (const event of ['pointerdown','wheel','touchstart','keydown','popstate','click']) {
  window.addEventListener(event,disengage,{once:true,passive:true});
}
function placeEntry(){
  if(!untouched || !location.hash)return;
  const target=document.getElementById((aliases[location.hash] || location.hash).slice(1));
  if (!target) return;
  if (target.closest('#films') || screens.includes(target)) window.scrollTo(0,0);
  else alignTop(target);
}
window.addEventListener('load',()=>requestAnimationFrame(placeEntry),{once:true});
document.fonts.ready.then(placeEntry);
window.addEventListener('pagehide',()=>reels.forEach(r=>r.querySelector('video').pause()));

const ridge = document.getElementById('ridge');
const lost = document.getElementById('ridge-toggle');
const looks = [...ridge.querySelectorAll('[data-look]')];
const ridgeText = document.getElementById('ridge-text');
function illustrate(model,shown) {
  ridge.querySelector('.photo-view').hidden=model;
  ridge.querySelector('.model-view').hidden=!model;
  ridge.classList.toggle('unmarked',!shown);
  lost.setAttribute('aria-pressed',String(shown));
  looks.forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.look==='model')===model)));
  ridgeText.textContent=(model ? 'Anderson Park in the 2021 model.' : 'Anderson Park from the Herb Garden steps, 2020. Joseph Bulbulia.')+
    (shown ? (model ? ' Gold shows where the 1875 ridge rose above today’s field.' : ' Gold shows the estimated profile of the old ridge above the field.') : '');
}
lost.onclick=()=>illustrate(ridge.querySelector('.photo-view').hidden,lost.getAttribute('aria-pressed')!=='true');
looks.forEach(b=>b.onclick=()=>illustrate(b.dataset.look==='model',lost.getAttribute('aria-pressed')==='true'));
ridge.querySelector('.view-select').hidden=false;
illustrate(false,true);

// horizontal bearings of north edge, rear edge and observatory. H, K and X.
{
  const trials=[
    [81.0375,86.0112,69.6611,'From the high ridge, the observatory falls well to the left.'],
    [84.9113,90.4638,79.2062,'Closer to the harbour, the observatory is still on the left.'],
    [90.9522,97.5789,102.0470,'On the spur the observatory comes out on the right, close to its place in the painting.']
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
