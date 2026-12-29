'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useState, type CSSProperties } from 'react';

export function AnswerButton({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  const [pull, setPull] = useState({ x: 0, y: 0, mx: 50, my: 50, pulse: false });

  const onMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    setPull((prev) => ({
      ...prev,
      x: Math.max(-7, Math.min(7, dx * 0.14)),
      y: Math.max(-5, Math.min(5, dy * 0.18)),
      mx: Math.round(((e.clientX - r.left) / Math.max(1, r.width)) * 100),
      my: Math.round(((e.clientY - r.top) / Math.max(1, r.height)) * 100),
    }));
  };

  const onLeave = () => {
    setPull({ x: 0, y: 0, mx: 50, my: 50, pulse: false });
  };

  const onDown = () => {
    setPull((prev) => ({ ...prev, pulse: true }));
    window.setTimeout(() => setPull((prev) => ({ ...prev, pulse: false })), 360);
  };

  return (
    <Link
      className="btnAnswer"
      data-answered={pull.pulse ? 'true' : 'false'}
      href={href}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onPointerDown={onDown}
      style={
        {
          '--bx': `${pull.x.toFixed(1)}px`,
          '--by': `${pull.y.toFixed(1)}px`,
          '--mx': `${pull.mx}%`,
          '--my': `${pull.my}%`,
        } as CSSProperties
      }
    >
      <span className="btnShine" aria-hidden="true" />
      <span>{label}</span>
      <ArrowRight className="btnArrow" size={18} />
    </Link>
  );
}
