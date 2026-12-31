export interface PriorityFix {
  quote: string;
  issue: string;
  fix: string;
}

export interface TrustworthyFeedback {
  beta: true;
  calibratedByTeachers: boolean;
  estimateLabel: string;
  scoreRange: string;
  strengths: [string, string];
  priorityFixes: [PriorityFix, PriorityFix, PriorityFix];
  improvedVersion: string;
  exercise: string;
}

function extractSentences(response: string): string[] {
  const parts = response
    .trim()
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 4);
  if (parts.length) return parts;
  const words = response.trim().split(/\s+/).filter(Boolean);
  return words.length ? [words.slice(0, 12).join(' ')] : ['(No words supplied)'];
}

function pickQuote(response: string, index: number, explicitQuote?: string): string {
  const trimmedExplicit = explicitQuote?.trim();
  if (trimmedExplicit && response.toLowerCase().includes(trimmedExplicit.toLowerCase())) {
    return trimmedExplicit.slice(0, 140);
  }
  const sentences = extractSentences(response);
  const seg = sentences[index % sentences.length] || response.slice(0, 100);
  return seg.slice(0, 140) || '(No quote available)';
}

export function buildTrustworthyReview(input: {
  response: string;
  scores: { grammar: number; task: number; vocabulary: number; organisation: number };
  strength?: string;
  strengths?: string[];
  weakness?: string;
  weaknesses?: string[];
  priorityFixes?: Array<{ quote?: string; issue?: string; fix?: string }>;
  improvedVersion?: string;
  correction?: string;
  exercise?: string;
  practice?: string;
  example?: string;
  calibrated?: boolean;
}): TrustworthyFeedback {
  const mean =
    (input.scores.grammar +
      input.scores.task +
      input.scores.vocabulary +
      input.scores.organisation) /
    4;
  const low = Math.max(0, Math.round((mean - 0.5) * 2) / 2);
  const high = Math.min(4, Math.round((mean + 0.5) * 2) / 2);
  const pctLow = Math.round((low / 4) * 100);
  const pctHigh = Math.round((high / 4) * 100);

  const sList = [
    ...(input.strengths ?? []),
    ...(input.strength ? [input.strength] : []),
  ]
    .map((s) => s.trim())
    .filter(Boolean);

  const strength1 = sList[0] || 'Addressed the core prompt directly with understandable meaning.';
  const strength2 =
    sList[1] ||
    (input.scores.task >= 3
      ? 'Relevant supporting ideas stay connected to the topic.'
      : 'Attempted structured sentences that preserve clear learner intent.');

  const fixSeeds: Array<{ quote?: string; issue?: string; fix?: string }> = [
    ...(input.priorityFixes ?? []),
    ...(input.weaknesses ?? []).map((w) => ({ issue: w })),
    ...(input.weakness ? [{ issue: input.weakness }] : []),
  ];

  const defaultFixes: [string, string, string] = [
    'Tighten verb tense consistency and subject-verb agreement.',
    'Expand key supporting ideas with concrete evidence and varied transitions.',
    'Refine punctuation, article choice (a/an/the), and precise word collocations.',
  ];

  const p0: PriorityFix = {
    quote: pickQuote(input.response, 0, fixSeeds[0]?.quote),
    issue: (fixSeeds[0]?.issue || defaultFixes[0]).trim(),
    fix: (fixSeeds[0]?.fix || input.example || 'Revise this clause for accurate tense and agreement.').trim(),
  };
  const p1: PriorityFix = {
    quote: pickQuote(input.response, 1, fixSeeds[1]?.quote),
    issue: (fixSeeds[1]?.issue || defaultFixes[1]).trim(),
    fix: (fixSeeds[1]?.fix || 'Add one linking phrase and a concrete supporting detail here.').trim(),
  };
  const p2: PriorityFix = {
    quote: pickQuote(input.response, 2, fixSeeds[2]?.quote),
    issue: (fixSeeds[2]?.issue || defaultFixes[2]).trim(),
    fix: (fixSeeds[2]?.fix || 'Check articles, plural endings, and natural British-English word choice.').trim(),
  };

  const calibrated = !!input.calibrated;
  return {
    beta: true,
    calibratedByTeachers: calibrated,
    estimateLabel: calibrated
      ? 'Unofficial practice estimate'
      : 'Unofficial practice estimate (beta — awaiting AECS teacher calibration)',
    scoreRange: `${low.toFixed(1)}–${high.toFixed(1)} / 4.0 (${pctLow}–${pctHigh}%)`,
    strengths: [strength1, strength2],
    priorityFixes: [p0, p1, p2],
    improvedVersion: (
      input.improvedVersion ||
      input.correction ||
      input.response
    ).trim(),
    exercise: (
      input.exercise ||
      input.practice ||
      'Rewrite the three quoted sections above cleanly in your notebook and read them aloud.'
    ).trim(),
  };
}
