'use client';

import { useState } from 'react';
import { Search, Volume2 } from 'lucide-react';
import { speakBrowser } from '@/lib/speech';

type VocabCard = {
  word: string;
  meaning: string;
  level: string;
};
export function WordPreview({ items }: { items: VocabCard[] }) {
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  const active = items.find((w) => [w.word, w.meaning].some((v) => v.toLowerCase().includes(term)));
  return (
    <div className="wordPreview">
      <label>
        <Search size={16} />
        <input
          type="search"
          aria-label="Search recent words"
          placeholder="Search recent words"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      {active ? (
        <button type="button" onClick={() => speakBrowser(active.word)}>
          <Volume2 size={17} />
          {active.word} · {active.meaning}
        </button>
      ) : (
        <p role="status">No match in recent words.</p>
      )}
    </div>
  );
}
