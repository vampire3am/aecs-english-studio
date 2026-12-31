'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { BookItem } from '@/data/books';

export default function BookReader({
  book,
  completedChapters,
}: {
  book: BookItem;
  completedChapters: number[];
}) {
  const [chapterIndex, setChapterIndex] = useState(0);
  const [saved, setSaved] = useState<number[]>(completedChapters);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  const chapter = book.chapters[chapterIndex];
  if (!chapter) return null;

  async function markComplete() {
    setBusy(true);
    setStatus('');
    try {
      const res = await fetch('/api/books/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookSlug: book.slug,
          chaptersCompleted: chapterIndex + 1,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error || 'Could not save progress.');
        return;
      }
      setSaved((prev) => (prev.includes(chapter.number) ? prev : [...prev, chapter.number]));
      setStatus(data.xpEarned ? 'Chapter completed · +15 XP' : 'Chapter already recorded');
    } catch {
      setStatus('Connection interrupted. Retry in a moment.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="box space-y-4">
      <div className="bar">
        <Link href="/learn/resources">← All resources</Link>
        <Link href="/library">Public library →</Link>
      </div>
      <div>
        <span className="levelTag">{book.ageTag}</span>
        <h2>{book.title}</h2>
        <p>{book.summary}</p>
      </div>
      <div className="actionStrip">
        {book.chapters.map((c, idx) => (
          <button
            key={c.number}
            type="button"
            className={idx === chapterIndex ? 'btn' : 'quiet'}
            onClick={() => {
              setChapterIndex(idx);
              setStatus('');
            }}
          >
            Chapter {c.number}
            {saved.includes(c.number) ? ' ✓' : ''}
          </button>
        ))}
      </div>
      <article className="space-y-3">
        <h3>
          Chapter {chapter.number}: {chapter.title}
        </h3>
        <p className="passage whitespace-pre-line">{chapter.content}</p>
        {chapter.vocabulary.length > 0 && (
          <div>
            <strong>Key vocabulary</strong>
            <ul>
              {chapter.vocabulary.map((v) => (
                <li key={v.word}>
                  <b>{v.word}</b> — {v.meaning}
                </li>
              ))}
            </ul>
          </div>
        )}
      </article>
      <div className="en-row" style={{ gap: 12 }}>
        <button type="button" className="btn" disabled={busy} onClick={markComplete}>
          {saved.includes(chapter.number) ? 'Completed ✓' : 'Mark chapter complete'}
        </button>
        {status && <small role="status">{status}</small>}
      </div>
    </section>
  );
}
