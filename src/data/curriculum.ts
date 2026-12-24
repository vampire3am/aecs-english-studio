export type Difficulty = 'beginner' | 'easy' | 'intermediate' | 'hard';
export type TopicCategory = 'tenses' | 'grammar' | 'vocabulary' | 'writing';

export interface GrammarTopic {
  slug: string;
  title: string;
  category: TopicCategory;
  subGroup:
    | 'present-tenses'
    | 'past-tenses'
    | 'future-tenses'
    | 'parts-of-speech'
    | 'sentence-mechanics'
    | 'advanced-syntax'
    | 'vocabulary-fluency';
  difficulty: Difficulty;
  tenseGroup?: 'present' | 'past' | 'future';
  formula: string;
  shortRule: string;
  kidTip: string;
  structures?: {
    affirmative: string;
    negative: string;
    question: string;
  };
  signalWords?: string[];
  examples: string[];
}

export const DIFFICULTY_META: Record<
  Difficulty,
  { label: string; badge: string; description: string; colorClass: string }
> = {
  beginner: {
    label: 'Beginner',
    badge: 'Level 1',
    description: 'First words, simple sentences, and everyday basics.',
    colorClass: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30',
  },
  easy: {
    label: 'Easy',
    badge: 'Level 2',
    description: 'Core tenses, everyday conversations, and short stories.',
    colorClass: 'bg-sky-500/15 text-sky-700 border-sky-500/30',
  },
  intermediate: {
    label: 'Intermediate',
    badge: 'Level 3',
    description: 'Perfect tenses, passive voice, conditionals, and essays.',
    colorClass: 'bg-amber-500/15 text-amber-700 border-amber-500/30',
  },
  hard: {
    label: 'Hard',
    badge: 'Level 4',
    description: 'Advanced rhetoric, IELTS/TOEFL mastery, and complex syntax.',
    colorClass: 'bg-rose-500/15 text-rose-700 border-rose-500/30',
  },
};

