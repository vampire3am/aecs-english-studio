export const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export const paths = {
  General: {
    minutes: 12,
    read: 'Skim a short message and compare two details.',
    write: 'Write an email asking about the change of venue and propose a time.',
    speak: 'Give directions to a new classmate and check their understanding.',
    criteria: 'Clarity, politeness and specific details.',
  },
  IELTS: {
    minutes: 20,
    read: 'Find evidence for each statement and identify missing information.',
    write:
      'Some towns make public transport free. Discuss both sides and give your opinion in an essay.',
    speak:
      'Describe a journey that taught you something. Explain what happened and why it mattered.',
    criteria: 'Address each part, develop a position, link ideas and vary vocabulary and grammar.',
  },
  PTE: {
    minutes: 10,
    read: 'Identify the sequence of events and words in context.',
    write: 'Summarise the reading passage in one complete sentence of 5–75 words.',
    speak: 'Describe the main trend, locations or steps shown in the diagram in 40 seconds.',
    criteria: 'Accurate content selection, sentence form and concise organisation.',
  },
  TOEFL: {
    minutes: 15,
    read: 'Connect the author’s main idea with supporting evidence.',
    write:
      'In a class discussion, respond to a classmate who believes city parks should become housing. Support your view.',
    speak: 'Give a campus proposal and explain its benefits and drawbacks with an example.',
    criteria: 'A clear claim, academic support, organisation and language control.',
  },
  Duolingo: {
    minutes: 5,
    read: 'Infer meaning from a short context.',
    write: 'Describe the illustrated landscape and imagine what could happen next.',
    speak: 'Speak spontaneously about a useful habit and one challenge in maintaining it.',
    criteria: 'Relevance, development, precision and language range.',
  },
  CEFR: {
    minutes: 18,
    read: 'Estimate your starting point with progressively harder language tasks.',
    write: 'Tell a visitor about your town, compare two places and justify a recommendation.',
    speak: 'Introduce yourself, describe a routine and explain how it might change.',
    criteria: 'Communicative success, range and control. This is an internal estimate.',
  },
  Institution: {
    minutes: 15,
    read: 'Scan for practical requirements and report exceptions.',
    write:
      'Write a brief report to your course leader on attendance. Recommend two practical changes.',
    speak: 'Present a classroom improvement proposal with two reasons.',
    criteria: 'Follow the institutional brief and provide actionable evidence.',
  },
};
export const speaking = [
  'Pronunciation model',
  'Read aloud',
  'Picture description',
  'Topic discussion',
  'Conversation',
  'Roleplay',
  'Interview',
  'Presentation',
  'IELTS speaking',
  'PTE speaking',
] as const;
export const speakingTasks = [
  'Listen to a model and practise stress with “Could you send the revised schedule?” Explain which words you emphasised.',
  'Read aloud “The morning train arrived just as the rain stopped.” Compare your transcript with the original.',
  'Describe the colours, objects and landscape in the illustration.',
  'Should homework be optional? Support your opinion.',
  'Introduce your interests and ask a follow-up question.',
  'Ask a librarian to renew an overdue book and explain the delay.',
  'Explain why you selected your course and give one example of preparation.',
  'Present an idea for reducing waste at school. Include an opening, evidence and conclusion.',
  paths.IELTS.speak,
  paths.PTE.speak,
];
export const genres = [
  'Sentence construction',
  'Paragraph',
  'Email',
  'Formal letter',
  'Essay',
  'Report',
  'Summary',
  'Opinion',
  'Argument',
  'Academic discussion',
];
export const writingTasks = [
  'Combine “It rained” and “We continued” using a contrast clause.',
  'Explain one habit that helps you learn. Give a supporting example.',
  paths.General.write,
  'Write to the council requesting a safer crossing near school.',
  paths.IELTS.write,
  paths.Institution.write,
  paths.PTE.write,
  'Which matters more, practice or talent? Explain why.',
  'Respond to an objection to free school meals.',
  paths.TOEFL.write,
];
export type Track = keyof typeof paths;
export type Skill = 'Reading' | 'Listening' | 'Speaking' | 'Writing' | 'Placement';
export type PublicTask = {
  key: string;
  skill: Skill;
  track: Track;
  title: string;
  passage?: string;
  audio?: string;
  questions: { text: string; options: string[] }[];
  prompt: string;
  criteria: string;
  ends: number;
  picture?: boolean;
  pictureAsset?: { id: string; src: string; alt: string; keyPoints?: string[] };
};
