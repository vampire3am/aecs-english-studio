import Image from 'next/image';
import Link from 'next/link';
export function AecsBrand({ href = '/' }: { href?: string; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <Link aria-label="AECS English Studio" className="brand" href={href}>
      <Image unoptimized className="studioMark" src="/aecs-studio.png" width={36} height={36} alt="" />
      <span>
        AECS <b>English Studio</b>
      </span>
    </Link>
  );
}
