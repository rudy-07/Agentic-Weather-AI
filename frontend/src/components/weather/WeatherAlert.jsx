import { AlertTriangle, ShieldAlert } from 'lucide-react';

export function WeatherAlert({ alert, isSample = false }) {
  if (!alert) return null;

  const isSevere = alert.severity === 'severe';
  const Icon = isSevere ? ShieldAlert : AlertTriangle;
  const severityLabel = isSevere ? 'Severe alert' : 'Weather warning';

  return (
    <section
      className={`weather-alert ${
        isSevere ? 'weather-alert--severe' : 'weather-alert--warning'
      }`.trim()}
      role="region"
      aria-label={alert.title}
    >
      <div className="weather-alert__header">
        <span className="weather-alert__badge">
          <Icon size={13} strokeWidth={1.9} aria-hidden="true" />
          <span>{severityLabel}</span>
        </span>
        <div className="weather-section-card__meta">
          <span className="weather-alert__validity">{alert.validPeriod}</span>
          {isSample ? <span className="sample-tag">SAMPLE</span> : null}
        </div>
      </div>

      <h4 className="weather-alert__title">{alert.title}</h4>
      <p className="weather-alert__description">{alert.description}</p>
      <p className="weather-alert__location">
        <strong>Area:</strong> {alert.location}
      </p>
    </section>
  );
}
