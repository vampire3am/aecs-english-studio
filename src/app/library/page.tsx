import Link from 'next/link';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import { AecsBrand } from '@/components/AecsBrand';
import { BOOKS_LIBRARY } from '@/data/books';
import { DIFFICULTY_META } from '@/data/curriculum';

export default function LibraryPage() {
  const adultBooks = BOOKS_LIBRARY.filter((b) => b.minAge >= 13);
  const youthBooks = BOOKS_LIBRARY.filter((b) => b.minAge < 13);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <header className="sticky top-0 z-40 glass-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <AecsBrand href="/" size="sm" />
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Home
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-[#2546b0] transition"
            >
              Start Reading <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-14 sm:px-6 lg:px-8 space-y-16">
        <section className="max-w-2xl space-y-3">
          <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-slate-900">
            AECS Reading Library
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Every reading is calibrated by age and proficiency—pairing multi-paragraph passages with key vocabulary and comprehension checks.
          </p>
        </section>

        {/* 18+ Academic & Career Track */}
        <section className="space-y-6">
          <div className="flex items-baseline justify-between border-b border-slate-200 pb-3">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-slate-900">
              Academic, IELTS, PTE &amp; Career Track (13+ / 18+)
            </h2>
            <span className="text-xs font-semibold text-slate-400">
              {adultBooks.length} Titles
            </span>
          </div>

          <div className="divide-y divide-slate-200/80">
            {adultBooks.map((book) => {
              const meta = DIFFICULTY_META[book.difficulty];
              return (
                <div
                  key={book.slug}
                  className="py-6 grid gap-4 md:grid-cols-12 md:items-center"
                >
                  <div className="md:col-span-5 space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.colorClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-xs font-medium text-slate-400">
                        {book.ageTag}
                      </span>
                    </div>
                    <h3 className="font-[family-name:var(--font-display)] text-lg font-bold text-slate-900">
                      {book.title}
                    </h3>
                  </div>

                  <p className="md:col-span-5 text-sm text-slate-600 leading-relaxed">
                    {book.summary}
                  </p>

                  <div className="md:col-span-2 md:text-right">
                    <Link
                      href="/learn"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2546b0] hover:text-[#ea6a1b] transition"
                    >
                      <BookOpen className="h-3.5 w-3.5" /> Open in Studio
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Under 13 Youth Track */}
        <section className="space-y-6">
          <div className="flex items-baseline justify-between border-b border-slate-200 pb-3">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-slate-900">
              Youth Foundation Track (Ages Under 13)
            </h2>
            <span className="text-xs font-semibold text-slate-400">
              {youthBooks.length} Titles
            </span>
          </div>

          <div className="divide-y divide-slate-200/80">
            {youthBooks.map((book) => {
              const meta = DIFFICULTY_META[book.difficulty];
              return (
                <div
                  key={book.slug}
                  className="py-6 grid gap-4 md:grid-cols-12 md:items-center"
                >
                  <div className="md:col-span-5 space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.colorClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-xs font-medium text-slate-400">
                        {book.ageTag}
                      </span>
                    </div>
                    <h3 className="font-[family-name:var(--font-display)] text-lg font-bold text-slate-900">
                      {book.title}
                    </h3>
                  </div>

                  <p className="md:col-span-5 text-sm text-slate-600 leading-relaxed">
                    {book.summary}
                  </p>

                  <div className="md:col-span-2 md:text-right">
                    <Link
                      href="/learn"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ea6a1b] hover:text-slate-900 transition"
                    >
                      <BookOpen className="h-3.5 w-3.5" /> Open in Studio
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
