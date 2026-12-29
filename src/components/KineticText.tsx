import type { CSSProperties } from 'react';

export function KineticText({
  text,
  accent,
}: {
  text: string;
  accent?: string;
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

  return (
    <h1 className="landingH1" aria-label={full}>
      <span aria-hidden="true">
        {renderWords(text, false)}
        {accent && (
          <>
            <br />
            {renderWords(accent, true)}
          </>
        )}
      </span>
    </h1>
  );
}
