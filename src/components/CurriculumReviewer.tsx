'use client';

import { useState } from 'react';
import Link from 'next/link';

interface UnitRow {
  id: number;
  slug: string;
  level: string;
  track: string;
  title: string;
  description: string;
  nepaliNotes: string;
  status: string;
  version: number;
}

interface LessonRow {
  id: number;
  unitId: number;
  slug: string;
  sortOrder: number;
  title: string;
  goal: string;
  explanation: string;
  explanationNepali: string;
  workedExample: string;
  speakingWritingPrompt: string;
  status: string;
  version: number;
}

export default function CurriculumReviewer({
  initialUnits,
  initialLessons,
}: {
  initialUnits: UnitRow[];
  initialLessons: LessonRow[];
}) {
  const [units, setUnits] = useState(initialUnits);
  const [lessons, setLessons] = useState(initialLessons);
  const [editing, setEditing] = useState<LessonRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  async function refresh() {
    const res = await fetch('/api/curriculum?scope=review');
    if (res.ok) {
      const json = await res.json();
      setUnits(json.units);
      setLessons(json.lessons);
    }
  }

  async function mutate(payload: object, msg: string) {
    setBusy(true);
    setNotice('');
    try {
      const res = await fetch('/api/curriculum', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw Error(json.error || 'Action failed.');
      setNotice(msg);
      await refresh();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Unable to update.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="bar">
        <Link href="/classes">← Back to classes</Link>
        {notice && <small role="status">{notice}</small>}
      </div>

      {editing && (
        <section className="box space-y-3">
          <h3>Edit draft lesson · {editing.slug} (v{editing.version})</h3>
          <label className="block">
            Title
            <input
              value={editing.title}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
            />
          </label>
          <label className="block">
            Goal
            <textarea
              rows={2}
              value={editing.goal}
              onChange={(e) => setEditing({ ...editing, goal: e.target.value })}
            />
          </label>
          <label className="block">
            Explanation (British English)
            <textarea
              rows={4}
              value={editing.explanation}
              onChange={(e) => setEditing({ ...editing, explanation: e.target.value })}
            />
          </label>
          <label className="block">
            Nepali notes / translation (published only after teacher approval)
            <textarea
              rows={3}
              lang="ne"
              value={editing.explanationNepali}
              onChange={(e) => setEditing({ ...editing, explanationNepali: e.target.value })}
            />
          </label>
          <label className="block">
            Worked example
            <textarea
              rows={2}
              value={editing.workedExample}
              onChange={(e) => setEditing({ ...editing, workedExample: e.target.value })}
            />
          </label>
          <label className="block">
            Speaking / writing prompt
            <textarea
              rows={2}
              value={editing.speakingWritingPrompt}
              onChange={(e) => setEditing({ ...editing, speakingWritingPrompt: e.target.value })}
            />
          </label>
          <div className="en-row" style={{ gap: 10 }}>
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={async () => {
                await mutate(
                  {
                    action: 'editLesson',
                    lessonId: editing.id,
                    title: editing.title,
                    goal: editing.goal,
                    explanation: editing.explanation,
                    explanationNepali: editing.explanationNepali,
                    workedExample: editing.workedExample,
                    speakingWritingPrompt: editing.speakingWritingPrompt,
                  },
                  'Saved lesson edits.',
                );
                setEditing(null);
              }}
            >
              Save changes
            </button>
            <button type="button" className="quiet" onClick={() => setEditing(null)}>
              Cancel
            </button>
          </div>
        </section>
      )}

      {units.map((unit) => (
        <section key={unit.id} className="sheet space-y-4">
          <div className="bar">
            <div>
              <span className="levelTag">
                {unit.track} · {unit.level} · Status: {unit.status.toUpperCase()} (v{unit.version})
              </span>
              <h2>{unit.title}</h2>
              <p>{unit.description}</p>
              {unit.nepaliNotes && (
                <p lang="ne">
                  <small>Nepali unit note: {unit.nepaliNotes}</small>
                </p>
              )}
            </div>
            <div className="en-row" style={{ gap: 8 }}>
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() =>
                  void mutate(
                    { action: 'approveUnit', unitId: unit.id },
                    `Published unit "${unit.title}".`,
                  )
                }
              >
                Approve unit
              </button>
              <button
                type="button"
                className="quiet"
                disabled={busy}
                onClick={() =>
                  void mutate(
                    { action: 'rejectUnit', unitId: unit.id },
                    `Rejected unit "${unit.title}".`,
                  )
                }
              >
                Reject unit
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {lessons
              .filter((l) => l.unitId === unit.id)
              .map((lesson) => (
                <article key={lesson.id} className="box space-y-2">
                  <div className="bar">
                    <strong>
                      {lesson.sortOrder}. {lesson.title}
                    </strong>
                    <span className="levelTag">
                      {lesson.status.toUpperCase()} · v{lesson.version}
                    </span>
                  </div>
                  <p>{lesson.goal}</p>
                  {lesson.explanationNepali && (
                    <p lang="ne">
                      <small>Nepali draft: {lesson.explanationNepali}</small>
                    </p>
                  )}
                  <div className="en-row" style={{ gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="quiet" onClick={() => setEditing(lesson)}>
                      Preview / Edit
                    </button>
                    <Link
                      className="quiet"
                      href={'/learn/course?lesson=' + encodeURIComponent(lesson.slug) + '&preview=draft'}
                    >
                      Open player preview →
                    </Link>
                    <button
                      type="button"
                      className="btn"
                      disabled={busy}
                      onClick={() =>
                        void mutate(
                          { action: 'approveLesson', lessonId: lesson.id },
                          `Published "${lesson.title}".`,
                        )
                      }
                    >
                      Approve &amp; publish
                    </button>
                    <button
                      type="button"
                      className="quiet"
                      disabled={busy}
                      onClick={() =>
                        void mutate(
                          { action: 'rejectLesson', lessonId: lesson.id },
                          `Rejected "${lesson.title}".`,
                        )
                      }
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      className="quiet"
                      disabled={busy}
                      onClick={() =>
                        void mutate(
                          { action: 'resetDraftLesson', lessonId: lesson.id },
                          `Returned "${lesson.title}" to draft.`,
                        )
                      }
                    >
                      Revert to draft
                    </button>
                  </div>
                </article>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}
