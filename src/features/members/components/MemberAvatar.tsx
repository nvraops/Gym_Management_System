import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

const AVATAR_PALETTES = [
  'bg-teal-500/20 text-teal-200 ring-teal-400/35',
  'bg-sky-500/20 text-sky-200 ring-sky-400/35',
  'bg-emerald-500/20 text-emerald-200 ring-emerald-400/35',
  'bg-amber-500/20 text-amber-200 ring-amber-400/35',
  'bg-rose-500/20 text-rose-200 ring-rose-400/35',
  'bg-indigo-500/20 text-indigo-200 ring-indigo-400/35',
];

function getPaletteForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}

export function MemberAvatar({
  fullName,
  photoPath,
  size = 'md',
}: {
  fullName: string;
  photoPath: string | null | undefined;
  size?: 'sm' | 'md' | 'lg';
}) {
  const { data: signedUrl } = useQuery({
    queryKey: ['member-photo', photoPath],
    enabled: Boolean(photoPath),
    staleTime: 45 * 60 * 1000,
    queryFn: async () => {
      if (!photoPath) return null;
      const { data, error } = await supabase.storage
        .from('member-photos')
        .createSignedUrl(photoPath, 3600);
      if (error) return null;
      return data.signedUrl;
    },
  });

  const sizeClass =
    size === 'lg'
      ? 'h-18 w-18 text-lg'
      : size === 'sm'
        ? 'h-8 w-8 text-[11px]'
        : 'h-9 w-9 text-xs';

  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  if (signedUrl) {
    return (
      <img
        src={signedUrl}
        alt={fullName}
        className={`${sizeClass} shrink-0 rounded-full object-cover ring-1 ring-white/20`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} ${getPaletteForName(fullName)} flex shrink-0 items-center justify-center rounded-full font-semibold ring-1`}
    >
      {initials || 'M'}
    </div>
  );
}
