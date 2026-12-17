import { formatCityLocalDate, formatHourLabel } from '../services/dateService.js';
import { buildWeatherIconSvg, clearElement, createEl } from '../utils/dom.js';
import { getWeatherDescription } from '../utils/helpers.js';
import { formatTemperature, formatWindSpeed } from './unitConverter.js';

export function deriveAtmosphericAdvisory(current) {
  if (!current) return null;
  const code = current.weatherCode;
  if (code >= 95) {
    return {
      isWarning: true,
      text: 'Atmospheric Advisory: Active thunderstorm and lightning risk in area',
    };
  }
  if (typeof current.windGusts === 'number' && current.windGusts >= 55) {
    return {
      isWarning: true,
      text: `Wind Advisory: Strong surface gusts reaching ${Math.round(current.windGusts)} km/h`,
    };
  }
  if (typeof current.uvIndex === 'number' && current.uvIndex >= 7) {
    return {
      isWarning: true,
      text: `UV Advisory: High solar radiation (${current.uvIndex.toFixed(1)}) — protection advised`,
    };
  }
  if (typeof current.visibility === 'number' && current.visibility < 2000) {
    return {
      isWarning: true,
      text: 'Visibility Advisory: Dense fog or mist reducing horizontal visibility',
    };
  }
  if (typeof current.precipitation === 'number' && current.precipitation >= 4) {
    return {
      isWarning: true,
      text: `Precipitation Advisory: Heavy rainfall intensity (${current.precipitation.toFixed(1)} mm/h)`,
    };
  }
  return {
    isWarning: false,
    text: `Solar Window: Sunrise ${current.sunrise ? formatHourLabel(current.sunrise) : '--'} · Sunset ${current.sunset ? formatHourLabel(current.sunset) : '--'}`,
  };
}

export function renderCurrentWeatherSkeleton(container) {
  if (!container) return;
  clearElement(container);

  container.appendChild(createEl('div', { className: 'skeleton-line', attrs: { style: 'width: 170px; height: 14px;' } }));
  container.appendChild(createEl('div', { className: 'skeleton-line', attrs: { style: 'width: 280px; height: 32px; margin-top: 6px;' } }));
  container.appendChild(createEl('div', { className: 'skeleton-line', attrs: { style: 'width: 150px; height: 66px; margin-top: 8px;' } }));
  container.appendChild(createEl('div', { className: 'skeleton-line', attrs: { style: 'width: 260px; height: 18px; margin-top: 8px;' } }));
}

export function renderCurrentWeather(container, weatherData, preferences, handlers = {}) {
  if (!container || !weatherData) return;
  clearElement(container);

  const { city, current } = weatherData;
  const unit = preferences?.unit || 'celsius';
  const windUnit = preferences?.windUnit || 'kmh';
  const condition = getWeatherDescription(current.weatherCode);

  const dateLine = createEl('div', {
    className: 'hero-date-line',
    text: formatCityLocalDate(current.time).toUpperCase(),
  });

  const locationText = [city.name, city.country].filter(Boolean).join(', ');
  const heading = createEl('h1', {
    className: 'current-location-title',
    text: locationText.toUpperCase(),
  });

  const tempRow = createEl('div', { className: 'hero-temp-row' });
  tempRow.appendChild(
    createEl('div', {
      className: 'current-temp-value',
      text: formatTemperature(current.temperature, unit, true),
      attrs: { 'data-testid': 'current-temperature' },
    })
  );
  tempRow.appendChild(buildWeatherIconSvg(condition.icon, current.isDay, 54, true));

  const condDesc = createEl('p', {
    className: 'current-condition-desc',
    text: condition.label,
  });

  const inlineStats = [
    `Feels like ${formatTemperature(current.apparentTemperature, unit, true)}`,
    `Wind ${formatWindSpeed(current.windSpeed, windUnit)}`,
    `Humidity ${typeof current.humidity === 'number' ? `${Math.round(current.humidity)}%` : 'Unavailable'}`,
    `UV Index ${typeof current.uvIndex === 'number' ? current.uvIndex.toFixed(1) : 'Unavailable'}`,
  ];
  const metaRow = createEl('div', {
    className: 'hero-inline-meta',
    text: inlineStats.join(' · '),
  });

  container.appendChild(dateLine);
  container.appendChild(heading);
  container.appendChild(tempRow);
  container.appendChild(condDesc);
  container.appendChild(metaRow);

  const advisory = deriveAtmosphericAdvisory(current);
  if (advisory) {
    const advisoryBox = createEl('div', {
      className: `hero-advisory-box${advisory.isWarning ? ' is-warning' : ''}`,
    });
    const iconSpan = createEl('span', {
      className: 'hero-advisory-icon',
      text: advisory.isWarning ? '⚠' : '☀',
      attrs: { 'aria-hidden': 'true' },
    });
    advisoryBox.appendChild(iconSpan);
    advisoryBox.appendChild(createEl('span', { text: advisory.text }));
    container.appendChild(advisoryBox);
  }

  const ctaRow = createEl('div', { className: 'hero-cta-row' });
  const hourlyBtn = createEl('button', {
    className: 'primary-glow-btn',
    text: 'Hourly Analytics',
    attrs: { type: 'button' },
  });
  hourlyBtn.addEventListener('click', () => {
    if (typeof handlers.onHourlyDetails === 'function') {
      handlers.onHourlyDetails();
    }
  });

  const outlookBtn = createEl('button', {
    className: 'hero-secondary-btn',
    text: '5-Day Outlook',
    attrs: { type: 'button' },
  });
  outlookBtn.addEventListener('click', () => {
    if (typeof handlers.onFiveDayOutlook === 'function') {
      handlers.onFiveDayOutlook();
    }
  });

  ctaRow.appendChild(hourlyBtn);
  ctaRow.appendChild(outlookBtn);
  container.appendChild(ctaRow);
}
