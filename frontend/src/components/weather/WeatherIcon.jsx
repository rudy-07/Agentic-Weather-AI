import {
  Cloud,
  CloudDrizzle,
  CloudLightning,
  CloudRain,
  CloudSun,
  Sun,
  Wind,
} from 'lucide-react';

const ICON_MAP = {
  sunny: Sun,
  'partly-cloudy': CloudSun,
  cloudy: Cloud,
  rain: CloudDrizzle,
  'heavy-rain': CloudRain,
  storm: CloudLightning,
  wind: Wind,
};

export function WeatherIcon({
  code = 'partly-cloudy',
  size = 18,
  strokeWidth = 1.75,
  className = '',
  label,
}) {
  const IconComponent = ICON_MAP[code] ?? CloudSun;

  return (
    <IconComponent
      size={size}
      strokeWidth={strokeWidth}
      className={`weather-icon weather-icon--${code} ${className}`.trim()}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
