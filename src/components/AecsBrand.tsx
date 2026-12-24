import Link from 'next/link';
export function AecsBrand({ href = '/' }: { href?: string; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <Link className="brand" href={href}>
      <svg width="35" height="33" viewBox="0 0 34 32" aria-hidden>
        <path fill="#225be7" d="M0 10L34 0 13 29 10 16Z" />
        <path fill="#112e74" d="M10 16L34 0 13 29Z" />
        <path fill="#538cff" d="M34 0L13 19 26 26Z" />
      </svg>
      <span>
        AECS <b>English Studio</b>
      </span>
    </Link>
  );
}
