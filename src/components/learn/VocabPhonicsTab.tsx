'use client';

import { useState } from 'react';
import { CheckCircle2, Loader2, RefreshCw, Sparkles, Volume2 } from 'lucide-react';
import type { Difficulty } from '@/data/curriculum';

interface VocabCard {
  word: string;
  phonetic: string;
  partOfSpeech: string;
  meaning: string;
  example: string;
}

const INITIAL_CARDS: VocabCard[] = [
  {
    word: 'curious',
    phonetic: '/ˈkjʊr.i.əs/',
    partOfSpeech: 'adjective',
    meaning: 'Eager to know or learn something new.',
    example: 'Curious students ask great questions in class.',
  },
  {
    word: 'persevere',
    phonetic: '/ˌpɜːr.səˈvɪr/',
    partOfSpeech: 'verb',
    meaning: 'To continue trying despite difficulties or delays.',
    example: 'If you persevere with daily reading, your fluency will soar.',
  },
  {
    word: 'eloquent',
    phonetic: '/ˈel.ə.kwənt/',
    partOfSpeech: 'adjective',
    meaning: 'Fluent, persuasive, and expressive in speaking or writing.',
    example: 'She delivered an eloquent speech at the graduation ceremony.',
  },
  {
    word: 'accomplish',
    phonetic: '/əˈkɑːm.plɪʃ/',
    partOfSpeech: 'verb',
    meaning: 'To achieve or complete something successfully.',
    example: 'Together we can accomplish our study-abroad goals.',
  },
];

const SPELLING_WORDS = ['adventure', 'butterfly', 'knowledge', 'mountain', 'confident', 'university'];

