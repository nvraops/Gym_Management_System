import type { HTMLAttributes, ReactNode } from 'react';

export function Card({ className = '', children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-colors duration-200 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className = '', children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={`flex flex-col gap-0.5 border-b border-[var(--border-hairline)] px-5 py-3.5 ${className}`}
    >
      {children}
    </div>
  );
}

export function CardTitle({ className = '', children }: { className?: string; children: ReactNode }) {
  return (
    <h2 className={`text-sm font-semibold tracking-tight text-[var(--text-primary)] ${className}`}>
      {children}
    </h2>
  );
}

export function CardContent({ className = '', children }: { className?: string; children: ReactNode }) {
  return <div className={`p-5 ${className}`}>{children}</div>;
}
