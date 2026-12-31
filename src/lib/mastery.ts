export const MASTERY_MIN_ANSWERS = 10;
export const MASTERY_MIN_DAYS = 2;
export const MASTERY_MIN_ACCURACY_PCT = 80;

export interface SkillProgressInput {
  attempts: number;
  points: number;
  total: number;
  distinctDays: number;
  rubric?: number | null;
}

export interface SkillProgressStatus {
  enoughPractice: boolean;
  mastered: boolean;
  accuracyPct: number | null;
  statusLabel: string;
}

export function evaluateSkillMastery(input: SkillProgressInput): SkillProgressStatus {
  const enoughPractice = input.attempts >= MASTERY_MIN_ANSWERS;
  const accuracyPct =
    input.total > 0
      ? Math.round((100 * input.points) / input.total)
      : input.rubric != null
        ? Math.round((100 * input.rubric) / 4)
        : null;
  const mastered =
    enoughPractice &&
    input.distinctDays >= MASTERY_MIN_DAYS &&
    accuracyPct != null &&
    accuracyPct >= MASTERY_MIN_ACCURACY_PCT;

  const statusLabel = !enoughPractice
    ? `Not enough practice yet (${input.attempts} of ${MASTERY_MIN_ANSWERS})`
    : mastered
      ? 'Mastered'
      : accuracyPct != null
        ? `${accuracyPct}%`
        : 'In progress';

  return { enoughPractice, mastered, accuracyPct, statusLabel };
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  if (s === 0) return '0 min';
  if (s < 60) return 'under 1 min';
  return `${Math.round(s / 60)} min`;
}
