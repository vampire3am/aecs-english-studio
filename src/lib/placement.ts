export type PlacementBand = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type PlacementArea = 'Grammar' | 'Vocabulary' | 'Usage' | 'Reading';

export interface PlacementItem {
  id: string;
  band: PlacementBand;
  area: PlacementArea;
  prompt: string;
  options: [string, string, string, string];
  correct: string;
  tip: string;
}

export const BAND_ORDER: PlacementBand[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export const PLACEMENT_POOL: PlacementItem[] = [
  // A1
  {
    id: 'p-a1-1',
    band: 'A1',
    area: 'Grammar',
    prompt: 'My sister and I ___ students in Pokhara.',
    options: ['am', 'is', 'are', 'be'],
    correct: 'are',
    tip: 'Use "are" with plural subjects like "my sister and I".',
  },
  {
    id: 'p-a1-2',
    band: 'A1',
    area: 'Grammar',
    prompt: 'Where ___ Ramesh work on Saturdays?',
    options: ['do', 'does', 'is', 'has'],
    correct: 'does',
    tip: 'Third-person singular questions in present simple take "does".',
  },
  {
    id: 'p-a1-3',
    band: 'A1',
    area: 'Vocabulary',
    prompt: 'I usually buy fresh vegetables at the local ___.',
    options: ['library', 'market', 'airport', 'museum'],
    correct: 'market',
    tip: 'Choose the noun matching everyday food shopping.',
  },
  {
    id: 'p-a1-4',
    band: 'A1',
    area: 'Usage',
    prompt: 'Please put your books ___ the table before dinner.',
    options: ['on', 'between', 'since', 'through'],
    correct: 'on',
    tip: 'Use "on" for surfaces.',
  },
  {
    id: 'p-a1-5',
    band: 'A1',
    area: 'Reading',
    prompt:
      'Notice: "The community clinic opens at 8:00 a.m. on weekdays and closes at 4:00 p.m. On Saturdays it opens only until noon." When can a patient visit on Saturday?',
    options: ['At 10:30 a.m.', 'At 1:30 p.m.', 'At 3:00 p.m.', 'At 5:00 p.m.'],
    correct: 'At 10:30 a.m.',
    tip: 'Saturday morning before noon is the only open window.',
  },

  // A2
  {
    id: 'p-a2-1',
    band: 'A2',
    area: 'Grammar',
    prompt: 'Last winter our class ___ the science exhibition in Lalitpur.',
    options: ['visit', 'visited', 'visiting', 'has visiting'],
    correct: 'visited',
    tip: 'Finished past times like "last winter" take the past simple.',
  },
  {
    id: 'p-a2-2',
    band: 'A2',
    area: 'Grammar',
    prompt: 'There isn’t ___ sugar left for the second pot of tea.',
    options: ['many', 'few', 'much', 'several'],
    correct: 'much',
    tip: '"Sugar" is uncountable, so negatives use "much".',
  },
  {
    id: 'p-a2-3',
    band: 'A2',
    area: 'Vocabulary',
    prompt: 'Because the bus arrived twenty minutes late, we ___ our connecting train.',
    options: ['spent', 'missed', 'lost', 'left'],
    correct: 'missed',
    tip: 'Use "miss" for transport you fail to catch on time.',
  },
  {
    id: 'p-a2-4',
    band: 'A2',
    area: 'Usage',
    prompt: 'Would you mind ___ the window? It is quite warm in here.',
    options: ['open', 'to open', 'opening', 'opened'],
    correct: 'opening',
    tip: '"Would you mind" is followed by an -ing form.',
  },
  {
    id: 'p-a2-5',
    band: 'A2',
    area: 'Reading',
    prompt:
      'Message: "Hi Bina, I am still at the bookshop. The dictionary you wanted is out of stock, but they can order it by Thursday." Why did the writer send this message?',
    options: [
      'To explain a short delay in getting the dictionary',
      'To invite Bina to open a bookshop on Thursday',
      'To return a borrowed notebook before class',
      'To cancel the study group permanently',
    ],
    correct: 'To explain a short delay in getting the dictionary',
    tip: 'Focus on the main communicative purpose of the note.',
  },

  // B1
  {
    id: 'p-b1-1',
    band: 'B1',
    area: 'Grammar',
    prompt: 'I have lived in this neighbourhood ___ 2019.',
    options: ['for', 'since', 'during', 'from'],
    correct: 'since',
    tip: 'Present perfect states starting at a specific point take "since".',
  },
  {
    id: 'p-b1-2',
    band: 'B1',
    area: 'Grammar',
    prompt: 'If I had enough savings, I ___ enrol in the autumn research course.',
    options: ['will', 'would', 'did', 'shall'],
    correct: 'would',
    tip: 'Second conditional hypotheses take "would + base verb".',
  },
  {
    id: 'p-b1-3',
    band: 'B1',
    area: 'Vocabulary',
    prompt: 'The outdoor workshop was called ___ because heavy hail damaged the tents.',
    options: ['out', 'off', 'into', 'around'],
    correct: 'off',
    tip: '"Call off" means cancel.',
  },
  {
    id: 'p-b1-4',
    band: 'B1',
    area: 'Usage',
    prompt: 'Despite ___ early, the courier reached Patan Square after lunch.',
    options: ['he left', 'leaving', 'to leave', 'he was leaving'],
    correct: 'leaving',
    tip: '"Despite" takes a noun phrase or -ing clause, not a finite subject + verb clause.',
  },
  {
    id: 'p-b1-5',
    band: 'B1',
    area: 'Reading',
    prompt:
      'Extract: "While solar lanterns reduced evening kerosene expenses by half across thirty households, maintenance depended heavily on keeping spare batteries locally stocked." What condition made the project reliable?',
    options: [
      'A local supply of replacement batteries',
      'Complete elimination of daytime electricity use',
      'Monthly technician visits from abroad',
      'Subsidies on kerosene fuel stoves',
    ],
    correct: 'A local supply of replacement batteries',
    tip: 'Look for qualifying clauses introduced by "depended heavily on".',
  },

  // B2
  {
    id: 'p-b2-1',
    band: 'B2',
    area: 'Grammar',
    prompt: 'By the end of next semester, the engineers ___ the drainage study.',
    options: ['will complete', 'will have completed', 'have completing', 'would completed'],
    correct: 'will have completed',
    tip: 'Actions finished before a future reference time use the future perfect.',
  },
  {
    id: 'p-b2-2',
    band: 'B2',
    area: 'Grammar',
    prompt: 'Not only ___ the essay clearly, but she also cited primary survey records.',
    options: [
      'she structured',
      'did she structure',
      'she did structure',
      'was she structure',
    ],
    correct: 'did she structure',
    tip: 'Negative or restrictive adverbials at the start of a clause trigger inversion.',
  },
  {
    id: 'p-b2-3',
    band: 'B2',
    area: 'Vocabulary',
    prompt: 'The revised timetable is only ___ ; dates may change once hall bookings are confirmed.',
    options: ['tentative', 'exhaustive', 'irrelevant', 'compulsory'],
    correct: 'tentative',
    tip: '"Tentative" describes a provisional plan subject to confirmation.',
  },
  {
    id: 'p-b2-4',
    band: 'B2',
    area: 'Usage',
    prompt: 'I would rather you ___ the draft minutes until every committee member reads them.',
    options: ['don’t publish', 'didn’t publish', 'won’t publish', 'not to publish'],
    correct: 'didn’t publish',
    tip: '"Would rather + someone" about present/future wishes uses the past tense form.',
  },
  {
    id: 'p-b2-5',
    band: 'B2',
    area: 'Reading',
    prompt:
      'Paragraph: "Critics often treat bilingual education as a compromise between speed and depth. Yet longitudinal classroom studies consistently find that early literacy in a home language accelerates conceptual transfer into Academic English." What is the author doing here?',
    options: [
      'Countering a common assumption with long-term classroom evidence',
      'Recommending the immediate removal of home languages from schools',
      'Arguing that academic writing needs no conceptual preparation',
      'Questioning whether longitudinal studies can ever be compared',
    ],
    correct: 'Countering a common assumption with long-term classroom evidence',
    tip: 'Notice the contrast signalled by "Critics often treat... Yet...".',
  },

  // C1
  {
    id: 'p-c1-1',
    band: 'C1',
    area: 'Grammar',
    prompt: 'The accreditation panel insisted that the assessment rubric ___ independently audited.',
    options: ['is being', 'was being', 'be', 'to be'],
    correct: 'be',
    tip: 'Formal mandative subjunctive uses the bare infinitive after verbs such as "insist".',
  },
  {
    id: 'p-c1-2',
    band: 'C1',
    area: 'Grammar',
    prompt: '___ earlier warning from the hydrology office, farmers could have reinforced the embankments.',
    options: ['Had there been', 'Were there have', 'Should there had', 'If there would be'],
    correct: 'Had there been',
    tip: 'Inverted third conditional replaces "If there had been" with "Had there been".',
  },
  {
    id: 'p-c1-3',
    band: 'C1',
    area: 'Vocabulary',
    prompt: 'Her endorsement of the zoning reform was conspicuously qualified. What does this imply?',
    options: [
      'She expressed notable reservations alongside conditional support',
      'She gained an official planning qualification',
      'She voted against every clause without reading it',
      'She delegated the speech to a junior clerk',
    ],
    correct: 'She expressed notable reservations alongside conditional support',
    tip: 'As an adjective, "qualified" in formal discourse means limited by conditions.',
  },
  {
    id: 'p-c1-4',
    band: 'C1',
    area: 'Usage',
    prompt: 'The findings are compelling; ___, they rest on a single seasonal sample.',
    options: ['conversely', 'nevertheless', 'thereby', 'hence'],
    correct: 'nevertheless',
    tip: '"Nevertheless" introduces a concession limiting the previous claim.',
  },
  {
    id: 'p-c1-5',
    band: 'C1',
    area: 'Reading',
    prompt:
      'Extract: "While automated metrics reward syntactic uniformity, seasoned examiners distinguish deliberate rhetorical variation from accidental error." What limit of automated scoring is identified?',
    options: [
      'It may penalise purposeful stylistic variation as inconsistency',
      'It reads printed pages faster than handwritten notes',
      'It prioritises spoken idioms over formal essay structure',
      'It requires human raters to grade identical sentences twice',
    ],
    correct: 'It may penalise purposeful stylistic variation as inconsistency',
    tip: 'Compare what automation rewards ("uniformity") against what examiners value.',
  },

  // C2
  {
    id: 'p-c2-1',
    band: 'C2',
    area: 'Vocabulary',
    prompt: 'The ostensibly impartial commission omitted key dissenting testimony. What nuance does "ostensibly" convey?',
    options: [
      'Its claimed neutrality appears doubtful in practice',
      'Its members met only after legal hours',
      'Its budget was reduced by parliamentary vote',
      'Its report was praised by every dissenting witness',
    ],
    correct: 'Its claimed neutrality appears doubtful in practice',
    tip: '"Ostensibly" signals an outward appearance at odds with underlying reality.',
  },
  {
    id: 'p-c2-2',
    band: 'C2',
    area: 'Grammar',
    prompt: 'So ___ the archival evidence ___ that historians revised the nineteenth-century trade map entirely.',
    options: [
      'compelling was / become',
      'persuasive did / prove to be',
      'much persuasive / was',
      'did compelling / prove',
    ],
    correct: 'persuasive did / prove to be',
    tip: '"So + adjective + inverted auxiliary + subject" marks high-register result clauses.',
  },
  {
    id: 'p-c2-3',
    band: 'C2',
    area: 'Usage',
    prompt: 'To say the treaty merely papered over deeper border disputes is to suggest it ___.',
    options: [
      'concealed unresolved disagreements rather than settling them',
      'established detailed irrigation schedules on printed maps',
      'was drafted without diplomatic translators present',
      'resolved historical grievances permanently in one session',
    ],
    correct: 'concealed unresolved disagreements rather than settling them',
    tip: '"Paper over" is an idiom meaning superficially disguise serious problems.',
  },
  {
    id: 'p-c2-4',
    band: 'C2',
    area: 'Reading',
    prompt:
      'Extract: "Precision in academic prose is rarely a matter of deploying recondite diction; more often it consists in calibrating modality so that evidence never carries a firmer assertion than it can bear." What is the writer’s central thesis?',
    options: [
      'Measured claims calibrated to evidence matter more than obscure vocabulary',
      'Writers should avoid hedging language when presenting preliminary data',
      'Complex technical jargon always strengthens scholarly credibility',
      'Academic journals prefer narrative anecdotes to empirical restraint',
    ],
    correct: 'Measured claims calibrated to evidence matter more than obscure vocabulary',
    tip: '"Calibrating modality" means matching certainty strictly to what evidence supports.',
  },
  {
    id: 'p-c2-5',
    band: 'C2',
    area: 'Grammar',
    prompt: 'Were any signatory state ___ unilaterally from the accord, the arbitration mechanism would still apply for twelve months.',
    options: ['withdraw', 'to withdraw', 'withdrawing', 'withdrawn'],
    correct: 'to withdraw',
    tip: 'Inverted "Were + subject + to-infinitive" frames unlikely future contingencies.',
  },
];

export interface PlacementTurn {
  id: string;
  band: PlacementBand;
  area: PlacementArea;
  answer: string;
  correct: boolean;
}

export interface PlacementState {
  phase: 'questions' | 'optional' | 'done';
  targetQuestions: number;
  currentBandIndex: number; // 0..5 (starts at B1 = 2)
  askedIds: string[];
  currentId: string;
  turns: PlacementTurn[];
  writingResponse?: string;
  speakingTranscript?: string;
  band?: PlacementBand;
  strengths?: string[];
  gaps?: string[];
  writingNote?: string;
}

export function selectNextItem(
  bandIndex: number,
  askedIds: string[],
): PlacementItem | null {
  const asked = new Set(askedIds);
  const clamped = Math.max(0, Math.min(BAND_ORDER.length - 1, bandIndex));
  const targetBand = BAND_ORDER[clamped];
  const exact = PLACEMENT_POOL.filter((item) => item.band === targetBand && !asked.has(item.id));
  if (exact.length) {
    return exact[Math.floor(Math.random() * exact.length)];
  }
  for (let delta = 1; delta < BAND_ORDER.length; delta++) {
    const lower = BAND_ORDER[clamped - delta];
    const upper = BAND_ORDER[clamped + delta];
    const nearby = PLACEMENT_POOL.filter(
      (item) => !asked.has(item.id) && (item.band === lower || item.band === upper),
    );
    if (nearby.length) return nearby[Math.floor(Math.random() * nearby.length)];
  }
  return null;
}

export function nextBandIndex(currentIndex: number, recentTurns: PlacementTurn[]): number {
  const last = recentTurns.at(-1);
  if (!last) return currentIndex;
  const lastTwo = recentTurns.slice(-2);
  if (lastTwo.length === 2 && lastTwo.every((t) => t.correct && t.band === BAND_ORDER[currentIndex])) {
    return Math.min(5, currentIndex + 1);
  }
  if (last.correct && recentTurns.length <= 4) {
    return Math.min(5, currentIndex + 1);
  }
  if (!last.correct) {
    if (lastTwo.length === 2 && !lastTwo[0].correct && !lastTwo[1].correct) {
      return Math.max(0, currentIndex - 1);
    }
    if (recentTurns.length >= 2 && lastTwo[0].band === last.band && !lastTwo[0].correct) {
      return Math.max(0, currentIndex - 1);
    }
  }
  return currentIndex;
}

export function computePlacementSummary(
  turns: PlacementTurn[],
  finalBandIndex: number,
  writingResponse?: string,
): {
  band: PlacementBand;
  strengths: string[];
  gaps: string[];
  writingNote: string;
} {
  const byBand = new Map<PlacementBand, { right: number; total: number }>();
  const byArea = new Map<PlacementArea, { right: number; total: number }>();

  for (const t of turns) {
    const b = byBand.get(t.band) ?? { right: 0, total: 0 };
    b.total++;
    if (t.correct) b.right++;
    byBand.set(t.band, b);

    const a = byArea.get(t.area) ?? { right: 0, total: 0 };
    a.total++;
    if (t.correct) a.right++;
    byArea.set(t.area, a);
  }

  // Highest band with >= 50% and at least 1 correct, or fallback to current staircase estimate
  let achieved = BAND_ORDER[Math.max(0, Math.min(5, finalBandIndex))];
  for (let idx = BAND_ORDER.length - 1; idx >= 0; idx--) {
    const band = BAND_ORDER[idx];
    const stat = byBand.get(band);
    if (stat && stat.right > 0 && stat.right / stat.total >= 0.5) {
      achieved = band;
      break;
    }
  }
  const totalRight = turns.filter((t) => t.correct).length;
  if (totalRight === 0) achieved = 'A1';

  const strengths: string[] = [];
  const gaps: string[] = [];
  for (const [area, stat] of byArea.entries()) {
    const pct = Math.round((stat.right / stat.total) * 100);
    if (stat.right / stat.total >= 0.7) strengths.push(`${area} (${pct}%)`);
    else gaps.push(`${area} (${pct}%)`);
  }
  if (!strengths.length) strengths.push('Getting started across core sentence patterns');
  if (!gaps.length) gaps.push('Push into higher-level nuance and timed synthesis');

  const words = (writingResponse || '').trim().split(/\s+/).filter(Boolean).length;
  const writingNote = words
    ? `Optional sample saved (${words} words recorded for teacher/study review).`
    : 'Optional writing and speaking skipped — you can add writing practice inside any unit.';

  return { band: achieved, strengths, gaps, writingNote };
}
