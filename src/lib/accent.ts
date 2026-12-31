export const ACCENT_OPTIONS = [
  { code: 'en-GB', label: 'UK English' },
  { code: 'en-US', label: 'US English' },
  { code: 'en-AU', label: 'Australian English' },
  { code: 'en-IN', label: 'Indian English' },
] as const;

export type AccentCode = (typeof ACCENT_OPTIONS)[number]['code'];

const ACCENT_STORAGE_KEY = 'aecs:accent';

export function readAccent(): AccentCode {
  try {
    const v = localStorage.getItem(ACCENT_STORAGE_KEY);
    if (v && ACCENT_OPTIONS.some((o) => o.code === v)) return v as AccentCode;
  } catch {}
  return 'en-GB';
}

export function writeAccent(code: AccentCode) {
  try {
    localStorage.setItem(ACCENT_STORAGE_KEY, code);
  } catch {}
}
