import { API_CONFIG } from '../config/config.js';
import { WeatherAppError } from '../services/errorHandler.js';
import { safeNumber } from '../utils/helpers.js';

let activeWeatherController = null;

export function cancelPendingWeatherFetch() {
  if (activeWeatherController) {
    activeWeatherController.abort();
    activeWeatherController = null;
  }
}

export function validateAndTransformWeather(payload, city) {
  if (
    !payload ||
    typeof payload !== 'object' ||
    !payload.current ||
    !payload.hourly ||
    !payload.daily ||
    !Array.isArray(payload.hourly.time) ||
    !Array.isArray(payload.daily.time) ||
    payload.daily.time.length === 0
  ) {
    throw new WeatherAppError(
      'INVALID_WEATHER_PAYLOAD',
      'Incomplete weather telemetry',
      'The weather API returned incomplete forecast data for this location.'
    );
  }

  const current = payload.current;
  const hourly = payload.hourly;
  const daily = payload.daily;

  const currentTimePrefix = typeof current.time === 'string' ? current.time.slice(0, 13) : '';
  let currentHourIdx = hourly.time.findIndex((t) => typeof t === 'string' && t.startsWith(currentTimePrefix));
  if (currentHourIdx === -1) {
    currentHourIdx = 0;
  }

  const currentVisibility = safeNumber(hourly.visibility?.[currentHourIdx]);
  const currentUv =
    safeNumber(hourly.uv_index?.[currentHourIdx]) ?? safeNumber(daily.uv_index_max?.[0]);
  const currentDewPoint = safeNumber(hourly.dew_point_2m?.[currentHourIdx]);
  const currentCloudCover =
    safeNumber(current.cloud_cover) ?? safeNumber(hourly.cloud_cover?.[currentHourIdx], 0);

  const hourlyForecast = [];
  const maxHours = Math.min(hourly.time.length, currentHourIdx + 48);
  for (let i = currentHourIdx; i < maxHours; i += 1) {
    const temp = safeNumber(hourly.temperature_2m?.[i]);
    if (temp === null) continue;
    hourlyForecast.push({
      time: hourly.time[i],
      temperature: temp,
      weatherCode: safeNumber(hourly.weather_code?.[i], 0),
      precipitationProbability: safeNumber(hourly.precipitation_probability?.[i], 0),
      uvIndex: safeNumber(hourly.uv_index?.[i]),
      cloudCover: safeNumber(hourly.cloud_cover?.[i], 0),
      isDay: hourly.is_day?.[i] !== 0,
      isCurrentHour: i === currentHourIdx,
    });
  }

  const daysCount = Math.min(API_CONFIG.FORECAST_DAYS, daily.time.length);
  const dailyForecast = [];
  for (let i = 0; i < daysCount; i += 1) {
    dailyForecast.push({
      date: daily.time[i],
      weatherCode: safeNumber(daily.weather_code?.[i], 0),
      tempMax: safeNumber(daily.temperature_2m_max?.[i]),
      tempMin: safeNumber(daily.temperature_2m_min?.[i]),
      sunrise: daily.sunrise?.[i] || null,
      sunset: daily.sunset?.[i] || null,
      uvIndexMax: safeNumber(daily.uv_index_max?.[i]),
      precipitationSum: safeNumber(daily.precipitation_sum?.[i], 0),
      precipitationProbabilityMax: safeNumber(daily.precipitation_probability_max?.[i], 0),
      windSpeedMax: safeNumber(daily.wind_speed_10m_max?.[i]),
    });
  }

  return {
    city,
    timezone: payload.timezone || city.timezone || 'UTC',
    current: {
      time: current.time || '',
      temperature: safeNumber(current.temperature_2m),
      apparentTemperature: safeNumber(current.apparent_temperature),
      humidity: safeNumber(current.relative_humidity_2m),
      dewPoint: currentDewPoint,
      weatherCode: safeNumber(current.weather_code, 0),
      isDay: current.is_day !== 0,
      pressure: safeNumber(current.surface_pressure),
      windSpeed: safeNumber(current.wind_speed_10m),
      windGusts: safeNumber(current.wind_gusts_10m),
      windDirection: safeNumber(current.wind_direction_10m),
      precipitation: safeNumber(current.precipitation, 0),
      precipitationToday: safeNumber(daily.precipitation_sum?.[0], 0),
      cloudCover: currentCloudCover,
      visibility: currentVisibility,
      uvIndex: currentUv,
      sunrise: daily.sunrise?.[0] || null,
      sunset: daily.sunset?.[0] || null,
    },
    hourly: hourlyForecast,
    daily: dailyForecast,
  };
}

export async function fetchWeatherForCity(city) {
  if (!city || typeof city.latitude !== 'number' || typeof city.longitude !== 'number') {
    throw new WeatherAppError(
      'INVALID_COORDINATES',
      'Invalid location coordinates',
      'Selected location is missing latitude or longitude coordinates.'
    );
  }

  cancelPendingWeatherFetch();
  const controller = new AbortController();
  activeWeatherController = controller;

  const url = new URL(API_CONFIG.FORECAST_URL);
  url.searchParams.set('latitude', String(city.latitude));
  url.searchParams.set('longitude', String(city.longitude));
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('forecast_days', String(API_CONFIG.FORECAST_DAYS + 1));
  url.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,surface_pressure,wind_speed_10m,wind_gusts_10m,wind_direction_10m,precipitation,cloud_cover'
  );
  url.searchParams.set(
    'hourly',
    'temperature_2m,weather_code,precipitation_probability,visibility,uv_index,dew_point_2m,cloud_cover,is_day'
  );
  url.searchParams.set(
    'daily',
    'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max'
  );

  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, API_CONFIG.REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url.toString(), {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new WeatherAppError(
        'WEATHER_HTTP_ERROR',
        'Weather telemetry unavailable',
        `Open-Meteo returned HTTP ${response.status}. Please retry.`
      );
    }

    const payload = await response.json();
    return validateAndTransformWeather(payload, city);
  } catch (err) {
    if (timedOut) {
      const timeoutErr = new Error('Request timed out');
      timeoutErr.name = 'TimeoutError';
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
    if (activeWeatherController === controller) {
      activeWeatherController = null;
    }
  }
}
