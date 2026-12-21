import { useEffect, useRef } from 'react';
import { CloudSun, Loader2 } from 'lucide-react';
import { UserMessage } from './UserMessage.jsx';
import { AssistantMessage } from './AssistantMessage.jsx';

export function ChatThread({
  messages,
  isLoading = false,
  unit = 'C',
}) {
  const topRef = useRef(null);
  const endRef = useRef(null);
  const firstMessageId = messages[0]?.id ?? null;
  const prevFirstMessageIdRef = useRef(firstMessageId);
  const prevLengthRef = useRef(messages.length);
  const prevLoadingRef = useRef(isLoading);

  useEffect(() => {
    if (prevFirstMessageIdRef.current !== firstMessageId) {
      prevFirstMessageIdRef.current = firstMessageId;
      prevLengthRef.current = messages.length;
      prevLoadingRef.current = isLoading;
      topRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
      return;
    }

    if (messages.length > prevLengthRef.current || (isLoading && !prevLoadingRef.current)) {
      prevLengthRef.current = messages.length;
      prevLoadingRef.current = isLoading;
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    } else {
      prevLoadingRef.current = isLoading;
    }
  }, [firstMessageId, messages.length, isLoading]);

  return (
    <div className="chat-thread" role="log" aria-label="Conversation messages">
      <div ref={topRef} aria-hidden="true" />
      {messages.map((message) => {
        const role = message.role ?? 'user';

        if (role === 'assistant') {
          return (
            <AssistantMessage
              key={message.id}
              message={message}
              unit={unit}
            />
          );
        }

        return <UserMessage key={message.id} message={message} />;
      })}

      {isLoading ? (
        <div
          className="assistant-message assistant-loading"
          role="status"
          aria-live="polite"
        >
          <div className="assistant-message__header">
            <span className="assistant-message__avatar" aria-hidden="true">
              <CloudSun size={15} strokeWidth={1.85} />
            </span>
            <span className="assistant-message__label">Agentic Weather</span>
          </div>
          <div className="assistant-loading__row">
            <Loader2
              size={15}
              strokeWidth={2}
              className="assistant-loading__spinner"
              aria-hidden="true"
            />
            <span>Retrieving weather data and preparing response...</span>
          </div>
        </div>
      ) : null}

      <div ref={endRef} aria-hidden="true" />
    </div>
  );
}
