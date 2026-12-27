'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { post } from './request';
export default function StartSet({ path, level }: { path: string; level: string }) {
  const [message, set] = useState(''),
    router = useRouter();
  return (
    <>
      <button
        className="btn"
        disabled={message === 'Starting…'}
        onClick={async () => {
          set('Starting…');
          try {
            const v = await post<{ key: string }>({ path, level }, 'rehearsal');
            router.push('/learn/rehearsal?key=' + v.key);
          } catch (e) {
            set((e as Error).message);
          }
        }}
      >
        Start timed rehearsal
      </button>
      <p role="status">{message}</p>
    </>
  );
}
