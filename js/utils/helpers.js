import { WMO_WEATHER_CODES } from '../config/config.js';

export function debounce(fn, delayMs = 280) {
  let timerId = null;
  return (...args) => {
    if (timerId !== null) {
      clearTimeout(timerId);
    }
    timerId = setTimeout(() => {
      timerId = null;
      fn(...args);
    }, delayMs);
  };
}

export function getWeatherDescription(code) {
  const entry = WMO_WEATHER_CODES[code];
  if (entry) {
    return entry;
  }
  return { label: 'Atmospheric Conditions', icon: 'cloudy' };
}

export function formatWindDirection(degrees) {
  if (typeof degrees !== 'number' || Number.isNaN(degrees)) {
    return '';
  }
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(((degrees % 360) + 360) % 360 / 45) % 8;
  return dirs[idx];
}

export function describeUvIndex(uv) {
  if (typeof uv !== 'number' || Number.isNaN(uv)) {
    return 'Unavailable';
  }
  if (uv < 3) return 'Low';
  if (uv < 6) return 'Moderate';
  if (uv < 8) return 'High';
  if (uv < 11) return 'Very High';
  return 'Extreme';
}

export function describeVisibility(meters) {
  if (typeof meters !== 'number' || Number.isNaN(meters)) {
    return { formatted: 'Unavailable', note: 'Sensor data pending' };
  }
  const km = meters / 1000;
  const formatted = km >= 10 ? `${Math.round(km)} km` : `${km.toFixed(1)} km`;
  let note = 'Clear horizon';
  if (km < 2) note = 'Restricted visibility';
  else if (km < 6) note = 'Light haze';
  else if (km < 12) note = 'Good visibility';
  return { formatted, note };
}

export function hexToRgbString(hex) {
  if (typeof hex !== 'string') {
    return '0, 212, 255';
  }
  const cleaned = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return '0, 212, 255';
  }
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

export function getContrastTextOnHex(hex) {
  const rgbStr = hexToRgbString(hex);
  const [r, g, b] = rgbStr.split(',').map((n) => Number(n.trim()));
  // Relative luminance check for WCAG contrast on accent buttons
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.56 ? '#04101A' : '#FFFFFF';
}

export function safeNumber(val, fallback = null) {
  return typeof val === 'number' && !Number.isNaN(val) && Number.isFinite(val) ? val : fallback;
}
