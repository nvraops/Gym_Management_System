import type { ReactNode } from 'react';

type BadgeTone = 'emerald' | 'amber' | 'rose' | 'sky' | 'slate' | 'orange';

const toneClasses: Record<BadgeTone, string> = {
  emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  amber: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
  rose: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
  sky: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
  slate: 'bg-white/10 text-[var(--text-secondary)] border-[var(--border-hairline)]',
  orange: 'bg-teal-400/15 text-teal-200 border-teal-400/30',
};

const dotClasses: Record<BadgeTone, string> = {
  emerald: 'bg-emerald-400',
  amber: 'bg-amber-400',
  rose: 'bg-rose-400',
  sky: 'bg-sky-400',
  slate: 'bg-[var(--text-muted)]',
  orange: 'bg-teal-300',
};

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
  showDot?: boolean;
}

export function Badge({ tone = 'slate', children, className = '', showDot = false }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium leading-4 ${toneClasses[tone]} ${className}`}
    >
      {showDot && <span className={`h-1.5 w-1.5 rounded-full ${dotClasses[tone]}`} aria-hidden="true" />}
      {children}
    </span>
  );
}

const statusMap: Record<string, { label: string; tone: BadgeTone; dot?: boolean }> = {
  active: { label: 'Active', tone: 'emerald', dot: true },
  expiring: { label: 'Expiring Soon', tone: 'amber', dot: true },
  upcoming: { label: 'Upcoming', tone: 'sky', dot: true },
  expired: { label: 'Expired', tone: 'rose', dot: true },
  cancelled: { label: 'Cancelled', tone: 'slate' },
  none: { label: 'No Plan', tone: 'slate' },
  paid: { label: 'Paid', tone: 'emerald', dot: true },
  partial: { label: 'Partial', tone: 'amber', dot: true },
  unpaid: { label: 'Unpaid', tone: 'rose', dot: true },
  completed: { label: 'Completed', tone: 'emerald', dot: true },
  void: { label: 'Void', tone: 'rose' },
  admin: { label: 'Admin', tone: 'orange' },
  manager: { label: 'Manager', tone: 'sky' },
  staff: { label: 'Staff', tone: 'slate' },
};

export function StatusBadge({ status }: { status: string }) {
  const config = statusMap[status] ?? { label: status, tone: 'slate' };
  return (
    <Badge tone={config.tone} showDot={config.dot}>
      {config.label}
    </Badge>
  );
}
