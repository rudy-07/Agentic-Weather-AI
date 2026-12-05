import { ExternalLink } from 'lucide-react';

export function SourceAttribution({ sources, isSample = false }) {
  if (!sources || sources.length === 0) return null;

  return (
    <section className="weather-sources" aria-label="Source attribution">
      <div className="weather-sources__header">
        <span className="weather-sources__heading">Sources</span>
        {isSample ? <span className="sample-tag">SAMPLE</span> : null}
      </div>
      <ul className="weather-sources__list">
        {sources.map((source) => (
          <li key={source.name} className="weather-sources__item">
            <div className="weather-sources__primary">
              {source.url ? (
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="weather-sources__link"
                >
                  <span>{source.name}</span>
                  <ExternalLink size={12} strokeWidth={1.8} aria-hidden="true" />
                </a>
              ) : (
                <span className="weather-sources__name">{source.name}</span>
              )}
            </div>
            {source.updatedLabel ? (
              <span className="weather-sources__updated">
                {source.updatedLabel}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
