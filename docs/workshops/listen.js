(() => {
  'use strict';
  const tracks = [...document.querySelectorAll('audio')];
  const pauseOthers = current => tracks.forEach(player => {
    if (player !== current) player.pause();
  });
  for (const cue of document.querySelectorAll('.cue')) {
    const player = cue.querySelector('audio');
    const status = cue.querySelector('.status');
    const choices = [...cue.querySelectorAll('[data-file]')];
    function failed() {
      status.textContent = 'Use the direct links below if playback is unavailable.';
      cue.classList.add('error');
    }
    function play() {
      pauseOthers(player);
      const waiting = player.play();
      if (waiting) waiting.catch(e => {
        if (e.name !== 'AbortError') failed();
      });
    }
    player.addEventListener('play', () => pauseOthers(player));
    player.addEventListener('playing', () => {
      status.textContent = '';
      cue.classList.remove('error');
    });
    player.addEventListener('error', failed);
    let epoch = 0;
    function seek(t) {
      const tag = ++epoch;
      function set() {
        if (tag === epoch) player.currentTime = Math.min(t, player.duration || t);
      }
      if (player.readyState) set();
      else player.addEventListener('loadedmetadata', set, {once:true});
    }
    for (const button of choices) button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      const time = player.ended ? 0 : player.currentTime;
      const running = !player.paused;
      player.pause();
      player.src = button.dataset.file;
      for (const option of choices) option.setAttribute('aria-pressed', String(option === button));
      player.load();
      seek(time);
      if (running) play();
    });
    for (const moment of cue.querySelectorAll('[data-time]')) moment.addEventListener('click', () => {
      seek(Number(moment.dataset.time));
      play();
    });
  }
  addEventListener('pagehide', () => pauseOthers(null));
  document.body.classList.add('ready');
})();
