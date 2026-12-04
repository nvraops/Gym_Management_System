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
      ? 'h-20 w-20 text-xl'
      : size === 'sm'
        ? 'h-8 w-8 text-xs'
        : 'h-10 w-10 text-sm';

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
        className={`${sizeClass} shrink-0 rounded-full border border-slate-200 object-cover dark:border-slate-700`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full bg-orange-100 font-semibold text-orange-700 dark:bg-orange-950 dark:text-orange-300`}
    >
      {initials || 'M'}
    </div>
  );
}
