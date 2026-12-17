import { getWeatherDescription } from '../utils/helpers.js';

let radarTimerId = null;

function getAccentHex() {
  const val = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
  return val || '#38BDF8';
}

function getThemeMode() {
  return document.documentElement.getAttribute('data-theme') || 'dark';
}

function drawHeroSky(canvas, weatherData, timeSec) {
  if (!canvas) return;
  const width = Math.max(320, Math.round(canvas.clientWidth || 900));
  const height = Math.max(220, Math.round(canvas.clientHeight || 310));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const current = weatherData?.current;
  const cond = getWeatherDescription(current?.weatherCode ?? 3);
  const isDay = current?.isDay !== false;
  const theme = getThemeMode();
  const accent = getAccentHex();

  ctx.clearRect(0, 0, width, height);

  const glowX = width * 0.72;
  const glowY = height * 0.34;
  const grad = ctx.createRadialGradient(glowX, glowY, 18, glowX, glowY, width * 0.52);

  if (theme === 'light') {
    grad.addColorStop(0, isDay ? 'rgba(56, 189, 248, 0.28)' : 'rgba(139, 92, 246, 0.2)');
    grad.addColorStop(0.55, 'rgba(148, 163, 184, 0.14)');
    grad.addColorStop(1, 'rgba(248, 250, 252, 0)');
  } else {
    const isStorm = cond.icon === 'thunderstorm' || cond.icon === 'heavy-rain' || cond.icon === 'rain';
    grad.addColorStop(0, isStorm ? 'rgba(94, 148, 196, 0.36)' : 'rgba(56, 189, 248, 0.24)');
    grad.addColorStop(0.5, 'rgba(24, 42, 68, 0.32)');
    grad.addColorStop(1, 'rgba(10, 17, 29, 0)');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Volumetric storm / atmospheric cloud bank on right
  const cloudCount = cond.icon === 'clear' ? 2 : 7;
  for (let i = 0; i < cloudCount; i += 1) {
    const drift = Math.sin(timeSec * 0.25 + i * 1.4) * 10;
    const cx = width * (0.58 + (i % 4) * 0.095) + drift;
    const cy = height * (0.24 + Math.floor(i / 4) * 0.16) + Math.cos(timeSec * 0.2 + i) * 3;
    const r = 56 + (i % 3) * 26;

    const cGrad = ctx.createRadialGradient(cx, cy - r * 0.2, r * 0.1, cx, cy, r);
    if (theme === 'light') {
      cGrad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
      cGrad.addColorStop(1, 'rgba(148, 163, 184, 0)');
    } else {
      cGrad.addColorStop(0, 'rgba(130, 158, 188, 0.28)');
      cGrad.addColorStop(0.6, 'rgba(42, 60, 86, 0.18)');
      cGrad.addColorStop(1, 'rgba(12, 20, 34, 0)');
    }
    ctx.fillStyle = cGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  if ((cond.icon === 'clear' || cond.icon === 'mainly-clear') && isDay) {
    const sunGrad = ctx.createRadialGradient(width * 0.78, height * 0.26, 8, width * 0.78, height * 0.26, 90);
    sunGrad.addColorStop(0, 'rgba(251, 191, 36, 0.45)');
    sunGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(width * 0.78, height * 0.26, 90, 0, Math.PI * 2);
    ctx.fill();
  }

  if (
    cond.icon === 'rain' ||
    cond.icon === 'heavy-rain' ||
    cond.icon === 'drizzle' ||
    cond.icon === 'thunderstorm' ||
    cond.icon === 'sleet'
  ) {
    const dropCount = cond.icon === 'heavy-rain' || cond.icon === 'thunderstorm' ? 42 : 22;
    ctx.strokeStyle = theme === 'light' ? 'rgba(2, 132, 199, 0.28)' : 'rgba(165, 220, 255, 0.28)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < dropCount; i += 1) {
      const seed = (i * 97.3) % 1;
      const x = width * (0.48 + seed * 0.5);
      const y = ((timeSec * 120 + i * 37) % (height + 30)) - 20;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 15);
      ctx.stroke();
    }
  } else if (cond.icon === 'snow') {
    ctx.fillStyle = theme === 'light' ? 'rgba(56, 189, 248, 0.45)' : 'rgba(226, 232, 240, 0.55)';
    for (let i = 0; i < 28; i += 1) {
      const x = width * (0.46 + ((i * 53.7) % 1) * 0.52) + Math.sin(timeSec + i) * 8;
      const y = (timeSec * 36 + i * 29) % height;
      ctx.beginPath();
      ctx.arc(x, y, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.08;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(width * 0.4, height - 1);
  ctx.lineTo(width, height - 1);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawGlobe(canvas, city, timeSec) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(w, h) * 0.41;
  const accent = getAccentHex();
  const theme = getThemeMode();

  ctx.clearRect(0, 0, w, h);

  const sphereGrad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.15, cx, cy, r);
  if (theme === 'light') {
    sphereGrad.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    sphereGrad.addColorStop(1, 'rgba(15, 23, 42, 0.18)');
  } else {
    sphereGrad.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    sphereGrad.addColorStop(0.7, 'rgba(15, 32, 56, 0.72)');
    sphereGrad.addColorStop(1, 'rgba(7, 13, 23, 0.92)');
  }

  ctx.fillStyle = sphereGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.48;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 0.24;
  [-0.55, -0.25, 0, 0.25, 0.55].forEach((latRatio) => {
    const y = cy + latRatio * r;
    const halfChord = Math.sqrt(Math.max(0, r * r - (y - cy) * (y - cy)));
    ctx.beginPath();
    ctx.ellipse(cx, y, halfChord, halfChord * 0.18, 0, 0, Math.PI * 2);
    ctx.stroke();
  });

  const phase = timeSec * 0.28;
  for (let i = 0; i < 4; i += 1) {
    const angle = phase + (i * Math.PI) / 4;
    const rx = Math.abs(Math.cos(angle)) * r;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(2, rx), r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const latRad = ((city?.latitude ?? 51.5) * Math.PI) / 180;
  const lonOffset = Math.sin(((city?.longitude ?? 0) * Math.PI) / 180 + phase * 0.4);
  const pinX = cx + lonOffset * r * 0.58 * Math.cos(latRad);
  const pinY = cy - Math.sin(latRad) * r * 0.65;

  ctx.globalAlpha = 0.35;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(pinX, pinY, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 1;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(pinX, pinY, 3.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawLiveRadar(canvas, weatherData, timeSec) {
  if (!canvas) return;
  const w = Math.max(240, Math.round(canvas.clientWidth || 320));
  const h = Math.max(200, Math.round(canvas.clientHeight || 230));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const current = weatherData?.current;
  const cloudPct = Math.min(100, Math.max(10, current?.cloudCover ?? 45)) / 100;
  const precip = current?.precipitationToday ?? 0;
  const windDeg = ((current?.windDirection ?? 215) * Math.PI) / 180;
  const accent = getAccentHex();

  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = '#091525';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 1;
  const step = 34;
  for (let x = step; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = step; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const cx = w * 0.5;
  const cy = h * 0.5;
  ctx.fillStyle = 'rgba(30, 52, 82, 0.72)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.beginPath();
  ctx.moveTo(cx - 85, cy - 38);
  ctx.bezierCurveTo(cx - 50, cy - 75, cx + 25, cy - 68, cx + 65, cy - 25);
  ctx.bezierCurveTo(cx + 95, cy + 12, cx + 52, cy + 68, cx + 5, cy + 58);
  ctx.bezierCurveTo(cx - 48, cy + 72, cx - 98, cy + 18, cx - 85, cy - 38);
  ctx.fill();
  ctx.stroke();

  [36, 72, 108].forEach((radius) => {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
  });

  const cellCount = Math.round(4 + cloudPct * 6);
  for (let i = 0; i < cellCount; i += 1) {
    const offset = ((timeSec * 6) % 80) - 40;
    const baseAngle = i * 1.37 + windDeg;
    const dist = 22 + (i % 4) * 20;
    const px = cx + Math.cos(baseAngle) * dist + Math.sin(windDeg) * offset * 0.3;
    const py = cy + Math.sin(baseAngle) * dist - Math.cos(windDeg) * offset * 0.3;
    const cellR = 20 + (i % 3) * 10;

    const pGrad = ctx.createRadialGradient(px, py, 2, px, py, cellR);
    if (precip > 3 || current?.weatherCode >= 61) {
      pGrad.addColorStop(0, 'rgba(245, 158, 11, 0.78)');
      pGrad.addColorStop(0.5, 'rgba(16, 185, 129, 0.56)');
      pGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    } else {
      pGrad.addColorStop(0, 'rgba(56, 189, 248, 0.58)');
      pGrad.addColorStop(0.6, 'rgba(16, 185, 129, 0.28)');
      pGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    }

    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(px, py, cellR, 0, Math.PI * 2);
    ctx.fill();
  }

  const sweep = (timeSec * 0.75) % (Math.PI * 2);
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(sweep) * 115, cy + Math.sin(sweep) * 115);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
  ctx.fill();
}

export function startAtmosphericVisuals(weatherData) {
  stopAtmosphericVisuals();

  const skyCanvas = document.getElementById('hero-sky-canvas');
  const globeCanvas = document.getElementById('hero-globe-canvas');
  const radarCanvas = document.getElementById('live-radar-canvas');
  const coordsEl = document.getElementById('globe-coords-label');
  const radarStatusEl = document.getElementById('radar-status-label');

  if (coordsEl && weatherData?.city) {
    const lat = weatherData.city.latitude;
    const lon = weatherData.city.longitude;
    const latLabel = `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? 'N' : 'S'}`;
    const lonLabel = `${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? 'E' : 'W'}`;
    coordsEl.textContent = `${latLabel}, ${lonLabel}`;
  }

  if (radarStatusEl && weatherData?.current) {
    const cc =
      typeof weatherData.current.cloudCover === 'number'
        ? `${Math.round(weatherData.current.cloudCover)}% Cloud`
        : 'Precipitation';
    radarStatusEl.textContent = cc;
  }

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let stepCount = 0;
  const drawAll = () => {
    const timeSec = stepCount * 0.25;
    drawHeroSky(skyCanvas, weatherData, timeSec);
    drawGlobe(globeCanvas, weatherData?.city, timeSec);
    drawLiveRadar(radarCanvas, weatherData, timeSec);
    stepCount += 1;
  };

  drawAll();
  if (!reducedMotion) {
    radarTimerId = window.setInterval(drawAll, 250);
  }
}

export function stopAtmosphericVisuals() {
  if (radarTimerId !== null && typeof window !== 'undefined') {
    window.clearInterval(radarTimerId);
    radarTimerId = null;
  }
}
