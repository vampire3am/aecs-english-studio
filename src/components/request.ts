export async function post<T>(body: unknown, path = 'journey'): Promise<T> {
  const r = await fetch('/api/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const v = await r.json();
  if (!r.ok) throw Error(v.error || 'Please retry.');
  return v;
}
