import { ArrowUpRight } from 'lucide-react';

export const SUGGESTED_PROMPTS = [
  {
    id: 'chennai-forecast',
    title: 'Chennai forecast',
    description: 'Current weather and 5-day outlook',
  },
  {
    id: 'mumbai-rain',
    title: 'Mumbai rain & humidity',
    description: 'Any heavy rainfall warnings today?',
  },
  {
    id: 'delhi-hourly',
    title: 'New Delhi weather',
    description: 'Hourly progression and temperature outlook',
  },
  {
    id: 'imd-national',
    title: 'IMD national bulletin',
    description: 'Latest severe weather warnings across India',
  },
];

export function SuggestedPrompts({ onSelectPrompt, disabled = false }) {
  return (
    <div className="suggested-prompts" role="list" aria-label="Suggested prompts">
      {SUGGESTED_PROMPTS.map((prompt) => (
        <button
          key={prompt.id}
          type="button"
          role="listitem"
          className="suggested-prompt-card"
          disabled={disabled}
          onClick={() =>
            onSelectPrompt(`${prompt.title} — ${prompt.description}`)
          }
        >
          <div className="suggested-prompt-card__head">
            <span className="suggested-prompt-card__title">{prompt.title}</span>
            <ArrowUpRight
              size={14}
              strokeWidth={1.75}
              className="suggested-prompt-card__arrow"
              aria-hidden="true"
            />
          </div>
          <span className="suggested-prompt-card__desc">
            {prompt.description}
          </span>
        </button>
      ))}
    </div>
  );
}
