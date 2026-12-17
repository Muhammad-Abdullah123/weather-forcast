import { cancelPendingGeoSearch, resolvePrimaryCity, searchCities } from '../api/geoApi.js';
import { showErrorBanner } from '../services/errorHandler.js';
import { clearElement, createEl } from '../utils/dom.js';
import { debounce } from '../utils/helpers.js';

export function initSearchController({
  formEl,
  inputEl,
  suggestionsEl,
  clearBtn,
  spinnerEl,
  submitBtn,
  onSelectCity,
}) {
  let suggestions = [];
  let highlightedIndex = -1;
  let lastSubmittedQuery = '';
  let isSubmitting = false;

  const setSpinner = (visible) => {
    if (spinnerEl) {
      spinnerEl.classList.toggle('is-hidden', !visible);
    }
  };

  const updateClearVisibility = () => {
    if (clearBtn && inputEl) {
      clearBtn.classList.toggle('is-hidden', inputEl.value.trim().length === 0);
    }
  };

  const closeSuggestions = () => {
    suggestions = [];
    highlightedIndex = -1;
    if (suggestionsEl) {
      clearElement(suggestionsEl);
      suggestionsEl.classList.add('is-hidden');
    }
    if (inputEl) {
      inputEl.setAttribute('aria-expanded', 'false');
    }
  };

  const pickSuggestion = (city) => {
    if (!city) return;
    closeSuggestions();
    if (inputEl) {
      inputEl.value = [city.name, city.country].filter(Boolean).join(', ');
    }
    updateClearVisibility();
    lastSubmittedQuery = '';
    onSelectCity(city);
  };

  const renderSuggestions = (items) => {
    if (!suggestionsEl) return;
    clearElement(suggestionsEl);
    suggestions = items;
    highlightedIndex = -1;

    if (!Array.isArray(items) || items.length === 0) {
      suggestionsEl.classList.add('is-hidden');
      inputEl?.setAttribute('aria-expanded', 'false');
      return;
    }

    items.forEach((city, idx) => {
      const li = createEl('li', {
        className: 'suggestion-item',
        attrs: { role: 'option', 'aria-selected': 'false' },
      });

      const btn = createEl('button', {
        className: 'suggestion-btn',
        attrs: { type: 'button', 'data-index': String(idx) },
      });

      const textCol = createEl('div');
      textCol.appendChild(createEl('div', { className: 'suggestion-main', text: city.name }));
      const subText = [city.admin1, city.country].filter(Boolean).join(', ');
      if (subText) {
        textCol.appendChild(createEl('div', { className: 'suggestion-sub', text: subText }));
      }

      const coords = createEl('span', {
        className: 'suggestion-coords',
        text: `${city.latitude.toFixed(2)}, ${city.longitude.toFixed(2)}`,
      });

      btn.appendChild(textCol);
      btn.appendChild(coords);
      btn.addEventListener('click', () => pickSuggestion(city));

      li.appendChild(btn);
      suggestionsEl.appendChild(li);
    });

    suggestionsEl.classList.remove('is-hidden');
    inputEl?.setAttribute('aria-expanded', 'true');
  };

  const updateHighlight = () => {
    if (!suggestionsEl) return;
    const buttons = suggestionsEl.querySelectorAll('.suggestion-btn');
    buttons.forEach((btn, idx) => {
      const active = idx === highlightedIndex;
      btn.classList.toggle('is-highlighted', active);
      btn.parentElement?.setAttribute('aria-selected', String(active));
    });
  };

  const fetchSuggestionsDebounced = debounce(async (query) => {
    if (query.trim().length < 2) {
      closeSuggestions();
      setSpinner(false);
      return;
    }
    setSpinner(true);
    try {
      const results = await searchCities(query);
      // Only render if input still holds text
      if (inputEl && inputEl.value.trim().length >= 2) {
        renderSuggestions(results);
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        closeSuggestions();
      }
    } finally {
      setSpinner(false);
    }
  }, 260);

  if (inputEl) {
    inputEl.addEventListener('input', () => {
      updateClearVisibility();
      const val = inputEl.value.trim();
      if (val.length < 2) {
        cancelPendingGeoSearch();
        closeSuggestions();
        setSpinner(false);
        return;
      }
      fetchSuggestionsDebounced(val);
    });

    inputEl.addEventListener('keydown', (event) => {
      if (suggestions.length === 0) return;
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        highlightedIndex = (highlightedIndex + 1) % suggestions.length;
        updateHighlight();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        highlightedIndex = (highlightedIndex - 1 + suggestions.length) % suggestions.length;
        updateHighlight();
      } else if (event.key === 'Escape') {
        closeSuggestions();
      } else if (event.key === 'Enter' && highlightedIndex >= 0) {
        event.preventDefault();
        pickSuggestion(suggestions[highlightedIndex]);
      }
    });
  }

  if (clearBtn && inputEl) {
    clearBtn.addEventListener('click', () => {
      cancelPendingGeoSearch();
      inputEl.value = '';
      lastSubmittedQuery = '';
      updateClearVisibility();
      closeSuggestions();
      inputEl.focus();
    });
  }

  if (formEl) {
    formEl.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!inputEl) return;
      const query = inputEl.value.trim();

      if (!query) {
        showErrorBanner({
          name: 'WeatherAppError',
          code: 'EMPTY_QUERY',
          title: 'Enter a city name',
          message: 'Type a city name to search global weather telemetry.',
        });
        return;
      }

      if (highlightedIndex >= 0 && suggestions[highlightedIndex]) {
        pickSuggestion(suggestions[highlightedIndex]);
        return;
      }

      // Prevent duplicate concurrent search submissions for the exact same query
      if (isSubmitting && query.toLowerCase() === lastSubmittedQuery.toLowerCase()) {
        return;
      }

      isSubmitting = true;
      lastSubmittedQuery = query;
      setSpinner(true);
      if (submitBtn) submitBtn.disabled = true;

      try {
        const city = await resolvePrimaryCity(query);
        closeSuggestions();
        await onSelectCity(city);
      } catch (err) {
        showErrorBanner(err);
      } finally {
        isSubmitting = false;
        setSpinner(false);
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  document.addEventListener('click', (event) => {
    if (formEl && !formEl.contains(event.target)) {
      closeSuggestions();
    }
  });
}
