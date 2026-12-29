'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Bookmark, Search, Volume2 } from 'lucide-react';
import { speakBrowser } from '@/lib/speech';

type VocabCard = {
  word: string;
  meaning: string;
  level: string;
  category?: string;
};

const starterWords: VocabCard[] = [
  {
    word: 'articulate fluency',
    meaning: 'to express complex thoughts clearly and naturally',
    level: 'B2',
    category: 'Academic',
  },
  {
    word: 'subtle nuance',
    meaning: 'a slight distinction in meaning, tone, or register',
    level: 'C1',
    category: 'Grammar',
  },
  {
    word: 'daily commute',
    meaning: 'a regular journey between home and study or work',
    level: 'B1',
    category: 'Daily Life',
  },
  {
    word: 'empirical evidence',
    meaning: 'findings verifiable through observation rather than assumption',
    level: 'C1',
    category: 'Exam',
  },
];

const tags = ['All', 'Academic', 'Grammar', 'Daily Life', 'Exam'] as const;

export function VocabBentoWidget({ items }: { items: VocabCard[] }) {
  const [filter, setFilter] = useState<(typeof tags)[number]>('All');
  const [query, setQuery] = useState('');

  const pool: VocabCard[] = [
    ...items.map((w, i) => ({ ...w, category: tags[(i % 4) + 1] })),
    ...starterWords,
  ];
  const visible = pool.filter((item) => {
    if (filter !== 'All' && item.category !== filter) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return item.word.toLowerCase().includes(q) || item.meaning.toLowerCase().includes(q);
  });
  const active = visible[0] ?? pool[0];

  return (
    <div className="vocabWidget">
      <div className="vocabSearchBox">
        <Search size={15} />
        <input
          type="search"
          aria-label="Search vocabulary"
          placeholder="Search vocabulary..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="vocabTagRow">
        {tags.map((t) => (
          <button
            key={t}
            type="button"
            className="vocabTagPill"
            data-active={filter === t}
            onClick={() => setFilter(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {active && (
        <div className="vocabSampleCard">
          <div>
            <strong>{active.word}</strong>
            <small>{active.meaning}</small>
          </div>
          <div className="vocabSampleActions">
            <button
              type="button"
              aria-label={`Hear ${active.word}`}
              onClick={() => speakBrowser(active.word)}
            >
              <Volume2 size={15} />
            </button>
            <Link href="/learn/words" aria-label="Open Vocabulary deck">
              <Bookmark size={15} />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
