import { SuggestedPrompts } from './SuggestedPrompts.jsx';

export function WelcomeScreen({ onSelectPrompt, disabled = false }) {
  return (
    <section className="welcome-screen" aria-labelledby="welcome-heading">
      <div className="welcome-screen__intro">
        <h1 id="welcome-heading" className="welcome-screen__title">
          What&apos;s happening with the weather?
        </h1>
        <p className="welcome-screen__subtitle">
          Ask about any city, any time horizon. Get forecasts, weather alerts
          and clear insights in one conversation.
        </p>
      </div>

      <SuggestedPrompts onSelectPrompt={onSelectPrompt} disabled={disabled} />
    </section>
  );
}
