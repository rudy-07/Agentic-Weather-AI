import { Droplets } from 'lucide-react';
import { Surface } from '../ui';
import { WeatherIcon } from './WeatherIcon.jsx';
import { formatTemp } from '../../lib/units.js';

export function HourlyForecastStrip({ hourly, isSample = false, unit = 'C' }) {
  if (!hourly || hourly.length === 0) return null;

  return (
    <Surface
      as="section"
      padding="md"
      className="weather-section-card"
      aria-label="Next 12 hours forecast"
    >
      <div className="weather-section-card__header">
        <h4 className="weather-section-card__title">Next 12 Hours</h4>
        <div className="weather-section-card__meta">
          <span className="weather-section-card__subtitle">
            Hourly progression
          </span>
          {isSample ? <span className="sample-tag">SAMPLE</span> : null}
        </div>
      </div>

      <div className="hourly-strip" role="list">
        {hourly.slice(0, 12).map((item) => (
          <div key={item.time} className="hourly-strip__item" role="listitem">
            <span className="hourly-strip__time">{item.time}</span>
            <span className="hourly-strip__icon" aria-hidden="true">
              <WeatherIcon code={item.conditionCode} size={17} />
            </span>
            <span className="hourly-strip__temp">
              {formatTemp(item.tempC, unit, false)}
            </span>
            {typeof item.rainChancePercent === 'number' ? (
              <span
                className={`hourly-strip__rain ${
                  item.rainChancePercent >= 40
                    ? 'hourly-strip__rain--notable'
                    : ''
                }`.trim()}
              >
                <Droplets size={11} strokeWidth={1.85} aria-hidden="true" />
                <span>{item.rainChancePercent}%</span>
              </span>
            ) : (
              <span className="hourly-strip__rain">—</span>
            )}
          </div>
        ))}
      </div>
    </Surface>
  );
}
