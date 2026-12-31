export type ExamName =
  | 'Duolingo English Test'
  | 'PTE Academic'
  | 'IELTS General Training'
  | 'TOEFL iBT';

export type TaskMode = 'choice' | 'fill' | 'writing' | 'speaking' | 'highlight';

export interface BlueprintSampleItem {
  id: string;
  prompt: string;
  passage?: string;
  audioScript?: string;
  imageUrl?: string;
  options?: string[];
  correctAnswer?: string;
  acceptedAnswers?: string[];
  tip: string;
}

export interface ExamTaskBlueprint {
  id: string;
  exam: ExamName;
  skill: 'Reading' | 'Listening' | 'Writing' | 'Speaking';
  name: string;
  officialCount?: string;
  mode: TaskMode;
  timedSeconds: number;
  instructions: string;
  strategy: string;
  workedExample: string;
  criteria: string;
  items: BlueprintSampleItem[];
}

export const DET_TASK_TYPES: ExamTaskBlueprint[] = [
  {
    id: 'det-read-select',
    exam: 'Duolingo English Test',
    skill: 'Reading',
    name: 'Read and Select',
    officialCount: '15–18 items',
    mode: 'choice',
    timedSeconds: 5,
    instructions: 'Decide within five seconds whether the word on screen is a real standard English word.',
    strategy: 'Scan suffixes (-tion, -able, -ous) and vowel pairs quickly; reject plausible nonwords with impossible endings.',
    workedExample: '"resilient" -> Yes (standard English adjective). "frandible" -> No (invented root).',
    criteria: 'Accuracy of lexical recognition under time pressure.',
    items: [
      { id: 'drs-1', prompt: 'Is "plausible" a real English word?', options: ['Yes', 'No'], correctAnswer: 'Yes', tip: 'Ends in standard -ible after a valid root.' },
      { id: 'drs-2', prompt: 'Is "verimount" a real English word?', options: ['Yes', 'No'], correctAnswer: 'No', tip: 'Invented blend not in standard dictionaries.' },
    ],
  },
  {
    id: 'det-fill-blanks',
    exam: 'Duolingo English Test',
    skill: 'Reading',
    name: 'Fill in the Blanks',
    officialCount: '6–9 items',
    mode: 'fill',
    timedSeconds: 20,
    instructions: 'Type the missing letters to complete one word fitting the sentence meaning and grammar.',
    strategy: 'Check part of speech first (verb tense, plural noun, preposition collocation), then fit starting letters.',
    workedExample: '"The team reached a co _ _ _ _ _ _ _ e after hours of discussion." -> "compromise".',
    criteria: 'Exact contextual spelling, collocation, and grammatical fit.',
    items: [
      {
        id: 'dfb-1',
        prompt: 'Complete the missing word (starts with rel_): "The new footbridge gave residents re _ _ _ _ _ e access across the monsoon river."',
        correctAnswer: 'reliable',
        acceptedAnswers: ['reliable'],
        tip: 'Think of an adjective meaning dependable.',
      },
    ],
  },
  {
    id: 'det-read-complete',
    exam: 'Duolingo English Test',
    skill: 'Reading',
    name: 'Read and Complete',
    officialCount: '3–6 passages',
    mode: 'fill',
    timedSeconds: 180,
    instructions: 'Read the short paragraph with partial word blanks and supply the completed missing word.',
    strategy: 'Read the opening sentence intact to establish topic and tense, then work clause by clause.',
    workedExample: '"Urban libraries now of _ _ _ digital borrowing." -> "offer".',
    criteria: 'Cloze accuracy, morphology, and academic cohesion.',
    items: [
      {
        id: 'drc-1',
        passage: 'Public transit schedules are being updated this autumn. Several early buses will de _ _ _ _ ten minutes sooner to match morning train connections.',
        prompt: 'Type the missing word from "de _ _ _ _" in the passage above.',
        correctAnswer: 'depart',
        acceptedAnswers: ['depart'],
        tip: 'Verb starting with de- meaning leave on schedule.',
      },
    ],
  },
  {
    id: 'det-listen-type',
    exam: 'Duolingo English Test',
    skill: 'Listening',
    name: 'Listen and Type',
    officialCount: '6–9 items',
    mode: 'fill',
    timedSeconds: 60,
    instructions: 'Listen to the spoken statement up to three times and type the complete English sentence.',
    strategy: 'Capture content nouns and verbs on pass 1, then check small articles, prepositions, and tense endings on replay.',
    workedExample: 'Audio: "All laboratory manuals remain beside the main noticeboard." -> check plural "manuals".',
    criteria: 'Word-aligned transcript accuracy (partial credit awarded per aligned word).',
    items: [
      {
        id: 'dlt-1',
        audioScript: 'Students should collect their updated timetables from the ground floor desk before Friday.',
        prompt: 'Listen carefully and type the exact sentence.',
        correctAnswer: 'Students should collect their updated timetables from the ground floor desk before Friday.',
        tip: 'Check plural nouns ("Students", "timetables") and spelling of "before".',
      },
    ],
  },
  {
    id: 'det-interactive-reading',
    exam: 'Duolingo English Test',
    skill: 'Reading',
    name: 'Interactive Reading',
    officialCount: '2 sets of 6 questions',
    mode: 'choice',
    timedSeconds: 420,
    instructions: 'Read a multi-paragraph academic passage and choose the main idea, highlighted detail, or best title.',
    strategy: 'Read surrounding sentences before choosing headings or selecting the single sentence proving a factual claim.',
    workedExample: 'When selecting "Identify the Idea", reject options that are too narrow (one anecdote) or invent claims.',
    criteria: 'Global comprehension, synthesis, and title accuracy.',
    items: [
      {
        id: 'dir-1',
        passage: 'Small municipal museums across South Asia have started digitising textile patterns donated by local weavers. Beyond preserving fading dyes, open catalogues help apprentice artisans compare regional stitches without travelling across borders.',
        prompt: 'Which title best fits this short extract?',
        options: [
          'Digitising Local Weaving Heritage for Artisans',
          'Closing Rural Museums to Cut City Budgets',
          'Replacing Handlooms with Heavy Factory Machines',
          'Why Indigo Dye Export Prices Doubled in Europe',
        ],
        correctAnswer: 'Digitising Local Weaving Heritage for Artisans',
        tip: 'Cover both key ideas: digital preservation and practical benefit for weavers.',
      },
    ],
  },
  {
    id: 'det-interactive-listening',
    exam: 'Duolingo English Test',
    skill: 'Listening',
    name: 'Interactive Listening',
    officialCount: '2 sets of 8–10 questions',
    mode: 'choice',
    timedSeconds: 240,
    instructions: 'Listen to a conversation turn, pick the best natural response or summary, and answer follow-up detail questions.',
    strategy: 'Track the speaker’s immediate goal or problem so your response solves it politely and concisely.',
    workedExample: 'If a classmate asks where the projector adapter went, reply with location/action rather than unrelated news.',
    criteria: 'Pragmatic turn coherence and accurate detail recall.',
    items: [
      {
        id: 'dil-1',
        audioScript: 'Excuse me, the seminar room booking system moved our Thursday debate to Room 204 because the roof technicians need access to Hall B.',
        prompt: 'Listen and choose the best response for the conversation:',
        options: [
          'Thanks for letting us know—I will message the team to meet in Room 204 on Thursday.',
          'I prefer apples over oranges before morning lectures.',
          'The roof was built forty years before Tuesday’s sports day.',
          'Why did you decide to study chemistry instead of history?',
        ],
        correctAnswer: 'Thanks for letting us know—I will message the team to meet in Room 204 on Thursday.',
        tip: 'Acknowledge the room change and action needed next.',
      },
    ],
  },
  {
    id: 'det-write-photo',
    exam: 'Duolingo English Test',
    skill: 'Writing',
    name: 'Write About the Photo',
    officialCount: '3 items',
    mode: 'writing',
    timedSeconds: 60,
    instructions: 'Write 2–4 detailed sentences describing the scene shown in the prompt.',
    strategy: 'State overall setting first, add foreground/background details, and use precise adjectives and verbs.',
    workedExample: '"In this outdoor market, a vendor arranges baskets of oranges while commuters pause along the footpath."',
    criteria: 'Lexical variety, grammatical accuracy, spatial detail, and clarity.',
    items: [
      {
        id: 'dwp-1',
        imageUrl: '/diagrams/pte-05.svg',
        prompt: 'Describe this visual scene in 2–4 clear British-English sentences (50+ words recommended).',
        tip: 'Mention the main figures/trends or objects clearly before speculating.',
      },
    ],
  },
  {
    id: 'det-interactive-writing',
    exam: 'Duolingo English Test',
    skill: 'Writing',
    name: 'Interactive Writing',
    officialCount: '1 set of 2 prompts',
    mode: 'writing',
    timedSeconds: 300,
    instructions: 'Write a 5-minute response to the initial prompt, then extend it with a counterargument or concrete recommendation.',
    strategy: 'Use clear topic sentences, transitions (However, Consequently), and proofread verb agreement in the final 30 seconds.',
    workedExample: 'Part 1: State position + two reasons. Part 2: Address one practical objection clearly.',
    criteria: 'Task development, coherence across both turns, grammatical range, and vocabulary.',
    items: [
      {
        id: 'diw-1',
        prompt: 'Part 1: Do community study centres help secondary learners more than individual laptops alone? Explain with examples, then address what makes a quiet space effective.',
        tip: 'Write at least 100 words overall covering both parts of the prompt.',
      },
    ],
  },
  {
    id: 'det-speak-photo',
    exam: 'Duolingo English Test',
    skill: 'Speaking',
    name: 'Speak About the Photo',
    officialCount: '1 item',
    mode: 'speaking',
    timedSeconds: 90,
    instructions: 'Record 30–90 seconds speaking smoothly about what is shown and what might happen next.',
    strategy: 'Move cleanly from overview -> foreground -> background -> atmosphere without long silent pauses.',
    workedExample: '"This scene shows two learners comparing notes at a wooden desk..."',
    criteria: 'Fluency, pronunciation clarity, grammatical accuracy, and lexical richness.',
    items: [
      {
        id: 'dsp-1',
        imageUrl: '/diagrams/pte-07.svg',
        prompt: 'Speak about the scene shown: describe the layout, activity, and possible context for at least 45 seconds.',
        tip: 'Record audio with your microphone (WebM/MP4 supported); review transcript only as backup.',
      },
    ],
  },
  {
    id: 'det-read-then-speak',
    exam: 'Duolingo English Test',
    skill: 'Speaking',
    name: 'Read, Then Speak',
    officialCount: '1 item',
    mode: 'speaking',
    timedSeconds: 90,
    instructions: 'Read the prompt card and record a spoken response answering every bullet point naturally.',
    strategy: 'Mental 20-second outline covering each bullet before pressing record; speak in full linked clauses.',
    workedExample: 'Hit all 3 bullets clearly: what happened, why it mattered, and what changed afterwards.',
    criteria: 'Relevance to every sub-question, fluency, discourse markers, and pronunciation.',
    items: [
      {
        id: 'drts-1',
        prompt: 'Describe a skill outside school that helped you at college or work.\n• How you first practised it\n• A moment it proved useful\n• Why you would recommend it to others',
        tip: 'Address every bullet point in natural connected speech.',
      },
    ],
  },
  {
    id: 'det-interactive-speaking',
    exam: 'Duolingo English Test',
    skill: 'Speaking',
    name: 'Interactive Speaking',
    officialCount: '1 set of 6–8 questions',
    mode: 'speaking',
    timedSeconds: 60,
    instructions: 'Respond aloud promptly as if conversing with an interviewer on everyday study/work choices.',
    strategy: 'Answer the direct question in your first sentence, then give one reason plus a brief concrete example.',
    workedExample: '"I usually study early in the morning because traffic is quiet; for instance, I read articles before 7 a.m."',
    criteria: 'Conversational responsiveness, coherence, lexical flexibility, and clear speech.',
    items: [
      {
        id: 'dis-1',
        audioScript: 'How do you usually decide whether to study alone or with a group before an important exam?',
        prompt: 'Listen or read the interviewer’s follow-up, then record your 30–45 second spoken reply.',
        tip: 'Avoid single-word answers; give reason + concrete habit.',
      },
    ],
  },
  {
    id: 'det-writing-sample',
    exam: 'Duolingo English Test',
    skill: 'Writing',
    name: 'Writing Sample',
    officialCount: '1 item (5 min)',
    mode: 'writing',
    timedSeconds: 300,
    instructions: 'Write a polished 100–160 word response within five minutes; universities may view this sample directly.',
    strategy: 'Spend 30 seconds outlining intro, two developed points, and a concise wrap-up sentence.',
    workedExample: 'Balance clear examples with accurate spelling and punctuation.',
    criteria: 'Depth of argument, grammatical control, and lexical precision.',
    items: [
      {
        id: 'dws-1',
        prompt: 'Some towns invest heavily in new sports halls while cutting funding for neighbourhood libraries. Which facility offers stronger long-term value? Justify your choice.',
        tip: 'Stay clear of memorised clichés; use specific local or civic examples.',
      },
    ],
  },
  {
    id: 'det-speaking-sample',
    exam: 'Duolingo English Test',
    skill: 'Speaking',
    name: 'Speaking Sample',
    officialCount: '1 item (3 min)',
    mode: 'speaking',
    timedSeconds: 180,
    instructions: 'Record a 1–3 minute extended spoken response on the prompt topic (recorded audio preferred).',
    strategy: 'Structure aloud: thesis stance -> two illustrative points -> balanced caveat -> conclusion.',
    workedExample: '"In my view, practical apprenticeships strengthen careers because..."',
    criteria: 'Sustained coherence over 1–3 minutes, natural pacing, and clear articulation.',
    items: [
      {
        id: 'dss-1',
        prompt: 'Talk for 1 to 3 minutes about a practical change in transport or education that would improve daily life in your city or town.',
        tip: 'Keep a steady calm pace and give clear specific examples.',
      },
    ],
  },
];

