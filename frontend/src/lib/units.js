export function convertTemp(tempC, unit = 'C') {
  if (typeof tempC !== 'number' || Number.isNaN(tempC)) return tempC;
  if (unit === 'F') {
    return Math.round((tempC * 9) / 5 + 32);
  }
  return Math.round(tempC);
}

export function formatTemp(tempC, unit = 'C', withUnit = true) {
  const value = convertTemp(tempC, unit);
  if (value === null || value === undefined) return '—';
  return withUnit ? `${value}°${unit}` : `${value}°`;
}
