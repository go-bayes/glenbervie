'use strict';

(() => {
  const slider = document.getElementById('field-split');
  const views = slider.parentElement;
  const section = slider.closest('figure');
  const choices = section.querySelector('.field-options');
  const buttons = [...choices.querySelectorAll('button')];
  const extras = [slider, choices, section.querySelector('.field-divider'), document.getElementById('field-help')];

  function compare() {
    const share = slider.valueAsNumber;
    views.style.setProperty('--share', share + '%');
    slider.setAttribute('aria-valuetext', share === 0 ? '2021 playing field only' :
      share === 100 ? '1902 gully only' : '1902 gully on the left, ' + share + '%, and 2021 playing field on the right, ' + (100 - share) + '%');
    for (const button of buttons) {
      const selected = button.dataset.share === '50' ? share > 0 && share < 100 : Number(button.dataset.share) === share;
      button.setAttribute('aria-pressed', String(selected));
    }
  }

  function enable(active) {
    views.classList.toggle('split', active);
    for (const element of extras) element.hidden = !active;
  }

  // show the surviving view and the alt text if either picture is unavailable.
  const images = [...views.querySelectorAll('img')];
  function refresh() {
    enable(!images.some(image => image.complete && !image.naturalWidth));
  }
  for (const image of images) {
    image.addEventListener('error', refresh);
    image.addEventListener('load', refresh);
  }
  slider.addEventListener('input', compare);
  for (const button of buttons) {
    button.addEventListener('click', () => {
      slider.value = button.dataset.share;
      compare();
    });
  }
  compare();
  refresh();
})();
