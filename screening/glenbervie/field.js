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
  const period = section.querySelector('.field-period');
  let profile;
  let sideView = false;
  let historyIndex = 0;
  let overlay;
  let settle;
  let wheelEnd;

  let readingAddress = true;
  let choose = null;
  const magnify = document.getElementById('field-magnify');
  function remember() {
    if (readingAddress || section.hidden || location.hash !== '#gully-field') return;
    const url = new URL(location.href);
    const mark = years[Math.round(slider.valueAsNumber)].value;
    if (sideView) url.searchParams.set('view','section');
    else url.searchParams.delete('view');
    if (mark !== years[0].value) url.searchParams.set('year',mark);
    else url.searchParams.delete('year');
    if (sideView && magnify.checked) url.searchParams.set('heights','3');
    else url.searchParams.delete('heights');
    if (url.href!==location.href) {
      try { history.replaceState(history.state,'',url.href); } catch { /* a file viewer can restrict address changes */ }
    }
  }

  function readAddress() {
    readingAddress = true;
    const query = new URLSearchParams(location.search);
    const year = years.findIndex(y=>y.value===query.get('year'));
    if (magnify.checked!==(query.get('heights')==='3')) {
      magnify.checked=query.get('heights')==='3';
      magnify.dispatchEvent(new Event('change'));
    }
    if (choose) choose(section.dataset.view==='section' || query.get('view')==='section');
    show(Math.max(0,year));
    readingAddress = false;
  }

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
    if (!period.hidden) return roll(slider.valueAsNumber);
    if (sideView) {
      compare.hidden = true;
      const ready = available(slider.valueAsNumber);
      help.textContent = ready ? 'The line runs from south of the Rose Garden to the far side of Bowen Street. Compare each year with 2021.' :
        'Move the slider to see how the ground changed between the Rose Garden and Bowen Street.';
      profile.draw(slider.valueAsNumber, ready);
      return;
    }
    const ready = available(historyIndex) && available(last);
    compare.hidden = !ready;
    if (!ready) sequence.classList.remove('comparing');
    help.textContent = ready ?
      'Move the gold slider through the years. Drag the white handle to compare with 2021.' :
      'Move the gold slider or choose a year to see the gully fill.';
  }

  function stopMotion() {
    cancelAnimationFrame(settle);
    settle = null;
    clearTimeout(wheelEnd);
  }

  function show(index) {
    stopMotion();
    clearOverlay();
    period.hidden = true;
    index = Math.max(0, Math.min(index, last));
    if (index < last) historyIndex = index;
    left.textContent = years[historyIndex].value;
    right.textContent = years[last].value;
    split.setAttribute('aria-label', 'Compare ' + left.textContent + ' and ' + right.textContent);
    select(index);
    remember();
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

  function clearOverlay() {
    if (!overlay) return;
    overlay.classList.remove('blending');
    overlay.style.removeProperty('--mix');
    overlay.removeAttribute('aria-hidden');
    overlay = null;
  }

  // dissolve adjacent views without assuming any heights between the surveys.
  function roll(position) {
    const low = Math.floor(position);
    const high = Math.ceil(position);
    const nearest = Math.round(position);
    const other = nearest === low ? high : low;
    // keep the loaded view visible if the next picture is slow to arrive.
    const fallback = !available(nearest) && available(other);
    const active = fallback ? other : nearest;
    if (fallback) images[nearest].loading = 'eager';
    sequence.classList.remove('comparing');
    compare.hidden = true;
    period.hidden = false;
    if (!years[active].checked) years[active].checked = true;
    if (slider.valueAsNumber !== position) slider.value = position;
    earlier.disabled = position === 0;
    later.disabled = position === last;

    const mixing = low !== high;
    if (mixing && images[other].loading === 'lazy') images[other].loading = 'eager';
    const both = mixing && available(nearest) && available(other);
    const pair = both ? years[low].value + ' – ' + years[high].value : years[active].value;
    if (sideView) profile.draw(both ? position : active, available(active));
    if (period.textContent !== pair) period.textContent = pair;
    slider.setAttribute('aria-valuetext', both ?
      years[low].value + ' to ' + years[high].value + ', ' + Math.round((position - low) * 100) + '%' :
      frames[active].querySelector('h3').textContent);

    if (overlay !== frames[other] || !both) clearOverlay();
    if (both) {
      if (!overlay) {
        overlay = frames[other];
        overlay.classList.add('blending');
        overlay.setAttribute('aria-hidden', 'true');
      }
      overlay.style.setProperty('--mix', Math.abs(position - nearest));
    }
  }

  // settle on a single view when the reader lets go.
  function finish() {
    clearTimeout(wheelEnd);
    if (period.hidden || settle) return;
    const start = slider.valueAsNumber;
    const end = Math.round(start);
    if (start === end || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show(end);
      return;
    }
    const began = performance.now();
    function ease(now) {
      const t = Math.max(0, (now - began) / 140);
      if (t >= 1) return show(end);
      roll(end + (start - end) * (1 - t) ** 3);
      settle = requestAnimationFrame(ease);
    }
    settle = requestAnimationFrame(ease);
  }

  function scrub(position) {
    stopMotion();
    roll(Math.max(0, Math.min(last, position)));
  }

  // a horizontal trackpad gesture rolls time. leave normal page scrolling alone.
  sequence.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey || drag) return;
    const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    if (!sideways && !event.shiftKey) return;
    const delta = sideways ? event.deltaX : event.deltaY;
    if (!delta) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 3 : event.deltaMode === 2 ? 1 : 100;
    scrub(slider.valueAsNumber + delta / unit);
    wheelEnd = setTimeout(finish, 160);
  }, {passive: false});

  slider.max = last;
  slider.addEventListener('input', () => scrub(slider.valueAsNumber));
  slider.addEventListener('change', finish);
  slider.addEventListener('pointerup', finish);
  slider.addEventListener('touchend', finish, {passive: true});
  slider.addEventListener('touchcancel', finish, {passive: true});
  slider.addEventListener('blur', finish);
  slider.addEventListener('keydown', event => {
    const keys = {ArrowLeft: -1, ArrowDown: -1, PageDown: -1, ArrowRight: 1, ArrowUp: 1, PageUp: 1};
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    show(Math.round(slider.valueAsNumber) + keys[event.key]);
  });
  earlier.addEventListener('click', () => show(Math.ceil(slider.valueAsNumber) - 1));
  later.addEventListener('click', () => show(Math.floor(slider.valueAsNumber) + 1));
  years.forEach((year, index) => year.addEventListener('click', () => show(index)));
  images.forEach((image, index) => {
    function update() {
      if (!period.hidden || index === historyIndex || index === last) refresh();
    }
    image.addEventListener('load', update);
    image.addEventListener('error', update);
  });
  readAddress();
  document.addEventListener('visit',event=>{
    if (event.detail.panel==='gully-field') readAddress();
  });
  magnify.addEventListener('change',remember);
  section.querySelector('.field-rail').hidden = false;

  // keep the ordinary roller available if the optional section cannot load.
  async function enableSection() {
    if (typeof createFieldSection !== 'function') return;
    profile = await createFieldSection(section, years.map(year => year.value));
    const above = document.getElementById('field-above');
    const side = document.getElementById('field-side');
    function chooseView(sideOn) {
      if (sideOn === sideView) return;
      sideView = sideOn;
      above.setAttribute('aria-pressed', !sideOn);
      side.setAttribute('aria-pressed', sideOn);
      section.classList.toggle('in-section', sideOn);
      profile.setVisible(sideOn);
      show(Math.round(slider.valueAsNumber));
    }
    above.addEventListener('click', () => chooseView(false));
    side.addEventListener('click', () => chooseView(true));
    section.querySelector('.field-modes').hidden = false;
    choose=chooseView;
    readAddress();
  }
  enableSection().catch(() => {
    const warning = document.createElement('p');
    warning.className = 'note';
    warning.textContent = 'The cross-section couldn’t load. You can still compare the overhead views.';
    help.after(warning);
  });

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
