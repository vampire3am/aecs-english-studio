import { extend } from './extended';
import { bands, exams, type Question } from '@/data/journey';
export type Item = Question & { answer?: string; why?: string; script?: string };
export const bank: Item[] = [];
const units = [
  [
    'Meeting a neighbour',
    'I live near a park. Every Sunday I walk there with my sister.',
    'Who joins the walk?',
    'My sister',
    'My teacher',
    'Listen for the day.',
    'We walk to the park every Sunday.',
    'Sunday',
    'Introduce your family in four sentences.',
    'Invite a neighbour to the park.',
    'I walk|to the park|on Sunday',
    'Use the present simple for routines.',
    'near',
  ],
  [
    'Changing plans',
    'The bus is late, so Lina will take the train instead. She has already bought a ticket.',
    'How will Lina travel?',
    'By train',
    'By bus',
    'When does the next train leave?',
    'Attention passengers. The next train leaves at noon from platform four.',
    'noon',
    'Write a message explaining why you are late.',
    'Ask a station assistant for a different route.',
    'Lina|has already|bought a ticket',
    'Use has plus a past participle for a completed event relevant now.',
    'instead',
  ],
  [
    'Working together',
    'The team moved its meeting online after two members moved away. Attendance immediately rose.',
    'Why did attendance probably rise?',
    'Travel became unnecessary',
    'The meeting was cancelled',
    'Which day is the workshop?',
    'The interview is on Tuesday. The workshop follows on Thursday, then we finish on Friday.',
    'Thursday',
    'Explain the advantages and drawbacks of online meetings.',
    'Summarise a disagreement and propose a compromise.',
    'If everyone agrees,|we will|meet online',
    'Use present tense after if for a real future condition.',
    'attendance',
  ],
  [
    'Urban choices',
    'The council promised a quieter centre. Yet the pilot merely displaced traffic to residential streets.',
    'What does merely suggest?',
    'The result was inadequate',
    'The author is delighted',
    'Which measure fell?',
    'After the scheme began, journey times rose slightly. Noise fell, while fuel costs stayed flat.',
    'noise',
    'Write a report recommending one change to local transport.',
    'Present the case for a pedestrian zone and address an objection.',
    'Although traffic fell,|noise remained|a concern',
    'Although introduces a contrast even when the outcome is surprising.',
    'displace',
  ],
  [
    'Testing evidence',
    'The trial showed a sizeable effect, albeit among volunteers who were unusually motivated. It would be premature to generalise.',
    'What limits the conclusion?',
    'Selection bias',
    'No effect was observed',
    'What variable did the team overlook?',
    'Our initial model accounted for age and income. Only after review did we realise that we had ignored geography.',
    'geography',
    'Critique a survey that recruits only enthusiastic volunteers.',
    'Defend a study design against two methodological objections.',
    'Had we measured bias,|the result might|have differed',
    'Invert had and the subject in formal past counterfactuals.',
    'albeit',
  ],
  [
    'Reading between the lines',
    'The committee displayed its characteristic urgency by scheduling a preliminary discussion for next winter.',
    'Which reading best captures the tone?',
    'Ironic criticism',
    'Unqualified admiration',
    'Which noun signals the speaker’s reservation?',
    'The apparent consensus was impressive, if one disregards the conspicuous silence of the minority.',
    'silence',
    'Rewrite the committee announcement in two contrasting registers and justify your choices.',
    'Deliver a diplomatic rebuttal that distinguishes consent from silence.',
    'Rarely|has a decision|proved so divisive',
    'Fronted restrictive adverbs trigger subject–auxiliary inversion.',
    'conspicuous',
  ],
];
export const lessons = units.map(
  ([title, passage, q, right, other, listen, script, key, write, speak, parts, tip, word], i) => {
    const level = bands[i],
      base = { level, path: exams[0], tip },
      prefix = 'unit' + i;
    bank.push(
      {
        ...base,
        id: prefix + 'r',
        skill: 'Reading',
        name: title,
        type: i < 2 ? 'Scanning' : 'Inference',
        minutes: 4,
        prompt: passage + '\n\n' + q,
        options: [right, other],
        answer: right,
        why: passage + ' The alternative conflicts with this context.',
      },
      {
        ...base,
        id: prefix + 'l',
        skill: 'Listening',
        name: title,
        type: 'Note completion',
        minutes: 4,
        prompt: listen + ' Write one word.',
        script,
        answer: key,
        why: script,
      },
      {
        ...base,
        id: prefix + 'w',
        skill: 'Writing',
        name: title,
        type: [
          'Sentence construction',
          'Informal email',
          'Opinion writing',
          'Report',
          'Academic argument',
          'Register',
        ][i],
        minutes: 10,
        prompt: write,
      },
      {
        ...base,
        id: prefix + 's',
        skill: 'Speaking',
        name: title,
        type: [
          'Roleplay',
          'Interview',
          'Discussion',
          'Presentation',
          'Academic discussion',
          'Spontaneous speaking',
        ][i],
        minutes: 4,
        prompt: speak,
      },
      {
        ...base,
        id: prefix + 'g',
        skill: 'Grammar',
        name: title,
        type: 'Sentence order',
        minutes: 3,
        prompt: 'Arrange the phrases to form a sentence.',
        options: parts.split('|'),
        answer: parts,
        why: tip,
      },
    );
    return { level, title, tip, word, objective: speak, prefix };
  },
);
for (const [i, word] of [
  'reluctant',
  'frandible',
  'subsequent',
  'contemply',
  'deliberate',
  'gruntion',
  'versatile',
  'resilient',
].entries()) {
  const answer = ['frandible', 'contemply', 'gruntion'].includes(word) ? 'No' : 'Yes';
  bank.push({
    path: exams[1],
    name: 'Word check ' + (i + 1),
    skill: 'Reading',
    id: 'det' + i,
    type: 'Read and Select',
    level: 'B2',
    minutes: 1,
    seconds: 5,
    prompt: 'Is this a real English word?\n\n' + word,
    options: ['Yes', 'No'],
    answer,
    why:
      answer === 'Yes'
        ? word + ' is a standard English adjective.'
        : 'This is an invented distractor.',
    tip: 'Check the whole word, including the ending.',
  });
}
for (const [i, parts] of [
  'A new bakery opened in May.|Its owners offered free samples.|Those samples attracted local cafés.|Within weeks the cafés placed regular orders.',
  'Researchers first tagged a flock of geese.|They followed these birds for a year.|The resulting data revealed a new migration route.|This route crossed two mountain ranges.',
].entries())
  bank.push({
    path: exams[2],
    name: 'Sequence ' + (i + 1),
    id: 'pte' + i,
    skill: 'Reading',
    type: 'Reorder Paragraph',
    level: 'B2',
    minutes: 3,
    prompt: 'Put the paragraphs in a logical order.',
    options: parts.split('|'),
    answer: parts,
    why: 'First introduce the subject. Then match each reference to the idea immediately before it.',
    tip: 'Each correctly adjacent pair earns one practice point.',
  });
