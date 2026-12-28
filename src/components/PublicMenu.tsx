'use client';
import { Menu } from 'lucide-react';
import { useRef } from 'react';
export function PublicMenu({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDetailsElement>(null);
  return (
    <details
      className="menu"
      ref={box}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && box.current) {
          box.current.open = false;
          box.current.querySelector('summary')?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false;
      }}
    >
      <summary aria-label="Menu">
        <Menu />
      </summary>
      <nav
        aria-label="Mobile navigation"
        onClick={(e) => {
          if ((e.target as Element).closest('a') && box.current) box.current.open = false;
        }}
      >
        {children}
      </nav>
    </details>
  );
}
