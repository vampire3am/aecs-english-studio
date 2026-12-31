'use client';

import { useState, type CSSProperties } from 'react';

export interface GlassCardItem {
  tag: string;
  title: string;
  detail: string;
  stat: string;
}

export function HeroGlassStage({ cards }: { cards: GlassCardItem[] }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 30 });

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
    const ny = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
    setTilt({
      rx: -ny * 7,
      ry: nx * 9,
      gx: Math.round((nx + 0.5) * 100),
      gy: Math.round((ny + 0.5) * 100),
    });
  };

  const onLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 30 });
  };

  return (
    <div
      className="heroShowcase"
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={
        {
          '--stage-rx': `${tilt.rx.toFixed(2)}deg`,
          '--stage-ry': `${tilt.ry.toFixed(2)}deg`,
          '--gx': `${tilt.gx}%`,
          '--gy': `${tilt.gy}%`,
        } as CSSProperties
      }
    >
      <div className="studioSignature" aria-hidden="true">AECS English Studio</div>

      {/* Staggered 3D Frosted Glass Cards */}
      <div className="glassStage" aria-label="Platform highlights">
        {cards.map((card, i) => (
          <article
            key={card.title}
            className="glassCard3D"
            style={{ '--idx': i } as CSSProperties}
          >
            <div className="glassHead">
              <span className="glassTag">{card.tag}</span>
              <span className="glassStat">{card.stat}</span>
            </div>
            <h3>{card.title}</h3>
            <p>{card.detail}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
