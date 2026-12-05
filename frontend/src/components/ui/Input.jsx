import { useId } from 'react';

export function Input({
  id,
  label,
  hint,
  leadingIcon,
  className = '',
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;

  return (
    <div className={`ui-field ${className}`.trim()}>
      {label ? (
        <label className="ui-field__label" htmlFor={inputId}>
          {label}
        </label>
      ) : null}

      <div className="ui-input-wrap">
        {leadingIcon ? (
          <span className="ui-input-wrap__icon" aria-hidden="true">
            {leadingIcon}
          </span>
        ) : null}
        <input
          id={inputId}
          className="ui-input"
          aria-describedby={hintId}
          {...props}
        />
      </div>

      {hint ? (
        <p id={hintId} className="ui-field__hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
