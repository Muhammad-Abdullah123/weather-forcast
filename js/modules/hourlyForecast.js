import { formatShortHour } from '../services/dateService.js';
import { buildWeatherIconSvg, clearElement, createEl } from '../utils/dom.js';
import { getWeatherDescription } from '../utils/helpers.js';
import { formatTemperature } from './unitConverter.js';

export function renderHourlySkeleton(container) {
  if (!container) return;
  clearElement(container);

  for (let i = 0; i < 6; i += 1) {
    const card = createEl('div', { className: 'hourly-card' });
    card.appendChild(createEl('div', { className: 'skeleton-line', attrs: { style: 'width: 36px; height: 12px;' } }));
    card.appendChild(createEl('div', { className: 'skeleton-block', attrs: { style: 'width: 28px; height: 28px; border-radius: 50%;' } }));
    card.appendChild(createEl('div', { className: 'skeleton-line', attrs: { style: 'width: 32px; height: 16px;' } }));
    card.appendChild(createEl('div', { className: 'skeleton-block', attrs: { style: 'width: 8px; height: 44px;' } }));
    container.appendChild(card);
  }
}

export function renderHourlyForecast(container, hourlyData, preferences) {
  if (!container || !Array.isArray(hourlyData)) return;
  clearElement(container);

  const unit = preferences?.unit || 'celsius';
  const next24 = hourlyData.slice(0, 24);

  next24.forEach((hour, idx) => {
    const cond = getWeatherDescription(hour.weatherCode);
    const timeLabel = idx === 0 ? 'Now' : formatShortHour(hour.time);
    const tempText = formatTemperature(hour.temperature, unit, false);
    const precipPct =
      typeof hour.precipitationProbability === 'number'
        ? Math.max(0, Math.min(100, Math.round(hour.precipitationProbability)))
        : 0;

    const card = createEl('button', {
      className: `hourly-card${idx === 0 ? ' is-now' : ''}`,
      attrs: {
        type: 'button',
        'aria-label': `${timeLabel}, ${formatTemperature(hour.temperature, unit, true)}, ${cond.label}, ${precipPct}% precipitation`,
      },
    });

    card.appendChild(createEl('span', { className: 'hourly-time', text: timeLabel }));
    const icon = buildWeatherIconSvg(cond.icon, hour.isDay, 28, false);
    icon.classList.add('hourly-icon');
    card.appendChild(icon);
    card.appendChild(createEl('span', { className: 'hourly-temp', text: tempText }));
    card.appendChild(createEl('span', { className: 'hourly-precip-label', text: `${precipPct}%` }));

    const barTrack = createEl('div', { className: 'hourly-precip-track', attrs: { 'aria-hidden': 'true' } });
    const barFill = createEl('div', {
      className: 'hourly-precip-fill',
      attrs: { style: `height: ${Math.max(8, precipPct)}%` },
    });
    barTrack.appendChild(barFill);
    card.appendChild(barTrack);

    card.addEventListener('click', () => {
      container.querySelectorAll('.hourly-card').forEach((el) => el.classList.remove('is-now'));
      card.classList.add('is-now');
    });

    container.appendChild(card);
  });
}

export function bindHourlyScrollControls(container, leftBtn, rightBtn) {
  if (!container) return;
  const scrollStep = 260;
  if (leftBtn) {
    leftBtn.addEventListener('click', () => {
      container.scrollBy({ left: -scrollStep, behavior: 'smooth' });
    });
  }
  if (rightBtn) {
    rightBtn.addEventListener('click', () => {
      container.scrollBy({ left: scrollStep, behavior: 'smooth' });
    });
  }
}
