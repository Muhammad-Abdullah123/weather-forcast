import { API_CONFIG } from '../config/config.js';
import { WeatherAppError } from '../services/errorHandler.js';

let activeGeoController = null;

export function cancelPendingGeoSearch() {
  if (activeGeoController) {
    activeGeoController.abort();
    activeGeoController = null;
  }
}

export function normalizeCityResult(raw) {
  if (!raw || typeof raw.latitude !== 'number' || typeof raw.longitude !== 'number') {
    return null;
  }
  return {
    id: String(raw.id || `${raw.latitude.toFixed(3)},${raw.longitude.toFixed(3)}`),
    name: String(raw.name || 'Unknown City'),
    country: String(raw.country || ''),
    countryCode: String(raw.country_code || ''),
    admin1: String(raw.admin1 || ''),
    latitude: raw.latitude,
    longitude: raw.longitude,
    timezone: String(raw.timezone || 'auto'),
  };
}

export async function searchCities(query, count = API_CONFIG.MAX_SUGGESTIONS) {
  const trimmed = String(query || '').trim();
  if (trimmed.length < 2) {
    return [];
  }

  cancelPendingGeoSearch();
  const controller = new AbortController();
  activeGeoController = controller;

  const url = new URL(API_CONFIG.GEOCODING_URL);
  url.searchParams.set('name', trimmed);
  url.searchParams.set('count', String(count));
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url.toString(), {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new WeatherAppError(
        'GEO_HTTP_ERROR',
        'Location search failed',
        `Geocoding service returned status ${response.status}.`
      );
    }

    const payload = await response.json();
    if (!payload || typeof payload !== 'object') {
      throw new WeatherAppError(
        'GEO_INVALID_RESPONSE',
        'Unexpected geocoding response',
        'Received an invalid response from the location directory.'
      );
    }

    if (!Array.isArray(payload.results)) {
      return [];
    }

    return payload.results.map(normalizeCityResult).filter(Boolean);
  } finally {
    clearTimeout(timeoutId);
    if (activeGeoController === controller) {
      activeGeoController = null;
    }
  }
}

export async function resolvePrimaryCity(query) {
  const trimmed = String(query || '').trim();
  if (!trimmed) {
    throw new WeatherAppError(
      'EMPTY_QUERY',
      'Enter a city name',
      'Please enter a city or town name to check live weather conditions.'
    );
  }
  const matches = await searchCities(trimmed, 5);
  if (matches.length === 0) {
    throw new WeatherAppError(
      'CITY_NOT_FOUND',
      'City not found',
      `No matching location found for "${trimmed}". Try checking the spelling or adding a country.`
    );
  }
  return matches[0];
}
