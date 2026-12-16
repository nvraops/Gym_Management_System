import { Shield, UserCheck, UserCog } from 'lucide-react';

type StaffRole = 'admin' | 'manager' | 'staff' | (string & {});

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

const roleStyles: Record<string, { bg: string; ring: string; badgeBg: string; icon: typeof Shield }> = {
  admin: {
    bg: 'bg-gradient-to-br from-amber-400/25 to-orange-500/25 text-amber-200',
    ring: 'ring-amber-400/45',
    badgeBg: 'bg-amber-400 text-[#032030]',
    icon: Shield,
  },
  manager: {
    bg: 'bg-gradient-to-br from-sky-400/25 to-indigo-500/25 text-sky-200',
    ring: 'ring-sky-400/45',
    badgeBg: 'bg-sky-400 text-[#032030]',
    icon: UserCog,
  },
  staff: {
    bg: 'bg-gradient-to-br from-teal-400/25 to-emerald-500/25 text-teal-200',
    ring: 'ring-teal-400/45',
    badgeBg: 'bg-teal-400 text-[#032030]',
    icon: UserCheck,
  },
};

export function UserAvatar({
  fullName,
  role = 'staff',
  size = 'md',
}: {
  fullName: string;
  role?: StaffRole;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}) {
  const normalized = role.toLowerCase();
  const style = roleStyles[normalized] ?? roleStyles.staff;
  const RoleIcon = style.icon;

  const sizeClass =
    size === 'lg'
      ? 'h-12 w-12 text-sm'
      : size === 'md'
        ? 'h-9 w-9 text-xs'
        : size === 'sm'
          ? 'h-7 w-7 text-[11px]'
          : 'h-6 w-6 text-[10px]';

  const badgeSizeClass =
    size === 'lg'
      ? 'h-4.5 w-4.5 -right-0.5 -bottom-0.5'
      : size === 'md'
        ? 'h-4 w-4 -right-0.5 -bottom-0.5'
        : 'h-3.5 w-3.5 -right-0.5 -bottom-0.5';

  const iconSizeClass = size === 'lg' ? 'h-2.5 w-2.5' : 'h-2 w-2';

  return (
    <div className="relative inline-flex shrink-0" aria-hidden="true">
      <div
        className={`${sizeClass} ${style.bg} ${style.ring} flex items-center justify-center rounded-full font-semibold ring-1`}
      >
        {getInitials(fullName)}
      </div>
      <span
        className={`absolute ${badgeSizeClass} ${style.badgeBg} flex items-center justify-center rounded-full ring-2 ring-[#032030]`}
      >
        <RoleIcon className={iconSizeClass} strokeWidth={2.5} />
      </span>
    </div>
  );
}
