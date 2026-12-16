import ultronLogo from '@/assets/ultron-logo.png';

export function BrandMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <div className={`overflow-hidden rounded-lg bg-white shadow-xs ${className}`}>
      <img
        src={ultronLogo}
        alt="Ultron Gym logo"
        className="h-full w-full scale-[2.05] object-cover object-[50%_20%]"
      />
    </div>
  );
}
