import { clearElement, createEl } from '../utils/dom.js';
import {
  describeUvIndex,
  describeVisibility,
  formatWindDirection,
} from '../utils/helpers.js';
import { formatTemperature, formatWindSpeed } from './unitConverter.js';

function createWindCompass(degrees) {
  const ns = 'http://www.w3.org/2000/svg';
  const wrap = createEl('div', { className: 'wind-compass', attrs: { 'aria-hidden': 'true' } });
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '16');
  svg.setAttribute('height', '16');
  const arrow = document.createElementNS(ns, 'polygon');
  arrow.setAttribute('points', '12,3 16,19 12,15.5 8,19');
  arrow.setAttribute('fill', 'currentColor');
  const rot = typeof degrees === 'number' ? Math.round(degrees) : 0;
  arrow.setAttribute('transform', `rotate(${rot} 12 12)`);
  svg.appendChild(arrow);
  wrap.appendChild(svg);
  return wrap;
}

function createUvRing(uv) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 36 36');
  svg.setAttribute('class', 'uv-ring');
  svg.setAttribute('aria-hidden', 'true');

  const bg = document.createElementNS(ns, 'circle');
  bg.setAttribute('cx', '18');
  bg.setAttribute('cy', '18');
  bg.setAttribute('r', '14');
  bg.setAttribute('fill', 'none');
  bg.setAttribute('stroke', 'var(--border-hairline)');
  bg.setAttribute('stroke-width', '3.5');

  const pct = typeof uv === 'number' ? Math.min(1, Math.max(0.06, uv / 11)) : 0.06;
  const circumference = 2 * Math.PI * 14;
  const fg = document.createElementNS(ns, 'circle');
  fg.setAttribute('cx', '18');
  fg.setAttribute('cy', '18');
  fg.setAttribute('r', '14');
  fg.setAttribute('fill', 'none');
  fg.setAttribute('stroke', 'var(--accent)');
  fg.setAttribute('stroke-width', '3.5');
  fg.setAttribute('stroke-linecap', 'round');
  fg.setAttribute('stroke-dasharray', `${(pct * circumference).toFixed(1)} ${circumference.toFixed(1)}`);
  fg.setAttribute('transform', 'rotate(-90 18 18)');

  svg.appendChild(bg);
  svg.appendChild(fg);
  return svg;
}

export function renderWeatherDetailsSkeleton(container) {
  if (!container) return;
  clearElement(container);

  const header = createEl('div', { className: 'bento-header' });
  header.appendChild(createEl('h2', { className: 'bento-title', text: 'Weather Metrics' }));
  container.appendChild(header);

  const grid = createEl('div', { className: 'details-items-container' });
  for (let i = 0; i < 6; i += 1) {
    const tile = createEl('div', { className: 'detail-tile' });
    tile.appendChild(createEl('div', { className: 'skeleton-line', attrs: { style: 'width: 64px; height: 12px;' } }));
    tile.appendChild(createEl('div', { className: 'skeleton-line', attrs: { style: 'width: 82px; height: 20px;' } }));
    tile.appendChild(createEl('div', { className: 'skeleton-line', attrs: { style: 'width: 90px; height: 10px;' } }));
    grid.appendChild(tile);
  }
  container.appendChild(grid);
}

export function renderWeatherDetails(container, weatherData, preferences) {
  if (!container || !weatherData) return;
  clearElement(container);

  const { current } = weatherData;
  const unit = preferences?.unit || 'celsius';
  const windUnit = preferences?.windUnit || 'kmh';

  const header = createEl('div', { className: 'bento-header' });
  header.appendChild(createEl('h2', { className: 'bento-title', text: 'Weather Metrics' }));
  header.appendChild(createEl('span', { className: 'bento-meta', text: 'Live sensors' }));
  container.appendChild(header);

  const windDir = formatWindDirection(current.windDirection);
  const windVal = formatWindSpeed(current.windSpeed, windUnit);
  const windNote =
    typeof current.windGusts === 'number'
      ? `Gusts ${formatWindSpeed(current.windGusts, windUnit)}`
      : windDir
        ? `Direction ${windDir}`
        : 'Surface airflow';

  const rainToday =
    typeof current.precipitationToday === 'number'
      ? `${current.precipitationToday.toFixed(1)} mm`
      : '0.0 mm';
  const rainRate =
    typeof current.precipitation === 'number' && current.precipitation > 0
      ? `${current.precipitation.toFixed(1)} mm/h now`
      : 'Dry surface';

  const uvAvailable = typeof current.uvIndex === 'number';
  const uvVal = uvAvailable ? `${current.uvIndex.toFixed(1)} · ${describeUvIndex(current.uvIndex)}` : 'Unavailable';
  const uvNote = uvAvailable ? 'Solar index' : 'Sensor unavailable';

  const humidityVal =
    typeof current.humidity === 'number' ? `${Math.round(current.humidity)}%` : 'Unavailable';
  const dewNote =
    typeof current.dewPoint === 'number'
      ? `Dew point ${formatTemperature(current.dewPoint, unit, true)}`
      : 'Relative moisture';

  const visInfo = describeVisibility(current.visibility);

  const pressureVal =
    typeof current.pressure === 'number' ? `${Math.round(current.pressure)} hPa` : 'Unavailable';
  let pressureNote = 'Steady barometric';
  if (typeof current.pressure === 'number') {
    if (current.pressure < 1005) pressureNote = 'Low pressure system';
    else if (current.pressure > 1022) pressureNote = 'High pressure ridge';
  }

  const metrics = [
    {
      label: 'Wind',
      value: `${windVal} ${windDir}`.trim(),
      note: windNote,
      visual: createWindCompass(current.windDirection),
    },
    {
      label: 'Rainfall',
      value: rainToday,
      note: rainRate === 'Dry surface' ? 'Total today' : rainRate,
    },
    {
      label: 'UV Index',
      value: uvVal,
      note: uvNote,
      visual: createUvRing(current.uvIndex),
    },
    {
      label: 'Humidity',
      value: humidityVal,
      note: dewNote,
    },
    {
      label: 'Visibility',
      value: visInfo.formatted,
      note: visInfo.note,
    },
    {
      label: 'Pressure',
      value: pressureVal,
      note: pressureNote,
    },
  ];

  const grid = createEl('div', { className: 'details-items-container' });
  metrics.forEach((metric) => {
    const tile = createEl('div', { className: 'detail-tile' });
    const tileHeader = createEl('div', { className: 'detail-tile-header' });
    tileHeader.appendChild(createEl('span', { text: metric.label }));

    const body = createEl('div', { className: 'detail-tile-body' });
    const textCol = createEl('div');
    textCol.appendChild(createEl('div', { className: 'detail-tile-value', text: metric.value }));
    textCol.appendChild(createEl('div', { className: 'detail-tile-note', text: metric.note }));
    body.appendChild(textCol);

    if (metric.visual) {
      body.appendChild(metric.visual);
    }

    tile.appendChild(tileHeader);
    tile.appendChild(body);
    grid.appendChild(tile);
  });

  container.appendChild(grid);
}
