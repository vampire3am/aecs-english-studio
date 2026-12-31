import { paths, levels, speakingTasks, writingTasks, type Track, type Skill } from '@/data/paths';
import { selectPictureAsset } from '@/data/images';
import { shuffled } from './exercise';
type Item = [string, string, string, string];
const placement: Item[] = [
  ['I ___ a student.', 'am', 'is|are', 'Use am with I.'],
  ['Where ___ she live?', 'does', 'do|is', 'The third person needs does.'],
  [
    'Last year we ___ to Pokhara.',
    'went',
    'go|gone|going',
    'A finished past event takes the simple past.',
  ],
  ['There isn’t ___ milk left.', 'much', 'many|few|several', 'Milk is uncountable.'],
  ['I have known her ___ March.', 'since', 'for|during|until', 'Since marks the starting point.'],
  ['If I had time, I ___ help.', 'would', 'will|did|am', 'A hypothetical condition takes would.'],
  ['The meeting was called ___ due to snow.', 'off', 'up|over|away', 'Call off means cancel.'],
  [
    'By noon tomorrow we ___ finished.',
    'will have',
    'have|would|had',
    'Use future perfect for completion before a future time.',
  ],
  [
    'Rarely ___ such persuasive evidence.',
    'have we seen',
    'we have seen|we saw|did we seen',
    'Initial negative adverbs trigger inversion.',
  ],
  [
    'The committee insists that the rule ___ revised.',
    'be',
    'is being|was being|to be',
    'The formal mandative subjunctive uses the base form.',
  ],
  [
    'Her endorsement was qualified. What does this imply?',
    'She had reservations',
    'She held a licence|She agreed unconditionally|She retired early',
    'Qualified support has limits.',
  ],
  [
    'The ostensibly impartial report omitted dissent. Which nuance does ostensibly add?',
    'Its neutrality is in doubt',
    'It is beyond criticism|It is deliberately brief|It lacks any dates',
    'Ostensibly contrasts appearance with a possible reality.',
  ],
];
const placementAlternate: Item[] = [
  ['She ___ a doctor.', 'is', 'am|are', 'Use is with singular third-person subjects.'],
  ['Do you ___ tea every morning?', 'drink', 'drinks|drinking', 'Use the base verb after do.'],
  [
    'Two days ago we ___ our cousins.',
    'visited',
    'visit|visiting|visits',
    'Use the past simple for a finished time in the past.',
  ],
  ['How ___ luggage can I bring?', 'much', 'many|few|some', 'Luggage is uncountable in English.'],
  [
    'They have stayed in Kathmandu ___ three years.',
    'for',
    'since|during|from',
    'For measures duration.',
  ],
  [
    'If she studied more, she ___ pass easily.',
    'would',
    'will|did|has',
    'Second conditional takes would + base verb.',
  ],
  ['Please ___ down the form carefully.', 'fill', 'fill up with|make|close', 'Use fill in/out/down as context fits.'],
  [
    'By Friday they ___ completed the survey.',
    'will have',
    'have been|would be|are',
    'Future perfect marks completion before a deadline.',
  ],
  [
    'Not once ___ the team abandon its protocol.',
    'did',
    'had been|was|were',
    'Fronted negative phrases require auxiliary-subject inversion.',
  ],
  [
    'It is essential that every file ___ archived.',
    'be',
    'is|was|to be',
    'Use base subjunctive after adjectives of urgency.',
  ],
  [
    'Her praise was tempered by caution. What does this mean?',
    'Her approval included clear reservations',
    'She rejected every argument|She had no opinion|She spoke hastily',
    'Tempered praise is moderated rather than absolute.',
  ],
  [
    'The proposal rested on a tacit assumption. What does tacit indicate?',
    'Understood without being stated aloud',
    'Tested in several countries|Backed by legal statute|Written in the appendix',
    'Tacit describes implied rather than explicit assumptions.',
  ],
];
const texts: [string, string, Item[]][] = [
  [
    'Library notice',
    'A. From Tuesday, the library will open at nine instead of eight while the roof is repaired. The study room will remain open until six.\n\nB. Books due this week can be returned next Monday without a fine. The outdoor drop box is closed during repairs. Please use the front desk.',
    [
      [
        'Why was this notice written?',
        'To explain temporary changes',
        'To recruit builders|To announce permanent closure',
        'The first sentence limits changes to the repair period.',
      ],
      ['What is the new opening time?', 'Nine', 'Eight|Six', 'Eight is the former time.'],
      [
        'Which paragraph describes borrowing arrangements?',
        'B',
        'A|Neither',
        'Paragraph B discusses fines and returns.',
      ],
      ['The repairs will finish on Friday.', 'Not given', 'True|False', 'No end date is stated.'],
      [
        'Where must a visitor take a return?',
        'Front desk',
        'Outdoor box|Study room',
        'The outside box is closed.',
      ],
    ],
  ],
  [
    'City trial',
    'A. On a hot July afternoon, the council placed portable seats beneath trees on Market Street. Within days, shopkeepers reported that more people paused outside their windows. A newspaper headline credited the new seats with a rise in trade.\n\nB. Researchers compared receipts with those from the previous week. Revenue had risen, but a festival had also brought thousands of visitors into the area. On an equally busy street without new seating, takings rose by a similar amount.\n\nC. The council plans to repeat the experiment outside festival season. It will record temperatures, count pedestrians and compare streets with similar shops. For local residents who need somewhere to rest, however, the seats already have value regardless of their commercial impact.',
    [
      [
        'What is the writer’s main point?',
        'The commercial evidence is inconclusive',
        'Seats reduce trade|Festivals should end',
        'Both streets saw a similar change.',
      ],
      [
        'Which paragraph presents a competing explanation?',
        'B',
        'A|C',
        'The festival also drew shoppers.',
      ],
      [
        'Which paragraph outlines a better comparison?',
        'C',
        'A|B',
        'The planned study matches similar streets.',
      ],
      [
        'What does takings mean?',
        'Sales revenue',
        'Portable seats|Visitors',
        'Receipts and revenue indicate sales.',
      ],
      [
        'The author thinks the seats have no value.',
        'False',
        'True|Not given',
        'The final sentence describes a benefit for residents.',
      ],
      [
        'Why mention the headline?',
        'To question a causal claim',
        'To advertise a sale|To endorse a newspaper',
        'The comparison weakens its conclusion.',
      ],
    ],
  ],
];
const recordings: [string, string, string, Item[]][] = [
  [
    'Station announcement',
    'British English, calm and clear',
    'Sarah: Is Bristol still leaving at ten past on platform two? James: That display is for the earlier service, now cancelled. Yours is delayed by a quarter of an hour. Sarah: So ten twenty-five, still on two? James: Six now. Cycles normally go at the front, but today the train is reversed. Wait near the rear.',
    [
      [
        'What has changed?',
        'Platform and departure time',
        'Departure time only|Platform and destination',
        'Both the platform and delay are announced.',
      ],
      ['Complete the note: Platform ___', '6', '2|15', 'Two is the original platform.'],
      [
        'Where should cyclists wait?',
        'Near the rear',
        'At the usual front entrance|At the original platform',
        'The final instruction is for cyclists.',
      ],
    ],
  ],
  [
    'Campus interview',
    'American English, two people in a brisk campus radio interview',
    'Sarah: Why did you move the workshop? James: The hall was too noisy. The studio has fewer chairs, but we can hear each other. Sarah: Will everyone fit? James: Just about, if we split the group. I would hate to turn anyone away.',
    [
      [
        'Why move?',
        'Better acoustics',
        'Cheaper rent|More chairs',
        'James says the hall was noisy.',
      ],
      [
        'What is the attitude of James?',
        'Hopeful but concerned',
        'Indifferent|Angry',
        'Just about signals a remaining concern.',
      ],
      [
        'Complete the summary: The group may need to ___',
        'split',
        'cancel|travel',
        'Splitting solves the seating problem.',
      ],
    ],
  ],
  [
    'Urban ecology lecture',
    'Australian English, measured academic lecture',
    'Sarah: Two streets have identical canopy cover, yet one is warmer after weeks without rain. Did its shade disappear? James: The pavement still receives less sunlight under both canopies. But as soil dries, leaves close their pores. Sarah: So less water escapes as vapour, taking less heat with it? James: Precisely. Equal shade does not guarantee equal cooling.',
    [
      [
        'What does the speaker explain?',
        'Two mechanisms of cooling',
        'Pavement construction|Causes of drought',
        'Shade and evaporation are separate processes.',
      ],
      [
        'Which effect weakens in drought?',
        'Evaporation',
        'Shade|Wind',
        'Closed pores reduce water loss.',
      ],
      [
        'What can we infer?',
        'A shaded street may cool less during drought',
        'Shade becomes less effective than before|Cooling stays constant under equal shade',
        'One mechanism can decline while the other continues.',
      ],
    ],
  ],
  [
    'Lunch plans',
    'Indian English, natural everyday dialogue',
    'James: Shall we have lunch by the river at noon? Sarah: I would love to, but my class ends at twelve thirty. Could we meet at one in the cafe instead? James: Perfect. I will reserve a table.',
    [
      [
        'What is agreed?',
        'Lunch at the cafe',
        'Lunch by the river|Meeting at the cafe at noon',
        'James accepts the alternative.',
      ],
      ['When will they meet?', 'One', 'Noon|Twelve thirty', 'The class ends before lunch.'],
      [
        'Why does Sarah suggest a change?',
        'She has a class',
        'It is raining|The cafe is closed',
        'Her first answer explains her schedule.',
      ],
    ],
  ],
];
export function build(skill: Skill, track: Track, variant: number, recentPictureIds: string[] = []) {
  const path = paths[track];
  const [name, passage, reading] = texts[variant % texts.length];
  const [recording, direction, script, questions] = recordings[variant % recordings.length];
  const placementPool = variant % 2 === 1 ? placementAlternate : placement;
  const source =
    skill === 'Placement'
      ? placementPool
      : skill === 'Listening'
        ? questions
        : skill === 'Reading'
          ? reading
          : [];
  const items = source.map(([text, answer, other, reason]) => ({
    text,
    answer,
    reason,
    options: shuffled([answer, ...other.split('|')]),
  }));
  const prompt =
    skill === 'Speaking'
      ? speakingTasks[variant] || path.speak
      : skill === 'Writing'
        ? writingTasks[variant] || path.write
        : skill === 'Reading'
          ? path.read
          : skill === 'Listening'
            ? 'Listen before answering. Replays are allowed.'
            : 'Answer two questions at each level. This provisional check is not official certification.';
  const showPicture =
    prompt === paths.PTE.speak ||
    prompt === paths.Duolingo.write ||
    (variant === 2 && skill === 'Speaking');
  const pictureAsset = showPicture ? selectPictureAsset(track, recentPictureIds, variant) : undefined;
  return {
    title: skill === 'Reading' ? name : skill === 'Listening' ? recording : track + ' · ' + skill,
    track,
    skill,
    items,
    passage: skill === 'Reading' || prompt === paths.PTE.write ? passage : undefined,
    prompt,
    picture: showPicture,
    pictureAsset,
    script: skill === 'Listening' ? script : undefined,
    direction,
    criteria: path.criteria,
    minutes: skill === 'Placement' ? 18 : path.minutes,
    version: 1,
  };
}
/**
 * Scores a 12-item progressive placement test (2 items per tier A1..C2)
 * without letting a single early slip drop a strong student back to A1.
 */
export function place(right: boolean[]) {
  if (!right.length) return levels[0];
  let best = 0;
  let consecutiveMisses = 0;
  let earnedPoints = 0;
  for (let i = 0; i < 6; i++) {
    const a = Boolean(right[2 * i]);
    const b = Boolean(right[2 * i + 1]);
    const pairScore = Number(a) + Number(b);
    earnedPoints += pairScore;
    if (pairScore === 0) {
      consecutiveMisses++;
      if (consecutiveMisses >= 2 || (i > 0 && earnedPoints < i + 1)) break;
    } else if (pairScore === 2) {
      consecutiveMisses = 0;
      best = i;
    } else {
      // Single slip in a tier does not terminate placement if cumulative performance stays strong
      const possibleSoFar = (i + 1) * 2;
      if (earnedPoints / possibleSoFar >= 0.7 && i > best) {
        best = i;
      }
    }
  }
  return levels[best];
}
