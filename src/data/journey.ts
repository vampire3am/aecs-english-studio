import { dayInTimeZone, shiftDay } from '@/lib/time';

export const exams = [
  'General English',
  'Duolingo English Test',
  'PTE Academic',
  'IELTS Academic',
  'IELTS General Training',
  'TOEFL iBT',
  'CEFR',
] as const;
export type ExamPath = (typeof exams)[number];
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
  level?: string;
  path?: string;
  days?: number;
  count: number;
  rubric: number | null;
  graded: number;
  change: number | null;
  trend: number | null;
  points: number;
  total: number;
};
export const today = (timeZone?: string | null) => dayInTimeZone(timeZone);
export const shift = (day: string, n: number) => shiftDay(day, n);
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
  source?: string;
  pictureAsset?: {
    id: string;
    src: string;
    alt: string;
    keyPoints: string[];
    exam: 'PTE' | 'DET';
    kind: 'diagram' | 'photo';
    level: 'A2' | 'B1' | 'B2' | 'C1';
    licence: string;
  };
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
    beta?: boolean;
    estimateLabel?: string;
    scoreRange?: string;
    strengths?: [string, string];
    priorityFixes?: Array<{ quote: string; issue: string; fix: string }>;
    improvedVersion?: string;
    exercise?: string;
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
  timeZone?: string;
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
