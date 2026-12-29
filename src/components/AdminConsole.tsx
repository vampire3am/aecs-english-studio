'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  BookOpen,
  CheckCircle2,
  Cpu,
  GraduationCap,
  Search,
  ShieldAlert,
  Users,
} from 'lucide-react';

export interface AdminStudentRow {
  id: number;
  fullName: string;
  email: string;
  level: string;
  xp: number;
  streak: number;
  verified: boolean;
  blocked: boolean;
  lastActiveDate: string | null;
  sessions: number;
  attempts: number;
  average: number | null;
  requests: number;
}

export interface AdminUsageRow {
  feature: string;
  model: string;
  state: string;
  calls: number;
  tokens: number;
  cost: number | null;
}

export interface AdminSecurityRow {
  id: number;
  at: string;
  action: string;
  status: number;
}

export interface AdminBookItem {
  slug: string;
  title: string;
  chapters: number;
  minAge: number;
  difficulty: string;
}

export interface AdminTopicItem {
  slug: string;
  title: string;
  difficulty: string;
  category: string;
}

export function AdminConsole({
  students,
  usage,
  security,
  books,
  topics,
}: {
  students: AdminStudentRow[];
  usage: AdminUsageRow[];
  security: AdminSecurityRow[];
  books: AdminBookItem[];
  topics: AdminTopicItem[];
}) {
  const [tab, setTab] = useState<'students' | 'ai' | 'security' | 'inventory'>('students');
  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState('all');

  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      if (levelFilter !== 'all' && s.level !== levelFilter) return false;
      if (!q) return true;
      return s.fullName.toLowerCase().includes(q) || s.email.toLowerCase().includes(q);
    });
  }, [students, query, levelFilter]);

  const totalCalls = usage.reduce((sum, u) => sum + u.calls, 0);
  const successfulCalls = usage
    .filter((u) => u.state === 'received')
    .reduce((sum, u) => sum + u.calls, 0);
  const totalTokens = usage.reduce((sum, u) => sum + u.tokens, 0);
  const totalCost = usage.reduce((sum, u) => sum + (u.cost ?? 0), 0);
  const verifiedCount = students.filter((s) => s.verified).length;
  const requests24h = students.reduce((sum, s) => sum + s.requests, 0);

  return (
    <div className="adminConsole space-y-6">
      {/* Staff Console Header */}
      <header className="helloRow">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#225be7]">
            Staff Operations Console
          </p>
          <h1>Learning activity</h1>
          <p>
            Read-only telemetry across up to 200 recently active learners, AI usage, security audit
            and curriculum inventory.
          </p>
        </div>
        <div className="en-row">
          <Link className="btn" href="/classes">
            <GraduationCap className="h-4 w-4" />
            Manage schools &amp; classes
          </Link>
          <Link className="quiet" href="/learn">
            Student studio
          </Link>
        </div>
      </header>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 tabular-nums">
        <article className="box p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
            <span>Learners</span>
            <Users className="h-4 w-4 text-[#225be7]" />
          </div>
          <strong className="mt-2 block text-3xl font-extrabold">{students.length}</strong>
          <small>{verifiedCount} email-verified accounts</small>
        </article>

        <article className="box p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
            <span>Practice requests · 24h</span>
            <Activity className="h-4 w-4 text-[#225be7]" />
          </div>
          <strong className="mt-2 block text-3xl font-extrabold">{requests24h}</strong>
          <small>Includes AI &amp; offline drills</small>
        </article>

        <article className="box p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
            <span>AI calls · 7 days</span>
            <Cpu className="h-4 w-4 text-[#225be7]" />
          </div>
          <strong className="mt-2 block text-3xl font-extrabold">{totalCalls}</strong>
          <small>
            {totalCalls ? Math.round((successfulCalls * 100) / totalCalls) : 100}% success ·{' '}
            {totalTokens.toLocaleString()} tokens
            {totalCost > 0 ? ` · $${totalCost.toFixed(4)}` : ''}
          </small>
        </article>

        <article className="box p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
            <span>Curriculum</span>
            <BookOpen className="h-4 w-4 text-[#225be7]" />
          </div>
          <strong className="mt-2 block text-3xl font-extrabold">
            {books.length + topics.length}
          </strong>
          <small>
            {books.length} books · {topics.length} grammar modules
          </small>
        </article>
      </div>

      {/* Console Tab Bar */}
      <div className="studioTabBar" role="tablist" aria-label="Admin sections">
        {(
          [
            ['students', `Learners (${students.length})`, Users],
            ['ai', `AI Telemetry (${usage.length})`, Cpu],
            ['security', `Security Events (${security.length})`, ShieldAlert],
            ['inventory', 'Course Inventory', BookOpen],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            data-active={tab === id}
            className="studioTabPill"
            onClick={() => setTab(id)}
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Learners Tab */}
      {tab === 'students' && (
        <section className="box space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search student name or email…"
                aria-label="Search students"
                className="w-full !pl-9"
              />
            </label>
            <div className="flex flex-wrap gap-1.5">
              {['all', 'beginner', 'easy', 'intermediate', 'hard'].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  data-active={levelFilter === lvl}
                  className="studioFilterPill capitalize"
                  onClick={() => setLevelFilter(lvl)}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Student</th>
                  <th className="py-3 px-2">Level</th>
                  <th className="py-3 px-2">Status</th>
                  <th className="py-3 px-2">XP</th>
                  <th className="py-3 px-2">Streak</th>
                  <th className="py-3 px-2">Items</th>
                  <th className="py-3 px-2">Sessions</th>
                  <th className="py-3 px-2">Avg (/20)</th>
                  <th className="py-3 px-2">Req 24h</th>
                  <th className="py-3 pl-2">Active</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-8 text-center text-slate-500">
                      No matching students found.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s) => (
                    <tr key={s.id} className="border-b border-slate-100 last:border-0">
                      <td className="py-3 pr-4">
                        <div className="font-bold">{s.fullName}</div>
                        <div className="text-xs text-slate-500">{s.email}</div>
                      </td>
                      <td className="py-3 px-3 capitalize">{s.level}</td>
                      <td className="py-3 px-3">
                        {s.blocked ? (
                          <span className="inline-flex items-center rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                            Blocked
                          </span>
                        ) : s.verified ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" /> Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
                            Unverified
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-bold tabular-nums">{s.xp}</td>
                      <td className="py-3 px-3 tabular-nums">{s.streak}d</td>
                      <td className="py-3 px-3 tabular-nums">{s.attempts}</td>
                      <td className="py-3 px-3 tabular-nums">{s.sessions}</td>
                      <td className="py-3 px-3 tabular-nums">
                        {s.average == null ? '—' : s.average}
                      </td>
                      <td className="py-3 px-3 tabular-nums">{s.requests}</td>
                      <td className="py-3 pl-3 text-xs text-slate-500">
                        {s.lastActiveDate ?? '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* AI Telemetry Tab */}
      {tab === 'ai' && (
        <section className="box space-y-4 p-5">
          <div className="flex items-center justify-between gap-2">
            <h2>Gemini &amp; Speech Usage · Last 7 Days</h2>
            <span className="text-xs font-bold text-slate-500">
              {totalCalls} total calls · {totalTokens.toLocaleString()} tokens
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Feature</th>
                  <th className="py-3 px-3">Model</th>
                  <th className="py-3 px-3">State</th>
                  <th className="py-3 px-3">Calls</th>
                  <th className="py-3 px-3">Tokens</th>
                  <th className="py-3 pl-3">Est. Cost</th>
                </tr>
              </thead>
              <tbody>
                {usage.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      No AI calls recorded in the last 7 days.
                    </td>
                  </tr>
                ) : (
                  usage.map((u, idx) => (
                    <tr key={idx} className="border-b border-slate-100 last:border-0">
                      <td className="py-3 pr-4 font-bold capitalize">{u.feature}</td>
                      <td className="py-3 px-3 font-mono text-xs">{u.model}</td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            u.state === 'received'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {u.state}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-bold tabular-nums">{u.calls}</td>
                      <td className="py-3 px-3 tabular-nums">{u.tokens.toLocaleString()}</td>
                      <td className="py-3 pl-3 tabular-nums">
                        {u.cost == null ? '—' : `$${u.cost.toFixed(4)}`}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Security Audit Tab */}
      {tab === 'security' && (
        <section className="box space-y-4 p-5">
          <h2>Recent Security &amp; Auth Audit Events</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Timestamp (UTC)</th>
                  <th className="py-3 px-3">Action</th>
                  <th className="py-3 pl-3">HTTP Status</th>
                </tr>
              </thead>
              <tbody>
                {security.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-slate-500">
                      No recent security events.
                    </td>
                  </tr>
                ) : (
                  security.map((ev) => (
                    <tr key={ev.id} className="border-b border-slate-100 last:border-0">
                      <td className="py-3 pr-4 font-mono text-xs text-slate-500">{ev.at}</td>
                      <td className="py-3 px-3 font-semibold">{ev.action}</td>
                      <td className="py-3 pl-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                            ev.status < 300
                              ? 'bg-emerald-100 text-emerald-700'
                              : ev.status < 500
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {ev.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Course Inventory Tab */}
      {tab === 'inventory' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="box space-y-3 p-5">
            <h2>Reading Library ({books.length} books)</h2>
            <div className="divide-y divide-slate-100">
              {books.map((b) => (
                <div key={b.slug} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div>
                    <div className="font-bold">{b.title}</div>
                    <div className="text-xs text-slate-500">
                      {b.chapters} chapters · Min age {b.minAge}+
                    </div>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold capitalize text-slate-700">
                    {b.difficulty}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="box space-y-3 p-5">
            <h2>Grammar Curriculum ({topics.length} modules)</h2>
            <div className="divide-y divide-slate-100">
              {topics.map((t) => (
                <div key={t.slug} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div>
                    <div className="font-bold">{t.title}</div>
                    <div className="text-xs text-slate-500 capitalize">{t.category}</div>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold capitalize text-slate-700">
                    {t.difficulty}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
