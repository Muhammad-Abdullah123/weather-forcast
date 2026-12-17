import test from 'node:test';
import assert from 'node:assert/strict';
import {
  convertTemperature,
  formatTemperature,
  convertWindSpeed,
  formatWindSpeed,
} from '../js/modules/unitConverter.js';
import { addCityToHistory, removeCityFromHistory } from '../js/modules/recentCities.js';
import {
  describeUvIndex,
  describeVisibility,
  formatWindDirection,
  getContrastTextOnHex,
  getWeatherDescription,
  hexToRgbString,
} from '../js/utils/helpers.js';
import { formatDayInfo, formatHourLabel, formatShortHour } from '../js/services/dateService.js';
import { normalizeCityResult } from '../js/api/geoApi.js';
import { validateAndTransformWeather } from '../js/api/weatherApi.js';
import { deriveAtmosphericAdvisory } from '../js/modules/currentWeather.js';

test('temperature conversion handles Celsius and Fahrenheit accurately', () => {
  assert.equal(convertTemperature(0, 'celsius'), 0);
  assert.equal(convertTemperature(0, 'fahrenheit'), 32);
  assert.equal(convertTemperature(25, 'fahrenheit'), 77);
  assert.equal(formatTemperature(20.6, 'celsius', true), '21°C');
  assert.equal(formatTemperature(20, 'fahrenheit', true), '68°F');
  assert.equal(formatTemperature(null, 'celsius', true), '--');
});

test('wind speed conversion converts km/h to mph cleanly', () => {
  assert.equal(Math.round(convertWindSpeed(100, 'mph') ?? 0), 62);
  assert.equal(formatWindSpeed(24, 'kmh'), '24 km/h');
  assert.equal(formatWindSpeed(null, 'kmh'), 'Unavailable');
});

test('recent cities history enforces max 5 unique entries ordered most-recent first', () => {
  const cities = [1, 2, 3, 4, 5].map((n) => ({
    id: String(n),
    name: `City${n}`,
    country: 'Country',
  }));
  const updated = addCityToHistory(cities, { id: '6', name: 'City6', country: 'Country' }, 5);
  assert.equal(updated.length, 5);
  assert.equal(updated[0].id, '6');
  assert.equal(updated[4].id, '4');

  // Re-adding existing city promotes it to front without duplicates
  const promoted = addCityToHistory(updated, { id: '3', name: 'City3', country: 'Country' }, 5);
  assert.equal(promoted.length, 5);
  assert.equal(promoted[0].id, '3');

  const removed = removeCityFromHistory(promoted, '3');
  assert.equal(removed.length, 4);
  assert.equal(removed.some((c) => c.id === '3'), false);
});

test('weather helpers map WMO codes, wind directions, UV, and visibility', () => {
  assert.equal(getWeatherDescription(0).label, 'Clear Sky');
  assert.equal(getWeatherDescription(95).icon, 'thunderstorm');
  assert.equal(formatWindDirection(0), 'N');
  assert.equal(formatWindDirection(90), 'E');
  assert.equal(formatWindDirection(225), 'SW');
  assert.equal(describeUvIndex(1.5), 'Low');
  assert.equal(describeUvIndex(7.2), 'High');
  assert.equal(describeVisibility(15000).formatted, '15 km');
  assert.equal(describeVisibility(null).formatted, 'Unavailable');
});

test('color contrast helpers convert hex to RGB and pick readable text color', () => {
  assert.equal(hexToRgbString('#00D4FF'), '0, 212, 255');
  assert.equal(getContrastTextOnHex('#00D4FF'), '#04101A');
  assert.equal(getContrastTextOnHex('#1E1B4B'), '#FFFFFF');
});

test('dateService formats ISO hours and day names reliably', () => {
  assert.equal(formatHourLabel('2026-12-16T00:15'), '12:15 AM');
  assert.equal(formatHourLabel('2026-12-16T14:30'), '2:30 PM');
  assert.equal(formatShortHour('2026-12-16T09:00'), '9 AM');
  assert.equal(formatDayInfo('2026-12-16', 0).dayName, 'Today');
  assert.equal(formatDayInfo('2026-12-17', 1).dayName, 'Thu');
});

test('API normalization and validation handle valid and invalid payloads', () => {
  const city = normalizeCityResult({
    id: 123,
    name: 'Tokyo',
    country: 'Japan',
    country_code: 'JP',
    admin1: 'Tokyo',
    latitude: 35.6895,
    longitude: 139.6917,
    timezone: 'Asia/Tokyo',
  });
  assert.equal(city?.name, 'Tokyo');

  const transformed = validateAndTransformWeather(
    {
      timezone: 'Asia/Tokyo',
      current: {
        time: '2026-12-16T15:00',
        temperature_2m: 12.4,
        apparent_temperature: 10.8,
        relative_humidity_2m: 58,
        weather_code: 1,
        is_day: 1,
        surface_pressure: 1018,
        wind_speed_10m: 14,
        wind_direction_10m: 45,
      },
      hourly: {
        time: ['2026-12-16T15:00', '2026-12-16T16:00'],
        temperature_2m: [12.4, 11.9],
        weather_code: [1, 2],
        precipitation_probability: [10, 20],
        visibility: [20000, 18000],
        uv_index: [2.1, 1.2],
        is_day: [1, 1],
      },
      daily: {
        time: ['2026-12-16', '2026-12-17'],
        weather_code: [1, 3],
        temperature_2m_max: [14.2, 13.0],
        temperature_2m_min: [6.5, 5.1],
        sunrise: ['2026-12-16T06:44', '2026-12-17T06:45'],
        sunset: ['2026-12-16T16:30', '2026-12-17T16:31'],
        uv_index_max: [3.2, 2.8],
        precipitation_sum: [0, 1.2],
        precipitation_probability_max: [10, 45],
        wind_speed_10m_max: [18, 22],
      },
    },
    city
  );

  assert.equal(transformed.current.temperature, 12.4);
  assert.equal(transformed.current.visibility, 20000);
  assert.equal(transformed.hourly.length, 2);
  assert.equal(transformed.daily.length, 2);

  assert.throws(() => validateAndTransformWeather({}, city), /incomplete/i);
});

test('deriveAtmosphericAdvisory flags severe weather and solar window cleanly', () => {
  const storm = deriveAtmosphericAdvisory({ weatherCode: 95 });
  assert.equal(storm?.isWarning, true);

  const calm = deriveAtmosphericAdvisory({
    weatherCode: 1,
    windGusts: 15,
    uvIndex: 2,
    visibility: 15000,
    precipitation: 0,
    sunrise: '2026-12-16T07:50',
    sunset: '2026-12-16T15:55',
  });
  assert.equal(calm?.isWarning, false);
  assert.match(calm?.text || '', /Sunrise 7:50 AM/);
});