export const PTE_TASK_TYPES: ExamTaskBlueprint[] = [
  // Part 1: Speaking & Writing (9 types)
  {
    id: 'pte-read-aloud',
    exam: 'PTE Academic',
    skill: 'Speaking',
    name: 'Read Aloud',
    mode: 'speaking',
    timedSeconds: 40,
    instructions: 'Read the short academic text aloud naturally once recording begins.',
    strategy: 'Chunk phrases at commas/prepositions; keep steady rhythm rather than rushing.',
    workedExample: 'Pause briefly at commas and stress content nouns and contrast words.',
    criteria: 'Content word accuracy, oral fluency, and pronunciation clarity.',
    items: [
      {
        id: 'pra-1',
        prompt: 'Read aloud clearly: "Coastal wetlands buffer settlements against storm surges while filtering agricultural runoff before it reaches deeper marine habitats."',
        tip: 'Articulate final consonants (-s, -ed) cleanly without stopping mid-phrase.',
      },
    ],
  },
  {
    id: 'pte-repeat-sentence',
    exam: 'PTE Academic',
    skill: 'Speaking',
    name: 'Repeat Sentence',
    mode: 'speaking',
    timedSeconds: 15,
    instructions: 'Listen to one spoken sentence and repeat it aloud word for word.',
    strategy: 'Visualise meaning chunks instead of isolated syllables so short memory holds the whole clause.',
    workedExample: 'Group "The research seminar / has been rescheduled / to Wednesday morning."',
    criteria: 'Exact sequence recall, natural intonation, and smooth delivery.',
    items: [
      {
        id: 'prs-1',
        audioScript: 'Students submitting dissertations after Friday must complete a short extension form online.',
        prompt: 'Listen once and repeat the exact sentence into your microphone.',
        tip: 'Do not hesitate long before speaking; start calmly once audio ends.',
      },
    ],
  },
  {
    id: 'pte-describe-image',
    exam: 'PTE Academic',
    skill: 'Speaking',
    name: 'Describe Image',
    mode: 'speaking',
    timedSeconds: 40,
    instructions: 'Examine the chart or diagram and summarise its title, extremes, main trend, and implication in 40 seconds.',
    strategy: 'Use a steady 4-step template: title/axes -> highest figure -> lowest/trend -> short conclusion.',
    workedExample: '"This chart compares seasonal enrolment across four terms, peaking sharply in autumn..."',
    criteria: 'Key quantitative content, fluency (no long silences), and pronunciation.',
    items: [
      {
        id: 'pdi-1',
        imageUrl: '/diagrams/pte-01.svg',
        prompt: 'Describe the main relationships and extremes shown in this diagram in ~35 seconds.',
        tip: 'Finish before the 40-second cutoff with a complete concluding clause.',
      },
    ],
  },
  {
    id: 'pte-retell-lecture',
    exam: 'PTE Academic',
    skill: 'Speaking',
    name: 'Retell Lecture',
    mode: 'speaking',
    timedSeconds: 40,
    instructions: 'Listen to the short lecture and retell its central argument and key examples in your own words.',
    strategy: 'Note 4–5 keywords (topic, shift, cause, example) while listening; avoid transcribing full sentences.',
    workedExample: '"The lecturer explained how micro-grid storage reduces rural outages by..."',
    criteria: 'Academic gist coverage, fluent delivery, and accurate pronunciation.',
    items: [
      {
        id: 'prl-1',
        audioScript: 'Many heritage timber buildings survive earthquakes when traditional pegged joints flex slightly rather than snapping rigidly like unreinforced concrete.',
        prompt: 'Listen and orally summarise the lecture’s main mechanism and takeaway in 30–40 seconds.',
        tip: 'Mention both traditional pegged flexibility and why rigid concrete behaves differently.',
      },
    ],
  },
  {
    id: 'pte-answer-short-question',
    exam: 'PTE Academic',
    skill: 'Speaking',
    name: 'Answer Short Question',
    mode: 'speaking',
    timedSeconds: 10,
    instructions: 'Listen to the general academic question and speak a direct one- or few-word answer.',
    strategy: 'Keep answers crisp without unnecessary preamble.',
    workedExample: '"What instrument measures atmospheric pressure?" -> "A barometer."',
    criteria: 'Direct factual lexical accuracy.',
    items: [
      {
        id: 'pasq-1',
        audioScript: 'What do we call a list of sources placed at the end of an academic paper?',
        prompt: 'Speak your short answer aloud (or type if mic unavailable).',
        correctAnswer: 'bibliography',
        acceptedAnswers: ['bibliography', 'references', 'reference list'],
        tip: 'One accurate noun phrase is sufficient.',
      },
    ],
  },
  {
    id: 'pte-summarize-group-discussion',
    exam: 'PTE Academic',
    skill: 'Speaking',
    name: 'Summarize Group Discussion',
    mode: 'speaking',
    timedSeconds: 70,
    instructions: 'Listen to multiple speakers discussing a topic, identify points of agreement and disagreement, and deliver a clear oral summary.',
    strategy: 'Track each speaker’s stance (A proposes X; B raises cost concern; both agree on pilot study).',
    workedExample: '"The three speakers debated longer library hours; whereas Priya stressed lighting costs, Omar supported a two-week trial."',
    criteria: 'Balanced capture of multiple viewpoints, coherence, fluency, and pronunciation.',
    items: [
      {
        id: 'psgd-1',
        audioScript: 'Maya: Keeping the campus clinic open till eight helps evening learners. Dev: True, though overtime pay could strain our quarterly budget. Maya: A two-month Tuesday-Thursday pilot would show real demand before committing.',
        prompt: 'Listen to the group exchange and orally summarise each speaker’s point and their proposed compromise.',
        tip: 'Include both speakers’ perspectives and the compromise.',
      },
    ],
  },
  {
    id: 'pte-respond-to-situation',
    exam: 'PTE Academic',
    skill: 'Speaking',
    name: 'Respond to a Situation',
    mode: 'speaking',
    timedSeconds: 40,
    instructions: 'Read/listen to an everyday or workplace dilemma and record an appropriate polite spoken response addressing every detail.',
    strategy: 'Check who you are speaking to (tutor, landlord, classmate) to set polite register immediately.',
    workedExample: '"Hello Professor, thank you for meeting; unfortunately our lab sample arrived late, so may we submit Friday?"',
    criteria: 'Functional appropriateness, register control, completeness, and spoken fluency.',
    items: [
      {
        id: 'prts-1',
        prompt: 'Situation: You arranged a study group in Library Room 3 at 4:00 p.m., but staff accidentally double-booked it for a guest lecture. Speak politely to the librarian to request an alternative quiet room.',
        tip: 'Greet politely, explain the booking briefly, and make a clear request.',
      },
    ],
  },
  {
    id: 'pte-summarize-written-text',
    exam: 'PTE Academic',
    skill: 'Writing',
    name: 'Summarize Written Text',
    mode: 'writing',
    timedSeconds: 600,
    instructions: 'Write ONE grammatical sentence of 5–75 words capturing the entire passage’s main argument.',
    strategy: 'Combine main claim + supporting factor + qualifier using semicolons or relative clauses in a single sentence ending with one full stop.',
    workedExample: '"Although remote seminars widen geographic access, steady participation depends on stable power and structured peer feedback."',
    criteria: 'One-sentence constraint (5–75 words), content capture, grammar, and vocabulary.',
    items: [
      {
        id: 'pswt-1',
        passage: 'Municipal bike-share schemes often start strongly around flat central squares before stalling in outer suburbs. Riders rarely avoid bicycles because of cost; instead, disconnected kerbs and missing shade trees turn short afternoon errands into stressful journeys. Planning continuous shaded paths yields steadier daily adoption.',
        prompt: 'Summarise this passage in ONE single sentence between 5 and 75 words.',
        tip: 'Check word count and ensure only one sentence-ending full stop appears.',
      },
    ],
  },
  {
    id: 'pte-write-essay',
    exam: 'PTE Academic',
    skill: 'Writing',
    name: 'Write Essay',
    mode: 'writing',
    timedSeconds: 1200,
    instructions: 'Write a 200–300 word argumentative essay responding clearly to the prompt.',
    strategy: 'Four concise paragraphs: concise thesis intro -> argument 1 -> argument 2/counterpoint -> brief conclusion.',
    workedExample: 'Keep length tightly between 200 and 300 words with varied formal syntax.',
    criteria: 'Content relevance, 200–300 word format, development, grammar, spelling, and vocabulary.',
    items: [
      {
        id: 'pwe-1',
        prompt: 'Should university undergraduate courses require at least one semester of community fieldwork regardless of major? Write 200–300 words giving clear reasons and examples.',
        tip: 'Keep word count comfortably within 200–300 words and proofread UK/US spelling consistency.',
      },
    ],
  },
  // Part 2: Reading (5 types)
  {
    id: 'pte-rw-fill-blanks',
    exam: 'PTE Academic',
    skill: 'Reading',
    name: 'Reading and Writing: Fill in the Blanks',
    mode: 'choice',
    timedSeconds: 120,
    instructions: 'Choose the word that fits both meaning and grammatical collocation in the blank.',
    strategy: 'Look directly left/right for prepositions, voice, or academic collocations ("mitigate risks", "conducive to").',
    workedExample: '"The data was ___ from three coastal stations." -> "collected".',
    criteria: 'Lexical-grammatical precision.',
    items: [
      {
        id: 'prwfb-1',
        prompt: 'Select the best option: "Clear labelling helps consumers ___ unnecessary sugar before purchasing packaged drinks."',
        options: ['avoid', 'avert', 'insist', 'emerge'],
        correctAnswer: 'avoid',
        tip: '"avoid + noun" is the natural collocation here.',
      },
    ],
  },
  {
    id: 'pte-mcq-multi-read',
    exam: 'PTE Academic',
    skill: 'Reading',
    name: 'Multiple Choice, Multiple Answers (Reading)',
    mode: 'choice',
    timedSeconds: 120,
    instructions: 'Identify statements directly supported by the reading passage.',
    strategy: 'Check every option independently against explicit evidence; avoid over-generalising qualifiers like "always".',
    workedExample: 'Eliminate options that reverse cause and effect.',
    criteria: 'Accurate text verification.',
    items: [
      {
        id: 'pmcmr-1',
        passage: 'Glacier-fed irrigation canals in Mustafa’s valley rely on winter snowfall rather than erratic spring cloudbursts. When winter snowfall drops, farmers share water on strict twelve-day rotations to keep orchard roots moist until monsoon clouds arrive.',
        prompt: 'Which statement accurately matches the passage?',
        options: [
          'Farmers regulate canal turns during dry winters to sustain fruit trees until monsoon rains.',
          'Spring cloudbursts provide the steadiest year-round canal flow.',
          'All orchards in the valley were replaced by greenhouses last winter.',
          'Twelve-day rotations doubled average winter snowfall amounts.',
        ],
        correctAnswer: 'Farmers regulate canal turns during dry winters to sustain fruit trees until monsoon rains.',
        tip: 'Match "strict twelve-day rotations" -> "regulate canal turns".',
      },
    ],
  },
  {
    id: 'pte-reorder-paragraphs',
    exam: 'PTE Academic',
    skill: 'Reading',
    name: 'Re-order Paragraphs',
    mode: 'choice',
    timedSeconds: 150,
    instructions: 'Determine which sentence logically opens or correctly continues the cohesive paragraph.',
    strategy: 'Find the topic sentence without backward pronouns ("these", "however"), then link pronoun references.',
    workedExample: '"Researchers tagged sparrows..." introduces the noun before "These birds..." refers back to it.',
    criteria: 'Cohesion and discourse progression.',
    items: [
      {
        id: 'prp-1',
        prompt: 'Sentences: (A) Consequently, waiting times fell by half within two weeks. (B) The clinic replaced paper forms with a triage desk last May. (C) Nurses now sort urgent cases within three minutes of arrival. Which order is logical?',
        options: ['B -> C -> A', 'A -> B -> C', 'C -> A -> B', 'A -> C -> B'],
        correctAnswer: 'B -> C -> A',
        tip: 'B introduces the May reform, C describes how it operates, A states the outcome ("Consequently").',
      },
    ],
  },
  {
    id: 'pte-read-fill-blanks',
    exam: 'PTE Academic',
    skill: 'Reading',
    name: 'Fill in the Blanks (Reading)',
    mode: 'fill',
    timedSeconds: 120,
    instructions: 'Supply the exact academic word fitting the context.',
    strategy: 'Check singular/plural and subject-verb clues.',
    workedExample: '"Careful ___ of samples prevents contamination." -> "storage".',
    criteria: 'Contextual vocabulary accuracy.',
    items: [
      {
        id: 'prfb-1',
        prompt: 'Choose from [preserve / exhaust / complicate]: "Stone terraces help ___ mountain topsoil during heavy summer rain."',
        correctAnswer: 'preserve',
        acceptedAnswers: ['preserve'],
        tip: 'Terraces prevent erosion, so they preserve soil.',
      },
    ],
  },
  {
    id: 'pte-mcq-single-read',
    exam: 'PTE Academic',
    skill: 'Reading',
    name: 'Multiple Choice, Single Answer (Reading)',
    mode: 'choice',
    timedSeconds: 90,
    instructions: 'Select the single option that best answers the comprehension question.',
    strategy: 'Verify author purpose and avoid extreme claims.',
    workedExample: 'Locate the main sentence directly addressing the question stem.',
    criteria: 'Detailed reading accuracy.',
    items: [
      {
        id: 'pmcsr-1',
        passage: 'Although solar water heaters cost more upfront than electric rods, households report recovering the price difference within three winters of steady hot water.',
        prompt: 'Why do households still adopt solar water heaters despite initial cost?',
        options: [
          'Operating savings offset the initial purchase price within a few winters.',
          'Electric rods are banned across all residential towns.',
          'Solar panels operate only during rainy nights.',
          'Manufacturers refund 100% of every heater after one year.',
        ],
        correctAnswer: 'Operating savings offset the initial purchase price within a few winters.',
        tip: '"Recovering the price difference" = offsetting initial cost through savings.',
      },
    ],
  },
  // Part 3: Listening (8 types)
  {
    id: 'pte-summarize-spoken-text',
    exam: 'PTE Academic',
    skill: 'Listening',
    name: 'Summarize Spoken Text',
    mode: 'writing',
    timedSeconds: 600,
    instructions: 'Listen to the brief spoken talk and write a 50–70 word summary.',
    strategy: 'Focus on central thesis plus two concrete supporting details; keep length cleanly within 50–70 words.',
    workedExample: 'Mention core subject, key contrast/result, and concluding implication.',
    criteria: 'Content coverage, 50–70 word limit, form, grammar, vocabulary, spelling.',
    items: [
      {
        id: 'psst-1',
        audioScript: 'Urban heat islands occur when dark asphalt absorbs sunlight all afternoon and releases heat slowly after sunset. Adding pocket parks and pale roof coatings lowers evening street temperatures by several degrees, easing strain on neighbourhood power grids.',
        prompt: 'Listen to the short talk and write a concise summary in 50–70 words.',
        tip: 'Capture cause (dark asphalt absorbing heat) and practical mitigation (parks, pale roofs, reduced grid strain).',
      },
    ],
  },
  {
    id: 'pte-mcq-multi-listen',
    exam: 'PTE Academic',
    skill: 'Listening',
    name: 'Multiple Choice, Multiple Answers (Listening)',
    mode: 'choice',
    timedSeconds: 60,
    instructions: 'Listen carefully and choose the option strictly supported by the recording.',
    strategy: 'Listen for qualifiers ("partially", "only after") because distractors exaggerate frequency or scope.',
    workedExample: 'Reject statements that flip cause and outcome.',
    criteria: 'Accurate auditory inference and detail discrimination.',
    items: [
      {
        id: 'pmcml-1',
        audioScript: 'Library study booths open at 7:00 a.m., though bookings require a student card rather than paper slips since September.',
        prompt: 'Which detail from the audio is accurate?',
        options: [
          'Students now need their student card rather than paper slips to book booths.',
          'Study booths close permanently before 7:00 a.m.',
          'Paper slips became mandatory last September.',
          'Only librarians may enter study booths after lunch.',
        ],
        correctAnswer: 'Students now need their student card rather than paper slips to book booths.',
        tip: 'Notice the contrast marker "rather than".',
      },
    ],
  },
  {
    id: 'pte-listen-fill-blanks',
    exam: 'PTE Academic',
    skill: 'Listening',
    name: 'Fill in the Blanks (Listening)',
    mode: 'fill',
    timedSeconds: 60,
    instructions: 'Listen and supply the exact missing spoken word in the transcript.',
    strategy: 'Follow the text visually slightly ahead of the missing gap and verify spelling after audio ends.',
    workedExample: 'Watch out for double consonants and -ed/-s suffixes.',
    criteria: 'Exact listening & spelling match.',
    items: [
      {
        id: 'plfb-1',
        audioScript: 'Early botanists sketched mountain orchids carefully to record leaf patterns before winter frost.',
        prompt: 'Transcript: "Early botanists sketched mountain orchids carefully to record leaf ___ before winter frost." Type the missing word.',
        correctAnswer: 'patterns',
        acceptedAnswers: ['patterns'],
        tip: 'Listen for the plural -s ending.',
      },
    ],
  },
  {
    id: 'pte-highlight-correct-summary',
    exam: 'PTE Academic',
    skill: 'Listening',
    name: 'Highlight Correct Summary',
    mode: 'choice',
    timedSeconds: 90,
    instructions: 'Listen to the short talk and pick the paragraph that best summarises it without adding unstated claims.',
    strategy: 'Note main conclusion while listening before reading long answer options.',
    workedExample: 'Check whether an option matches BOTH the cause and final conclusion.',
    criteria: 'Integrated listening & reading gist discrimination.',
    items: [
      {
        id: 'phcs-1',
        audioScript: 'Seed banks once stored crops inside warm vaults that required constant cooling fuel. Today high-altitude sites take advantage of natural alpine chill, cutting energy bills and keeping backup seeds viable for decades.',
        prompt: 'Choose the best summary of what you heard:',
        options: [
          'High-altitude seed banks use cold mountain air to preserve seeds reliably at lower energy cost than fuel-cooled warm vaults.',
          'All agricultural seed banks have ceased operations due to electricity shortages.',
          'Warm lowland vaults keep seeds viable longer than mountain facilities.',
          'Mountain frost destroyed most backup crops stored before this decade.',
        ],
        correctAnswer: 'High-altitude seed banks use cold mountain air to preserve seeds reliably at lower energy cost than fuel-cooled warm vaults.',
        tip: 'Eliminate summaries reversing warm vs cold efficiency.',
      },
    ],
  },
  {
    id: 'pte-mcq-single-listen',
    exam: 'PTE Academic',
    skill: 'Listening',
    name: 'Multiple Choice, Single Answer (Listening)',
    mode: 'choice',
    timedSeconds: 60,
    instructions: 'Listen and select the single accurate answer.',
    strategy: 'Focus on the question stem first so your ear listens for that exact reason/detail.',
    workedExample: 'Listen carefully when speakers self-correct earlier times/locations.',
    criteria: 'Auditory comprehension.',
    items: [
      {
        id: 'pmcsl-1',
        audioScript: 'Wait, check the notice again—the architecture tour won’t meet at the fountain because of paving works; gather beside the west gate instead.',
        prompt: 'Where should visitors gather for the tour?',
        options: ['The west gate', 'The central fountain', 'The south car park', 'The main auditorium'],
        correctAnswer: 'The west gate',
        tip: 'Self-correction "instead" marks the real location.',
      },
    ],
  },
  {
    id: 'pte-select-missing-word',
    exam: 'PTE Academic',
    skill: 'Listening',
    name: 'Select Missing Word',
    mode: 'choice',
    timedSeconds: 45,
    instructions: 'Predict the final word or phrase replaced by a beep at the end of the talk.',
    strategy: 'Follow logical direction ("Although early trials failed, revised software later brought...") -> positive noun.',
    workedExample: 'Match discourse direction (contrast vs confirmation).',
    criteria: 'Predictive semantic & grammatical listening.',
    items: [
      {
        id: 'psmw-1',
        audioScript: 'At first farmers worried terraced gardens would collapse in heavy rain; however, woven bamboo walls provided remarkable [BEEP].',
        prompt: 'Which ending best completes the final beep?',
        options: ['stability', 'flooding', 'confusion', 'wastage'],
        correctAnswer: 'stability',
        tip: '"However" reverses the worry of collapse into durability/stability.',
      },
    ],
  },
  {
    id: 'pte-highlight-incorrect-words',
    exam: 'PTE Academic',
    skill: 'Listening',
    name: 'Highlight Incorrect Words',
    mode: 'highlight',
    timedSeconds: 60,
    instructions: 'Compare the spoken audio against the displayed sentence and identify the single altered word in the transcript.',
    strategy: 'Track syllables as the audio plays rather than reading silently at your own speed.',
    workedExample: 'Audio says "modest budget"; screen shows "massive budget" -> select "massive".',
    criteria: 'Phonemic listening precision vs written transcript.',
    items: [
      {
        id: 'phiw-1',
        audioScript: 'Local commuters welcomed the cleaner electric buses running along the northern ring road.',
        prompt: 'Displayed transcript: "Local commuters welcomed the noisier electric buses running along the northern ring road." Which word in the transcript differs from the audio?',
        options: ['noisier', 'electric', 'northern', 'commuters'],
        correctAnswer: 'noisier',
        tip: 'Audio said "cleaner", transcript prints "noisier".',
      },
    ],
  },
  {
    id: 'pte-write-from-dictation',
    exam: 'PTE Academic',
    skill: 'Listening',
    name: 'Write from Dictation',
    mode: 'fill',
    timedSeconds: 60,
    instructions: 'Listen once and type the spoken sentence accurately.',
    strategy: 'Type key content words rapidly, then verify function words and plural/past endings.',
    workedExample: '"Field trips remain optional during the first semester."',
    criteria: 'Word-for-word aligned score (longest common subsequence partial credit).',
    items: [
      {
        id: 'pwfd-1',
        audioScript: 'Every research proposal needs clear ethical approval before interviews start.',
        prompt: 'Listen once and type the exact sentence.',
        correctAnswer: 'Every research proposal needs clear ethical approval before interviews start.',
        tip: 'Check spelling of "proposal", "ethical", and final "start".',
      },
    ],
  },
];

