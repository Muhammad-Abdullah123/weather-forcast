import { DEFAULT_PREFERENCES, STORAGE_KEYS } from '../config/config.js';
import { getStorageItem, setStorageItem } from '../services/storageService.js';
import { getContrastTextOnHex, hexToRgbString } from '../utils/helpers.js';

export function loadPreferences() {
  const stored = getStorageItem(STORAGE_KEYS.PREFERENCES, {});
  return {
    ...DEFAULT_PREFERENCES,
    ...(stored && typeof stored === 'object' ? stored : {}),
  };
}

export function savePreferences(prefs) {
  setStorageItem(STORAGE_KEYS.PREFERENCES, prefs);
}

export function applyPreferencesToDom(prefs) {
  const root = document.documentElement;
  root.setAttribute('data-theme', prefs.theme || 'dark');
  root.setAttribute('data-surface', prefs.surface || 'crystal');
  root.setAttribute('data-layout', prefs.layout || 'grid');

  const accent = prefs.accent || DEFAULT_PREFERENCES.accent;
  const accentSecondary = prefs.accentSecondary || DEFAULT_PREFERENCES.accentSecondary;
  const accentRgb = hexToRgbString(accent);
  const secondaryRgb = hexToRgbString(accentSecondary);
  const contrastOnAccent = getContrastTextOnHex(accent);

  root.style.setProperty('--accent', accent);
  root.style.setProperty('--accent-rgb', accentRgb);
  root.style.setProperty('--accent-secondary', accentSecondary);
  root.style.setProperty('--accent-secondary-rgb', secondaryRgb);
  root.style.setProperty('--accent-soft', `rgba(${accentRgb}, 0.14)`);
  root.style.setProperty('--accent-border', `rgba(${accentRgb}, 0.38)`);
  root.style.setProperty('--accent-on', contrastOnAccent);

  // On light mode, keep accent text readable if user chooses a bright pastel/neon hue
  if (prefs.theme === 'light') {
    root.style.setProperty('--accent-text', contrastOnAccent === '#04101A' ? '#0284C7' : accent);
  } else {
    root.style.setProperty('--accent-text', accent);
  }

  syncSettingsControls(prefs);
}

export function syncSettingsControls(prefs) {
  document.querySelectorAll('[data-setting-theme]').forEach((btn) => {
    const active = btn.getAttribute('data-setting-theme') === prefs.theme;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', String(active));
  });

  document.querySelectorAll('[data-setting-surface]').forEach((btn) => {
    const active = btn.getAttribute('data-setting-surface') === prefs.surface;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', String(active));
  });

  document.querySelectorAll('[data-setting-layout]').forEach((btn) => {
    const active = btn.getAttribute('data-setting-layout') === prefs.layout;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', String(active));
  });

  document.querySelectorAll('[data-setting-unit]').forEach((btn) => {
    const active = btn.getAttribute('data-setting-unit') === prefs.unit;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', String(active));
  });

  document.querySelectorAll('[data-setting-wind]').forEach((btn) => {
    const active = btn.getAttribute('data-setting-wind') === prefs.windUnit;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', String(active));
  });

  document.querySelectorAll('[data-unit]').forEach((btn) => {
    const active = btn.getAttribute('data-unit') === prefs.unit;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  document.querySelectorAll('[data-setting-accent]').forEach((btn) => {
    const active =
      (btn.getAttribute('data-setting-accent') || '').toLowerCase() ===
      (prefs.accent || '').toLowerCase();
    btn.classList.toggle('is-active', active);
  });

  const colorPicker = document.getElementById('custom-accent-picker');
  const hexLabel = document.getElementById('custom-accent-hex');
  if (colorPicker && prefs.accent) {
    colorPicker.value = prefs.accent;
  }
  if (hexLabel && prefs.accent) {
    hexLabel.textContent = prefs.accent.toUpperCase();
  }
}

export function bindSettingsControls(getPrefs, updatePrefs) {
  document.querySelectorAll('[data-setting-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      updatePrefs({ theme: btn.getAttribute('data-setting-theme') });
    });
  });

  document.querySelectorAll('[data-setting-surface]').forEach((btn) => {
    btn.addEventListener('click', () => {
      updatePrefs({ surface: btn.getAttribute('data-setting-surface') });
    });
  });

  document.querySelectorAll('[data-setting-layout]').forEach((btn) => {
    btn.addEventListener('click', () => {
      updatePrefs({ layout: btn.getAttribute('data-setting-layout') });
    });
  });

  document.querySelectorAll('[data-setting-unit], [data-unit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const unit = btn.getAttribute('data-setting-unit') || btn.getAttribute('data-unit');
      updatePrefs({ unit });
    });
  });

  document.querySelectorAll('[data-setting-wind]').forEach((btn) => {
    btn.addEventListener('click', () => {
      updatePrefs({ windUnit: btn.getAttribute('data-setting-wind') });
    });
  });

  document.querySelectorAll('[data-setting-accent]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const accent = btn.getAttribute('data-setting-accent');
      const accentSecondary = btn.getAttribute('data-accent-secondary') || getPrefs().accentSecondary;
      updatePrefs({ accent, accentSecondary });
    });
  });

  const colorPicker = document.getElementById('custom-accent-picker');
  if (colorPicker) {
    colorPicker.addEventListener('input', (event) => {
      const hex = event.target.value;
      updatePrefs({ accent: hex });
    });
  }

  const resetBtn = document.getElementById('reset-settings-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      updatePrefs({ ...DEFAULT_PREFERENCES });
    });
  }
}
