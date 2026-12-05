import { CloudSun } from 'lucide-react';
import {
  WeatherCurrentCard,
  HourlyForecastStrip,
  SevenDayForecast,
  WeatherAlert,
  WeatherInsight,
  SourceAttribution,
  SampleDataBadge,
} from '../weather';

export function AssistantMessage({ message }) {
  const { content, weather, sources, isSample = false } = message;
  const effectiveIsSample = Boolean(isSample || weather?.isSample);
  const effectiveSources =
    sources && sources.length > 0 ? sources : weather?.sources || [];

  return (
    <article className="assistant-message" aria-label="Assistant weather briefing">
      <div className="assistant-message__header">
        <span className="assistant-message__avatar" aria-hidden="true">
          <CloudSun size={15} strokeWidth={1.85} />
        </span>
        <span className="assistant-message__label">Agentic Weather</span>
      </div>

      <div className="assistant-message__body">
        <p className="assistant-message__intro">{content}</p>

        {weather || effectiveSources.length > 0 ? (
          <div className="weather-stack">
            {weather?.current ? (
              <WeatherCurrentCard
                current={weather.current}
                isSample={effectiveIsSample}
              />
            ) : null}
            {weather?.hourly ? (
              <HourlyForecastStrip
                hourly={weather.hourly}
                isSample={effectiveIsSample}
              />
            ) : null}
            {weather?.sevenDay ? (
              <SevenDayForecast
                days={weather.sevenDay}
                isSample={effectiveIsSample}
              />
            ) : null}
            {weather?.alert ? (
              <WeatherAlert
                alert={weather.alert}
                isSample={effectiveIsSample}
              />
            ) : null}
            {weather?.insight ? (
              <WeatherInsight insight={weather.insight} />
            ) : null}
            {effectiveSources.length > 0 ? (
              <SourceAttribution
                sources={effectiveSources}
                isSample={effectiveIsSample}
              />
            ) : null}
            {effectiveIsSample ? (
              <SampleDataBadge label={weather?.sampleNotice} />
            ) : null}
          </div>
        ) : effectiveIsSample ? (
          <SampleDataBadge label="Ask about Chennai, Mumbai, London, Tokyo, or San Francisco" />
        ) : null}
      </div>
    </article>
  );
}