export const IELTS_GT_TASK_TYPES: ExamTaskBlueprint[] = [
  {
    id: 'igt-listening',
    exam: 'IELTS General Training',
    skill: 'Listening',
    name: 'Listening (Mixed Formats)',
    mode: 'choice',
    timedSeconds: 600,
    instructions: 'Listen carefully and answer social/workplace multiple-choice and detail questions.',
    strategy: 'Underline keywords before playing and listen for corrected numbers, fees, or room names.',
    workedExample: 'Check whether a speaker corrects "Wednesday" to "Thursday" later in the dialogue.',
    criteria: 'Raw score + unofficial IELTS band range (mixed completion & MCQ).',
    items: [
      {
        id: 'igt-l1',
        audioScript: 'Welcome to Pokhara Sports Hub. Standard locker hire is normally 400 rupees per visit, though members holding a student pass pay only 250 rupees if they book before midday.',
        prompt: 'How much does a student pass holder pay for locker hire booked at 10:30 a.m.?',
        options: ['250 rupees', '400 rupees', '650 rupees', 'Free with zero charge'],
        correctAnswer: '250 rupees',
        tip: '10:30 a.m. qualifies as before midday -> student rate.',
      },
    ],
  },
  {
    id: 'igt-reading-tfng',
    exam: 'IELTS General Training',
    skill: 'Reading',
    name: 'Reading (True / False / Not Given & Workplace Texts)',
    mode: 'choice',
    timedSeconds: 900,
    instructions: 'Read workplace handbooks and general notices; decide True, False, or Not Given.',
    strategy: 'False means the text directly contradicts the statement; Not Given means the detail is simply unmentioned.',
    workedExample: 'If a handbook specifies safety boots in the warehouse without mentioning gloves, "Gloves are free" is Not Given.',
    criteria: 'Factual alignment with GT everyday & workplace texts.',
    items: [
      {
        id: 'igt-r1',
        passage: 'EMPLOYEE LEAVE HANDBOOK: Full-time staff accrue 18 paid annual leave days per year. Leave requests exceeding three consecutive days must be submitted to your supervisor at least ten working days in advance.',
        prompt: 'Statement: "Part-time staff receive 18 paid annual leave days per year." True, False, or Not Given?',
        options: ['True', 'False', 'Not Given'],
        correctAnswer: 'Not Given',
        tip: 'The rule only specifies full-time staff; part-time entitlement is not mentioned.',
      },
    ],
  },
  {
    id: 'igt-writing-letter',
    exam: 'IELTS General Training',
    skill: 'Writing',
    name: 'GT Writing Task 1 · Letter + Task 2 Essay',
    mode: 'writing',
    timedSeconds: 3600,
    instructions: 'Write a 150-word letter matching the required register (Task 1) followed by a 250-word essay (Task 2).',
    strategy: 'Cover every bullet point in Task 1 explicitly and keep register consistent ("Dear Sir or Madam" -> "Yours faithfully"; named colleague -> "Yours sincerely").',
    workedExample: 'Open a semi-formal complaint calmly stating purpose in sentence 1.',
    criteria: 'Task achievement/response, coherence & cohesion, lexical resource, grammatical range (Task 2 weighted 2x).',
    items: [
      {
        id: 'igt-w1',
        prompt: 'Task 1 (~150 words): You attended a weekend computer workshop at a community centre, but the projector failed twice and handouts were missing. Write to the organiser explaining what happened, why it affected your learning, and what resolution you suggest.\n\nTask 2 (~250 words): Some employers now allow remote work three days per week. Do the advantages outweigh the disadvantages?',
        tip: 'Clearly label Task 1 and Task 2 in your response.',
      },
    ],
  },
  {
    id: 'igt-speaking-interview',
    exam: 'IELTS General Training',
    skill: 'Speaking',
    name: 'GT Speaking · Interview, Long Turn & Discussion',
    mode: 'speaking',
    timedSeconds: 840,
    instructions: 'Record your spoken answers covering familiar Part 1 questions, a 2-minute Part 2 cue card, and Part 3 abstract discussion.',
    strategy: 'Use natural stories and examples in Part 2 rather than memorised scripts, then widen to general society in Part 3.',
    workedExample: 'Start Part 2 cleanly: "I’d like to talk about a neighbourhood market I visit each week..."',
    criteria: 'Fluency and coherence, lexical resource, grammatical range and accuracy, pronunciation.',
    items: [
      {
        id: 'igt-s1',
        prompt: 'Part 1: What part of your daily routine do you enjoy most?\nPart 2 Cue Card: Describe a local community event you attended recently (where it was, who attended, what happened, and why people enjoyed it).\nPart 3: Why do public festivals still matter in fast-growing cities?',
        tip: 'Record with the microphone button so acoustic fluency and pronunciation are captured.',
      },
    ],
  },
];

