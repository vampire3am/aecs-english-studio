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
      {/* Signature AECS Paper Plane */}
      <div className="heroPlaneWrap" aria-hidden="true">
        <svg className="heroPlane" viewBox="0 0 660 440" fill="none">
          <path
            stroke="#225be7"
            strokeOpacity="0.45"
            strokeWidth="2.4"
            strokeDasharray="7 9"
            strokeLinecap="round"
            d="M15 415C130 405 335 305 260 250S145 362 315 274Q382 240 432 178"
          />
          <g transform="translate(322 34) rotate(-7 145 98)">
            <path fill="#1b4fd6" d="M0 77L310 0 147 216 108 129Z" />
            <path fill="#0d2a78" d="M108 129L147 216 162 139 310 0Z" />
            <path fill="#6ca0ff" d="M310 0L0 77 108 129Z" />
            <path fill="#225be7" d="M310 0L147 155 245 209Z" />
            <path fill="#a9cbff" d="M147 155L147 216 170 168Z" />
            <path fill="#ffffff" opacity="0.58" d="M0 77L310 0 43 73Z" />
          </g>
        </svg>
      </div>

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
