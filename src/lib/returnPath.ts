export function returnPath(value: string | null) {
  if (
    !value ||
    value.length > 1024 ||
    !/^\/(?:account|lab|placement|study|history|classes(?:\/curriculum)?|library|admin|learn(?:\/(?:practice|plan|course|exams|tutor|progress|notebook|words|resources|rehearsal|centre|help|updates))?)(?:\?|$)/.test(
      value,
    )
  )
    return '';
  const url = new URL(value, 'https://studio.invalid');
  const params = new URLSearchParams();
  for (const key of ['tab', 'item', 'skill', 'path', 'preset', 'level', 'key', 'page', 'next', 'book', 'task', 'lesson']) {
    const v = url.searchParams.get(key);
    if (v && v.length <= 100) params.set(key, v);
  }
  return url.pathname + (params.size ? '?' + params : '');
}
