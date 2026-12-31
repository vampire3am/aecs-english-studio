import Link from 'next/link';
import { BookOpen } from 'lucide-react';
import { Header, Title, Footer } from '@/components/Site';
import { BOOKS_LIBRARY } from '@/data/books';
import { DIFFICULTY_META } from '@/data/curriculum';

export const metadata = { title: 'Reading Library | AECS English Studio' };

export default function LibraryPage() {
  const adultBooks = BOOKS_LIBRARY.filter((b) => b.minAge >= 13);
  const youthBooks = BOOKS_LIBRARY.filter((b) => b.minAge < 13);

  return (
    <>
      <Header />
      <main className="wrap content space-y-10">
        <Title label="Reading library" title="Find your next story.">
          Browse short stories and academic texts. Sign in to read chapters and save progress.
        </Title>

        {/* 18+ Academic & Career Track */}
        <section className="space-y-6">
          <div className="flex items-baseline justify-between border-b border-slate-200 pb-3">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-slate-900">
              Academic, IELTS, PTE &amp; Career Track (13+ / 18+)
            </h2>
            <span className="text-xs font-semibold text-slate-400">{adultBooks.length} Titles</span>
          </div>

          <div className="divide-y divide-slate-200/80">
            {adultBooks.map((book) => {
              const meta = DIFFICULTY_META[book.difficulty];
              return (
                <div key={book.slug} className="py-6 grid gap-4 md:grid-cols-12 md:items-center">
                  <div className="md:col-span-5 space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.colorClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-xs font-medium text-slate-400">{book.ageTag}</span>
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
                      href={'/learn/resources?book=' + encodeURIComponent(book.slug)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1754d8] hover:text-[#1754d8] transition"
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
            <span className="text-xs font-semibold text-slate-400">{youthBooks.length} Titles</span>
          </div>

          <div className="divide-y divide-slate-200/80">
            {youthBooks.map((book) => {
              const meta = DIFFICULTY_META[book.difficulty];
              return (
                <div key={book.slug} className="py-6 grid gap-4 md:grid-cols-12 md:items-center">
                  <div className="md:col-span-5 space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.colorClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-xs font-medium text-slate-400">{book.ageTag}</span>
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
                      href={'/learn/resources?book=' + encodeURIComponent(book.slug)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1754d8] hover:text-slate-900 transition"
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
      <Footer />
    </>
  );
}