for (const i of [3, 4]) {
  const path = exams[i],
    common = {
      path,
      skill: 'Writing',
      level: 'B2',
      tip: 'Plan your paragraphs and leave time to check cohesion and accuracy.',
    };
  bank.push(
    {
      ...common,
      id: 'ielts' + i + 'a',
      name: i === 3 ? 'Changing journeys' : 'A delayed parcel',
      type: 'Writing Task 1',
      minutes: 20,
      prompt:
        i === 3
          ? 'Summarise the main trends and compare the figures for commuters in one town. Write at least 150 words.'
          : 'Write at least 150 words to the courier. Describe the parcel, explain the impact of the delay and request a solution.',
      table:
        i === 3
          ? [
              ['Mode', '2010', '2025'],
              ['Train', '28%', '42%'],
              ['Car', '60%', '35%'],
              ['Cycle', '12%', '23%'],
            ]
          : undefined,
    },
    {
      ...common,
      id: 'ielts' + i + 'b',
      name: 'Public funding',
      type: 'Writing Task 2',
      minutes: 40,
      prompt:
        'Some people believe public libraries should focus exclusively on digital services. To what extent do you agree? Give reasons and examples in at least 250 words.',
    },
  );
}
const sentence = 'Could|you tell me|when|the museum|opens';
bank.push(
  {
    path: exams[5],
    id: 'toefl1',
    skill: 'Writing',
    name: 'Visiting hours',
    type: 'Build a Sentence',
    level: 'B1',
    minutes: 1,
    prompt: 'Ask politely about opening hours.',
    options: sentence.split('|'),
    answer: sentence,
    why: 'Use statement order inside an indirect question.',
    tip: 'Start with a polite request.',
  },
  {
    path: exams[5],
    id: 'toefl2',
    skill: 'Writing',
    name: 'Research project',
    type: 'Write an Email',
    level: 'B2',
    minutes: 7,
    prompt:
      'Your university lab is unavailable. Write to your instructor. Explain the effect on your project, suggest an alternative and request a meeting.',
    tip: 'Use a clear purpose and a professional, specific request.',
  },
);
for (const lesson of lessons)
  for (const q of bank.filter((t) => t.id.startsWith(lesson.prefix) && t.skill !== 'Grammar'))
    bank.push({
      ...q,
      id: 'cefr' + q.id,
      path: exams[6],
      name: lesson.level + ' checkpoint · ' + lesson.title,
    });
extend(bank);
export const listings = bank.map(({ id, skill, name, type, minutes, level, path, tip }) => ({
  id,
  skill,
  name,
  type,
  minutes,
  level,
  path,
  tip,
}));
