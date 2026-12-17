export function createEl(tag, options = {}) {
  const el = document.createElement(tag);
  if (options.className) {
    el.className = options.className;
  }
  if (options.text !== undefined) {
    el.textContent = String(options.text);
  }
  if (options.attrs) {
    for (const [key, value] of Object.entries(options.attrs)) {
      if (value !== undefined && value !== null) {
        el.setAttribute(key, String(value));
      }
    }
  }
  return el;
}

export function clearElement(container) {
  if (!container) return;
  while (container.firstChild) {
    container.removeChild(container.firstChild);
  }
}

export function buildWeatherIconSvg(iconType, isDay = true, size = 40, animated = false) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 64 64');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  if (animated) {
    svg.classList.add('weather-anim-float');
  }

  const addNode = (tag, attrs) => {
    const node = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    svg.appendChild(node);
    return node;
  };

  const cloudPath =
    'M20 44h25a9 9 0 0 0 1.4-17.9A13 13 0 0 0 21.5 23a10.5 10.5 0 0 0-1.5 21Z';

  if (iconType === 'clear' || iconType === 'mainly-clear') {
    if (isDay) {
      const raysGroup = addNode('g', {
        class: animated ? 'weather-anim-sun-rays' : '',
        stroke: '#FBBF24',
        'stroke-width': '2.8',
        'stroke-linecap': 'round',
      });
      const rays = [
        [32, 6, 32, 12],
        [32, 52, 32, 58],
        [6, 32, 12, 32],
        [52, 32, 58, 32],
        [13.6, 13.6, 17.8, 17.8],
        [46.2, 46.2, 50.4, 50.4],
        [50.4, 13.6, 46.2, 17.8],
        [17.8, 46.2, 13.6, 50.4],
      ];
      rays.forEach(([x1, y1, x2, y2]) => {
        const line = document.createElementNS(ns, 'line');
        line.setAttribute('x1', String(x1));
        line.setAttribute('y1', String(y1));
        line.setAttribute('x2', String(x2));
        line.setAttribute('y2', String(y2));
        raysGroup.appendChild(line);
      });
      addNode('circle', { cx: '32', cy: '32', r: '13', fill: '#FBBF24' });
      addNode('circle', { cx: '32', cy: '32', r: '9', fill: '#FDE68A', opacity: '0.6' });
    } else {
      addNode('path', {
        d: 'M38 14a16 16 0 1 0 14 23.7A13.5 13.5 0 0 1 38 14Z',
        fill: '#C4B5FD',
      });
      addNode('circle', { cx: '46', cy: '18', r: '1.8', fill: '#E0E7FF' });
      addNode('circle', { cx: '20', cy: '18', r: '1.4', fill: '#E0E7FF' });
    }
    if (iconType === 'mainly-clear') {
      addNode('path', {
        d: 'M24 48h18a6.5 6.5 0 0 0 1-12.9A9.5 9.5 0 0 0 25 33a7.5 7.5 0 0 0-1 15Z',
        fill: '#CBD5E1',
        opacity: '0.9',
      });
    }
    return svg;
  }

  if (iconType === 'partly-cloudy') {
    if (isDay) {
      addNode('circle', { cx: '23', cy: '23', r: '10', fill: '#FBBF24' });
    } else {
      addNode('path', {
        d: 'M26 13a10 10 0 1 0 9 14.5A8.5 8.5 0 0 1 26 13Z',
        fill: '#C4B5FD',
      });
    }
    addNode('path', { d: cloudPath, fill: '#E2E8F0' });
    return svg;
  }

  if (iconType === 'fog') {
    addNode('path', { d: cloudPath, fill: '#94A3B8', opacity: '0.85' });
    [48, 53].forEach((y, idx) => {
      addNode('line', {
        x1: idx === 0 ? '14' : '18',
        y1: String(y),
        x2: idx === 0 ? '50' : '46',
        y2: String(y),
        stroke: '#94A3B8',
        'stroke-width': '3',
        'stroke-linecap': 'round',
      });
    });
    return svg;
  }

  if (iconType === 'drizzle' || iconType === 'rain' || iconType === 'heavy-rain' || iconType === 'sleet') {
    addNode('path', { d: cloudPath, fill: '#94A3B8' });
    const dropCount = iconType === 'heavy-rain' ? 4 : 3;
    const xs = dropCount === 4 ? [20, 28, 36, 44] : [23, 32, 41];
    xs.forEach((x, idx) => {
      addNode('line', {
        x1: String(x),
        y1: '47',
        x2: String(x - 2),
        y2: '55',
        stroke: iconType === 'sleet' ? '#BAE6FD' : '#38BDF8',
        'stroke-width': '2.8',
        'stroke-linecap': 'round',
        class: animated ? (idx % 2 === 0 ? 'weather-anim-rain' : 'weather-anim-rain-delay') : '',
      });
    });
    return svg;
  }

  if (iconType === 'snow') {
    addNode('path', { d: cloudPath, fill: '#CBD5E1' });
    [23, 32, 41].forEach((x, idx) => {
      addNode('circle', {
        cx: String(x),
        cy: idx === 1 ? '53' : '50',
        r: '2.4',
        fill: '#E0F2FE',
        class: animated ? (idx % 2 === 0 ? 'weather-anim-rain' : 'weather-anim-rain-delay') : '',
      });
    });
    return svg;
  }

  if (iconType === 'thunderstorm') {
    addNode('path', { d: cloudPath, fill: '#64748B' });
    addNode('polygon', {
      points: '34,42 26,52 32,52 29,60 40,49 34,49',
      fill: '#FACC15',
      class: animated ? 'weather-anim-flash' : '',
    });
    return svg;
  }

  // Default cloudy / overcast
  addNode('path', { d: cloudPath, fill: '#CBD5E1' });
  addNode('path', {
    d: 'M15 47h24a7 7 0 0 0 1-13.9A10 10 0 0 0 21 31a8 8 0 0 0-6 16Z',
    fill: '#94A3B8',
    opacity: '0.85',
  });
  return svg;
}
