import Chart from 'chart.js/auto';
import { formatShortHour } from '../services/dateService.js';
import { convertTemperature } from './unitConverter.js';

let chartInstance = null;

function readThemeChartTokens() {
  const styles = getComputedStyle(document.documentElement);
  return {
    accent: styles.getPropertyValue('--accent').trim() || '#00D4FF',
    accentRgb: styles.getPropertyValue('--accent-rgb').trim() || '0, 212, 255',
    grid: styles.getPropertyValue('--chart-grid').trim() || 'rgba(148, 163, 184, 0.14)',
    tick: styles.getPropertyValue('--chart-tick').trim() || '#94A3B8',
    tooltipBg: styles.getPropertyValue('--chart-tooltip-bg').trim() || '#0B1326',
    tooltipText: styles.getPropertyValue('--chart-tooltip-text').trim() || '#F8FAFC',
  };
}

export function renderTemperatureChart(canvasEl, hourlyData, preferences, hoursLimit = 24) {
  if (!canvasEl || !Array.isArray(hourlyData) || hourlyData.length === 0) {
    return;
  }

  const unit = preferences?.unit || 'celsius';
  const slice = hourlyData.slice(0, hoursLimit);
  const labels = slice.map((item, idx) => (idx === 0 ? 'Now' : formatShortHour(item.time)));
  const values = slice.map((item) => {
    const converted = convertTemperature(item.temperature, unit);
    return converted !== null ? Number(converted.toFixed(1)) : null;
  });

  const tokens = readThemeChartTokens();
  const ctx = canvasEl.getContext('2d');
  if (!ctx) return;

  const gradient = ctx.createLinearGradient(0, 0, 0, canvasEl.parentElement?.clientHeight || 280);
  gradient.addColorStop(0, `rgba(${tokens.accentRgb}, 0.34)`);
  gradient.addColorStop(1, `rgba(${tokens.accentRgb}, 0.01)`);

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  chartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: `Temperature (°${unit === 'fahrenheit' ? 'F' : 'C'})`,
          data: values,
          borderColor: tokens.accent,
          backgroundColor: gradient,
          borderWidth: 2.5,
          fill: true,
          tension: 0.38,
          pointRadius: 2.5,
          pointHoverRadius: 6,
          pointBackgroundColor: tokens.accent,
          pointBorderWidth: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          backgroundColor: tokens.tooltipBg,
          titleColor: tokens.tooltipText,
          bodyColor: tokens.tooltipText,
          borderColor: tokens.accent,
          borderWidth: 1,
          padding: 10,
          displayColors: false,
          callbacks: {
            label: (context) => {
              const val = context.parsed.y;
              return `Temperature: ${Math.round(val)}°${unit === 'fahrenheit' ? 'F' : 'C'}`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: {
            color: tokens.grid,
            drawTicks: false,
          },
          ticks: {
            color: tokens.tick,
            maxRotation: 0,
            autoSkip: true,
            maxTicksLimit: hoursLimit > 24 ? 10 : 8,
            font: {
              family: "'JetBrains Mono', monospace",
              size: 11,
            },
          },
        },
        y: {
          grid: {
            color: tokens.grid,
            drawTicks: false,
          },
          ticks: {
            color: tokens.tick,
            padding: 8,
            callback: (value) => `${value}°`,
            font: {
              family: "'JetBrains Mono', monospace",
              size: 11,
            },
          },
        },
      },
    },
  });
}

export function destroyTemperatureChart() {
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
}
