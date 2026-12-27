import { exams, bands } from '@/data/journey';
import { listings } from './catalog';
export function blueprint(path: string, level: string) {
  const n = exams.findIndex((e) => e === path);
  const ids =
    [
      [],
      [
        'det0',
        'det1',
        'det2',
        'det3',
        'dictation1-0',
        'dictation1-1',
        'photo-write',
        'photo-speak',
      ],
      ['pte-talk', 'pte-summary', 'pte0', 'pte1', 'dictation2-0', 'dictation2-1', 'dictation2-2'],
      ['listen3', 'multi1', 'ielts3a', 'ielts3b', 'interview3', 'talk3', 'discuss3'],
      ['listen4', 'read4', 'ielts4a', 'ielts4b', 'interview4', 'talk4', 'discuss4'],
      ['campus', 'response', 'toefl1', 'toefl2', 'dictation5-0', 'dictation5-1', 'dictation5-2'],
      ['r', 'l', 'w', 's'].map((k) => 'cefrunit' + bands.findIndex((v) => v === level) + k),
    ][n] || [];
  return ids.map((id) => {
    const q = listings.find((t) => t.id === id && t.path === path);
    if (!q) throw Error('Invalid rehearsal');
    return q;
  });
}
