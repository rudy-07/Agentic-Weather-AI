import { Droplets, Thermometer, Umbrella, Wind } from 'lucide-react';
import { Surface } from '../ui';
import { WeatherIcon } from './WeatherIcon.jsx';
import { formatTemp } from '../../lib/units.js';

export function WeatherCurrentCard({ current, isSample = false, unit = 'C' }) {
  if (!current) return null;

  return (
    <Surface
      as="section"
      padding="md"
      className="weather-current-card"
      aria-label={`Current weather for ${current.location}`}
    >
      <div className="weather-current-card__top">
        <div className="weather-current-card__identity">
          <div className="weather-current-card__location">
            <h3 className="weather-current-card__city">{current.location}</h3>
            <span className="weather-current-card__country">
              {current.country}
            </span>
            {isSample ? <span className="sample-tag">SAMPLE</span> : null}
          </div>
          <p className="weather-current-card__condition">{current.condition}</p>
        </div>

        <div className="weather-current-card__temp-group">
          <span className="weather-current-card__icon-box" aria-hidden="true">
            <WeatherIcon code={current.conditionCode} size={24} />
          </span>
          <span className="weather-current-card__temp">
            {formatTemp(current.temperatureC, unit)}
          </span>
        </div>
      </div>

      <dl className="weather-current-card__metrics">
        <div className="weather-metric">
          <dt className="weather-metric__label">
            <Thermometer size={13} strokeWidth={1.75} aria-hidden="true" />
            <span>Feels like</span>
          </dt>
          <dd className="weather-metric__value">
            {formatTemp(current.feelsLikeC, unit)}
          </dd>
        </div>

        <div className="weather-metric">
          <dt className="weather-metric__label">
            <Droplets size={13} strokeWidth={1.75} aria-hidden="true" />
            <span>Humidity</span>
          </dt>
          <dd className="weather-metric__value">{current.humidityPercent}%</dd>
        </div>

        <div className="weather-metric">
          <dt className="weather-metric__label">
            <Wind size={13} strokeWidth={1.75} aria-hidden="true" />
            <span>Wind</span>
          </dt>
          <dd className="weather-metric__value">
            {current.windKph} km/h {current.windDirection}
          </dd>
        </div>

        <div className="weather-metric">
          <dt className="weather-metric__label">
            <Umbrella size={13} strokeWidth={1.75} aria-hidden="true" />
            <span>Precip. chance</span>
          </dt>
          <dd className="weather-metric__value">
            {current.precipitationChancePercent}%
          </dd>
        </div>
      </dl>
    </Surface>
  );
}
