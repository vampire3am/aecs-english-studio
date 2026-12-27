'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
export default function ClassForm({
  action,
  scope = {},
  options,
}: {
  action: string;
  scope?: Record<string, number>;
  options?: string[];
}) {
  const [message, set] = useState(''),
    router = useRouter();
  return (
    <form
      className="flex flex-wrap gap-3 my-4 items-center"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        set('Saving…');
        try {
          const res = await fetch('/api/classes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action, ...scope, ...Object.fromEntries(new FormData(form)) }),
          });
          if (!res.ok) {
            set((await res.json()).error || 'Unable to save.');
            return;
          }
          form.reset();
          set('Saved');
          router.refresh();
        } catch {
          set('Connection lost. Please retry.');
        }
      }}
    >
      {options && (
        <select aria-label={action + ' type'} name={action === 'member' ? 'role' : 'kind'}>
          {options.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      )}
      {['member', 'enrol'].includes(action) ? (
        <input
          required
          type="email"
          name="email"
          placeholder="Verified email"
          aria-label="Verified email"
        />
      ) : ['class', 'organisation'].includes(action) ? (
        <input required name="name" placeholder={action + ' name'} aria-label={action + ' name'} />
      ) : (
        <textarea
          required
          className="w-full border rounded-lg p-3"
          maxLength={4000}
          name="body"
          aria-label={action}
          placeholder={
            action === 'submit'
              ? 'Share this response with your teacher'
              : action === 'assign'
                ? 'Instructions'
                : 'Teacher feedback'
          }
        />
      )}
      <button
        disabled={message === 'Saving…'}
        className="bg-blue-800 rounded-xl text-white px-4 py-2 capitalize"
      >
        {action === 'submit' ? 'Share with teacher' : action}
      </button>
      <span role="status">{message}</span>
    </form>
  );
}
