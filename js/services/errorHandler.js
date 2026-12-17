export class WeatherAppError extends Error {
  constructor(code, title, message) {
    super(message);
    this.name = 'WeatherAppError';
    this.code = code;
    this.title = title;
  }
}

export function classifyError(error) {
  if (error instanceof WeatherAppError) {
    return {
      code: error.code,
      title: error.title,
      message: error.message,
    };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      code: 'OFFLINE',
      title: 'You appear to be offline',
      message: 'Check your internet connection and retry to fetch live meteorological telemetry.',
    };
  }

  if (error?.name === 'AbortError') {
    return null;
  }

  if (error?.name === 'TimeoutError') {
    return {
      code: 'TIMEOUT',
      title: 'Weather service timed out',
      message: 'The Open-Meteo server took too long to respond. Please try again shortly.',
    };
  }

  return {
    code: 'NETWORK_ERROR',
    title: 'Unable to retrieve weather data',
    message: error?.message || 'An unexpected network or API error occurred. Please retry.',
  };
}

export function showErrorBanner(error, onRetry) {
  const classified = classifyError(error);
  if (!classified) {
    return;
  }

  const banner = document.getElementById('error-banner');
  const titleEl = document.getElementById('error-title');
  const msgEl = document.getElementById('error-message');
  const retryBtn = document.getElementById('error-retry-btn');

  if (!banner || !titleEl || !msgEl) {
    return;
  }

  titleEl.textContent = classified.title;
  msgEl.textContent = classified.message;
  banner.classList.remove('is-hidden');

  if (retryBtn) {
    if (typeof onRetry === 'function' && classified.code !== 'CITY_NOT_FOUND') {
      retryBtn.classList.remove('is-hidden');
      retryBtn.onclick = () => {
        hideErrorBanner();
        onRetry();
      };
    } else {
      retryBtn.classList.add('is-hidden');
      retryBtn.onclick = null;
    }
  }
}

export function hideErrorBanner() {
  const banner = document.getElementById('error-banner');
  if (banner) {
    banner.classList.add('is-hidden');
  }
}
