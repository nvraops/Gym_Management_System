import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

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
      ? 'h-18 w-18 text-lg rounded-xl'
      : size === 'sm'
        ? 'h-8 w-8 text-[11px] rounded-md'
        : 'h-9 w-9 text-xs rounded-lg';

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
        className={`${sizeClass} shrink-0 border border-[var(--border-hairline)] object-cover`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} flex shrink-0 items-center justify-center border border-[var(--border-hairline)] bg-[var(--bg-rail)] font-semibold text-[var(--text-primary)]`}
    >
      {initials || 'M'}
    </div>
  );
}
