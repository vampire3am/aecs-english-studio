import { Suspense } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookMarked,
  BookOpen,
  ClipboardCheck,
  Headphones,
  Mic,
  PenTool,
  ShieldCheck,
} from 'lucide-react';
import { AecsBrand } from '@/components/AecsBrand';
import { LandingDemo } from '@/components/LandingDemo';
import { GRAMMAR_TOPICS } from '@/data/curriculum';
import { getStudentSession } from '@/lib/auth';

async function HeaderAuthButtons() {
  const session = await getStudentSession();
  if (session) {
    return (
      <Link
        href="/learn"
        className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#2546b0] transition"
      >
        Open Studio <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    );
  }
  return (
    <>
      <Link
        href="/login"
        className="rounded-full px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 transition"
      >
        Sign In
      </Link>
      <Link
        href="/register"
        className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#2546b0] transition"
      >
        Get Started
      </Link>
    </>
  );
}

async function HeroPrimaryCta() {
  const session = await getStudentSession();
  return (
    <Link
      href={session ? '/learn' : '/register'}
      className="inline-flex items-center gap-2 rounded-full bg-[#2546b0] px-7 py-3.5 text-sm sm:text-base font-semibold text-white shadow-sm hover:bg-[#1a3385] transition"
    >
      {session ? 'Enter Your Studio' : 'Start Free Assessment'}
      <ArrowRight className="h-4 w-4" />
    </Link>
  );
}

const CORE_MODULES = [
  {
    icon: BookOpen,
    title: 'Reading Comprehension',
    detail:
      'Scholarly essays, policy analysis, skimming, scanning, and inference drills calibrated from foundational literacy to Master’s admissions.',
  },
  {
    icon: PenTool,
    title: 'Academic Writing',
    detail:
      'Simple, Compound, Complex, and Compound-Complex structures evaluated on Task Response, Cohesion, Grammar, and Lexical Fluency.',
  },
  {
    icon: Mic,
    title: 'Speaking & Pronunciation',
    detail:
      'US, UK, and Australian accent modeling, live microphone pronunciation checks, and university/career roleplay interviews.',
  },
  {
    icon: Headphones,
    title: 'Listening Precision',
    detail:
      'Variable-speed (0.75x–1.2x) briefings with blind-transcript challenge mode and implied-meaning comprehension.',
  },
];

const OFFICIAL_METRICS = [
  'Grammatical Range & Accuracy',
  'Task Response & Achievement',
  'Cohesion & Coherence',
  'Fluency & Natural Expression',
  'Pronunciation & Phonetics',
];

