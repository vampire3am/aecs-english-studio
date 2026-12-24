import Link from 'next/link';
import { ArrowLeft, GraduationCap } from 'lucide-react';
import { AecsBrand } from '@/components/AecsBrand';
import { GrammarExplorer } from '@/components/GrammarExplorer';

export default function GrammarPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#faf7f2] text-[#141926]">
      <header className="sticky top-0 z-40 border-b border-[#e4ded3] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <AecsBrand href="/" size="sm" />

          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#2546b0]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Home
            </Link>
            <Link
              href="/learn"
              className="inline-flex items-center gap-1.5 rounded-xl border-b-4 border-[#c4520d] bg-[#ea6a1b] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#d65c12] active:border-b-0 active:translate-y-1 transition"
            >
              <GraduationCap className="h-4 w-4" /> Student Arena
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <section className="rounded-3xl bg-[#192b6b] p-7 sm:p-10 text-white folio-shadow">
          <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-[-0.02em]">
            Complete English Grammar Encyclopedia
          </h1>
          <p className="mt-2.5 max-w-[65ch] text-sm sm:text-base text-blue-100 leading-relaxed">
            Every English tense, part of speech, article, modal, conditional, voice, and academic structure—complete with formulas, clue words, examples, and live adaptive drills.
          </p>
        </section>

        <GrammarExplorer />
      </main>
    </div>
  );
}
