export const sections = ['Listening', 'Reading', 'Writing', 'Speaking'] as const;
export const durations = [30, 60, 60, 14];
export const counts = [10, 10, 10, 10, 13, 13, 14, 2, 3];
export const boundaries = [0, 4, 7, 8, 9];
export type Item = { prompt: string; options: string[]; correct: number; reason: string };
export type Block = { title: string; source: string; items: Item[] };
export type Review = {
  band: number;
  bandRange?: string;
  feedback: string;
  points?: number;
  answers: string[];
};
export type Paper = {
  retryAudio?: string;
  blocks: Block[];
  reviews: Review[];
  start: number;
  draft: string[];
  revision: number;
  played: number[];
};
export type View = {
  key: string;
  section: number;
  remaining: number;
  blocks: Block[];
  ready: number;
  draft: string[];
  reviews: Review[];
  played: number[];
  revision: number;
};
export function rawBand(n: number, reading: boolean) {
  const marks = reading
    ? [1, 2, 3, 4, 6, 8, 10, 13, 15, 19, 23, 27, 30, 33, 35, 37, 39]
    : [1, 2, 3, 4, 6, 8, 10, 13, 16, 18, 23, 26, 30, 32, 35, 37, 39];
  return n ? (marks.filter((x) => n >= x).length + 1) / 2 : 0;
}
export function overall(scores: Review[]) {
  return Math.round(scores.reduce((n, r) => n + r.band, 0) / 2) / 2;
}
export function left(p: Paper, now: number) {
  return p.start
    ? Math.max(0, durations[p.reviews.length] * 60 - Math.floor((now - p.start) / 1000))
    : 0;
}
export function visible(key: string, p: Paper, now: number): View {
  const i = p.reviews.length;
  return {
    key,
    section: i,
    revision: p.revision,
    ready: p.blocks.length,
    remaining: left(p, now),
    played: p.played,
    draft: p.draft,
    reviews: i === 4 ? p.reviews : [],
    blocks:
      i === 4
        ? p.blocks
        : !p.start
          ? []
          : p.blocks.slice(boundaries[i], boundaries[i + 1]).map((b) => ({
              ...b,
              source: i === 0 ? '' : b.source,
              items: b.items.map((t) => ({ ...t, correct: -1, reason: '' })),
            })),
  };
}