const TRACK_INDEX = [
  {
    tier: 'Master’s / Band 8.5+',
    sample: 'Algorithmic Governance & Epistemic Agency',
    focus: 'Inversion, hedging, nominalization & critical synthesis',
  },
  {
    tier: 'IELTS / PTE / B2–C1',
    sample: 'Global Higher Education & Labor Mobility',
    focus: 'Complex clauses, cohesive devices & SOP argumentation',
  },
  {
    tier: 'Career & Executive',
    sample: 'Structured Argumentation & Executive Speaking',
    focus: 'Interview fluency, signposting & accent clarity',
  },
  {
    tier: 'Youth Track (<13)',
    sample: 'Mystery of the Whispering Tree',
    focus: 'Phonics, word-tile syntax & guided storytelling',
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Floating Minimalist Glass Navbar */}
      <header className="sticky top-0 z-40 glass-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <AecsBrand href="/" size="sm" />

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#modules" className="hover:text-slate-900 transition">
              Core Skills
            </a>
            <Link href="/grammar" className="hover:text-[#2546b0] transition">
              Grammar Reference
            </Link>
            <Link href="/library" className="hover:text-[#2546b0] transition">
              Reading Library
            </Link>
            <a href="#scorecard" className="hover:text-slate-900 transition">
              Score Card
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Suspense
              fallback={
                <Link
                  href="/login"
                  className="rounded-full px-4 py-2 text-sm font-semibold text-slate-600"
                >
                  Sign In
                </Link>
              }
            >
              <HeaderAuthButtons />
            </Suspense>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Luminous Minimalist Hero */}
        <section className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-b from-slate-50/70 via-white to-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[480px] w-[820px] rounded-full bg-[radial-gradient(circle_at_center,rgba(37,70,176,0.09),rgba(234,106,27,0.04)_55%,transparent_75%)] blur-2xl"
          />

          <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
            <div className="grid items-center gap-14 lg:grid-cols-12">
              <div className="lg:col-span-6 space-y-7">
                <h1 className="font-[family-name:var(--font-display)] text-4xl font-bold tracking-[-0.035em] text-slate-900 sm:text-5xl lg:text-[3.75rem] leading-[1.05]">
                  Master global English with precision.
                </h1>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-[50ch]">
                  By Abroad Education Consultancy Services (AECS) — Guiding Your Career. Train across Reading, Writing, Speaking, and Listening, backed by complete grammar and an Official 20-Question Proficiency Score Card.
                </p>

                <div className="flex flex-wrap items-center gap-3.5 pt-1">
                  <Suspense
                    fallback={
                      <Link
                        href="/register"
                        className="inline-flex items-center gap-2 rounded-full bg-[#2546b0] px-7 py-3.5 text-base font-semibold text-white"
                      >
                        Start Free Assessment <ArrowRight className="h-4 w-4" />
                      </Link>
                    }
                  >
                    <HeroPrimaryCta />
                  </Suspense>
                  <Link
                    href="/grammar"
                    className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-6 py-3.5 text-sm sm:text-base font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition"
                  >
                    <BookMarked className="h-4 w-4 text-[#ea6a1b]" />
                    Grammar ({GRAMMAR_TOPICS.length} Modules)
                  </Link>
                </div>

                <div className="pt-6 border-t border-slate-200/70">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 mb-3">
                    Scored on 5 International Metrics
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {OFFICIAL_METRICS.map((m) => (
                      <span
                        key={m}
                        className="rounded-full border border-slate-200/80 bg-slate-50/80 px-3 py-1 text-xs font-medium text-slate-600"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <LandingDemo />
              </div>
            </div>
          </div>
        </section>

        {/* Editorial Ruled 4-Skill Index (Zero Card Grid Clutter) */}
        <section id="modules" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4 space-y-4">
              <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-slate-900">
                Four core skills. Built for real fluency.
              </h2>
              <p className="text-slate-600 leading-relaxed">
                Designed for IELTS, PTE Academic, Duolingo English Test, and Master’s university readiness—with an age-calibrated youth track for learners under 13.
              </p>
              <Link
                href="/library"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2546b0] hover:text-[#ea6a1b] transition"
              >
                Explore the Reading Library <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="lg:col-span-8 divide-y divide-slate-200/80 border-t border-b border-slate-200/80">
              {CORE_MODULES.map((mod) => {
                const Icon = mod.icon;
                return (
                  <div
                    key={mod.title}
                    className="py-6 flex items-start gap-5 transition hover:bg-slate-50/60 px-3 rounded-xl"
                  >
                    <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-[#2546b0]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-[family-name:var(--font-display)] text-lg font-bold text-slate-900">
                        {mod.title}
                      </h3>
                      <p className="mt-1 text-sm text-slate-600 leading-relaxed max-w-[60ch]">
                        {mod.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Minimalist Official Score Card Showcase */}
        <section id="scorecard" className="border-y border-slate-100 bg-slate-50/60 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-5 space-y-5">
                <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1 text-xs font-semibold text-[#2546b0]">
                  <Award className="h-3.5 w-3.5 text-[#ea6a1b]" /> 20-Question Final Assessment
                </div>
                <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-slate-900">
                  Know your exact global band.
                </h2>
                <p className="text-slate-600 leading-relaxed">
                  Complete the 20-question proficiency exam to receive an Official AECS Score Card breaking down all 5 metrics alongside IELTS, PTE, Duolingo, and CEFR estimates.
                </p>
                <div className="pt-2">
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-[#2546b0] transition"
                  >
                    <ClipboardCheck className="h-4 w-4" /> Take the 20-Q Assessment
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 glass-surface soft-elevation rounded-3xl p-7 sm:p-9 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/70 pb-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Official AECS Score Card
                    </p>
                    <p className="font-[family-name:var(--font-display)] text-2xl font-bold text-slate-900">
                      C1+ Advanced Proficiency
                    </p>
                  </div>
                  <div className="flex gap-3 tabular-nums">
                    <div className="rounded-2xl bg-slate-900 px-4 py-2 text-white text-center">
                      <p className="text-[10px] uppercase tracking-wider text-slate-300">IELTS</p>
                      <p className="text-base font-bold text-white">8.0</p>
                    </div>
                    <div className="rounded-2xl bg-slate-100 px-4 py-2 text-slate-900 text-center">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">PTE</p>
                      <p className="text-base font-bold">79</p>
                    </div>
                    <div className="rounded-2xl bg-slate-100 px-4 py-2 text-slate-900 text-center">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">DET</p>
                      <p className="text-base font-bold">135</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 text-xs font-semibold">
                  {[
                    { name: 'Grammatical Range & Accuracy', pct: 100 },
                    { name: 'Cohesion & Coherence', pct: 75 },
                    { name: 'Task Response & Achievement', pct: 100 },
                    { name: 'Fluency & Natural Expression', pct: 75 },
                    { name: 'Pronunciation & Phonetics', pct: 75 },
                  ].map((row) => (
                    <div key={row.name} className="space-y-1.5">
                      <div className="flex justify-between text-slate-700">
                        <span>{row.name}</span>
                        <span className="tabular-nums text-slate-900">{row.pct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#2546b0]"
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Clean Editorial Track Index (Replaces Generic 5-Card Grid) */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-[-0.03em] text-slate-900">
                Age-calibrated tracks, from Nursery to Master’s.
              </h2>
              <p className="mt-2 text-slate-600 max-w-[56ch]">
                Students never see mismatched content. Each age group enters a dedicated library and difficulty curve.
              </p>
            </div>
            <Link
              href="/library"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-slate-800 hover:border-slate-300 transition"
            >
              View Full Library <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-200/80 border-t border-b border-slate-200/80">
            {TRACK_INDEX.map((row) => (
              <div
                key={row.tier}
                className="py-5 grid gap-2 sm:grid-cols-12 sm:items-center"
              >
                <span className="sm:col-span-3 text-xs font-bold uppercase tracking-wider text-[#2546b0]">
                  {row.tier}
                </span>
                <span className="sm:col-span-4 font-[family-name:var(--font-display)] text-base font-bold text-slate-900">
                  {row.sample}
                </span>
                <span className="sm:col-span-5 text-sm text-slate-600">
                  {row.focus}
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Minimalist Footer */}
      <footer className="border-t border-slate-200/80 bg-slate-50 py-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <p className="text-sm font-bold text-slate-900">
              AECS English Studio — Abroad Education Consultancy Services
            </p>
            <p className="text-xs text-slate-500">
              Guiding Your Career • Global English Practice &amp; Proficiency Assessment
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <ShieldCheck className="h-4 w-4 text-[#2546b0]" />
            <span>Student Portal</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
