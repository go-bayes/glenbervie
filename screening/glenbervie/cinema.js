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
picker.hidden = reels.length < 2;
if (!show(location.hash)) show('');
if (reels.some(r => '#'+r.id === location.hash)) window.scrollTo(0,0);
window.addEventListener('hashchange',() => {
  if (show(location.hash)) {
    window.scrollTo(0,0);
    document.querySelector('.reel:not([hidden]) h1').focus({preventScroll:true});
  }
});
window.addEventListener('pagehide',() => reels.forEach(r => r.querySelector('video').pause()));
