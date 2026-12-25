'use strict';

(() => {
  const section = document.getElementById('gully-field');
  const sequence = section.querySelector('.field-sequence');
  const help = document.getElementById('field-help');
  const slider = document.getElementById('field-time');
  const earlier = document.getElementById('field-earlier');
  const later = document.getElementById('field-later');
  const years = [...section.querySelectorAll('.field-choice')];
  const frames = years.map(year => document.getElementById(year.getAttribute('aria-controls')));
  const images = frames.map(frame => frame.querySelector('img'));
  const last = years.length - 1;
  const compare = section.querySelector('.field-compare');
  const split = document.getElementById('field-split');
  const left = compare.querySelector('.field-start');
  const right = compare.querySelector('.field-end');
  const handle = compare.querySelector('.field-divider');
  let historyIndex = 0;

  function select(index) {
    years[index].checked = true;
    slider.value = index;
    slider.setAttribute('aria-valuetext', frames[index].querySelector('h3').textContent);
    earlier.disabled = index === 0;
    later.disabled = index === last;
  }

  // the later image shares the same grid cell, scale and camera as the earlier one.
  function reveal(share) {
    split.value = share;
    share = split.valueAsNumber;
    const index = share === 0 ? last : historyIndex;
    if (!years[index].checked) select(index);
    sequence.classList.toggle('comparing', share > 0 && share < 100);
    sequence.style.setProperty('--split', share + '%');
    left.hidden = share < 22;
    right.hidden = share > 78;
    split.setAttribute('aria-valuetext', share === 0 ? right.textContent + ' only' :
      share === 100 ? left.textContent + ' only' :
      left.textContent + ' on the left, ' + share + '%, and ' + right.textContent + ' on the right, ' + (100 - share) + '%');
  }

  function available(index) {
    return images[index].complete && images[index].naturalWidth > 0;
  }

  function refresh() {
    const ready = available(historyIndex) && available(last);
    compare.hidden = !ready;
    if (!ready) sequence.classList.remove('comparing');
    help.textContent = ready ?
      'Drag across the picture to compare ' + left.textContent + ' and ' + right.textContent + '. Choose a year below.' :
      'Choose a year to see how the gully filled up.';
  }

  function show(index) {
    index = Math.max(0, Math.min(index, last));
    if (index < last) historyIndex = index;
    left.textContent = years[historyIndex].value;
    right.textContent = years[last].value;
    split.setAttribute('aria-label', 'Compare ' + left.textContent + ' and ' + right.textContent);
    select(index);
    reveal(index === last ? 0 : 100);
    refresh();
  }

  // leave vertical swipes and pinch zoom to the browser. a tap on the handle centres it.
  let drag;
  compare.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY, moving: false,
      onHandle: handle.contains(event.target), box: compare.getBoundingClientRect()};
    if (event.pointerType === 'mouse') split.focus({preventScroll: true});
    compare.setPointerCapture(event.pointerId);
  });
  function move(event) {
    const x = event.clientX - drag.box.left;
    const width = drag.box.width;
    // let a finger reach the full views without running off the screen.
    reveal(x <= 12 ? 0 : x >= width - 12 ? 100 : 100 * x / width);
  }
  compare.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    if (!drag.moving) {
      const dx = Math.abs(event.clientX - drag.x);
      const dy = Math.abs(event.clientY - drag.y);
      if (Math.max(dx, dy) < 5) return;
      if (dy > dx) { drag = null; return; }
      drag.moving = true;
    }
    move(event);
  });
  compare.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId) return;
    if (!drag.moving && drag.onHandle) reveal(split.valueAsNumber === 50 ? 100 : 50);
    else move(event);
    drag = null;
  });
  compare.addEventListener('lostpointercapture', () => { drag = null; });
  split.addEventListener('input', () => reveal(split.valueAsNumber));

  slider.max = last;
  slider.addEventListener('input', () => show(slider.valueAsNumber));
  earlier.addEventListener('click', () => show(slider.valueAsNumber - 1));
  later.addEventListener('click', () => show(slider.valueAsNumber + 1));
  years.forEach((year, index) => year.addEventListener('click', () => show(index)));
  images.forEach((image, index) => {
    function update() {
      if (index === historyIndex || index === last) refresh();
    }
    image.addEventListener('load', update);
    image.addEventListener('error', update);
  });
  show(0);
  section.querySelector('.field-rail').hidden = false;

  // load the two ends first. leave other dates on demand in data saver mode.
  async function prepare() {
    const pair = [images[0], images[last]];
    for (const image of pair) image.loading = 'eager';
    if (navigator.connection?.saveData) return;
    await Promise.allSettled(pair.map(image => image.decode()));
    for (const image of images.slice(1, last)) image.loading = 'eager';
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        prepare();
      }
    }, { rootMargin: '300px' });
    observer.observe(section);
  } else prepare();
})();
