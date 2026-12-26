'use strict';

// the two drawings use the same metre stations. only the projection changes.
async function createFieldSection(section, years) {
  const embedded = document.getElementById('field-section-data');
  const data = embedded ? JSON.parse(embedded.textContent) : await fetch('/field-section.json').then(r => {
    if (!r.ok) throw new Error('Missing section data');
    return r.json();
  });
  const {length, marks, profiles} = data;
  const rows = years.map(year => profiles[year]);
  function valid(values, count, low, high) {
    return Array.isArray(values) && values.length === count &&
      values.every(n => Number.isFinite(n) && n >= low && n <= high);
  }
  if (length !== 280 || !valid(marks, 2, 0, length) ||
      !rows.every(row => row && valid(row.z, length + 1, 300, 750) &&
        valid(row.xy, 2 * (length + 1), 0, 10000))) throw new Error('Invalid section data');

  const guide = section.querySelector('.field-guide');
  const pins = guide.querySelectorAll('.field-pin');
  const plot = section.querySelector('.field-plot');
  const key = plot.querySelector('.field-current');
  const reference = plot.querySelector('.field-reference');
  const profile = plot.querySelector('.field-profile');
  const chart = profile.querySelector('svg');
  const scale = document.getElementById('field-scale');
  const magnify = document.getElementById('field-magnify');
  const last = years.length - 1;

  function svg(parent, name, attrs) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    parent.append(el);
    return el;
  }

  function sample(values, x, stride = 1, offset = 0) {
    const a = Math.floor(x);
    const b = Math.ceil(x);
    return values[a * stride + offset] * (1 - x + a) + values[b * stride + offset] * (x - a);
  }

  const layers = rows.map((row, index) => {
    const line = svg(guide.querySelector('svg'), 'g', {'data-year': years[index]});
    const points = row.z.map((_, i) => row.xy[2 * i] + ',' + row.xy[2 * i + 1] * 9 / 16).join(' ');
    svg(line, 'polyline', {points, class: 'edge'});
    svg(line, 'polyline', {points, class: 'cut'});
    const ground = svg(chart, 'g', {'data-year': years[index]});
    return {line, ground};
  });

  // heights are in decimetres. the drawings always span 30–75 metres.
  function setScale() {
    const factor = magnify.checked ? 3 : 1;
    const height = 45 * factor;
    const level = z => ((750 - z) * factor / 10).toFixed(2);
    const levels = rows.map(row => row.z.map((z, i) => i + ',' + level(z)).join(' '));
    plot.classList.toggle('true-scale', factor === 1);
    chart.setAttribute('viewBox', '0 0 ' + length + ' ' + height);
    layers.forEach(({ground}, index) => {
      ground.replaceChildren();
      svg(ground, 'rect', {width: length, height, class: 'sky'});
      const points = '0,' + height + ' ' + levels[index] + ' ' + length + ',' + height;
      svg(ground, 'polygon', {points, class: 'earth'});
      // compare each reconstructed station to the same station on the 2021 profile.
      if (index !== last) {
        const then=rows[index].z, today=rows[last].z;
        for (const [name,combine] of [['cut',Math.min],['fill',Math.max]]) {
          const join=then.map((z,i)=>i+','+level(combine(z,today[i]))).reverse();
          svg(ground,'polygon',{points:levels[index]+' '+join.join(' '),class:name});
        }
      }
      for (const z of [40, 50, 60, 70]) {
        const y = (75 - z) * factor;
        svg(ground, 'line', {x1: 0, y1: y, x2: length, y2: y, class: 'grid'});
      }
      if (index !== last) svg(ground, 'polyline', {points: levels[last], class: 'today'});
      svg(ground, 'polyline', {points: levels[index], class: 'ground'});
      for (const x of marks) {
        const y = level(sample(rows[index].z, x));
        svg(ground, 'line', {x1: x, y1: 0, x2: x, y2: y, class: 'leader'});
        svg(ground, 'circle', {cx: x, cy: y, r: 3.4});
      }
    });
  }

  for (const z of [30, 40, 50, 60, 70]) {
    const tick = document.createElement('span');
    tick.className = 'field-level';
    if (z === 40 || z === 60) tick.classList.add('minor');
    tick.style.top = (75 - z) / 45 * 100 + '%';
    tick.textContent = z + ' m';
    profile.append(tick);
  }
  const places = [...profile.querySelectorAll('.field-place')].map((label, i) => {
    label.style.left = marks[i] / length * 100 + '%';
    const reading = document.createElement('small');
    label.append(reading);
    const dot = document.createElement('span');
    dot.className = 'field-station';
    guide.append(dot);
    return {dot, reading};
  });
  magnify.addEventListener('change', setScale);
  setScale();

  // dissolve two complete drawings. a position between years is not a new ground level.
  let previousDates;
  function draw(position, pictureReady) {
    guide.hidden = !pictureReady;
    const low = Math.floor(position);
    const high = Math.ceil(position);
    const nearest = Math.round(position);
    const fraction = position - low;
    layers.forEach(({line, ground}, index) => {
      const visible = index === low || index === high;
      line.style.display = ground.style.display = visible ? '' : 'none';
      if (!visible) return;
      ground.style.opacity = index === low ? 1 : fraction;
      line.style.opacity = index === low ? 1 - fraction : fraction;
    });
    const dates = low === high ? years[low] : years[low] + ' – ' + years[high];
    const {xy, z} = rows[nearest];
    pins.forEach((pin, i) => {
      const offset = i * length * 2;
      pin.style.left = xy[offset] / 100 + '%';
      pin.style.top = xy[offset + 1] / 100 + '%';
    });
    if (previousDates === dates) return;
    previousDates = dates;
    key.textContent = dates;
    reference.hidden = low === last;
    plot.querySelector('.difference-key').hidden = low === last;
    const heights = marks.map(x => Math.round(sample(z, x) / 10));
    places.forEach(({dot, reading}, i) => {
      dot.style.left = sample(xy, marks[i], 2) / 100 + '%';
      dot.style.top = sample(xy, marks[i], 2, 1) / 100 + '%';
      dot.hidden = low !== high;
      reading.textContent = low === high ? '≈' + heights[i] + ' m' : '';
    });
    const description = low === high ?
      'The ground is about ' + heights[0] + ' metres above sea level at the hollow and ' +
      heights[1] + ' metres at the site of the first field.' :
      'The two dated views overlap as the slider moves.';
    profile.setAttribute('aria-label', 'Cross-section running north from the trees south of today’s Rose Garden, across Anderson Park to the far side of Bowen Street, ' + dates + '. ' + description +
      (low === last ? '' : ' The dashed line shows the ground in 2021. Gold above it marks earth removed. Blue below it marks fill.'));
  }
  function setVisible(on) {
    guide.hidden = plot.hidden = scale.hidden = !on;
  }
  return {draw, setVisible};
}
