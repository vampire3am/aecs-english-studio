'use client';

import type { CSSProperties } from 'react';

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
  const full = accent ? `${text} ${accent}` : text;
  let offset = 0;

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
      className={`kineticHeading ${as === 'h1' ? 'landingH1' : 'landingH2'} ${
        singleLine ? 'singleLineH1' : ''
      } is-revealed ${className}`.trim()}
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
