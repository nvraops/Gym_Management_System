import type { ReactNode } from 'react';

type BadgeTone = 'emerald' | 'amber' | 'rose' | 'sky' | 'slate' | 'orange';

const toneClasses: Record<BadgeTone, string> = {
  emerald:
    'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-500/30',
  amber:
    'bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-500/30',
  rose:
    'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-500/30',
  sky:
    'bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-500/30',
  slate:
    'bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-600/30',
  orange:
    'bg-orange-50 text-orange-700 ring-orange-600/20 dark:bg-orange-950/60 dark:text-orange-300 dark:ring-orange-500/30',
};

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = 'slate', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${toneClasses[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

const statusMap: Record<string, { label: string; tone: BadgeTone }> = {
  active: { label: 'Active', tone: 'emerald' },
  expiring: { label: 'Expiring Soon', tone: 'amber' },
  upcoming: { label: 'Upcoming', tone: 'sky' },
  expired: { label: 'Expired', tone: 'rose' },
  cancelled: { label: 'Cancelled', tone: 'slate' },
  none: { label: 'No Plan', tone: 'slate' },
  paid: { label: 'Paid', tone: 'emerald' },
  partial: { label: 'Partial', tone: 'amber' },
  unpaid: { label: 'Unpaid', tone: 'rose' },
  completed: { label: 'Completed', tone: 'emerald' },
  void: { label: 'Void', tone: 'rose' },
  admin: { label: 'Admin', tone: 'orange' },
  staff: { label: 'Staff', tone: 'slate' },
};

export function StatusBadge({ status }: { status: string }) {
  const config = statusMap[status] ?? { label: status, tone: 'slate' };
  return <Badge tone={config.tone}>{config.label}</Badge>;
}
