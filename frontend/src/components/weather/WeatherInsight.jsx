import { Sparkles } from 'lucide-react';

export function WeatherInsight({ insight }) {
  if (!insight) return null;

  return (
    <section
      className="weather-insight"
      aria-label="Weather intelligence insight"
    >
      <div className="weather-insight__eyebrow">
        <Sparkles size={14} strokeWidth={1.85} aria-hidden="true" />
        <span>Weather Intelligence</span>
      </div>

      <dl className="weather-insight__grid">
        <div className="weather-insight__block">
          <dt className="weather-insight__label">Observation</dt>
          <dd className="weather-insight__text">{insight.observation}</dd>
        </div>

        <div className="weather-insight__block">
          <dt className="weather-insight__label">Why it matters</dt>
          <dd className="weather-insight__text">{insight.whyItMatters}</dd>
        </div>

        <div className="weather-insight__block">
          <dt className="weather-insight__label">Recommendation</dt>
          <dd className="weather-insight__text weather-insight__text--strong">
            {insight.recommendation}
          </dd>
        </div>
      </dl>
    </section>
  );
}
