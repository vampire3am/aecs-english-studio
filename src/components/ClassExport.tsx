'use client';
export default function ClassExport({ rows }: { rows: string[][] }) {
  return (
    <button
      className="underline"
      onClick={() => {
        const csv = [['Learner', 'Activity', 'Assignment number', 'Review status'], ...rows]
          .map((row) =>
            row
              .map(
                (value) =>
                  '"' + (/^[\s=+@\-]/.test(value) ? "'" : '') + value.replaceAll('"', '""') + '"',
              )
              .join(','),
          )
          .join('\r\n');
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
        a.download = 'class-submissions.csv';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      }}
    >
      Export submission status
    </button>
  );
}
