export async function post<T>(body: unknown, path = 'journey', signal?: AbortSignal): Promise<T> {
  const r = await fetch('/api/' + path, {
    signal,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const v = await r.json();
  if (!r.ok) throw Object.assign(Error(v.error || 'Please retry.'), { status: r.status });
  return v;
}
