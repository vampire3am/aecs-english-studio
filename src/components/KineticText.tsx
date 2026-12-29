'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';

export function KineticText({
  as = 'h1',
  text,
  accent,
  className = '',
  singleLine = false,
}: {
  as?: 'h1' | 'h2';
  text: string;
  accent?: string;
  className?: string;
  singleLine?: boolean;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const [revealed, setRevealed] = useState(as === 'h1');
  const full = accent ? `${text} ${accent}` : text;
  let offset = 0;

  useEffect(() => {
    if (as === 'h1' || revealed) return;
    const el = ref.current;
    if (!el) return;

    const reveal = () => {
      setRevealed(true);
      io.disconnect();
      window.removeEventListener('scroll', checkRect);
      window.removeEventListener('resize', checkRect);
    };

    const checkRect = () => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= window.innerHeight + 80) {
        reveal();
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          reveal();
        }
      },
      { threshold: 0.01, rootMargin: '0px 0px 80px 0px' },
    );
    io.observe(el);
    window.addEventListener('scroll', checkRect, { passive: true });
    window.addEventListener('resize', checkRect, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', checkRect);
      window.removeEventListener('resize', checkRect);
    };
  }, [as, revealed]);

  const renderWords = (phrase: string, isAccent: boolean) =>
    phrase.split(' ').map((word, wIdx, arr) => {
      const letters = Array.from(word).map((ch, cIdx) => {
        const idx = offset++;
        return (
          <span
            key={`${wIdx}-${cIdx}`}
            className="kineticChar"
            style={{ '--i': idx } as CSSProperties}
          >
            {ch}
          </span>
        );
      });
      return (
        <span
          key={`${isAccent ? 'em' : 'plain'}-${wIdx}`}
          className={isAccent ? 'kineticWord kineticAccent' : 'kineticWord'}
        >
          {letters}
          {wIdx < arr.length - 1 ? '\u00A0' : ''}
        </span>
      );
    });

  const Tag = as;
  return (
    <Tag
      ref={ref}
      className={`kineticHeading ${as === 'h1' ? 'landingH1' : 'landingH2'} ${
        singleLine ? 'singleLineH1' : ''
      } ${revealed ? 'is-revealed' : 'is-pending'} ${className}`.trim()}
      aria-label={full}
    >
      <span aria-hidden="true">
        {renderWords(text, false)}
        {accent && (
          <>
            {singleLine ? '\u00A0' : <br />}
            {renderWords(accent, true)}
          </>
        )}
      </span>
    </Tag>
  );
}
