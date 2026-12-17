import { API_CONFIG, STORAGE_KEYS } from '../config/config.js';
import { getStorageItem, setStorageItem } from '../services/storageService.js';
import { clearElement, createEl } from '../utils/dom.js';

export function addCityToHistory(existingList, newCity, maxItems = API_CONFIG.MAX_RECENT_CITIES) {
  const safeList = Array.isArray(existingList) ? existingList : [];
  if (!newCity || !newCity.name) {
    return safeList.slice(0, maxItems);
  }
  const filtered = safeList.filter(
    (item) =>
      item.id !== newCity.id &&
      `${item.name}-${item.country}`.toLowerCase() !== `${newCity.name}-${newCity.country}`.toLowerCase()
  );
  return [newCity, ...filtered].slice(0, maxItems);
}

export function removeCityFromHistory(existingList, cityId) {
  const safeList = Array.isArray(existingList) ? existingList : [];
  return safeList.filter((item) => item.id !== cityId);
}

export function loadRecentCities() {
  const saved = getStorageItem(STORAGE_KEYS.RECENT_CITIES, []);
  return Array.isArray(saved) ? saved.slice(0, API_CONFIG.MAX_RECENT_CITIES) : [];
}

export function saveRecentCities(cities) {
  setStorageItem(STORAGE_KEYS.RECENT_CITIES, cities.slice(0, API_CONFIG.MAX_RECENT_CITIES));
}

export function renderRecentCities(container, cities, activeCityId, onSelect, onRemove) {
  if (!container) return;
  clearElement(container);

  if (!Array.isArray(cities) || cities.length === 0) {
    container.appendChild(
      createEl('span', { className: 'recent-label', text: 'Search a city to build your quick-access history.' })
    );
    return;
  }

  cities.forEach((city) => {
    const isActive = city.id === activeCityId;
    const chip = createEl('div', {
      className: `recent-city-chip${isActive ? ' is-active' : ''}`,
    });

    const label = [city.name, city.countryCode || city.country].filter(Boolean).join(', ');
    const selectBtn = createEl('button', {
      className: 'recent-city-btn',
      text: label,
      attrs: {
        type: 'button',
        'aria-label': `Load weather for ${label}`,
      },
    });
    selectBtn.addEventListener('click', () => onSelect(city));

    const removeBtn = createEl('button', {
      className: 'recent-remove-btn',
      text: '×',
      attrs: {
        type: 'button',
        'aria-label': `Remove ${city.name} from recent searches`,
      },
    });
    removeBtn.addEventListener('click', () => onRemove(city.id));

    chip.appendChild(selectBtn);
    chip.appendChild(removeBtn);
    container.appendChild(chip);
  });
}
