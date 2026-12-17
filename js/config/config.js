export const API_CONFIG = {
  GEOCODING_URL: 'https://geocoding-api.open-meteo.com/v1/search',
  FORECAST_URL: 'https://api.open-meteo.com/v1/forecast',
  REQUEST_TIMEOUT_MS: 12000,
  MAX_SUGGESTIONS: 6,
  MAX_RECENT_CITIES: 5,
  FORECAST_DAYS: 5,
};

export const DEFAULT_CITY = {
  id: '2643743',
  name: 'London',
  country: 'United Kingdom',
  countryCode: 'GB',
  admin1: 'England',
  latitude: 51.50853,
  longitude: -0.12574,
  timezone: 'Europe/London',
};

export const STORAGE_KEYS = {
  RECENT_CITIES: 'atmosphere.recent_cities.v1',
  ACTIVE_CITY: 'atmosphere.active_city.v1',
  PREFERENCES: 'atmosphere.preferences.v1',
};

export const DEFAULT_PREFERENCES = {
  theme: 'dark',
  surface: 'crystal',
  layout: 'grid',
  accent: '#38BDF8',
  accentSecondary: '#8B5CF6',
  unit: 'celsius',
  windUnit: 'kmh',
};

export const WMO_WEATHER_CODES = {
  0: { label: 'Clear Sky', icon: 'clear' },
  1: { label: 'Mainly Clear', icon: 'mainly-clear' },
  2: { label: 'Partly Cloudy', icon: 'partly-cloudy' },
  3: { label: 'Overcast', icon: 'cloudy' },
  45: { label: 'Fog & Mist', icon: 'fog' },
  48: { label: 'Depositing Rime Fog', icon: 'fog' },
  51: { label: 'Light Drizzle', icon: 'drizzle' },
  53: { label: 'Moderate Drizzle', icon: 'drizzle' },
  55: { label: 'Dense Drizzle', icon: 'drizzle' },
  56: { label: 'Freezing Drizzle', icon: 'sleet' },
  57: { label: 'Dense Freezing Drizzle', icon: 'sleet' },
  61: { label: 'Slight Rain', icon: 'rain' },
  63: { label: 'Moderate Rain', icon: 'rain' },
  65: { label: 'Heavy Rain', icon: 'heavy-rain' },
  66: { label: 'Freezing Rain', icon: 'sleet' },
  67: { label: 'Heavy Freezing Rain', icon: 'sleet' },
  71: { label: 'Slight Snowfall', icon: 'snow' },
  73: { label: 'Moderate Snowfall', icon: 'snow' },
  75: { label: 'Heavy Snowfall', icon: 'snow' },
  77: { label: 'Snow Grains', icon: 'snow' },
  80: { label: 'Slight Rain Showers', icon: 'rain' },
  81: { label: 'Moderate Rain Showers', icon: 'rain' },
  82: { label: 'Violent Rain Showers', icon: 'heavy-rain' },
  85: { label: 'Slight Snow Showers', icon: 'snow' },
  86: { label: 'Heavy Snow Showers', icon: 'snow' },
  95: { label: 'Thunderstorm', icon: 'thunderstorm' },
  96: { label: 'Thunderstorm with Slight Hail', icon: 'thunderstorm' },
  99: { label: 'Thunderstorm with Heavy Hail', icon: 'thunderstorm' },
};
