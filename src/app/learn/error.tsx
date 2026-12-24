'use client';
export default function ErrorView() {
  return (
    <main className="wrap band">
      <h2>We couldn’t load your progress.</h2>
      <p className="my-4">Check your connection and try again.</p>
      <button className="primary" onClick={() => location.reload()}>
        Retry
      </button>
    </main>
  );
}
