import type { Item } from './catalog';
import { exams, bands } from '@/data/journey';
export function extend(bank: Item[]) {
  const path = exams[0],
    tip = 'Read the example aloud, then make a new sentence with the same pattern.';
  const drills = [
    [
      'Grammar',
      'Articles',
      'I saw ___ owl in the garden.',
      'an',
      'a|the',
      'Use an before a vowel sound.',
    ],
    [
      'Grammar',
      'Prepositions',
      'The train leaves ___ six.',
      'at',
      'in|on|during',
      'Use at with a clock time.',
    ],
    [
      'Grammar',
      'Tenses',
      'By the time we arrived, the film ___ started.',
      'had',
      'has|will|have',
      'The earlier of two past events takes the past perfect.',
    ],
    [
      'Grammar',
      'Conditionals',
      'If I ___ a bicycle, I would ride to work.',
      'owned',
      'own|am owning|have owned',
      'The second conditional uses a past form to describe an imagined present.',
    ],
    [
      'Grammar',
      'Passive voice',
      'The archive ___ next month.',
      'will be opened',
      'will open by|has opening|opens being',
      'Use will be followed by a past participle when the actor is omitted.',
    ],
    [
      'Grammar',
      'Reported speech',
      'Which version preserves a request politely? “Please close the door.”',
      'She asked me to close the door.',
      'She asked that I closed yesterday.|She told to close my door.|She requested closing it yesterday.',
      'Use ask + object + infinitive to report a request.',
    ],
    [
      'Vocabulary',
      'Antonyms',
      'Which is the opposite of noisy?',
      'quiet',
      'loud|bright',
      'Compare adjectives of sound intensity rather than loudness.',
    ],
    [
      'Vocabulary',
      'Synonyms',
      'The hall was enormous. Which word preserves the meaning?',
      'huge',
      'empty|narrow|modern',
      'Choose a word describing physical size rather than crowd or age.',
    ],
    [
      'Vocabulary',
      'Phrasal verbs',
      'We need to put off the trip. What should we do?',
      'Postpone it',
      'Pay for it|Confirm it early|Cancel the tickets',
      'Check context for scheduling changes rather than cost.',
    ],
    [
      'Vocabulary',
      'Collocations',
      'They reached a ___ after two hours of negotiation.',
      'compromise',
      'compromising|comprise|comparison',
      'Reach a ___ pairs naturally with a singular countable noun meaning agreement.',
    ],
    [
      'Vocabulary',
      'Academic vocabulary',
      'The evidence corroborates her account. What does the evidence do?',
      'Supports it',
      'Contradicts it|Delays it|Replaces it',
      'Focus on how formal academic verbs relate one finding to another.',
    ],
    [
      'Vocabulary',
      'Vocabulary in context',
      'The article is a trenchant critique. How does it sound?',
      'Sharp and incisive',
      'Vague and evasive|Light and playful|Apologetic and shy',
      'Consider tone words commonly paired with critique in formal essays.',
    ],
  ];
  drills.forEach(([skill, type, prompt, answer, other, why], i) =>
    bank.push({
      id: 'focus' + i,
      name: type,
      skill,
      type,
      level: bands[i % 6],
      path,
      minutes: 2,
      prompt,
      options: [answer, ...other.split('|')],
      answer,
      why,
      tip,
    }),
  );
  const open = [
    ['Writing', 'Paragraph writing', 'Describe a familiar place in five connected sentences.'],
    [
      'Writing',
      'Formal email',
      'Request a copy of a missing train ticket from the customer service team. Include the journey date and explain why you need it.',
    ],
    [
      'Writing',
      'Summary',
      'Summarise in one sentence. The volunteer team planted 80 trees in spring. A drought began in June. Neighbours took turns carrying water and most trees survived.',
    ],
    [
      'Writing',
      'Essay writing',
      'Should libraries charge for access to specialist databases? Argue both sides, then give your opinion.',
    ],
    [
      'Speaking',
      'Read aloud',
      'Read naturally and pay attention to pauses. “Despite the cold, the volunteers met at dawn, ready to begin the survey.”',
    ],
    [
      'Speaking',
      'Picture description',
      'Describe the scene from the foreground to the horizon. Explain how the colours affect its mood.',
    ],
  ];
  open.forEach(([skill, type, prompt], i) =>
    bank.push({
      id: 'open' + i,
      skill,
      type,
      level: ['A1', 'B1', 'B2', 'C1', 'B1', 'A2'][i],
      path,
      name: 'Communication',
      minutes: skill === 'Writing' ? 12 : 3,
      prompt,
      tip: 'Use concrete details. Read your response back for clarity.',
    }),
  );
  const texts = [
    [
      'Skimming',
      'Market update. The Thursday stalls will move indoors during repairs. The opening hours will stay the same.',
      'What is changing?',
      'The location',
      'The schedule|The stall prices|The customer entrance',
    ],
    [
      'Main idea',
      'A cycle path is useful only if riders can reach it safely. Junctions and crossings deserve as much attention as the path.',
      'Which heading fits?',
      'Designing a connected cycling route',
      'Buying a bicycle|Closing rural crossings|Replacing bus lanes',
    ],
    [
      'Reading comprehension',
      'Jo visited the café on Friday. It was closed, so she ate lunch in the park.',
      'Where did Jo eat?',
      'The park',
      'The café|The station',
    ],
    [
      'Vocabulary in context',
      'The proposal gained traction after three hospitals adopted the system.',
      'What changed?',
      'Support grew',
      'The idea was abandoned|Costs doubled overnight|Staff left the hospitals',
    ],
  ];
  texts.forEach(([type, passage, ask, answer, other], i) =>
    bank.push({
      id: 'text' + i,
      skill: 'Reading',
      name: 'Finding evidence',
      type,
      level: ['A2', 'B1', 'A1', 'C1'][i],
      path,
      minutes: 3,
      prompt: passage + '\n\n' + ask,
      options: [answer, ...other.split('|')],
      answer,
      why: 'Evidence · ' + passage,
      tip: 'Separate the main point from the supporting details.',
    }),
  );
  const clips = [
    [
      'Announcement',
      'The last bus to Riverton departs from bay seven. Tickets are sold at bay two.',
      'Which bay does the bus leave from?',
      'seven',
    ],
    [
      'Short conversation',
      'Shall we meet on Friday? I have a class then. How about Saturday? Saturday works for me.',
      'Which day did they agree on?',
      'Saturday',
    ],
    [
      'Interview',
      'Why did you leave design? I wanted to spend more time outdoors. So I trained as a gardener, although I still sketch at weekends.',
      'What is the speaker’s new occupation?',
      'gardener',
    ],
    [
      'Lecture',
      'Unlike annuals, perennial plants can survive multiple growing seasons. Some survive winter by storing nutrients in underground roots. The leaves die back, yet new growth emerges in spring.',
      'Which underground structures store nutrients?',
      'roots',
    ],
  ];
  clips.forEach(([type, script, prompt, answer], i) =>
    bank.push({
      id: 'audio' + i,
      skill: 'Listening',
      name: 'Key details',
      type,
      level: bands[i],
      path,
      minutes: 3,
      prompt: prompt + ' Write one word.',
      script,
      answer,
      why: script,
      tip: 'Predict the kind of information you need before listening.',
    }),
  );
  for (const [n, script] of [
    'The museum will open an hour later tomorrow.',
    'All laboratory samples must be stored in a cool place.',
    'Several new courses are available this semester.',
  ].entries()) {
    for (const i of [0, 1, 2, 5]) {
      const repeat = i === 5;
      bank.push({
        id: 'dictation' + i + '-' + n,
        path: exams[i],
        name: 'Campus life ' + (n + 1),
        level: 'B1',
        skill: repeat ? 'Speaking' : 'Listening',
        type: repeat
          ? 'Listen and Repeat'
          : i === 2
            ? 'Write from Dictation'
            : i === 1
              ? 'Listen and Type'
              : 'Dictation',
        minutes: 1,
        script,
        prompt: repeat
          ? 'Repeat what you hear. Check your transcript before submitting.'
          : 'Type the complete sentence you hear.',
        answer: script,
        why: 'Compare each word with the transcript above. Capitalisation and final punctuation are ignored here.',
        tip: 'Focus on short groups of words. This is a transcript comparison only.',
      });
    }
  }
  bank.push({
    id: 'multi1',
    path: exams[3],
    skill: 'Reading',
    level: 'B2',
    name: 'Wetland recovery',
    type: 'Multiple selection',
    minutes: 3,
    prompt:
      'Restoring wetlands reduced peak river flows and increased the number of nesting species. Water quality showed no detectable change.\n\nChoose TWO observed outcomes.',
    options: [
      'Smaller peak flows',
      'Improved water quality',
      'More nesting species',
      'Shorter rivers',
    ],
    answer: 'Smaller peak flows|More nesting species',
    why: 'The text reports changes to river flow and nesting diversity. Water quality remained unchanged.',
    tip: 'Check both statements against the passage.',
  });
  for (const i of [3, 4])
    bank.push({
      id: 'essay' + i,
      path: exams[i],
      skill: 'Writing',
      level: 'C1',
      name: 'City life',
      type: 'Writing Task 2',
      minutes: 40,
      prompt:
        'Many towns are replacing parking areas with public gardens. Discuss the advantages and disadvantages. Give reasons and examples in at least 250 words.',
      tip: 'State a clear position and develop both sides.',
    });
}
