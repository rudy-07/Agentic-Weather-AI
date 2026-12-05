import { ArrowUpRight } from 'lucide-react';

export const SUGGESTED_PROMPTS = [
  {
    id: 'tokyo-weekend',
    title: 'Weekend in Tokyo',
    description: 'Should I pack a rain jacket?',
  },
  {
    id: 'sf-morning-run',
    title: 'Morning run',
    description: 'Best time before noon in San Francisco?',
  },
  {
    id: 'london-overview',
    title: 'London overview',
    description: 'Give me a seven-day summary.',
  },
  {
    id: 'mumbai-humidity',
    title: 'Mumbai humidity',
    description: 'Anything unusual today?',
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
