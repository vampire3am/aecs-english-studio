import { paths, levels, speakingTasks, writingTasks, type Track, type Skill } from '@/data/paths';
import { shuffled } from './exercise';
type Item = [string, string, string, string];
const placement: Item[] = [
  ['I ___ a student.', 'am', 'is|are', 'Use am with I.'],
  ['Where ___ she live?', 'does', 'do|is', 'The third person needs does.'],
  [
    'Last year we ___ to Pokhara.',
    'went',
    'go|gone',
    'A finished past event takes the simple past.',
  ],
  ['There isn’t ___ milk left.', 'much', 'many|few', 'Milk is uncountable.'],
  ['I have known her ___ March.', 'since', 'for|during', 'Since marks the starting point.'],
  ['If I had time, I ___ help.', 'would', 'will|did', 'A hypothetical condition takes would.'],
  ['The meeting was called ___ due to snow.', 'off', 'up|over', 'Call off means cancel.'],
  [
    'By noon tomorrow we ___ finished.',
    'will have',
    'have|would',
    'Use future perfect for completion before a future time.',
  ],
  [
    'Rarely ___ such persuasive evidence.',
    'have we seen',
    'we have seen|we saw',
    'Initial negative adverbs trigger inversion.',
  ],
  [
    'The committee insists that the rule ___ revised.',
    'be',
    'is being|was being',
    'The formal mandative subjunctive uses the base form.',
  ],
  [
    'Her endorsement was qualified. What does this imply?',
    'She had reservations',
    'She held a licence|She agreed unconditionally',
    'Qualified support has limits.',
  ],
  [
    'The ostensibly impartial report omitted dissent. Which nuance does ostensibly add?',
    'Its neutrality is in doubt',
    'It is beyond criticism|It is deliberately brief',
    'Ostensibly contrasts appearance with a possible reality.',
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
    'The train to Bristol will leave from platform six, not platform two. It is running fifteen minutes late. Passengers with bicycles should wait near the rear of the train.',
    [
      [
        'What has changed?',
        'Platform and departure time',
        'Destination|Ticket price',
        'Both the platform and delay are announced.',
      ],
      ['Complete the note: Platform ___', '6', '2|15', 'Two is the original platform.'],
      [
        'Where should cyclists wait?',
        'Near the rear',
        'At the front|In the cafe',
        'The final instruction is for cyclists.',
      ],
    ],
  ],
  [
    'Campus interview',
    'American English, two people in a brisk campus radio interview',
    'Host: Why did you move the workshop? Guest: The hall was too noisy. The studio has fewer chairs, but we can hear each other. Host: Will everyone fit? Guest: Just about, if we split the group. I would hate to turn anyone away.',
    [
      [
        'Why move?',
        'Better acoustics',
        'Cheaper rent|More chairs',
        'The guest says the hall was noisy.',
      ],
      [
        'What is the guest’s attitude?',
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
    'A tree canopy cools streets in two ways. Shade reduces the energy reaching pavement. Water evaporating from leaves also removes heat. During a drought, trees may conserve water by closing tiny pores. Shade remains, but the second cooling effect declines.',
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
        'Trees stop providing shade|Water always freezes',
        'One mechanism can decline while the other continues.',
      ],
    ],
  ],
  [
    'Lunch plans',
    'Indian English, natural everyday dialogue',
    'Sam: Shall we have lunch by the river at noon? Lina: I would love to, but my class ends at twelve thirty. Could we meet at one in the cafe instead? Sam: Perfect. I will reserve a table.',
    [
      [
        'What is agreed?',
        'Lunch at the cafe',
        'Dinner at home|A riverside walk',
        'Sam accepts the alternative.',
      ],
      ['When will they meet?', 'One', 'Noon|Twelve thirty', 'The class ends before lunch.'],
      [
        'Why does Lina suggest a change?',
        'She has a class',
        'It is raining|The cafe is closed',
        'Her first answer explains her schedule.',
      ],
    ],
  ],
];
export function build(skill: Skill, track: Track, variant: number) {
  const path = paths[track];
  const [name, passage, reading] = texts[variant % texts.length];
  const [recording, direction, script, questions] = recordings[variant % recordings.length];
  const source =
    skill === 'Placement'
      ? placement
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
            : 'Answer two questions at each level. This short language screen is not certification.';
  return {
    title: skill === 'Reading' ? name : skill === 'Listening' ? recording : track + ' · ' + skill,
    track,
    skill,
    items,
    passage: skill === 'Reading' || prompt === paths.PTE.write ? passage : undefined,
    prompt,
    picture:
      prompt === paths.PTE.speak ||
      prompt === paths.Duolingo.write ||
      (variant === 2 && skill === 'Speaking'),
    script: skill === 'Listening' ? script : undefined,
    direction,
    criteria: path.criteria,
    minutes: skill === 'Placement' ? 18 : path.minutes,
    version: 1,
  };
}
export function place(right: boolean[]) {
  let level = 0;
  for (let i = 0; i < 6; i++) {
    if (!right[2 * i] || !right[2 * i + 1]) break;
    level = i;
  }
  return levels[level];
}
