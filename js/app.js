import { fetchWeatherForCity } from './api/weatherApi.js';
import { DEFAULT_CITY, STORAGE_KEYS } from './config/config.js';
import { renderDailyForecast, renderDailySkeleton } from './modules/dailyForecast.js';
import { renderCurrentWeather, renderCurrentWeatherSkeleton } from './modules/currentWeather.js';
import {
  bindHourlyScrollControls,
  renderHourlyForecast,
  renderHourlySkeleton,
} from './modules/hourlyForecast.js';
import { startAtmosphericVisuals } from './modules/radarCanvas.js';
import {
  addCityToHistory,
  loadRecentCities,
  removeCityFromHistory,
  renderRecentCities,
  saveRecentCities,
} from './modules/recentCities.js';
import { initSearchController } from './modules/search.js';
import {
  applyPreferencesToDom,
  bindSettingsControls,
  loadPreferences,
  savePreferences,
} from './modules/settingsManager.js';
import { renderTemperatureChart } from './modules/temperatureChart.js';
import { renderWeatherDetails, renderWeatherDetailsSkeleton } from './modules/weatherDetails.js';
import { hideErrorBanner, showErrorBanner } from './services/errorHandler.js';
import { getStorageItem, setStorageItem } from './services/storageService.js';

const appState = {
  activeCity: getStorageItem(STORAGE_KEYS.ACTIVE_CITY, DEFAULT_CITY) || DEFAULT_CITY,
  recentCities: loadRecentCities(),
  preferences: loadPreferences(),
  weatherData: null,
  chartRangeHours: 24,
  activeView: 'dashboard',
  expandAllDays: false,
  isLoading: false,
};

const dom = {
  currentSection: document.getElementById('current-weather-section'),
  detailsSection: document.getElementById('weather-details-section'),
  hourlyContainer: document.getElementById('hourly-forecast-container'),
  dailyContainer: document.getElementById('daily-forecast-container'),
  forecastViewDailyContainer: document.getElementById('forecast-view-daily-container'),
  forecastViewLocation: document.getElementById('forecast-view-location'),
  headerLocationLabel: document.getElementById('header-location-label'),
  chartCanvas: document.getElementById('temperature-chart'),
  chartSubtitle: document.getElementById('chart-subtitle'),
  analyticsSection: document.getElementById('analytics-section'),
  recentCitiesList: document.getElementById('recent-cities-list'),
  refreshBtn: document.getElementById('refresh-weather-btn'),
  toggleAllDaysBtn: document.getElementById('toggle-all-days-btn'),
  errorDismissBtn: document.getElementById('error-dismiss-btn'),
  openSettingsBtn: document.getElementById('open-settings-btn'),
};