export const TOEFL_TASK_TYPES: ExamTaskBlueprint[] = [
  {
    id: 'toefl-complete-words',
    exam: 'TOEFL iBT',
    skill: 'Reading',
    name: 'Complete the Words',
    mode: 'fill',
    timedSeconds: 90,
    instructions: 'Supply the second half of partially deleted words in a short paragraph.',
    strategy: 'Verify verb agreement and singular/plural nouns against the subject earlier in the sentence.',
    workedExample: '"Eco_ _ _ _ _ _ _ (Ecosystems) adapt slowly to temperature shifts."',
    criteria: 'Lexical-grammatical precision (1–6 CEFR scale).',
    items: [
      {
        id: 'tcw-1',
        passage: 'Marine biologists noticed coral polyps re _ _ _ _ _ _ ng faster along sheltered reefs where water stays clear.',
        prompt: 'Complete the partial word "re _ _ _ _ _ _ ng" (meaning healing/getting better).',
        correctAnswer: 'recovering',
        acceptedAnswers: ['recovering'],
        tip: '-ing participle after "noticed ...".',
      },
    ],
  },
  {
    id: 'toefl-daily-life',
    exam: 'TOEFL iBT',
    skill: 'Reading',
    name: 'Read in Daily Life',
    mode: 'choice',
    timedSeconds: 90,
    instructions: 'Read a campus notice, menu, or email and answer accurately.',
    strategy: 'Check exceptions ("except", "unless", "after 5 p.m.").',
    workedExample: 'Verify pickup hours vs return desk rules.',
    criteria: 'Practical reading accuracy.',
    items: [
      {
        id: 'tdl-1',
        passage: 'Notice: Shuttle Bus Route C pauses between 12:30 p.m. and 1:15 p.m. for driver lunch. During that window, Route B still stops outside the Science Block.',
        prompt: 'Which bus serves the Science Block at 12:50 p.m.?',
        options: ['Route B', 'Route C', 'Both Route B and Route C', 'No buses run at 12:50 p.m.'],
        correctAnswer: 'Route B',
        tip: 'Route C pauses, whereas Route B keeps stopping there.',
      },
    ],
  },
  {
    id: 'toefl-academic-passage',
    exam: 'TOEFL iBT',
    skill: 'Reading',
    name: 'Read an Academic Passage',
    mode: 'choice',
    timedSeconds: 180,
    instructions: 'Read the short ~200-word university passage and answer inference/purpose questions.',
    strategy: 'Check how each sentence relates to the author’s thesis.',
    workedExample: 'Eliminate options that overstate correlation as certainty.',
    criteria: 'Academic comprehension & synthesis.',
    items: [
      {
        id: 'tap-1',
        passage: 'Early astronomers mapped lunar craters using brass telescopes prone to thermal expansion during cold desert nights. Consequently, subtle shifts in focal length slightly stretched east-west measurements until mirror coatings stabilised in the twentieth century.',
        prompt: 'Why were early east-west crater measurements stretched?',
        options: [
          'Temperature drops altered metal telescope dimensions and shifted focus.',
          'Desert storms damaged every mirror coating before midnight.',
          'Astronomers intentionally doubled measurements for royal maps.',
          'Lunar craters physically expanded over three decades.',
        ],
        correctAnswer: 'Temperature drops altered metal telescope dimensions and shifted focus.',
        tip: 'Connect "thermal expansion during cold desert nights" with focal length shifts.',
      },
    ],
  },
  {
    id: 'toefl-listen-choose-response',
    exam: 'TOEFL iBT',
    skill: 'Listening',
    name: 'Listen and Choose a Response',
    mode: 'choice',
    timedSeconds: 45,
    instructions: 'Hear a spoken remark (hidden text) and pick the natural conversational reply.',
    strategy: 'Match register and implied intent (request, apology, clarification).',
    workedExample: '"Have you saved a backup copy of those lab slides?" -> "Yes, there’s a copy on my USB drive."',
    criteria: 'Auditory pragmatic competence.',
    items: [
      {
        id: 'tlcr-1',
        audioScript: 'Do you happen to know whether Dr Gurung’s office hours moved to the third floor?',
        prompt: 'Listen and select the most natural reply:',
        options: [
          'Yes, her new office is Room 312 across from the staircase.',
          'Her textbook was printed in third edition paper.',
          'I usually drink tea on the third floor roof garden.',
          'No, I went to sleep after midnight yesterday.',
        ],
        correctAnswer: 'Yes, her new office is Room 312 across from the staircase.',
        tip: 'Directly confirm location/room number.',
      },
    ],
  },
  {
    id: 'toefl-listen-conversation-talk',
    exam: 'TOEFL iBT',
    skill: 'Listening',
    name: 'Listen to a Conversation, Announcement & Academic Talk',
    mode: 'choice',
    timedSeconds: 180,
    instructions: 'Listen to campus announcements or short lectures and identify key conclusions or exceptions.',
    strategy: 'Focus on "mainly because", "however", and action steps.',
    workedExample: 'Notice announcements often restrict eligibility by date or department.',
    criteria: 'Campus & lecture listening precision.',
    items: [
      {
        id: 'tlct-1',
        audioScript: 'Good morning everyone. Due to library carpet installation on Level 2, study carrels there are closed on Saturday morning; however, Level 3 quiet tables and printing stations remain open as usual.',
        prompt: 'Where can students still print documents on Saturday morning?',
        options: ['Level 3', 'Level 2 carrels', 'Outside the car park', 'Print services are completely closed'],
        correctAnswer: 'Level 3',
        tip: 'Notice "remain open as usual" refers to Level 3.',
      },
    ],
  },
  {
    id: 'toefl-build-sentence',
    exam: 'TOEFL iBT',
    skill: 'Writing',
    name: 'Build a Sentence',
    mode: 'fill',
    timedSeconds: 60,
    instructions: 'Arrange the phrases cleanly into a grammatical indirect question or formal clause.',
    strategy: 'Inside indirect questions ("Could you tell me..."), put subject before verb (no do/does inversion).',
    workedExample: '"Could you let me know | when the seminar | starts?"',
    criteria: 'Syntactic word-order accuracy.',
    items: [
      {
        id: 'tbs-1',
        prompt: 'Type the complete grammatical sentence using these chunks: [Could you tell me] [where] [the registration desk] [is located]?',
        correctAnswer: 'Could you tell me where the registration desk is located?',
        acceptedAnswers: ['Could you tell me where the registration desk is located'],
        tip: 'Place subject ("the registration desk") before "is located".',
      },
    ],
  },
  {
    id: 'toefl-email',
    exam: 'TOEFL iBT',
    skill: 'Writing',
    name: 'Write an Email',
    mode: 'writing',
    timedSeconds: 420,
    instructions: 'Write a clear 80–120 word email to a professor, advisor, or administrator solving a campus situation.',
    strategy: 'Clear subject/greeting -> context -> polite specific request -> courteous closing.',
    workedExample: '"Dear Dr Rana, I am writing regarding Tuesday’s fieldwork deadline..."',
    criteria: 'Tone, completeness, clarity, and grammatical accuracy.',
    items: [
      {
        id: 'te-1',
        prompt: 'Your student group missed the submission link before the 5:00 p.m. portal shutdown due to a regional internet outage. Write to your module coordinator explaining calmly, offering timestamped draft proof, and asking how to submit.',
        tip: 'Stay concise, respectful, and specific.',
      },
    ],
  },
  {
    id: 'toefl-academic-discussion',
    exam: 'TOEFL iBT',
    skill: 'Writing',
    name: 'Write for an Academic Discussion',
    mode: 'writing',
    timedSeconds: 600,
    instructions: 'Read a seminar question and write a 100+ word contribution adding an original reason or illustration.',
    strategy: 'Acknowledge one classmate briefly, then add your own distinct argument backed by one example.',
    workedExample: '"While Maya rightly notes upfront equipment costs, open laboratory hours actually cut per-student expense..."',
    criteria: 'Relevance, original development, synthesis with peers, grammar, vocabulary.',
    items: [
      {
        id: 'tad-1',
        prompt: 'Professor’s question: Should universities offer pass/fail grading during the first semester of undergraduate study to encourage academic exploration? Refer briefly to a viewpoint (supportive or critical) and add your own argument in ~110 words.',
        tip: 'Extend the discussion with fresh reasoning rather than repeating the prompt.',
      },
    ],
  },
  {
    id: 'toefl-listen-repeat',
    exam: 'TOEFL iBT',
    skill: 'Speaking',
    name: 'Listen and Repeat',
    mode: 'speaking',
    timedSeconds: 20,
    instructions: 'Hear a spoken phrase or question and repeat it clearly into the microphone.',
    strategy: 'Echo phrase stress and rising/falling intonation smoothly.',
    workedExample: 'Keep auxiliary verbs crisp and intact.',
    criteria: 'Acoustic clarity, pronunciation, and verbatim recall.',
    items: [
      {
        id: 'tlr-1',
        audioScript: 'Lab coats must stay inside the chemistry corridor at all times.',
        prompt: 'Listen carefully and record your spoken repetition.',
        tip: 'Maintain natural speed and clear word boundaries.',
      },
    ],
  },
  {
    id: 'toefl-take-interview',
    exam: 'TOEFL iBT',
    skill: 'Speaking',
    name: 'Take an Interview',
    mode: 'speaking',
    timedSeconds: 60,
    instructions: 'Record a 45-second response to an academic/campus interviewer prompt.',
    strategy: 'Direct stance -> specific example -> brief wrap-up sentence.',
    workedExample: '"Preferring morning study helps me finish complex readings before part-time shifts begin..."',
    criteria: 'Delivery fluency, organisation, vocabulary, and grammar.',
    items: [
      {
        id: 'tti-1',
        audioScript: 'Tell me about a project or assignment where working alongside peers taught you something unexpected.',
        prompt: 'Record a 40–60 second response answering the interviewer directly.',
        tip: 'Use concrete past simple actions and specific detail.',
      },
    ],
  },
];

