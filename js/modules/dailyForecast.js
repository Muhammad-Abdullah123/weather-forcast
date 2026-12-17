import { formatDayInfo, formatHourLabel } from '../services/dateService.js';
import { buildWeatherIconSvg, clearElement, createEl } from '../utils/dom.js';
import { describeUvIndex, getWeatherDescription } from '../utils/helpers.js';
import { formatTemperature, formatWindSpeed } from './unitConverter.js';

export function renderDailySkeleton(container) {
  if (!container) return;
  clearElement(container);

  for (let i = 0; i < 5; i += 1) {
    const item = createEl('div', { className: 'daily-item' });
    const row = createEl('div', { className: 'daily-trigger' });
    row.appendChild(createEl('div', { className: 'skeleton-line', attrs: { style: 'width: 44px; height: 14px;' } }));
    row.appendChild(createEl('div', { className: 'skeleton-block', attrs: { style: 'width: 24px; height: 24px; border-radius: 50%;' } }));
    row.appendChild(createEl('div', { className: 'skeleton-line', attrs: { style: 'width: 28px; height: 14px;' } }));
    row.appendChild(createEl('div', { className: 'skeleton-line', attrs: { style: 'width: 100%; height: 6px;' } }));
    row.appendChild(createEl('div', { className: 'skeleton-line', attrs: { style: 'width: 28px; height: 14px;' } }));
    row.appendChild(createEl('div', { className: 'skeleton-line', attrs: { style: 'width: 30px; height: 14px;' } }));
    item.appendChild(row);
    container.appendChild(item);
  }
}

export function renderDailyForecast(container, dailyData, preferences, options = {}) {
  if (!container || !Array.isArray(dailyData)) return;
  clearElement(container);

  const unit = preferences?.unit || 'celsius';
  const windUnit = preferences?.windUnit || 'kmh';
  const fiveDays = dailyData.slice(0, 5);
  const extendedMode = Boolean(options.extended);

  const validMins = fiveDays.map((d) => d.tempMin).filter((v) => typeof v === 'number');
  const validMaxs = fiveDays.map((d) => d.tempMax).filter((v) => typeof v === 'number');
  const globalMin = validMins.length ? Math.min(...validMins) : 0;
  const globalMax = validMaxs.length ? Math.max(...validMaxs) : 30;
  const span = Math.max(1, globalMax - globalMin);

  fiveDays.forEach((day, index) => {
    const cond = getWeatherDescription(day.weatherCode);
    const { dayName, dateLabel } = formatDayInfo(day.date, index);
    const isExpanded = Boolean(options.expandAll) || (Boolean(options.expandFirst) && index === 0);

    const item = createEl('div', {
      className: `daily-item${isExpanded ? ' is-expanded' : ''}`,
    });

    const trigger = createEl('button', {
      className: 'daily-trigger',
      attrs: {
        type: 'button',
        'aria-expanded': String(isExpanded),
      },
    });

    const dayLabel = extendedMode ? `${dayName} · ${dateLabel}` : dayName;
    trigger.appendChild(createEl('span', { className: 'daily-day-name', text: dayLabel }));
    trigger.appendChild(buildWeatherIconSvg(cond.icon, true, 24, false));

    if (extendedMode) {
      trigger.appendChild(createEl('span', { className: 'daily-precip-label', text: cond.label }));
    }

    trigger.appendChild(
      createEl('span', { className: 'daily-temp-min', text: formatTemperature(day.tempMin, unit, false) })
    );

    const rangeBar = createEl('div', { className: 'daily-range-bar', attrs: { 'aria-hidden': 'true' } });
    const leftPct =
      typeof day.tempMin === 'number' ? ((day.tempMin - globalMin) / span) * 100 : 0;
    const widthPct =
      typeof day.tempMin === 'number' && typeof day.tempMax === 'number'
        ? Math.max(14, ((day.tempMax - day.tempMin) / span) * 100)
        : 50;
    const rangeFill = createEl('div', {
      className: 'daily-range-fill',
      attrs: {
        style: `left: ${Math.min(86, Math.max(0, leftPct))}%; width: ${Math.min(100 - leftPct, widthPct)}%;`,
      },
    });
    rangeBar.appendChild(rangeFill);
    trigger.appendChild(rangeBar);

    trigger.appendChild(
      createEl('span', { className: 'daily-temp-max', text: formatTemperature(day.tempMax, unit, false) })
    );

    const precipProb =
      typeof day.precipitationProbabilityMax === 'number'
        ? `${Math.round(day.precipitationProbabilityMax)}%`
        : '0%';
    trigger.appendChild(createEl('span', { className: 'daily-precip-pct', text: precipProb }));

    if (extendedMode) {
      trigger.appendChild(createEl('span', { text: isExpanded ? '▴' : '▾', attrs: { 'aria-hidden': 'true' } }));
    }

    const detailsPanel = createEl('div', {
      className: `daily-details-panel${isExpanded ? '' : ' is-hidden'}`,
    });

    const precipRain =
      typeof day.precipitationSum === 'number' ? `${day.precipitationSum.toFixed(1)} mm` : '0.0 mm';
    const uvText =
      typeof day.uvIndexMax === 'number'
        ? `${day.uvIndexMax.toFixed(1)} (${describeUvIndex(day.uvIndexMax)})`
        : 'Unavailable';
    const windText = formatWindSpeed(day.windSpeedMax, windUnit);
    const daylightText =
      day.sunrise && day.sunset
        ? `${formatHourLabel(day.sunrise)} – ${formatHourLabel(day.sunset)}`
        : 'Unavailable';

    const detailItems = [
      { label: 'Precipitation', value: `${precipProb} (${precipRain})` },
      { label: 'Peak Wind', value: windText },
      { label: 'Max UV Index', value: uvText },
      { label: 'Daylight', value: daylightText },
    ];

    detailItems.forEach((metric) => {
      const box = createEl('div', { className: 'daily-metric' });
      box.appendChild(createEl('span', { className: 'daily-metric-label', text: metric.label }));
      box.appendChild(createEl('span', { className: 'daily-metric-value', text: metric.value }));
      detailsPanel.appendChild(box);
    });

    trigger.addEventListener('click', () => {
      const expanded = item.classList.toggle('is-expanded');
      trigger.setAttribute('aria-expanded', String(expanded));
      detailsPanel.classList.toggle('is-hidden', !expanded);
    });

    item.appendChild(trigger);
    item.appendChild(detailsPanel);
    container.appendChild(item);
  });
}
