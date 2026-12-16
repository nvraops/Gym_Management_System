import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';

interface FieldBaseProps {
  label?: string;
  error?: string;
  hint?: string;
}

type InputProps = FieldBaseProps & InputHTMLAttributes<HTMLInputElement>;
type SelectProps = FieldBaseProps & SelectHTMLAttributes<HTMLSelectElement>;
type TextareaProps = FieldBaseProps & TextareaHTMLAttributes<HTMLTextAreaElement>;

const baseFieldClass =
  'w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent)]/20 disabled:cursor-not-allowed disabled:bg-[var(--bg-subtle)] disabled:text-[var(--text-muted)]';

const errorFieldClass = 'border-[#D92D20] focus:border-[#D92D20] focus:outline-[#D92D20]/20';

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, id, className = '', ...props }, ref) => {
    const autoId = useId();
    const fieldId = id ?? autoId;
    const errorId = `${fieldId}-error`;
    const hintId = `${fieldId}-hint`;

    return (
      <div className="space-y-1.5">
        {label && (
          <label
            htmlFor={fieldId}
            className="block text-xs font-medium text-[var(--text-secondary)]"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : hint ? hintId : undefined}
          className={`${baseFieldClass} ${error ? errorFieldClass : ''} ${className}`}
          {...props}
        />
        {hint && !error && (
          <p id={hintId} className="text-xs text-[var(--text-muted)]">
            {hint}
          </p>
        )}
        {error && (
          <p id={errorId} role="alert" className="text-xs font-medium text-[#B42318] dark:text-[#FDA29B]">
            {error}
          </p>
        )}
      </div>
    );
  },
);
Input.displayName = 'Input';

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, hint, id, className = '', children, ...props }, ref) => {
    const autoId = useId();
    const fieldId = id ?? autoId;
    const errorId = `${fieldId}-error`;

    return (
      <div className="space-y-1.5">
        {label && (
          <label
            htmlFor={fieldId}
            className="block text-xs font-medium text-[var(--text-secondary)]"
          >
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`${baseFieldClass} ${error ? errorFieldClass : ''} ${className}`}
          {...props}
        >
          {children}
        </select>
        {hint && !error && <p className="text-xs text-[var(--text-muted)]">{hint}</p>}
        {error && (
          <p id={errorId} role="alert" className="text-xs font-medium text-[#B42318] dark:text-[#FDA29B]">
            {error}
          </p>
        )}
      </div>
    );
  },
);
Select.displayName = 'Select';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, id, className = '', ...props }, ref) => {
    const autoId = useId();
    const fieldId = id ?? autoId;
    const errorId = `${fieldId}-error`;

    return (
      <div className="space-y-1.5">
        {label && (
          <label
            htmlFor={fieldId}
            className="block text-xs font-medium text-[var(--text-secondary)]"
          >
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`${baseFieldClass} ${error ? errorFieldClass : ''} ${className}`}
          {...props}
        />
        {hint && !error && <p className="text-xs text-[var(--text-muted)]">{hint}</p>}
        {error && (
          <p id={errorId} role="alert" className="text-xs font-medium text-[#B42318] dark:text-[#FDA29B]">
            {error}
          </p>
        )}
      </div>
    );
  },
);
Textarea.displayName = 'Textarea';
