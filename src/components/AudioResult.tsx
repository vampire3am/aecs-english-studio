import type { Mark } from '@/data/journey';
export function AudioResult({ report: r }: { report: NonNullable<Mark['acoustic']> }) {
  return (
    <div>
      <h3>{r.provider} pronunciation practice · audio estimate</h3>
      <p>
        Accuracy {r.accuracy}/100 · Fluency {r.fluency}/100 · Completeness {r.completeness}/100
      </p>
      {!!r.review.length && <p>Check these words · {r.review.join(', ')}</p>}
      {!!r.missing?.length && <p>Skipped words · {r.missing.join(', ')}</p>}
      {!!r.extras && <p>Extra sounds or words detected · {r.extras}</p>}
      {!!r.pauseSeconds && (
        <p>Longest pause · {r.pauseSeconds}s. Try reading in shorter phrases.</p>
      )}
    </div>
  );
}