export function VocabPhonicsTab({
  age,
  onXpEarned,
}: {
  age: number;
  onXpEarned: (delta: number) => void;
}) {
  const isKid = age < 13;
  const [cards, setCards] = useState<VocabCard[]>(INITIAL_CARDS);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [theme, setTheme] = useState(
    isKid ? 'Nature, Space & School Adventures' : 'Global Travel, Academic & IELTS'
  );
  const [difficulty, setDifficulty] = useState<Difficulty>(isKid ? 'beginner' : 'intermediate');
  const [loadingPack, setLoadingPack] = useState(false);

  // Spelling & Phonics Bee state
  const [spellIdx, setSpellIdx] = useState(0);
  const [spellInput, setSpellInput] = useState('');
  const [spellResult, setSpellResult] = useState<'ok' | 'err' | null>(null);

  const currentCard = cards[cardIdx] ?? cards[0];
  const targetWord = SPELLING_WORDS[spellIdx];

  const speak = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
  };

  const generateFreshPack = async () => {
    setLoadingPack(true);
    setFlipped(false);
    try {
      const res = await fetch('/api/ai/vocab-pack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          theme,
          difficulty,
          avoidWords: cards.map((c) => c.word),
        }),
      });
      const data = await res.json();
      if (Array.isArray(data.cards) && data.cards.length > 0) {
        setCards(data.cards);
        setCardIdx(0);
      }
    } finally {
      setLoadingPack(false);
    }
  };

  const checkSpelling = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = spellInput.trim().toLowerCase() === targetWord.toLowerCase();
    setSpellResult(ok ? 'ok' : 'err');
    if (ok) onXpEarned(15);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Flashcard Deck */}
      <div className="lg:col-span-7 rounded-3xl border-2 border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#2546b0]">
              Interactive Vocabulary Flashcards
            </span>
            <h2 className="text-xl font-extrabold text-slate-900">
              Tap Card to Flip &amp; Hear Pronunciation
            </h2>
          </div>

          <button
            type="button"
            onClick={generateFreshPack}
            disabled={loadingPack}
            className="inline-flex items-center gap-1.5 rounded-xl border-b-4 border-[#c4520d] bg-[#ea6a1b] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#d65c12] disabled:opacity-50 active:border-b-0 active:translate-y-1 transition"
          >
            {loadingPack ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            5 Fresh AI Words
          </button>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <input
            type="text"
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            placeholder="Topic (e.g. Science, Airport, Business)"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-[#2546b0]"
          />
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as Difficulty)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-[#2546b0]"
          >
            <option value="beginner">Beginner</option>
            <option value="easy">Easy</option>
            <option value="intermediate">Intermediate</option>
            <option value="hard">Hard (IELTS / Academic)</option>
          </select>
        </div>

        {/* Flashcard */}
        <div
          onClick={() => setFlipped((f) => !f)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && setFlipped((f) => !f)}
          className="cursor-pointer rounded-3xl border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-white p-8 text-center shadow-inner min-h-[210px] flex flex-col items-center justify-center space-y-3 transition hover:border-[#2546b0]"
        >
          {!flipped ? (
            <>
              <span className="rounded-full bg-[#2546b0]/10 px-3 py-1 text-[11px] font-extrabold text-[#2546b0]">
                {currentCard.partOfSpeech}
              </span>
              <h3 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
                {currentCard.word}
              </h3>
              <p className="text-sm font-mono text-slate-500">
                {currentCard.phonetic}
              </p>
              <p className="text-xs font-bold text-[#ea6a1b]">
                Tap card to see meaning &amp; example
              </p>
            </>
          ) : (
            <>
              <p className="text-lg font-extrabold text-slate-900">
                {currentCard.meaning}
              </p>
              <p className="text-sm italic text-slate-600 max-w-md">
                &ldquo;{currentCard.example}&rdquo;
              </p>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => speak(`${currentCard.word}. ${currentCard.example}`)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2546b0] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#1e3a96]"
          >
            <Volume2 className="h-4 w-4" /> Pronounce Word
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setCardIdx((i) => (i - 1 + cards.length) % cards.length);
              }}
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Prev
            </button>
            <span className="text-xs font-extrabold text-slate-500">
              {cardIdx + 1} / {cards.length}
            </span>
            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setCardIdx((i) => (i + 1) % cards.length);
              }}
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Phonics & Spelling Bee */}
      <div className="lg:col-span-5 rounded-3xl border-2 border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#ea6a1b]">
            <Sparkles className="h-4 w-4" /> Phonics &amp; Spelling Bee
          </span>
          <h2 className="mt-1 text-xl font-extrabold text-slate-900">
            Hear It, Spell It!
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Listen carefully to the word and type the exact English spelling.
          </p>
        </div>

        <button
          type="button"
          onClick={() => speak(targetWord)}
          className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border-b-4 border-[#1a3385] bg-[#2546b0] px-5 py-4 text-sm font-extrabold text-white hover:bg-[#1e3a96] active:border-b-0 active:translate-y-1 transition"
        >
          <Volume2 className="h-5 w-5" /> Play Spelling Word ({targetWord.length} letters)
        </button>

        <form onSubmit={checkSpelling} className="space-y-3">
          <input
            type="text"
            value={spellInput}
            onChange={(e) => {
              setSpellInput(e.target.value);
              setSpellResult(null);
            }}
            placeholder="Type the word you heard..."
            className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 py-3 text-base font-extrabold tracking-wide text-slate-900 outline-none focus:border-[#ea6a1b] focus:bg-white"
          />

          <div className="flex items-center justify-between gap-3">
            <button
              type="submit"
              disabled={!spellInput.trim()}
              className="inline-flex items-center gap-2 rounded-xl border-b-4 border-[#c4520d] bg-[#ea6a1b] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#d65c12] disabled:opacity-40 active:border-b-0 active:translate-y-1 transition"
            >
              Check Spelling
            </button>

            <button
              type="button"
              onClick={() => {
                setSpellIdx((i) => (i + 1) % SPELLING_WORDS.length);
                setSpellInput('');
                setSpellResult(null);
              }}
              className="text-xs font-extrabold text-[#2546b0] hover:underline"
            >
              Next Word &rarr;
            </button>
          </div>
        </form>

        {spellResult === 'ok' && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-center gap-2 text-xs font-extrabold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Perfect spelling! &ldquo;{targetWord}&rdquo; • +15 XP!
          </div>
        )}
        {spellResult === 'err' && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 text-xs font-bold text-rose-800">
            Almost! Hint: Starts with &ldquo;{targetWord.slice(0, 2)}&rdquo; and ends with &ldquo;{targetWord.slice(-2)}&rdquo;.
          </div>
        )}
      </div>
    </div>
  );
}