function switchView(viewName) {
  appState.activeView = viewName;
  document.querySelectorAll('.view-section').forEach((section) => {
    const isMatch = section.getAttribute('data-view') === viewName;
    section.classList.toggle('is-hidden', !isMatch);
    section.classList.toggle('is-active', isMatch);
  });

  document.querySelectorAll('.nav-link[data-nav]').forEach((link) => {
    const isMatch = link.getAttribute('data-nav') === viewName;
    link.classList.toggle('is-active', isMatch);
    if (isMatch) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

function showLoadingSkeletons() {
  renderCurrentWeatherSkeleton(dom.currentSection);
  renderWeatherDetailsSkeleton(dom.detailsSection);
  renderHourlySkeleton(dom.hourlyContainer);
  renderDailySkeleton(dom.dailyContainer);
  renderDailySkeleton(dom.forecastViewDailyContainer);
}

function renderAllWeatherModules() {
  if (!appState.weatherData) return;

  const { city } = appState.weatherData;
  if (dom.headerLocationLabel && city) {
    dom.headerLocationLabel.textContent = [city.name, city.countryCode || city.country]
      .filter(Boolean)
      .join(', ');
  }

  renderCurrentWeather(dom.currentSection, appState.weatherData, appState.preferences, {
    onHourlyDetails: () => {
      switchView('dashboard');
      dom.analyticsSection?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    },
    onFiveDayOutlook: () => {
      switchView('forecast');
    },
  });

  renderWeatherDetails(dom.detailsSection, appState.weatherData, appState.preferences);
  renderHourlyForecast(dom.hourlyContainer, appState.weatherData.hourly, appState.preferences);
  renderDailyForecast(dom.dailyContainer, appState.weatherData.daily, appState.preferences, {
    expandFirst: false,
    extended: false,
  });
  renderDailyForecast(
    dom.forecastViewDailyContainer,
    appState.weatherData.daily,
    appState.preferences,
    { expandAll: appState.expandAllDays, expandFirst: true, extended: true }
  );

  if (dom.forecastViewLocation) {
    dom.forecastViewLocation.textContent = `${[city.name, city.country].filter(Boolean).join(', ')} · Hourly & 5-day meteorological outlook`;
  }

  renderTemperatureChart(
    dom.chartCanvas,
    appState.weatherData.hourly,
    appState.preferences,
    appState.chartRangeHours
  );

  startAtmosphericVisuals(appState.weatherData);
}

function renderRecentBar() {
  renderRecentCities(
    dom.recentCitiesList,
    appState.recentCities,
    appState.activeCity?.id,
    (city) => loadCityWeather(city, true),
    (cityId) => {
      appState.recentCities = removeCityFromHistory(appState.recentCities, cityId);
      saveRecentCities(appState.recentCities);
      renderRecentBar();
    }
  );
}

async function loadCityWeather(city, recordHistory = true) {
  if (!city) return;
  hideErrorBanner();
  appState.isLoading = true;
  showLoadingSkeletons();

  try {
    const weatherData = await fetchWeatherForCity(city);
    appState.activeCity = city;
    appState.weatherData = weatherData;
    setStorageItem(STORAGE_KEYS.ACTIVE_CITY, city);

    if (recordHistory) {
      appState.recentCities = addCityToHistory(appState.recentCities, city);
      saveRecentCities(appState.recentCities);
      renderRecentBar();
    }

    renderAllWeatherModules();
    if (appState.activeView === 'settings') {
      switchView('dashboard');
    }
  } catch (err) {
    if (err?.name === 'AbortError') {
      return;
    }
    showErrorBanner(err, () => loadCityWeather(city, recordHistory));
    if (appState.weatherData) {
      renderAllWeatherModules();
    }
  } finally {
    appState.isLoading = false;
  }
}

function updatePreferences(patch) {
  appState.preferences = {
    ...appState.preferences,
    ...patch,
  };
  savePreferences(appState.preferences);
  applyPreferencesToDom(appState.preferences);
  renderAllWeatherModules();
}

function initNavigation() {
  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', (event) => {
      const targetView = el.getAttribute('data-nav');
      if (!targetView) return;
      if (el.tagName === 'A') {
        event.preventDefault();
      }
      switchView(targetView);
    });
  });

  if (dom.openSettingsBtn) {
    dom.openSettingsBtn.addEventListener('click', () => {
      switchView(appState.activeView === 'settings' ? 'dashboard' : 'settings');
    });
  }
}

function initChartControls() {
  document.querySelectorAll('[data-chart-range]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const range = btn.getAttribute('data-chart-range');
      appState.chartRangeHours = range === '48h' ? 48 : 24;
      document.querySelectorAll('[data-chart-range]').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
      if (dom.chartSubtitle) {
        dom.chartSubtitle.textContent = `${appState.chartRangeHours}-hour temperature trajectory curve`;
      }
      if (appState.weatherData) {
        renderTemperatureChart(
          dom.chartCanvas,
          appState.weatherData.hourly,
          appState.preferences,
          appState.chartRangeHours
        );
      }
    });
  });
}

function initDashboardActions() {
  bindHourlyScrollControls(
    dom.hourlyContainer,
    document.getElementById('hourly-scroll-left'),
    document.getElementById('hourly-scroll-right')
  );

  if (dom.refreshBtn) {
    dom.refreshBtn.addEventListener('click', () => {
      loadCityWeather(appState.activeCity, false);
    });
  }

  if (dom.toggleAllDaysBtn) {
    dom.toggleAllDaysBtn.addEventListener('click', () => {
      appState.expandAllDays = !appState.expandAllDays;
      dom.toggleAllDaysBtn.textContent = appState.expandAllDays ? 'Collapse Days' : 'Expand All Days';
      if (appState.weatherData) {
        renderDailyForecast(
          dom.forecastViewDailyContainer,
          appState.weatherData.daily,
          appState.preferences,
          { expandAll: appState.expandAllDays, extended: true }
        );
      }
    });
  }

  if (dom.errorDismissBtn) {
    dom.errorDismissBtn.addEventListener('click', hideErrorBanner);
  }
}

function bootstrap() {
  applyPreferencesToDom(appState.preferences);
  bindSettingsControls(() => appState.preferences, updatePreferences);
  initNavigation();
  initChartControls();
  initDashboardActions();

  initSearchController({
    formEl: document.getElementById('city-search-form'),
    inputEl: document.getElementById('city-search-input'),
    suggestionsEl: document.getElementById('search-suggestions'),
    clearBtn: document.getElementById('clear-search-btn'),
    spinnerEl: document.getElementById('search-spinner'),
    submitBtn: document.getElementById('search-submit-btn'),
    onSelectCity: (city) => loadCityWeather(city, true),
  });

  if (appState.recentCities.length === 0) {
    appState.recentCities = [appState.activeCity];
    saveRecentCities(appState.recentCities);
  }
  renderRecentBar();

  loadCityWeather(appState.activeCity, false);
}

bootstrap();
