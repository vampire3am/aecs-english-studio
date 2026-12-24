'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  Brain,
  Gamepad2,
  GraduationCap,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { AecsBrand } from '@/components/AecsBrand';
import { DIFFICULTY_META, type Difficulty } from '@/data/curriculum';

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [age, setAge] = useState<number>(11);
  const [level, setLevel] = useState<Difficulty>('beginner');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isKid = age < 13;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, password, age, level }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Registration failed.');
        return;
      }
      router.push('/learn');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#faf7f2]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <AecsBrand href="/" size="md" />

          <nav className="hidden md:flex items-center gap-6 text-sm font-bold text-slate-600">
            <Link href="/" className="inline-flex items-center gap-1 hover:text-[#2546b0]">
              <ArrowLeft className="h-3.5 w-3.5" /> Home
            </Link>
            <Link
              href="/grammar"
              className="inline-flex items-center gap-1.5 text-[#2546b0] hover:text-[#ea6a1b]"
            >
              <BookMarked className="h-4 w-4" /> Complete Grammar
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-xl border-b-4 border-[#1a3385] bg-[#2546b0] px-4 py-2 text-xs sm:text-sm font-extrabold text-white hover:bg-[#1e3a96] active:border-b-0 active:translate-y-1 transition"
            >
              Student Sign In
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg rounded-3xl border border-[#e4ded3] bg-white p-8 folio-shadow">
          <div className="flex items-center gap-2 text-xs font-bold text-[#ea6a1b]">
            <GraduationCap className="h-4 w-4" /> Student Registration
          </div>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold text-[#141926]">
            Create your AECS student account
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Start with +50 Welcome XP! Your age automatically tailors your learning mode.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Adhikari"
                  className="w-full rounded-xl border-2 border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm font-medium text-slate-900 outline-none focus:border-[#2546b0] focus:bg-white transition"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Student Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border-2 border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm font-medium text-slate-900 outline-none focus:border-[#2546b0] focus:bg-white transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Your Age
                </label>
                <input
                  type="number"
                  required
                  min={5}
                  max={99}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value) || 5)}
                  className="w-full rounded-xl border-2 border-slate-200 bg-slate-50 py-2.5 px-4 text-sm font-bold text-slate-900 outline-none focus:border-[#2546b0] focus:bg-white transition"
                />
              </div>
            </div>

            {/* Live Age-Adaptive Preview Banner */}
            <div
              className={`rounded-2xl border p-3.5 flex items-center gap-3 ${
                isKid
                  ? 'border-orange-200 bg-orange-50 text-orange-950'
                  : 'border-blue-200 bg-blue-50 text-blue-950'
              }`}
            >
              {isKid ? (
                <Gamepad2 className="h-6 w-6 shrink-0 text-[#ea6a1b]" />
              ) : (
                <Brain className="h-6 w-6 shrink-0 text-[#2546b0]" />
              )}
              <div className="text-xs">
                <p className="font-extrabold">
                  {isKid
                    ? 'Kids Gamified Arena Unlocked! (Age under 13)'
                    : 'AECS Mastery Arena Unlocked! (Age 13+)'}
                </p>
                <p className="opacity-80 mt-0.5">
                  {isKid
                    ? 'Playful Duolingo-style word tiles, stars, story quests & friendly tips.'
                    : 'Full Reading, Writing, Speaking, Listening & Grammar practice built for global success.'}
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Starting English Level
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(['beginner', 'easy', 'intermediate', 'hard'] as const).map((tier) => (
                  <label
                    key={tier}
                    className="choice-card cursor-pointer rounded-xl p-2.5 text-center"
                  >
                    <input
                      type="radio"
                      name="level"
                      value={tier}
                      checked={level === tier}
                      onChange={() => setLevel(tier)}
                      className="sr-only"
                    />
                    <span className="block text-xs font-extrabold text-slate-900">
                      {DIFFICULTY_META[tier].label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Password (min 6 characters)
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full rounded-xl border-2 border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm font-medium text-slate-900 outline-none focus:border-[#2546b0] focus:bg-white transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border-b-4 border-[#c4520d] bg-[#ea6a1b] px-5 py-3 text-sm font-extrabold text-white hover:bg-[#d65c12] disabled:opacity-50 active:border-b-0 active:translate-y-1 transition"
            >
              {loading ? 'Creating Account...' : 'Create Student Account & Play'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already registered?{' '}
            <Link href="/login" className="font-extrabold text-[#2546b0] hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