export const GRAMMAR_TOPICS: GrammarTopic[] = [
  // ================= PRESENT TENSES (4) =================
  {
    slug: 'present-simple',
    title: 'Present Simple Tense',
    category: 'tenses',
    subGroup: 'present-tenses',
    difficulty: 'beginner',
    tenseGroup: 'present',
    formula: 'Subject + V1 (add -s/-es for he/she/it)',
    shortRule: 'Used for daily habits, routines, general truths, and permanent situations.',
    kidTip: 'Think of things you do EVERY day! Like "I brush my teeth" or "The sun rises."',
    structures: {
      affirmative: 'She reads a book every night.',
      negative: 'She does not (doesn’t) read late.',
      question: 'Does she read every night?',
    },
    signalWords: ['always', 'usually', 'every day', 'often', 'sometimes', 'never'],
    examples: [
      'She reads a book every night.',
      'Water boils at 100 degrees Celsius.',
      'They play football on Saturdays.',
    ],
  },
  {
    slug: 'present-continuous',
    title: 'Present Continuous Tense',
    category: 'tenses',
    subGroup: 'present-tenses',
    difficulty: 'beginner',
    tenseGroup: 'present',
    formula: 'Subject + am/is/are + V-ing',
    shortRule: 'Describes actions happening right now or temporary ongoing plans.',
    kidTip: 'Look around right now! What is happening? Add -ing to the action word!',
    structures: {
      affirmative: 'I am learning English right now.',
      negative: 'I am not watching TV.',
      question: 'Are you studying now?',
    },
    signalWords: ['now', 'right now', 'at the moment', 'currently', 'look!', 'listen!'],
    examples: [
      'I am learning English with AECS right now.',
      'The children are playing in the garden.',
      'She is studying for her exam this week.',
    ],
  },
  {
    slug: 'present-perfect',
    title: 'Present Perfect Tense',
    category: 'tenses',
    subGroup: 'present-tenses',
    difficulty: 'intermediate',
    tenseGroup: 'present',
    formula: 'Subject + have/has + V3 (past participle)',
    shortRule: 'Connects past actions to the present result or life experiences.',
    kidTip: 'Use "have" or "has" when something happened before now and still matters!',
    structures: {
      affirmative: 'I have finished my homework.',
      negative: 'I have not (haven’t) visited Pokhara yet.',
      question: 'Have you ever read this book?',
    },
    signalWords: ['already', 'yet', 'just', 'ever', 'never', 'since', 'for'],
    examples: [
      'I have finished my homework.',
      'She has visited Pokhara three times.',
      'We have lived here since 2020.',
    ],
  },
  {
    slug: 'present-perfect-continuous',
    title: 'Present Perfect Continuous',
    category: 'tenses',
    subGroup: 'present-tenses',
    difficulty: 'hard',
    tenseGroup: 'present',
    formula: 'Subject + have/has + been + V-ing',
    shortRule: 'Emphasizes the duration of an action that started in the past and continues now.',
    kidTip: 'When you started something earlier and are STILL doing it non-stop!',
    structures: {
      affirmative: 'He has been practicing grammar for two hours.',
      negative: 'He hasn’t been sleeping well lately.',
      question: 'How long have you been studying English?',
    },
    signalWords: ['for two hours', 'since morning', 'all day', 'lately', 'recently'],
    examples: [
      'He has been practicing grammar for two hours.',
      'They have been waiting since morning.',
      'I have been reading this novel all week.',
    ],
  },

  // ================= PAST TENSES (4) =================
  {
    slug: 'past-simple',
    title: 'Past Simple Tense',
    category: 'tenses',
    subGroup: 'past-tenses',
    difficulty: 'beginner',
    tenseGroup: 'past',
    formula: 'Subject + V2 (past form)',
    shortRule: 'Describes completed actions at a specific time in the past.',
    kidTip: 'Time machine to yesterday! Most verbs just add -ed, like walk -> walked.',
    structures: {
      affirmative: 'We visited the museum yesterday.',
      negative: 'We did not (didn’t) visit the zoo.',
      question: 'Did you visit the museum yesterday?',
    },
    signalWords: ['yesterday', 'last week', 'ago', 'in 2022', 'earlier'],
    examples: [
      'We visited the museum yesterday.',
      'She wrote a letter to her friend.',
      'He finished the puzzle in five minutes.',
    ],
  },
  {
    slug: 'past-continuous',
    title: 'Past Continuous Tense',
    category: 'tenses',
    subGroup: 'past-tenses',
    difficulty: 'easy',
    tenseGroup: 'past',
    formula: 'Subject + was/were + V-ing',
    shortRule: 'Describes an ongoing action in the past, often interrupted by another event.',
    kidTip: 'What were you in the middle of doing yesterday? Use was/were + -ing!',
    structures: {
      affirmative: 'I was reading when the phone rang.',
      negative: 'They were not (weren’t) playing outside.',
      question: 'Were you sleeping at 9 PM?',
    },
    signalWords: ['while', 'when', 'at 8 PM yesterday', 'all afternoon'],
    examples: [
      'I was reading when the phone rang.',
      'They were walking to school at 8 AM.',
      'It was raining all afternoon.',
    ],
  },
  {
    slug: 'past-perfect',
    title: 'Past Perfect Tense',
    category: 'tenses',
    subGroup: 'past-tenses',
    difficulty: 'intermediate',
    tenseGroup: 'past',
    formula: 'Subject + had + V3 (past participle)',
    shortRule: 'Shows which of two past actions happened first ("the past before the past").',
    kidTip: 'Use "had" for the event that happened EVEN EARLIER in the story!',
    structures: {
      affirmative: 'The train had left before we arrived.',
      negative: 'She had not (hadn’t) eaten before the meeting.',
      question: 'Had you studied English before moving abroad?',
    },
    signalWords: ['before', 'after', 'by the time', 'already', 'until'],
    examples: [
      'The train had left before we arrived at the station.',
      'She had already eaten dinner when I called.',
      'They had studied hard before the test began.',
    ],
  },
  {
    slug: 'past-perfect-continuous',
    title: 'Past Perfect Continuous',
    category: 'tenses',
    subGroup: 'past-tenses',
    difficulty: 'hard',
    tenseGroup: 'past',
    formula: 'Subject + had + been + V-ing',
    shortRule: 'Shows how long an action had been happening before another past moment.',
    kidTip: 'Long action in the past before something else happened!',
    structures: {
      affirmative: 'We had been driving for hours before we saw the mountains.',
      negative: 'He hadn’t been working there long.',
      question: 'Had they been waiting long before the bus came?',
    },
    signalWords: ['for hours', 'since', 'before', 'how long'],
    examples: [
      'She had been working at AECS for five years before moving abroad.',
      'We had been driving for hours when we saw the mountains.',
      'He was tired because he had been running.',
    ],
  },

  // ================= FUTURE TENSES (4) =================
  {
    slug: 'future-simple',
    title: 'Future Simple Tense',
    category: 'tenses',
    subGroup: 'future-tenses',
    difficulty: 'beginner',
    tenseGroup: 'future',
    formula: 'Subject + will + V1',
    shortRule: 'Used for predictions, promises, and spontaneous decisions about the future.',
    kidTip: 'Magic word "will"! Use it for tomorrow and your future dreams.',
    structures: {
      affirmative: 'I will help you tomorrow.',
      negative: 'I will not (won’t) forget your birthday.',
      question: 'Will you join us tomorrow?',
    },
    signalWords: ['tomorrow', 'next week', 'soon', 'in the future', 'probably'],
    examples: [
      'I will help you with your project tomorrow.',
      'She will become a great writer.',
      'It will probably snow tonight.',
    ],
  },
  {
    slug: 'future-continuous',
    title: 'Future Continuous Tense',
    category: 'tenses',
    subGroup: 'future-tenses',
    difficulty: 'easy',
    tenseGroup: 'future',
    formula: 'Subject + will be + V-ing',
    shortRule: 'Describes an action that will be in progress at a specific moment in the future.',
    kidTip: 'Picture yourself tomorrow at 5 PM — what will you be doing?',
    structures: {
      affirmative: 'This time tomorrow, we will be flying to London.',
      negative: 'She won’t be working on Sunday.',
      question: 'Will you be attending the seminar?',
    },
    signalWords: ['this time tomorrow', 'at 5 PM next Monday', 'all evening'],
    examples: [
      'This time tomorrow, we will be flying to London.',
      'She will be studying at the library all evening.',
      'They will be celebrating their victory.',
    ],
  },
  {
    slug: 'future-perfect',
    title: 'Future Perfect Tense',
    category: 'tenses',
    subGroup: 'future-tenses',
    difficulty: 'intermediate',
    tenseGroup: 'future',
    formula: 'Subject + will have + V3',
    shortRule: 'Describes an action that will be completed before a specified future time.',
    kidTip: 'By tomorrow, you "will have finished" this level!',
    structures: {
      affirmative: 'By next year, I will have mastered all tenses.',
      negative: 'They won’t have arrived before noon.',
      question: 'Will you have finished the essay by Friday?',
    },
    signalWords: ['by tomorrow', 'by next year', 'before Friday', 'by the time'],
    examples: [
      'By next year, I will have mastered all English tenses.',
      'She will have graduated before June.',
      'We will have completed the book by Friday.',
    ],
  },
  {
    slug: 'future-perfect-continuous',
    title: 'Future Perfect Continuous',
    category: 'tenses',
    subGroup: 'future-tenses',
    difficulty: 'hard',
    tenseGroup: 'future',
    formula: 'Subject + will have been + V-ing',
    shortRule: 'Emphasizes the duration of an activity up to a future point in time.',
    kidTip: 'Counting how long you will have been doing something in the future!',
    structures: {
      affirmative: 'By December, I will have been learning English for three years.',
      negative: 'She won’t have been living there for long.',
      question: 'How long will you have been studying by 2027?',
    },
    signalWords: ['by next month ... for', 'for ten years by 2030'],
    examples: [
      'By December, I will have been learning English for three years.',
      'She will have been teaching for a decade next month.',
      'They will have been traveling for 12 hours by midnight.',
    ],
  },

  // ================= PARTS OF SPEECH & MECHANICS =================
  {
    slug: 'parts-of-speech',
    title: 'All 8 Parts of Speech',
    category: 'grammar',
    subGroup: 'parts-of-speech',
    difficulty: 'beginner',
    formula: 'Noun • Pronoun • Verb • Adjective • Adverb • Preposition • Conjunction • Interjection',
    shortRule: 'Every English word plays one of eight grammatical roles depending on how it functions in a sentence.',
    kidTip: 'Words are like superheroes on a team — Nouns name things, Verbs do actions, Adjectives describe!',
    examples: [
      'Wow! (interjection) The quick (adj) fox (noun) jumps (verb) gracefully (adv) over (prep) the log.',
      'She (pronoun) studied hard and (conjunction) passed easily.',
    ],
  },
  {
    slug: 'nouns-pronouns',
    title: 'Nouns & Pronouns',
    category: 'grammar',
    subGroup: 'parts-of-speech',
    difficulty: 'beginner',
    formula: 'Common/Proper/Abstract Nouns • Subject/Object/Possessive Pronouns',
    shortRule: 'Nouns name people, places, things, or ideas; pronouns replace nouns to avoid repetition.',
    kidTip: 'Instead of saying "Maya likes Maya’s book", use a pronoun: "Maya likes her book!"',
    examples: [
      'Kathmandu (proper noun) is famous for its (possessive) heritage (abstract noun).',
      'They invited us to their university orientation.',
    ],
  },
  {
    slug: 'adjectives-adverbs',
    title: 'Adjectives, Adverbs & Comparatives',
    category: 'grammar',
    subGroup: 'parts-of-speech',
    difficulty: 'easy',
    formula: 'Adjective -> Noun | Adverb (-ly) -> Verb/Adjective | -er / more / -est / most',
    shortRule: 'Adjectives modify nouns; adverbs modify verbs, adjectives, or other adverbs.',
    kidTip: 'Adjectives paint nouns (a bright star). Adverbs tell HOW you do it (run quickly!).',
    examples: [
      'She speaks English fluently (adverb) and writes clear (adjective) essays.',
      'This route is faster than the highway, and the mountain trail is the most scenic.',
    ],
  },
  {
    slug: 'prepositions-conjunctions',
    title: 'Prepositions & Conjunctions',
    category: 'grammar',
    subGroup: 'parts-of-speech',
    difficulty: 'easy',
    formula: 'Time/Place: in, on, at, between, through | Connectors: FANBOYS, although, because',
    shortRule: 'Prepositions show relationships of time, space, or direction; conjunctions join words or clauses.',
    kidTip: 'In = months/years, On = days/surfaces, At = exact clock time & spots!',
    examples: [
      'Our flight arrives at 7:30 AM on Monday in December.',
      'Although it rained heavily, we reached the AECS office on time.',
    ],
  },
  {
    slug: 'articles-determiners',
    title: 'Articles & Determiners (A, An, The)',
    category: 'grammar',
    subGroup: 'sentence-mechanics',
    difficulty: 'easy',
    formula: 'a + consonant sound | an + vowel sound | the + specific noun | some/any/much/many',
    shortRule: 'Use "a/an" for non-specific singular countable nouns and "the" for specific or unique nouns.',
    kidTip: 'Listen to the SOUND! "An apple", "an hour" (silent h!), "a university" (sounds like yoo!).',
    examples: [
      'I saw a bird. The bird was bright blue.',
      'She ate an orange and waited an hour for a university advisor.',
    ],
  },
  {
    slug: 'subject-verb-agreement',
    title: 'Subject-Verb Agreement',
    category: 'grammar',
    subGroup: 'sentence-mechanics',
    difficulty: 'easy',
    formula: 'Singular Subject -> Singular Verb (-s) | Plural Subject -> Plural Verb (base)',
    shortRule: 'The verb must match the true subject in number, even when prepositional phrases sit between them.',
    kidTip: 'Ignore extra words in the middle! "The box of chocolates IS on the table."',
    examples: [
      'The list of scholarship applicants is ready.',
      'Neither the teacher nor the students were late.',
    ],
  },
  {
    slug: 'modal-verbs',
    title: 'Modal Auxiliary Verbs',
    category: 'grammar',
    subGroup: 'sentence-mechanics',
    difficulty: 'intermediate',
    formula: 'Subject + can/could/may/might/must/should/would + V1 (bare infinitive)',
    shortRule: 'Modals express ability, permission, possibility, obligation, and polite requests.',
    kidTip: 'Modals never change! Never add -s or "to" after them: "She can swim" (NOT cans/to swim).',
    examples: [
      'You must submit your passport copy before Friday.',
      'Could you explain this grammar rule one more time?',
    ],
  },
  {
    slug: 'punctuation-capitalization',
    title: 'Punctuation & Sentence Types',
    category: 'grammar',
    subGroup: 'sentence-mechanics',
    difficulty: 'beginner',
    formula: 'Declarative (.) • Interrogative (?) • Exclamatory (!) • Commas, Semicolons (;), Apostrophes (’)',
    shortRule: 'Proper punctuation clarifies meaning, separates clauses, and shows possession or contractions.',
    kidTip: 'Every sentence starts with a CAPITAL letter and ends with a stop sign (. ? !).',
    examples: [
      'It’s (it is) a great day; the dog wagged its (possessive) tail.',
      'Before leaving for school, Aarav packed his books, lunch, and water bottle.',
    ],
  },

  // ================= ADVANCED SYNTAX =================
  {
    slug: 'active-passive-voice',
    title: 'Active & Passive Voice',
    category: 'grammar',
    subGroup: 'advanced-syntax',
    difficulty: 'intermediate',
    formula: 'Active: Subject + Verb + Object | Passive: Object + be + V3 (+ by Subject)',
    shortRule: 'Active voice highlights the doer; passive voice highlights the receiver or action itself.',
    kidTip: 'Flip the sentence! "The cat chased the mouse" becomes "The mouse was chased by the cat."',
    examples: [
      'Active: Maya painted the mural.',
      'Passive: The mural was painted by Maya.',
    ],
  },
  {
    slug: 'conditionals',
    title: 'All Conditionals (Zero, 1st, 2nd, 3rd)',
    category: 'grammar',
    subGroup: 'advanced-syntax',
    difficulty: 'intermediate',
    formula: '0: If+V1, V1 | 1st: If+V1, will+V1 | 2nd: If+V2, would+V1 | 3rd: If+had+V3, would have+V3',
    shortRule: 'Express scientific facts, real future possibilities, hypothetical dreams, and unreal past regrets.',
    kidTip: '"If" is the imagination word! "If I had wings, I would fly to school!"',
    examples: [
      'If it rains, we will stay inside. (1st Conditional)',
      'If I had studied earlier, I would have scored higher. (3rd Conditional)',
    ],
  },
  {
    slug: 'reported-speech',
    title: 'Direct & Indirect (Reported) Speech',
    category: 'grammar',
    subGroup: 'advanced-syntax',
    difficulty: 'hard',
    formula: 'Backshift tense: Present -> Past | Past -> Past Perfect | will -> would | can -> could',
    shortRule: 'Report what someone else said without quoting verbatim, adjusting pronouns, tenses, and time words.',
    kidTip: 'Be a news reporter! Step the verb one tense back in time when reporting.',
    examples: [
      'Direct: He said, "I am preparing for IELTS today."',
      'Reported: He said that he was preparing for IELTS that day.',
    ],
  },
  {
    slug: 'clauses-relative',
    title: 'Clauses & Relative Pronouns',
    category: 'grammar',
    subGroup: 'advanced-syntax',
    difficulty: 'intermediate',
    formula: 'Independent + Dependent Clauses | who (people) • which (things) • that • whose • where',
    shortRule: 'Combine simple ideas into rich complex sentences using relative and subordinate clauses.',
    kidTip: 'Use "who" for people and "which" for things to glue two sentences together!',
    examples: [
      'The counselor who guided my application works at AECS.',
      'The university that offered me a scholarship is in Melbourne.',
    ],
  },
  {
    slug: 'gerunds-infinitives',
    title: 'Gerunds & Infinitives',
    category: 'grammar',
    subGroup: 'advanced-syntax',
    difficulty: 'intermediate',
    formula: 'Gerund: V-ing as a noun (enjoy, avoid, mind) | Infinitive: to + V1 (decide, hope, plan)',
    shortRule: 'Some verbs are followed by -ing gerunds, others by "to + verb" infinitives.',
    kidTip: 'After "enjoy", "finish", or prepositions, always use -ing ("I enjoy reading")!',
    examples: [
      'She enjoys practicing English every morning.',
      'They decided to apply for the autumn intake.',
    ],
  },

  // ================= VOCABULARY & FLUENCY =================
  {
    slug: 'phrasal-verbs-idioms',
    title: 'Phrasal Verbs & Everyday Idioms',
    category: 'vocabulary',
    subGroup: 'vocabulary-fluency',
    difficulty: 'intermediate',
    formula: 'Verb + Particle (give up, look after, figure out, come across)',
    shortRule: 'Phrasal verbs pair a common verb with a preposition/adverb to create a brand-new idiomatic meaning.',
    kidTip: '"Give up" doesn’t mean giving something upward — it means quitting! Never give up!',
    examples: [
      'Never give up when a grammar puzzle feels tricky.',
      'She came across a rare book while browsing the library.',
    ],
  },
  {
    slug: 'academic-vocabulary',
    title: 'Academic & IELTS Vocabulary',
    category: 'vocabulary',
    subGroup: 'vocabulary-fluency',
    difficulty: 'hard',
    formula: 'Precision • Collocations • Register • Hedging & Transition Words',
    shortRule: 'Upgrade everyday words into nuanced academic expressions for IELTS, TOEFL, and university essays.',
    kidTip: 'Level up simple words like "good" into "remarkable", "compelling", or "beneficial"!',
    examples: [
      'Mitigate (reduce severity): Policies can mitigate climate risks.',
      'Ubiquitous (everywhere): Digital learning tools have become ubiquitous.',
    ],
  },

  // ================= MASTER'S ADMISSION & ACADEMIC WRITING STRUCTURES =================
  {
    slug: 'sentence-structures-simple-compound-complex',
    title: 'Simple, Compound, Complex & Compound-Complex Sentences',
    category: 'writing',
    subGroup: 'advanced-syntax',
    difficulty: 'intermediate',
    formula: 'Simple (1 IC) • Compound (IC + FANBOYS + IC) • Complex (IC + DC) • Compound-Complex (2+ IC + 1+ DC)',
    shortRule: 'Mastering all four sentence architectures is essential for IELTS Band 7.5+, PTE Academic, and Master’s admission essays.',
    kidTip: 'Simple = 1 idea. Compound = 2 equal ideas glued with "and/but". Complex = 1 main idea + 1 helper idea with "because/although"!',
    examples: [
      'Simple: The research team analyzed the survey data.',
      'Compound: The university expanded its lab, and enrollment doubled.',
      'Complex: Although funding was limited, the team published breakthrough findings.',
      'Compound-Complex: Because AI is evolving rapidly, universities are updating curricula, and students must adapt continuously.',
    ],
  },
  {
    slug: 'inversion-cleft-sentences',
    title: 'Negative Inversion & Cleft Sentences (Band 8+)',
    category: 'grammar',
    subGroup: 'advanced-syntax',
    difficulty: 'hard',
    formula: 'Not only + Aux + S + V, but also... | Rarely / Seldom / Never + Aux + S + V | It is X that...',
    shortRule: 'Inversion and cleft structures create formal emphasis and syntactic variety prized in Master’s statements of purpose and IELTS/PTE.',
    kidTip: 'Flip the helper verb before the subject to sound like a university professor!',
    examples: [
      'Not only did she score 8.5 in IELTS, but she also earned a full Master’s scholarship.',
      'Rarely have we observed such rapid linguistic progress.',
      'It was consistent daily practice that transformed her fluency.',
    ],
  },
  {
    slug: 'participle-nominalization',
    title: 'Participle Clauses & Academic Nominalization',
    category: 'writing',
    subGroup: 'advanced-syntax',
    difficulty: 'hard',
    formula: 'V-ing / V3 Clause, Main Clause | Verb/Adj -> Noun Phrase (e.g. "analyze" -> "the analysis of")',
    shortRule: 'Condense wordy clauses into crisp, authoritative academic prose for Master’s theses, PTE Summarize Written Text, and IELTS Task 2.',
    kidTip: 'Turn action words into compact noun phrases to pack more meaning into fewer words!',
    examples: [
      'Having completed her bachelor’s degree, she applied for a Master’s in Data Science.',
      'Nominalized: The rapid urbanization of coastal cities has strained infrastructure.',
    ],
  },
  {
    slug: 'hedging-cohesion-ielts',
    title: 'Academic Hedging, Cohesion & IELTS/PTE/DET Precision',
    category: 'writing',
    subGroup: 'vocabulary-fluency',
    difficulty: 'hard',
    formula: 'Hedging: appears to, tends to, may indicate | Cohesion: Nevertheless, Consequently, Conversely',
    shortRule: 'Avoid absolute claims in academic writing and link paragraphs seamlessly using formal discourse markers.',
    kidTip: 'Use careful words like "likely" and "suggests" instead of "always" when writing essays!',
    examples: [
      'Empirical evidence suggests that bilingualism may enhance executive function.',
      'Tuition costs have risen; nevertheless, international applications continue to climb.',
    ],
  },
  {
    slug: 'question-formation-tags',
    title: 'Question Formation & Question Tags',
    category: 'grammar',
    subGroup: 'sentence-mechanics',
    difficulty: 'beginner',
    formula: 'Wh- + Aux + Subject + Main Verb | Positive Statement, Negative Tag?',
    shortRule: 'Form accurate Wh- questions, Yes/No questions, and conversational question tags across tenses.',
    kidTip: 'Flip the helper word before the person! "You are ready" -> "Are you ready?"',
    examples: [
      'Where did she submit her application?',
      'They have already completed the listening test, haven’t they?',
    ],
  },
  {
    slug: 'possessives-apostrophes',
    title: 'Possessives, Contractions & Apostrophes',
    category: 'grammar',
    subGroup: 'sentence-mechanics',
    difficulty: 'beginner',
    formula: 'Singular: student’s | Plural ending in -s: students’ | its (possessive) vs. it’s (it is)',
    shortRule: 'Distinguish singular/plural possession from contractions to eliminate common IELTS/PTE punctuation errors.',
    kidTip: '"It’s" always means "it is". Without the apostrophe, "its" shows belonging!',
    examples: [
      'The university’s research lab exceeded its annual target.',
      'The students’ essays were evaluated on four metrics.',
    ],
  },
  {
    slug: 'subjunctive-mood',
    title: 'Mandative Subjunctive & Formal Hypotheticals',
    category: 'grammar',
    subGroup: 'advanced-syntax',
    difficulty: 'hard',
    formula: 'insist / recommend / essential + that + Subject + Bare Infinitive (V1) | Were + Subject + to + V1',
    shortRule: 'Use the formal subjunctive mood in policy recommendations, Master’s proposals, and Band 8.5 academic prose.',
    kidTip: 'After "recommend that" or "insist that", keep the action word in its pure base form!',
    examples: [
      'The committee recommended that every candidate submit original transcripts.',
      'Were the university to expand scholarships, international diversity would rise.',
    ],
  },
];