export const ALL_EXAM_BLUEPRINTS: ExamTaskBlueprint[] = [
  ...DET_TASK_TYPES,
  ...PTE_TASK_TYPES,
  ...IELTS_GT_TASK_TYPES,
  ...TOEFL_TASK_TYPES,
];

export interface MockSectionSpec {
  id: string;
  title: string;
  minutes: number;
  tasks: Array<{
    itemKey: string;
    blueprintId: string;
    taskName: string;
    skill: ExamTaskBlueprint['skill'];
    mode: TaskMode;
    instructions: string;
    strategy: string;
    workedExample: string;
    criteria: string;
    prompt: string;
    passage?: string;
    audioScript?: string;
    imageUrl?: string;
    options?: string[];
    tip: string;
    timedSeconds: number;
  }>;
}

export interface ExamMockPaper {
  exam: ExamName;
  title: string;
  scaleLabel: string;
  totalMinutes: number;
  sections: MockSectionSpec[];
}

export function buildExamMockPaper(exam: ExamName, taskId?: string): ExamMockPaper {
  const pool = ALL_EXAM_BLUEPRINTS.filter(
    (b) => b.exam === exam && (!taskId || b.id === taskId),
  );
  const chosen = pool.length ? pool : ALL_EXAM_BLUEPRINTS.filter((b) => b.exam === exam);

  const bySkill = new Map<ExamTaskBlueprint['skill'], ExamTaskBlueprint[]>();
  for (const b of chosen) {
    const arr = bySkill.get(b.skill) ?? [];
    arr.push(b);
    bySkill.set(b.skill, arr);
  }

  const order: Array<ExamTaskBlueprint['skill']> =
    exam === 'PTE Academic'
      ? ['Speaking', 'Writing', 'Reading', 'Listening']
      : ['Reading', 'Listening', 'Writing', 'Speaking'];

  let sections: MockSectionSpec[] = [];
  if (exam === 'PTE Academic' && !taskId) {
    const p1 = [...(bySkill.get('Speaking') ?? []), ...(bySkill.get('Writing') ?? [])];
    const p2 = bySkill.get('Reading') ?? [];
    const p3 = bySkill.get('Listening') ?? [];
    const toTasks = (list: ExamTaskBlueprint[]) =>
      list.flatMap((b) =>
        b.items.map((it) => ({
          itemKey: it.id,
          blueprintId: b.id,
          taskName: b.name,
          skill: b.skill,
          mode: b.mode,
          instructions: b.instructions,
          strategy: b.strategy,
          workedExample: b.workedExample,
          criteria: b.criteria,
          prompt: it.prompt,
          passage: it.passage,
          audioScript: it.audioScript,
          imageUrl: it.imageUrl,
          options: it.options,
          tip: it.tip,
          timedSeconds: b.timedSeconds,
        })),
      );
    sections = [
      { id: 'pte-p1', title: 'Part 1 · Speaking & Writing', minutes: 76, tasks: toTasks(p1) },
      { id: 'pte-p2', title: 'Part 2 · Reading', minutes: 28, tasks: toTasks(p2) },
      { id: 'pte-p3', title: 'Part 3 · Listening', minutes: 35, tasks: toTasks(p3) },
    ];
  } else {
    sections = order
      .map((skill): MockSectionSpec | null => {
        const group = bySkill.get(skill) ?? [];
        if (!group.length) return null;
        const mins =
          exam === 'Duolingo English Test'
            ? { Reading: 18, Listening: 15, Writing: 15, Speaking: 12 }[skill]
            : exam === 'IELTS General Training'
              ? { Listening: 30, Reading: 60, Writing: 60, Speaking: 14 }[skill]
              : { Reading: 30, Listening: 29, Writing: 23, Speaking: 8 }[skill];
        return {
          id: exam.toLowerCase().replace(/\W+/g, '-') + '-' + skill.toLowerCase(),
          title: skill,
          minutes: taskId ? Math.max(2, Math.ceil(group[0].timedSeconds / 60)) : mins,
          tasks: group.flatMap((b) =>
            b.items.map((it) => ({
              itemKey: it.id,
              blueprintId: b.id,
              taskName: b.name,
              skill: b.skill,
              mode: b.mode,
              instructions: b.instructions,
              strategy: b.strategy,
              workedExample: b.workedExample,
              criteria: b.criteria,
              prompt: it.prompt,
              passage: it.passage,
              audioScript: it.audioScript,
              imageUrl: it.imageUrl,
              options: it.options,
              tip: it.tip,
              timedSeconds: b.timedSeconds,
            })),
          ),
        };
      })
      .filter((s): s is MockSectionSpec => s !== null);
  }

  const totalMinutes = sections.reduce((acc, s) => acc + s.minutes, 0);
  const scaleLabel =
    exam === 'Duolingo English Test'
      ? 'DET 10–160 (unofficial practice estimate)'
      : exam === 'PTE Academic'
        ? 'PTE 10–90 (unofficial practice estimate)'
        : exam === 'IELTS General Training'
          ? 'IELTS Band 0.0–9.0 (unofficial practice estimate)'
          : 'TOEFL 1–6 / 0–120 (unofficial practice estimate)';

  return {
    exam,
    title: taskId ? `${exam} · ${chosen[0].name}` : `${exam} · Full Practice Mock`,
    scaleLabel,
    totalMinutes,
    sections,
  };
}

export function findBlueprintItem(itemKey: string): {
  blueprint: ExamTaskBlueprint;
  item: BlueprintSampleItem;
} | null {
  for (const b of ALL_EXAM_BLUEPRINTS) {
    const item = b.items.find((i) => i.id === itemKey);
    if (item) return { blueprint: b, item };
  }
  return null;
}
