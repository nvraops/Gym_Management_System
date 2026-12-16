import ironvaultLogo from '@/assets/ironvault-logo.png';

export function BrandMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <div
      className={`overflow-hidden rounded-lg bg-white shadow-xs ${className}`}
    >
      <img
        src={ironvaultLogo}
        alt="IRONVAULT GYM logo"
        className="h-full w-full scale-[1.55] object-cover object-[50%_24%]"
      />
    </div>
  );
}
