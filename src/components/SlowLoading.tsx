'use client';
import { useEffect, useState } from 'react';
export default function SlowLoading() {
  const [slow, set] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => set(true), 8000);
    return () => clearTimeout(id);
  }, []);
  return (
    <>
      <noscript>Enable JavaScript to open the interactive studio.</noscript>
      {slow && (
        <p>
          Still connecting.{' '}
          <button className="quiet" onClick={() => location.reload()}>
            Reload workspace
          </button>
        </p>
      )}
    </>
  );
}
