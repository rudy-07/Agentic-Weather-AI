import { MessageSquare } from 'lucide-react';

export function ConversationItem({ conversation, isActive, onSelect }) {
  return (
    <button
      type="button"
      className={`conversation-item ${
        isActive ? 'conversation-item--active' : ''
      }`.trim()}
      onClick={() => onSelect(conversation.id)}
      aria-current={isActive ? 'true' : undefined}
      title={conversation.title}
    >
      <MessageSquare
        size={14}
        strokeWidth={1.75}
        className="conversation-item__icon"
        aria-hidden="true"
      />
      <span className="conversation-item__title">{conversation.title}</span>
    </button>
  );
}
