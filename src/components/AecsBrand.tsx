import Image from 'next/image';
import Link from 'next/link';

interface AecsBrandProps {
  href?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function AecsBrand({ href = '/', size = 'md' }: AecsBrandProps) {
  const boxClass =
    size === 'sm' ? 'h-10 w-10' : size === 'lg' ? 'h-14 w-14' : 'h-12 w-12';

  return (
    <Link href={href} className="inline-flex items-center gap-3 group">
      <div
        className={`relative shrink-0 ${boxClass} overflow-hidden rounded-xl bg-white p-0.5 shadow-sm ring-1 ring-slate-200`}
      >
        <Image
          src="/aecs-logo.jpg"
          alt="AECS - Abroad Education Consultancy Services Logo"
          width={80}
          height={100}
          className="h-full w-full object-contain"
          priority
        />
      </div>
      <div>
        <span className="block text-base font-extrabold tracking-tight text-slate-900 group-hover:text-[#2546b0] transition">
          AECS English Studio
        </span>
        <span className="block text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-[#ea6a1b]">
          Abroad Education Consultancy Services
        </span>
      </div>
    </Link>
  );
}
