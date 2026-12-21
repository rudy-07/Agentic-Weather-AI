import { Surface } from '../ui';
import { WeatherIcon } from './WeatherIcon.jsx';
import { formatTemp } from '../../lib/units.js';

export function SevenDayForecast({ days, isSample = false, unit = 'C' }) {
  if (!days || days.length === 0) return null;

  const weekMin = Math.min(...days.map((d) => d.minC));
  const weekMax = Math.max(...days.map((d) => d.maxC));
  const totalSpan = Math.max(weekMax - weekMin, 1);

  return (
    <Surface
      as="section"
      padding="md"
      className="weather-section-card"
      aria-label="Extended daily forecast"
    >
      <div className="weather-section-card__header">
        <h4 className="weather-section-card__title">Multi-Day Outlook</h4>
        <div className="weather-section-card__meta">
          <span className="weather-section-card__subtitle">
            Min / max range
          </span>
          {isSample ? <span className="sample-tag">SAMPLE</span> : null}
        </div>
      </div>

      <ul className="seven-day-list">
        {days.slice(0, 7).map((item) => {
          const leftPct = ((item.minC - weekMin) / totalSpan) * 100;
          const widthPct = Math.max(
            ((item.maxC - item.minC) / totalSpan) * 100,
            10
          );

          return (
            <li key={item.day} className="seven-day-row">
              <span className="seven-day-row__day">{item.day}</span>

              <span className="seven-day-row__cond" title={item.condition}>
                <WeatherIcon code={item.conditionCode} size={16} />
                <span className="seven-day-row__cond-label">
                  {item.condition}
                </span>
              </span>

              <div className="seven-day-row__temps">
                <span className="seven-day-row__min">
                  {formatTemp(item.minC, unit, false)}
                </span>
                <div className="seven-day-row__track" aria-hidden="true">
                  <div
                    className="seven-day-row__bar"
                    style={{
                      left: `${leftPct}%`,
                      width: `${Math.min(widthPct, 100 - leftPct)}%`,
                    }}
                  />
                </div>
                <span className="seven-day-row__max">
                  {formatTemp(item.maxC, unit, false)}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </Surface>
  );
}
