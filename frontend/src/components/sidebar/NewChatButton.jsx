import { SquarePen } from 'lucide-react';
import { Button } from '../ui';

export function NewChatButton({ onClick, isWelcomeActive }) {
  return (
    <Button
      variant="primary"
      size="md"
      className="new-chat-btn"
      onClick={onClick}
      aria-current={isWelcomeActive ? 'page' : undefined}
    >
      <SquarePen size={15} strokeWidth={1.85} aria-hidden="true" />
      <span>New chat</span>
    </Button>
  );
}
