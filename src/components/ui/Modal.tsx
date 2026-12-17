import { useEffect, useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidthClass = 'max-w-lg',
}: ModalProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-xs sm:items-center sm:p-4 print:static print:block print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className="no-print fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        className={`animate-scale-in relative z-10 max-h-[92vh] w-full overflow-y-auto rounded-t-xl border border-[var(--border-strong)] bg-[#032429] shadow-2xl sm:rounded-xl print:max-h-none print:overflow-visible print:border-0 print:bg-white print:shadow-none ${maxWidthClass}`}
      >
        <div className="no-print sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] bg-[#032429] px-5 py-4">
          <div>
            <h2 id={titleId} className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
              {title}
            </h2>
            {description && (
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-md p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5 print:p-0">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
