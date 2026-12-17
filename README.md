# ATMOSPHERE — Weather Intelligence Dashboard

ATMOSPHERE is a responsive, modular global weather intelligence dashboard built with semantic HTML5, modular CSS3, Vanilla ES6+ JavaScript, Chart.js, and the live Open-Meteo Geocoding & Forecast REST APIs.

## Features

- **Live Global Weather Telemetry**: Retrieves real-time temperature, apparent ("feels like") temperature, humidity, wind speed and direction, atmospheric pressure, visibility, UV index, and sunrise/sunset times via Open-Meteo.
- **Global City Search & History**: Autocomplete city suggestions with keyboard navigation (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`), request cancellation (`AbortController`) to prevent race conditions, duplicate search protection, clear search action, and persistent last-5 searched cities in `localStorage`.
- **Interactive Hourly & 5-Day Forecasts**: Horizontal scrollable 24-hour trajectory cards and expandable 5-day forecast accordions detailing precipitation probability/volume, peak wind velocity, max UV index, and daylight windows.
- **Temperature Analytics**: Interactive Chart.js line chart with 24H and 48H ranges, theme-synchronized gradient fills, and tabular tooltip readouts.
- **Theme & Layout Studio**:
  - **Themes**: Midnight Dark (Navy), Daylight (Light), and True Black OLED (`#000000`).
  - **Surface Material**: Crystal Glassmorphism (`backdrop-filter`) or Architectural Matte (`solid`).
  - **Custom Accents**: Neon Blue (`#00D4FF`) default, curated presets, plus a live hex color picker.
  - **Layout & Units**: Switch between CSS Grid and Flexbox layouts, °C / °F temperature units, and km/h / mph wind speed—all persisted in `localStorage`.

## Project Structure

```
atmosphere-weather-dashboard/
├── index.html
├── assets/
│   └── icons/
├── css/
│   ├── style.css
│   ├── variables.css
│   ├── layout.css
│   ├── components.css
│   ├── animations.css
│   └── responsive.css
├── js/
│   ├── app.js
│   ├── config/
│   │   └── config.js
│   ├── api/
│   │   ├── weatherApi.js
│   │   └── geoApi.js
│   ├── modules/
│   │   ├── search.js
│   │   ├── currentWeather.js
│   │   ├── hourlyForecast.js
│   │   ├── dailyForecast.js
│   │   ├── weatherDetails.js
│   │   ├── temperatureChart.js
│   │   ├── unitConverter.js
│   │   ├── recentCities.js
│   │   └── settingsManager.js
│   ├── services/
│   │   ├── storageService.js
│   │   ├── errorHandler.js
│   │   └── dateService.js
│   └── utils/
│       ├── dom.js
│       └── helpers.js
└── README.md
```

## Setup & Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server on port 3000:
   ```bash
   npm run dev
   ```
3. Run unit tests:
   ```bash
   npx --yes tsx --test tests/weatherLogic.test.ts
   ```
4. Build for production:
   ```bash
   npm run build
   ```
