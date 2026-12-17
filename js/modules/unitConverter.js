export function convertTemperature(celsius, unit = 'celsius') {
  if (typeof celsius !== 'number' || Number.isNaN(celsius)) {
    return null;
  }
  if (unit === 'fahrenheit') {
    return (celsius * 9) / 5 + 32;
  }
  return celsius;
}

export function formatTemperature(celsius, unit = 'celsius', withSymbol = true) {
  const converted = convertTemperature(celsius, unit);
  if (converted === null) {
    return '--';
  }
  const rounded = Math.round(converted);
  if (!withSymbol) {
    return `${rounded}°`;
  }
  return `${rounded}°${unit === 'fahrenheit' ? 'F' : 'C'}`;
}

export function convertWindSpeed(kmh, windUnit = 'kmh') {
  if (typeof kmh !== 'number' || Number.isNaN(kmh)) {
    return null;
  }
  if (windUnit === 'mph') {
    return kmh * 0.621371;
  }
  return kmh;
}

export function formatWindSpeed(kmh, windUnit = 'kmh') {
  const converted = convertWindSpeed(kmh, windUnit);
  if (converted === null) {
    return 'Unavailable';
  }
  const rounded = Math.round(converted);
  return `${rounded} ${windUnit === 'mph' ? 'mph' : 'km/h'}`;
}
