'use client';
import { bands } from '@/data/journey';
export default function CourseMap({ next }: { next?: string }) {
  return (
    <div role="group" aria-label="Jump to CEFR level" className="courseMap">
      {bands.map((b) => (
        <button
          type="button"
          key={b}
          aria-current={b === next ? 'step' : undefined}
          aria-controls={'course-' + b}
          onClick={() => {
            const target = document.getElementById('course-' + b);
            if (target instanceof HTMLDetailsElement) {
              target.open = true;
              target.querySelector('summary')?.focus({ preventScroll: true });
              target.scrollIntoView({ block: 'start' });
            }
          }}
        >
          {b}
        </button>
      ))}
    </div>
  );
}
