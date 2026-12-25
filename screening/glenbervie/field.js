'use strict';

(() => {
  const section = document.getElementById('gully-field');
  const slider = document.getElementById('field-time');
  const earlier = document.getElementById('field-earlier');
  const later = document.getElementById('field-later');
  const years = [...section.querySelectorAll('.field-choice')];
  const frames = years.map(year => document.getElementById(year.getAttribute('aria-controls')));

  function show(index) {
    index = Math.max(0, Math.min(index, years.length - 1));
    years[index].checked = true;
    slider.value = index;
    slider.setAttribute('aria-valuetext', frames[index].querySelector('h3').textContent);
    earlier.disabled = index === 0;
    later.disabled = index === years.length - 1;
  }

  slider.max = years.length - 1;
  slider.addEventListener('input', () => show(slider.valueAsNumber));
  earlier.addEventListener('click', () => show(slider.valueAsNumber - 1));
  later.addEventListener('click', () => show(slider.valueAsNumber + 1));
  years.forEach((year, index) => year.addEventListener('change', () => show(index)));
  show(0);
  section.querySelector('.field-rail').hidden = false;
  document.querySelector('#field-help span').textContent = 'Drag the slider or choose a year';

  // fetch the other views only as the reader approaches the slider.
  function prepare() {
    for (const frame of frames) frame.querySelector('img').loading = 'eager';
  }
  if ('IntersectionObserver' in window && !navigator.connection?.saveData) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        prepare();
      }
    }, { rootMargin: '300px' });
    observer.observe(section);
  }
})();
