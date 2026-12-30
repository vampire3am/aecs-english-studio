export const exams = [
  'General English',
  'Duolingo English Test',
  'PTE Academic',
  'IELTS Academic',
  'IELTS General Training',
  'TOEFL iBT',
  'CEFR',
] as const;
export const skills = ['Reading', 'Writing', 'Listening', 'Speaking'] as const;
export const bands = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export type Goal = {
  path: string;
  level: string;
  target: string;
  date: string;
  minutes: number;
  days: number;
  strong: string;
  weak: string;
  words: number;
};
export type DayTask = {
  uid: string;
  day: string;
  name: string;
  skill: string;
  ref: string;
  state: string;
  minutes: number;
};
export type Summary = {
  skill: string;
  count: number;
  rubric: number | null;
  graded: number;
  change: number | null;
  trend: number | null;
  points: number;
  total: number;
};
export const today = () => new Date().toISOString().slice(0, 10);
export const shift = (day: string, n: number) =>
  new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
export type Listing = {
  id: string;
  path: string;
  level: string;
  skill: string;
  name: string;
  type: string;
  minutes: number;
  tip: string;
};
export type Question = Listing & {
  prompt: string;
  options?: string[];
  audio?: string;
  table?: string[][];
  seconds?: number;
};
export type Mark = {
  acoustic?: {
    provider: string;
    missing?: string[];
    extras?: number;
    pauseSeconds?: number;
    details?: { word: string; status: 'clear' | 'review' | 'missing'; heard?: string }[];
    focused?: boolean;
    accuracy: number;
    fluency: number;
    completeness: number;
    review: string[];
  };
  id: string;
  skill: string;
  name: string;
  prompt: string;
  response: string;
  solution: string;
  reason: string;
  correct: number;
  total: number;
  review?: {
    grammar: number;
    vocabulary: number;
    organisation: number;
    task: number;
    strength: string;
    weakness: string;
    example: string;
    practice: string;
  };
  model?: string;
  version?: string;
};
export type Word = {
  word: string;
  meaning: string;
  pos: string;
  level: string;
  synonyms: string;
  opposites: string;
  phrase: string;
  example: string;
  notes: string;
  collection: string;
};
export type Panel = {
  weeks: { start: string; attempts: number; accuracy: number | null }[];
  xp: number;
  activeDays: string[];
  audio?: { ref: string; report: NonNullable<Mark['acoustic']>; due: boolean; day: string };
  completed: string[];
  passed: string[];
  goal: Goal;
  configured: boolean;
  plan: DayTask[];
  name: string;
  band: string;
  streak: number;
  due: number;
  learned: number;
  studied: number;
  tutorReplies: number;
  todaySeconds: number;
  seconds: number;
  stats: Summary[];
  recent: { title: string; day: string; score: string }[];
  weak: string;
  errors: number;
  email?: string;
  verified?: boolean;
  mistakesPreview?: { id: number; topic: string; skill: string; prompt: string; day: string }[];
  vocabPreview?: { word: string; meaning: string; level: string }[];
};
