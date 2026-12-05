import { useEffect, useRef } from 'react';
import { ArrowUp, Loader2, X } from 'lucide-react';
import { Button } from '../ui';

const MAX_LENGTH = 1000;

export function Composer({
  value,
  onChange,
  onSubmit,
  onClear,
  disabled = false,
}) {
  const textareaRef = useRef(null);
  const trimmed = value.trim();
  const canSubmit = !disabled && trimmed.length > 0;

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!canSubmit) return;
    onSubmit(trimmed);
  };

  const handleKeyDown = (event) => {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      if (canSubmit) {
        onSubmit(trimmed);
      }
    }
  };

  return (
    <div className="composer-region">
      <form className="composer" onSubmit={handleSubmit}>
        <label htmlFor="chat-composer-input" className="sr-only">
          Ask about the weather
        </label>

        <textarea
          ref={textareaRef}
          id="chat-composer-input"
          className="composer__textarea"
          rows={1}
          maxLength={MAX_LENGTH}
          placeholder={
            disabled
              ? 'Waiting for weather response...'
              : 'Ask about any city, forecast window, or weather alert...'
          }
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
        />

        <div className="composer__footer">
          <div className="composer__meta">
            <span className="composer__hint">
              {disabled
                ? 'Request in progress...'
                : 'Enter to send · Shift + Enter for newline'}
            </span>
            <span className="composer__count" aria-live="polite">
              {value.length}/{MAX_LENGTH}
            </span>
          </div>

          <div className="composer__actions">
            {value.length > 0 && !disabled ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={onClear}
                aria-label="Clear composer"
                className="composer__clear-btn"
              >
                <X size={14} strokeWidth={1.85} aria-hidden="true" />
                <span>Clear</span>
              </Button>
            ) : null}

            <Button
              type="submit"
              variant="primary"
              size="icon"
              disabled={!canSubmit}
              aria-label={disabled ? 'Sending message' : 'Send message'}
              className="composer__send-btn"
            >
              {disabled ? (
                <Loader2
                  size={16}
                  strokeWidth={2}
                  className="assistant-loading__spinner"
                  aria-hidden="true"
                />
              ) : (
                <ArrowUp size={16} strokeWidth={2} aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
