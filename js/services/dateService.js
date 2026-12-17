export function formatHourLabel(isoString) {
  if (!isoString || typeof isoString !== 'string') {
    return '--:--';
  }
  const timePart = isoString.split('T')[1];
  if (!timePart) {
    return '--:--';
  }
  const [hourStr, minStr] = timePart.split(':');
  const hour = Number(hourStr);
  if (Number.isNaN(hour)) {
    return '--:--';
  }
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${minStr || '00'} ${suffix}`;
}

export function formatShortHour(isoString) {
  if (!isoString || typeof isoString !== 'string') {
    return '--';
  }
  const timePart = isoString.split('T')[1];
  if (!timePart) {
    return '--';
  }
  const hour = Number(timePart.split(':')[0]);
  if (Number.isNaN(hour)) {
    return '--';
  }
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12} ${suffix}`;
}

export function formatDayInfo(dateStr, index = 0) {
  if (!dateStr || typeof dateStr !== 'string') {
    return { dayName: 'Unknown', dateLabel: '' };
  }
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return { dayName: dateStr, dateLabel: '' };
  }
  const [year, month, day] = parts;
  const dateObj = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));

  const weekday = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    timeZone: 'UTC',
  }).format(dateObj);

  const dateLabel = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(dateObj);

  return {
    dayName: index === 0 ? 'Today' : weekday,
    dateLabel,
  };
}

export function formatCityLocalDate(isoString) {
  if (!isoString || typeof isoString !== 'string') {
    return 'Updated just now';
  }
  const [datePart, timePart] = isoString.split('T');
  if (!datePart) {
    return 'Updated just now';
  }
  const { dateLabel } = formatDayInfo(datePart, 1);
  const parts = datePart.split('-').map(Number);
  let weekday = '';
  if (parts.length === 3 && !parts.some(Number.isNaN)) {
    const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12, 0, 0));
    weekday = new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      timeZone: 'UTC',
    }).format(dt);
  }
  const timeFormatted = timePart ? formatHourLabel(isoString) : '';
  return [weekday, dateLabel, timeFormatted].filter(Boolean).join(' · ');
}
