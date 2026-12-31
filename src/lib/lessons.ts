export type LessonStatus = 'draft' | 'published' | 'rejected';

export interface LessonQuestionDraft {
  prompt: string;
  options: string[];
  answer: string;
  tip: string;
}

export interface LessonDraft {
  slug: string;
  sortOrder: number;
  title: string;
  goal: string;
  warmup: string;
  explanation: string;
  explanationNepali: string;
  audioUrl: string;
  workedExample: string;
  speakingWritingPrompt: string;
  grammarSlugs: string[];
  guidedPractice: LessonQuestionDraft[];
  unitTest: LessonQuestionDraft[];
}

export interface UnitDraft {
  slug: string;
  level: string;
  track: 'CEFR' | '10-Day Booster';
  title: string;
  description: string;
  nepaliNotes: string;
  status: LessonStatus;
  lessons: LessonDraft[];
}

type RawQ = [prompt: string, choices: string[], answerIdx: number, tip: string];

function qs(items: RawQ[]): LessonQuestionDraft[] {
  return items.map(([prompt, options, idx, tip]) => ({
    prompt,
    options,
    answer: options[idx],
    tip,
  }));
}

export const GRAMMAR_TO_LESSON: Record<string, string> = {
  'present-simple': 'a1-routines-1',
  'present-continuous': 'booster-day-02',
  'present-perfect': 'booster-day-03',
  'present-perfect-continuous': 'booster-day-03',
  'past-simple': 'booster-day-03',
  'past-continuous': 'booster-day-03',
  'past-perfect': 'booster-day-03',
  'past-perfect-continuous': 'booster-day-03',
  'future-simple': 'booster-day-10',
  'future-continuous': 'booster-day-10',
  'future-perfect': 'booster-day-10',
  'future-perfect-continuous': 'booster-day-10',
  'parts-of-speech': 'booster-day-01',
  'nouns-pronouns': 'booster-day-01',
  'adjectives-adverbs': 'booster-day-07',
  'prepositions-conjunctions': 'booster-day-04',
  'articles-determiners': 'booster-day-04',
  'subject-verb-agreement': 'a1-routines-2',
  'modal-verbs': 'booster-day-08',
  'punctuation-capitalization': 'booster-day-08',
  'active-passive-voice': 'booster-day-09',
  conditionals: 'booster-day-10',
  'reported-speech': 'booster-day-09',
  'clauses-relative': 'booster-day-08',
  'gerunds-infinitives': 'a1-routines-3',
  'phrasal-verbs-idioms': 'booster-day-05',
  'academic-vocabulary': 'booster-day-09',
  'sentence-structures-simple-compound-complex': 'booster-day-01',
  'inversion-cleft-sentences': 'booster-day-08',
  'participle-nominalization': 'booster-day-09',
  'hedging-cohesion-ielts': 'booster-day-08',
  'question-formation-tags': 'a1-routines-2',
  'possessives-apostrophes': 'booster-day-04',
  'subjunctive-mood': 'booster-day-10',
};

export const DAILY_ROUTINES_UNIT: UnitDraft = {
  slug: 'unit-a1-daily-routines',
  level: 'A1',
  track: 'CEFR',
  title: 'Daily routines',
  description: 'Describe morning habits, times of day, work or study schedules, and evening activities clearly at A1 level.',
  nepaliNotes: 'यो एकाइमा दैनिक बानी, समय बताउने तरिका र साधारण वर्तमान काल (Present Simple) सिकाइएको छ। (शिक्षक स्वीकृतिपछि प्रकाशित हुनेछ)',
  status: 'draft',
  lessons: [
    {
      slug: 'a1-routines-1',
      sortOrder: 1,
      title: 'Morning habits & waking up',
      goal: 'Name five morning actions and write three true sentences about your own morning using the present simple.',
      warmup: 'Before looking at the rules, write down three things you always do before 9:00 a.m. in your own words.',
      explanation:
        'Use the present simple to talk about actions you repeat every day. With I, you, we, and they, use the base verb: "I wake up at 6:30." With he, she, or it, add -s or -es: "My brother drinks tea." Use adverbs such as always, usually, and sometimes before the main verb.',
      explanationNepali:
        'दैनिक दोहोरिने काम बताउन Present Simple प्रयोग गरिन्छ। I/you/we/they सँग मूल क्रिया (wake up, drink) र he/she/it सँग -s वा -es (drinks, watches) राखिन्छ।',
      audioUrl: '',
      workedExample:
        'Notice the -s ending for one person: "I wash my face at 6:15, and my mother prepares tea at 6:20." Here prepares takes -s because "my mother" equals she.',
      speakingWritingPrompt:
        'Write or record 4 sentences describing your typical morning between waking up and leaving home (or starting study).',
      grammarSlugs: ['present-simple'],
      guidedPractice: qs([
        ['I ___ up at 6:30 every morning.', ['wake', 'wakes', 'waking'], 0, 'Use the base verb with I.'],
        ['Sita ___ her teeth after breakfast.', ['brush', 'brushes', 'brushing'], 1, 'Verbs ending in -sh add -es after she.'],
        ['My parents ___ tea together at seven.', ['drink', 'drinks', 'drinking'], 0, 'Plural subject "my parents" takes the base form.'],
        ['Ramesh ___ the bus to college at 8:00.', ['take', 'takes', 'taking'], 1, 'Add -s for singular he/she/it subjects.'],
        ['We ___ always ready before 8:30.', ['is', 'are', 'am'], 1, 'Use "are" with plural subject "we".'],
      ]),
      unitTest: qs([
        ['Bina ___ breakfast at 7:15.', ['eat', 'eats', 'eating'], 1, 'Use -s for third-person singular.'],
        ['They ___ walk to the market.', ['usually', 'is usually', 'usuallys'], 0, 'Frequency adverbs go before the main verb.'],
        ['He ___ coffee in the morning.', ['don’t drink', 'doesn’t drink', 'not drinks'], 1, 'Negative with he takes doesn’t + base verb.'],
        ['___ you catch the early bus?', ['Do', 'Does', 'Are'], 0, 'Present simple questions with you start with Do.'],
        ['My father ___ the radio while cooking.', ['listen', 'listens', 'listening'], 1, 'Add -s for "my father".'],
        ['I never ___ late on Mondays.', ['am', 'be', 'is'], 0, 'With I, use am.'],
        ['Our teacher ___ early to the classroom.', ['come', 'comes', 'coming'], 1, 'Singular subject requires -s.'],
        ['We ___ our homework after dinner.', ['do', 'does', 'doing'], 0, 'With we, use do.'],
        ['Which sentence is grammatically accurate?', ['She goes home at four.', 'She go home at four.', 'She going home at four.'], 0, 'She takes goes.'],
        ['Pick the best order: always / I / wash / hands / my', ['I always wash my hands.', 'Always I my hands wash.', 'I wash my hands always is.'], 0, 'Frequency adverb stands before the action verb.'],
      ]),
    },
    {
      slug: 'a1-routines-2',
      sortOrder: 2,
      title: 'Telling the time & questions',
      goal: 'Ask and answer questions about daily times using at, in, on, do, and does.',
      warmup: 'What time do shops normally open and close near your home?',
      explanation:
        'Use "at" for exact clock times ("at 7:30", "at noon"), "in" for parts of the day ("in the morning", "in the afternoon"), and "on" for days of the week ("on Friday"). Ask routine questions with "What time do you..." or "When does the class start?".',
      explanationNepali:
        'ठ्याक्क समय (७:३०, noon) अघि "at", बिहान/दिउँसो/बेलुका (the morning) अघि "in" र बार (Sunday/Friday) अघि "on" राखिन्छ।',
      audioUrl: '',
      workedExample:
        'Compare: "Does your college open at 9:00 on Sunday?" Yes-no questions place Do/Does first, and the main verb "open" stays in base form.',
      speakingWritingPrompt:
        'Write 3 questions you would ask a new classmate about their timetable, then answer them for yourself.',
      grammarSlugs: ['subject-verb-agreement', 'question-formation-tags'],
      guidedPractice: qs([
        ['Our English class starts ___ nine o’clock.', ['at', 'on', 'in'], 0, 'Exact times take at.'],
        ['What time ___ the train leave Pokhara?', ['do', 'does', 'is'], 1, 'The train = it -> does.'],
        ['I practise reading ___ the evening.', ['at', 'on', 'in'], 2, 'Parts of the day take in (except at night).'],
        ['We visit our grandparents ___ Saturday.', ['in', 'on', 'at'], 1, 'Days take on.'],
        ['Does Mina ___ home before six?', ['arrive', 'arrives', 'arriving'], 0, 'After Does, keep the base verb.'],
      ]),
      unitTest: qs([
        ['My shift finishes ___ 5:30 p.m.', ['on', 'at', 'in'], 1, 'Exact time uses at.'],
        ['___ your friends live nearby?', ['Does', 'Do', 'Is'], 1, 'Friends is plural -> Do.'],
        ['She studies medicine ___ weekday mornings.', ['on', 'at', 'by'], 0, 'Specific day-parts with weekdays take on.'],
        ['Why ___ he carry two notebooks?', ['do', 'does', 'is'], 1, 'He -> does.'],
        ['Look at the clock: 8:15 means ___ .', ['quarter past eight', 'quarter to eight', 'half past eight'], 0, '15 minutes past = quarter past.'],
        ['7:30 in British everyday speech is ___ .', ['half past seven', 'quarter to seven', 'seven fifty'], 0, '30 minutes past = half past.'],
        ['He gets sleepy ___ night.', ['in', 'at', 'on'], 1, 'Standard expression is at night.'],
        ['Where ___ the bus stop near you?', ['is', 'are', 'does'], 0, 'No action verb -> use be (is).'],
        ['Choose the accurate question:', ['When does the library open?', 'When does the library opens?', 'When do the library open?'], 0, 'Does + subject + base verb open.'],
        ['Choose the right answer to "Do you work on Sundays?":', ['No, I don’t.', 'No, I doesn’t.', 'No, I am not work.'], 0, 'Match Do with don’t.'],
      ]),
    },
    {
      slug: 'a1-routines-3',
      sortOrder: 3,
      title: 'Work, hobbies & winding down',
      goal: 'Talk smoothly about likes, preferences, and evening activities using verb + -ing and connectors.',
      warmup: 'What do you enjoy doing in your free time after study or work?',
      explanation:
        'After verbs of liking or disliking such as "enjoy", "like", and "hate", we often use the -ing form: "I enjoy cooking dinner." Join two routine actions cleanly with "and", "then", or "before": "I finish dinner, then I review ten new words."',
      explanationNepali:
        'रुचि जनाउने शब्द (enjoy, like) पछि क्रियामा -ing थपिन्छ (I enjoy reading)। कामको क्रम देखाउन then र before प्रयोग गर्नुहोस्।',
      audioUrl: '',
      workedExample:
        '"Before going to bed, I pack my bag and set an alarm for 6:00 a.m." Notice "going" follows the preposition "before".',
      speakingWritingPrompt:
        'Write a short 5-sentence paragraph describing your evening from 6:00 p.m. until bedtime.',
      grammarSlugs: ['gerunds-infinitives'],
      guidedPractice: qs([
        ['I enjoy ___ short stories before sleep.', ['read', 'reading', 'reads'], 1, 'Enjoy is followed by -ing.'],
        ['First we cook rice, ___ we make vegetable curry.', ['then', 'because', 'during'], 0, 'Then orders the next step.'],
        ['After ___ home, Suman waters the plants.', ['arrive', 'arriving', 'arrives'], 1, 'Preposition after takes verb-ing.'],
        ['She likes ___ badminton in the courtyard.', ['playing', 'play', 'played'], 0, 'Like takes -ing or to-infinitive.'],
        ['They usually go to bed ___ ten thirty.', ['at', 'in', 'on'], 0, 'Clock times take at.'],
      ]),
      unitTest: qs([
        ['He prefers ___ tea without sugar.', ['drinking', 'drinks', 'drink'], 0, 'Use -ing after prefer here.'],
        ['Before ___ the house, check your keys.', ['leave', 'leaving', 'left'], 1, 'Preposition before takes -ing.'],
        ['I wash my uniform ___ I iron my shirt.', ['then', 'since', 'unless'], 0, 'Use then to link sequential steps.'],
        ['Does Hari enjoy ___ the guitar?', ['practising', 'practise', 'practises'], 0, 'British spelling practising after enjoy.'],
        ['She finishes work at five ___ walks home.', ['and', 'but', 'or'], 0, 'And joins two normal consecutive facts.'],
        ['We don’t watch films ___ the week because we study.', ['during', 'at', 'between'], 0, 'During covers the stretch of the week.'],
        ['Choose the accurate sentence:', ['I hate waiting in long queues.', 'I hate wait in long queues.', 'I hating wait in long queues.'], 0, 'Hate takes -ing.'],
        ['My little sister goes to bed earlier ___ me.', ['than', 'then', 'that'], 0, 'Compare with than.'],
        ['In the evening, I review notes ___ twenty minutes.', ['for', 'since', 'at'], 0, 'For expresses duration.'],
        ['What is the polite closing line for a daily reflection?', ['That is how I spend a normal weekday.', 'Me spend weekday normal like that.', 'Spending weekday is my normal.'], 0, 'Natural grammatical summary.'],
      ]),
    },
  ],
};

const BOOSTER_SPECS: Array<{
  day: number;
  slug: string;
  title: string;
  goal: string;
  warmup: string;
  explanation: string;
  nepali: string;
  example: string;
  prompt: string;
  grammar: string[];
  guided: RawQ[];
  test: RawQ[];
}> = [
  {
    day: 1,
    slug: 'booster-day-01',
    title: 'Day 1 · Sentence building; introduce yourself',
    goal: 'Build accurate Subject-Verb-Object sentences and deliver a clear 4-sentence self-introduction.',
    warmup: 'How do you normally introduce yourself to a teacher or interviewer in English?',
    explanation:
      'Clear English sentences follow Subject + Verb + Object/Complement ("I study commerce in Kathmandu."). Avoid dropping the verb "be" ("I a student" -> "I am a student"). Introduce your name, hometown, current role, and one goal cleanly.',
    nepali: 'पहिलो दिन: अंग्रेजी वाक्य बनावट (Subject + Verb + Object) र चार वाक्यमा स्पष्ट आत्म-परिचय दिने अभ्यास।',
    example: 'Hello, I am Niraj from Butwal. I work in a retail shop and prepare for IELTS in the evenings because I hope to study hospitality abroad.',
    prompt: 'Write or record a 4-sentence introduction covering your name, home town, daily work or study, and English learning goal.',
    grammar: ['parts-of-speech', 'nouns-pronouns', 'sentence-structures-simple-compound-complex'],
    guided: [
      ['___ name is Srijana and I live in Dharan.', ['My', 'I', 'Me', 'Mine'], 0, 'Use possessive adjective My before a noun.'],
      ['She ___ a civil engineering graduate.', ['is', 'are', 'be', 'am'], 0, 'She requires is.'],
      ['We usually ___ English together after work.', ['practise', 'practising', 'practised', 'practises'], 0, 'We + habitual present takes base practise.'],
      ['I want to improve speaking ___ I need a higher score.', ['because', 'unless', 'although', 'before'], 0, 'Give a reason with because.'],
      ['Which sentence has complete SVO order?', ['She reads engineering journals.', 'Reads she engineering journals.', 'Engineering journals she.', 'She engineering journals reads.'], 0, 'Standard Subject-Verb-Object order.'],
    ],
    test: [
      ['My cousin ___ in a bank near New Road.', ['works', 'work', 'working', 'to work'], 0, 'My cousin = he/she -> works.'],
      ['Hello, I ___ from Biratnagar.', ['am', 'is', 'are', 'be'], 0, 'I takes am.'],
      ['They have two ___ in the city centre.', ['offices', 'office', 'officing', 'offical'], 0, 'Two requires plural noun offices.'],
      ['I study English ___ 7:00 p.m.', ['at', 'on', 'in', 'by'], 0, 'Clock times take at.'],
      ['He likes music, ___ he rarely has time for concerts.', ['but', 'and', 'so', 'for'], 0, 'Show contrast with but.'],
      ['What does "aim" mean in "My main aim is fluency"?', ['goal', 'mistake', 'schedule', 'hobby'], 0, 'Aim = objective or goal.'],
      ['Choose the missing word: "Nice ___ meet you."', ['to', 'for', 'at', 'with'], 0, 'Infinitive to follows nice.'],
      ['Which sentence avoids a missing verb?', ['He is very friendly.', 'He very friendly.', 'Very friendly he.', 'He being friendly.'], 0, 'Needs linking verb is.'],
      ['She comes from Lalitpur, ___ is famous for woodwork.', ['which', 'who', 'where', 'what'], 0, 'Non-defining thing/place description takes which as subject.'],
      ['Select the clearest self-introduction closing:', ['Thank you for listening to my introduction.', 'Me finished telling name.', 'Over thank yes.', 'I ending introduce now.'], 0, 'Natural polite closing.'],
    ],
  },
  {
    day: 2,
    slug: 'booster-day-02',
    title: 'Day 2 · Present simple and continuous; describe your day',
    goal: 'Contrast permanent routines (present simple) against actions in progress now (present continuous).',
    warmup: 'Look around the room: name two things happening right this second versus two things you do every day.',
    explanation:
      'Use Present Simple ("I commute by bus") for regular habits and facts. Use Present Continuous ("I am sitting at my desk today") for actions happening right now or temporary situations this week. State verbs like "know", "need", and "belong" usually stay in simple form.',
    nepali: 'दोस्रो दिन: नियमित कामका लागि Present Simple र अहिले चलिरहेको वा अस्थायी कामका लागि Present Continuous छुट्याउने।',
    example: '"Normally I work in the main office, but this week I am training new staff in Pokhara."',
    prompt: 'Describe your usual weekday in 2 sentences and contrast it with 2 sentences about what you are doing this week.',
    grammar: ['present-continuous'],
    guided: [
      ['Please speak quietly; the students ___ a listening test right now.', ['take', 'are taking', 'takes', 'took'], 1, 'Right now indicates action in progress.'],
      ['Suman always ___ his notes in a red folder.', ['keeps', 'is keeping', 'keep', 'keeping'], 0, 'Always describes a regular habit.'],
      ['I ___ what the speaker means.', ['understand', 'am understanding', 'understands', 'understanding'], 0, 'Understand is a state verb.'],
      ['At the moment, she ___ for a pharmacist role.', ['applies', 'is applying', 'apply', 'applied'], 1, 'Temporary ongoing effort -> present continuous.'],
      ['Water ___ at zero degrees Celsius.', ['freeze', 'freezes', 'is freezing', 'freezing'], 1, 'Scientific truth uses present simple.'],
    ],
    test: [
      ['Listen! Someone ___ at the front gate.', ['knocks', 'is knocking', 'knock', 'knocking'], 1, 'Listen! signals an action occurring now.'],
      ['Every morning, we ___ thirty minutes reviewing vocabulary.', ['spend', 'are spending', 'spends', 'spent'], 0, 'Every morning -> habit -> simple.'],
      ['This jacket ___ to my older sister.', ['belongs', 'is belonging', 'belong', 'are belonging'], 0, 'Belong is a state verb.'],
      ['Why ___ you wearing a coat indoors today?', ['do', 'are', 'is', 'have'], 1, 'Wearing requires be + -ing.'],
      ['Normally he cycles, so he ___ tired only when it rains heavily.', ['gets', 'is getting', 'get', 'getting'], 0, 'Repeated rule takes present simple.'],
      ['Today the bus route ___ repaired near Kalimati.', ['is being', 'be', 'are', 'is been'], 0, 'Ongoing passive repair uses is being.'],
      ['I ___ three mock essays this month.', ['am revising', 'revises', 'is revising', 'revised now'], 0, 'Temporary project this month uses continuous.'],
      ['State verbs generally avoid ___ tenses.', ['continuous', 'present', 'past', 'simple'], 0, 'State verbs rarely take continuous aspect.'],
      ['Spot the natural sentence:', ['She knows five technical terms.', 'She is knowing five technical terms.', 'She know five technical terms.', 'She are knowing five terms.'], 0, 'Know stays simple.'],
      ['Spot the accurate contrast:', ['I usually stay in Patan, though I am visiting Chitwan this week.', 'I am usually staying in Patan, though I visit Chitwan this week.', 'I stay in Patan usually right now.', 'I visiting Chitwan always every week.'], 0, 'Usual habit = simple; temporary week = continuous.'],
    ],
  },
  {
    day: 3,
    slug: 'booster-day-03',
    title: 'Day 3 · Past simple and present perfect; tell a story',
    goal: 'Connect past experiences to the present cleanly without mixing finished time expressions.',
    warmup: 'Think of one important skill you learned in the past and still use today.',
    explanation:
      'Use Past Simple for events at a finished time ("I graduated in 2023", "yesterday", "last year"). Use Present Perfect (have/has + V3) when the exact past time is unstated and the result still matters ("I have already submitted my application"). Never write "I have seen her yesterday".',
    nepali: 'तेस्रो दिन: बितेको निश्चित समय (yesterday, 2023) मा Past Simple र अनुभव वा वर्तमान नतिजाका लागि Present Perfect (have/has + V3) प्रयोग गर्नुहोस्।',
    example: '"Two years ago I joined an evening speaking club, and since then my confidence has grown noticeably."',
    prompt: 'Write or speak a short 5-sentence story about learning something challenging and how it helps you now.',
    grammar: ['past-simple', 'past-continuous', 'past-perfect', 'past-perfect-continuous', 'present-perfect', 'present-perfect-continuous'],
    guided: [
      ['We ___ the science museum last Saturday.', ['visited', 'have visited', 'visit', 'visiting'], 0, 'Last Saturday is finished past -> visited.'],
      ['She ___ already written three clear paragraphs.', ['has', 'have', 'was', 'did'], 0, 'Present perfect with she uses has.'],
      ['___ you ever spoken in front of an audience?', ['Have', 'Did', 'Are', 'Were'], 0, 'Life experience without fixed time takes Have + V3.'],
      ['They moved to Lalitpur ___ 2021.', ['in', 'since', 'for', 'ever'], 0, 'Moved in + year takes Past Simple + in.'],
      ['He has taught here ___ six years.', ['for', 'since', 'ago', 'during'], 0, 'Duration six years uses for.'],
    ],
    test: [
      ['I ___ my notebook at home this morning before catching the bus.', ['left', 'have leave', 'leaving', 'was left'], 0, 'Specific finished time -> left.'],
      ['Look! Someone ___ the projector cable cleanly.', ['has connected', 'connected yesterday', 'connecting', 'connect'], 0, 'Visible present result -> has connected.'],
      ['How long ___ you known your study partner?', ['have', 'did', 'are', 'do'], 0, 'Continuous state up to now -> have you known.'],
      ['While we ___ dinner, the power suddenly went out.', ['were cooking', 'cooked', 'have cooked', 'are cooking'], 0, 'Interrupted background action uses past continuous.'],
      ['Before the exam began, she ___ her notes twice.', ['had checked', 'has check', 'checks', 'is checking'], 0, 'Earlier past event uses past perfect.'],
      ['Choose the accurate sentence:', ['I met him three days ago.', 'I have met him three days ago.', 'I meet him ago three days.', 'I was meet him three days ago.'], 0, 'Ago requires Past Simple.'],
      ['We have lived in this flat ___ January.', ['since', 'for', 'ago', 'from'], 0, 'Starting point January uses since.'],
      ['Which verb is the correct V3 past participle of "write"?', ['written', 'wrote', 'writing', 'writed'], 0, 'Write -> wrote -> written.'],
      ['By the time I arrived, the train ___ already left.', ['had', 'has', 'was', 'did'], 0, 'Past before past -> had left.'],
      ['Pick the strongest narrative opener:', ['Last winter, our volunteer group repaired two bridges.', 'Last winter, our group has repair bridges.', 'Yesterday our group has visited.', 'Since last winter we went once.'], 0, 'Finished time with clear past simple.'],
    ],
  },
  {
    day: 4,
    slug: 'booster-day-04',
    title: 'Day 4 · Articles and prepositions; fix a paragraph',
    goal: 'Eliminate missing a/an/the and common preposition slips in everyday paragraphs.',
    warmup: 'Spot what sounds missing in: "She bought umbrella at corner shop on morning."',
    explanation:
      'Use "a/an" when mentioning a countable singular noun for the first time ("a university" uses "a" because "yu-" starts with a consonant sound; "an hour" uses "an" because h is silent). Use "the" when both listener and speaker know which specific item you mean. Check prepositions carefully: "depend on", "interested in", "arrive at/in".',
    nepali: 'चौथो दिन: आवाज अनुसार a/an, निश्चित वस्तुमा the र सही preposition (in, on, at, interested in) प्रयोग गरी अनुच्छेद सच्याउने अभ्यास।',
    example: '"An honest mistake delayed the report by an hour, so the team met on Friday afternoon."',
    prompt: 'Fix and rewrite this text accurately: "Raju is engineering student in Kathmandu. He goes college by bus in morning and works in library for hour."',
    grammar: ['articles-determiners', 'prepositions-conjunctions', 'possessives-apostrophes'],
    guided: [
      ['Please wait half ___ hour while the file uploads.', ['an', 'a', 'the', 'no article'], 0, 'Silent h -> vowel sound -> an hour.'],
      ['Neha wants to study at ___ university in Australia.', ['a', 'an', 'these', 'many'], 0, 'University starts with a /juː/ consonant sound -> a.'],
      ['She is very interested ___ urban architecture.', ['in', 'on', 'at', 'of'], 0, 'Interested collocates with in.'],
      ['Please hand the form to ___ receptionist near the door.', ['the', 'a', 'an', 'few'], 0, 'Specific receptionist identified ("near the door") -> the.'],
      ['It depends ___ the final weather forecast.', ['on', 'in', 'with', 'over'], 0, 'Depend collocates with on.'],
    ],
    test: [
      ['Mount Everest is ___ highest peak on Earth.', ['the', 'a', 'an', 'no article'], 0, 'Superlatives take the.'],
      ['We had ___ unforgettable trip to Mustang.', ['an', 'a', 'the', 'few'], 0, 'Unforgettable starts with vowel sound /ʌ/ -> an.'],
      ['My cousin’s desk is ___ the window and the bookshelf.', ['between', 'among', 'into', 'since'], 0, 'Between is used for two items.'],
      ['She apologised ___ arriving ten minutes late.', ['for', 'at', 'to', 'on'], 0, 'Apologise for + action.'],
      ['Which phrase uses possessive apostrophe correctly?', ['two students’ essays', 'two student’s essays', 'the students essay’s', 'two students essays’'], 0, 'Plural noun ending in s adds apostrophe after s.'],
      ['He plays ___ violin in the youth orchestra.', ['the', 'a', 'an', 'no article'], 0, 'British usage commonly uses the with musical instruments.'],
      ['They arrived ___ Tribhuvan Airport just before noon.', ['at', 'to', 'into', 'between'], 0, 'Arrive at a building/station/airport; arrive in a city/country.'],
      ['There is ___ honest answer to that question.', ['an', 'a', 'many', 'few'], 0, 'Honest starts with silent h -> an.'],
      ['___ honesty is valued in academic writing.', ['No article needed (Honesty)', 'The a honesty', 'An honesty', 'A honesty'], 0, 'Abstract uncountable nouns used generally take zero article.'],
      ['Pick the fully corrected sentence:', ['He read an article about the Bagmati river.', 'He read a article about Bagmati river.', 'He read article about an Bagmati river.', 'He reads an articles about river.'], 0, 'Correct indefinite and definite articles.'],
    ],
  },
  {
    day: 5,
    slug: 'booster-day-05',
    title: 'Day 5 · Listening and dictation; type 10 sentences',
    goal: 'Hear unstressed function words (articles, auxiliaries, plurals, past endings) and transcribe sentences cleanly.',
    warmup: 'Why do short words like "a", "of", and "has" often disappear in fast spoken English?',
    explanation:
      'In natural British and international speech, grammar words are weak and short ("been", "to", "for", "was"), while content words are stressed. When practising dictation, read back your typed sentence to check plural -s, past -ed, and auxiliary verbs that grammar requires.',
    nepali: 'पाँचौं दिन: छिटो बोलिने अंग्रेजीमा छुटेका साना शब्द (a, the, has, -ed, -s) सुनेर शुद्धसँग टाइप गर्ने रणनीति।',
    example: 'You hear /aɪv ˈɔːlredi sent ðə faɪl/. Because of plural/tense grammar, the accurate text is: "I’ve already sent the file."',
    prompt: 'Listen aloud or use the speech player, then write 3 short dictation sentences and underline the weak unstressed words.',
    grammar: ['phrasal-verbs-idioms'],
    guided: [
      ['Which missing weak word fits grammar: "She ___ looking forward to the workshop."', ['is', 'are', 'to', 'of'], 0, 'Present continuous requires singular auxiliary is.'],
      ['What does "look into" mean in "We will look into the billing error"?', ['investigate', 'cancel', 'ignore', 'repeat'], 0, 'Look into = investigate or examine.'],
      ['Pick the spelled homophone for listening context: "Please read the safety notice ___."', ['aloud', 'allowed', 'allow', 'cloud'], 0, 'Aloud = out loud; allowed = permitted.'],
      ['Spot the missing -s plural cue: "Both candidate___ explained their plans."', ['s', 'es', 'ed', 'ing'], 0, 'Both signals plural noun candidates.'],
      ['Which contraction sounds like /ðeə/ before a verb?', ['They’re', 'Their', 'There', 'Theirs'], 0, 'They are -> They’re before a participle/adjective.'],
    ],
    test: [
      ['Complete the dictation clue: "Neither report ___ accurate dates."', ['contained', 'contain', 'containing', 'to contain'], 0, 'Past finished report -> contained.'],
      ['Pick the right homophone: "The city council changed ___ bus route."', ['its', 'it’s', 'is', 'it'], 0, 'Possessive determiner without apostrophe is its.'],
      ['Choose the phrasal verb meaning "postpone":', ['put off', 'turn up', 'get over', 'give in'], 0, 'Put off = delay or postpone.'],
      ['Which spelling is natural British English?', ['practised for an hour', 'practiced for a hour', 'practise for an hour yesterday', 'practising yesterday'], 0, 'Verb form is practise/practised in UK spelling; silent h takes an.'],
      ['Hear "/kʊdəv/": which written English words match?', ['could have', 'could of', 'could off', 'could halve'], 0, 'Never write "could of" — use could have.'],
      ['Choose the accurate grammar reconstruction: "Two week___ stay in Pokhara ___ peaceful."', ['s’ / was', 's / were', '’s / were', 'no s / are'], 0, 'Two weeks’ stay (singular stay) -> was.'],
      ['What does "turn down an offer" mean?', ['refuse politely', 'increase volume', 'accept quickly', 'write notes'], 0, 'Turn down = decline/refuse.'],
      ['Spot the spelling accurate in UK and US English:', ['accommodation', 'accomodation', 'acommodation', 'acomodation'], 0, 'Double c, double m.'],
      ['Which sentence has no homophone error?', ['There are fewer cars over there near their gate.', 'Their are fewer cars over they’re near there gate.', 'They’re are fewer cars.', 'There cars are over their.'], 0, 'There / their correctly placed.'],
      ['When proof-reading dictation before submit, check first for:', ['missing tense endings and plural -s', 'adding slang words', 'deleting punctuation', 'making verbs capitalised'], 0, 'Grammar checking catches weak syllables.'],
    ],
  },
  {
    day: 6,
    slug: 'booster-day-06',
    title: 'Day 6 · Pronunciation: v/w, s/sh, z/j, stress; record and compare',
    goal: 'Distinguish minimal-pair consonants (v/w, s/sh, z/j) and primary word stress clearly when speaking.',
    warmup: 'Say aloud: "very wet", "she sells", and "zero jacket". Notice how your teeth, lips, and tongue move differently.',
    explanation:
      'For /v/ (vet, voice), rest your upper teeth gently on your lower lip with voice vibration. For /w/ (wet, west), round both lips without touching teeth. For /ʃ/ ("sh" in sheep, sugar), round lips and pull the tongue back compared to /s/ (see). For /z/ (zoo, zero) vibrate the tongue ridge cleanly rather than jumping to /dʒ/ ("j" in judge). Put primary stress on the right syllable: PHOtograph, phoTOgraphy.',
    nepali: 'छैटौं दिन: नेपाली भाषीले धेरै झुक्किने उच्चारणहरू (v र w, s र sh, z र j) तथा शब्दमा सही जोर (Word Stress) दिने अभ्यास।',
    example: '"The village visitors watched white water pass the west valley."',
    prompt: 'Practise and record this line aloud, then note which sound took extra effort: "Every Wednesday, Vikram shares fresh vegetable soup near the zoo entrance."',
    grammar: ['subject-verb-agreement'],
    guided: [
      ['How is /v/ in "voice" formed?', ['Upper teeth gently touch lower lip', 'Both lips round forward into a circle', 'Tongue tip hits behind teeth then stops', 'Soft palate blocks all air'], 0, 'Labiodental fricative /v/ uses upper teeth + lower lip.'],
      ['Which pair differs only by /s/ vs /ʃ/?', ['sip / ship', 'vet / wet', 'zoo / sue', 'bat / pat'], 0, '/s/ in sip vs /ʃ/ in ship.'],
      ['Where is primary stress in "ecoNOmics"?', ['Third syllable (-NO-)', 'First syllable (e-)', 'Last syllable (-ics)', 'Second syllable (-co-)'], 0, 'Words ending in -ics usually stress the syllable directly before -ics.'],
      ['Which word begins with voiced /z/?', ['zero', 'jealous', 'gentle', 'sugar'], 0, 'Zero starts with /z/.'],
      ['Notice the stress shift: record (noun) vs reCORD (verb). Which is stressed on syllable 1?', ['The noun: "a music REcord"', 'The verb: "to reCORD audio"', 'Neither', 'Always last syllable'], 0, 'Many 2-syllable noun/verb pairs stress 1st for noun, 2nd for verb.'],
    ],
    test: [
      ['Pick the word starting with /w/ (rounded lips):', ['west', 'vest', 'visit', 'view'], 0, 'West uses /w/.'],
      ['Pick the word starting with /v/ (teeth on lip):', ['vine', 'wine', 'wait', 'wheel'], 0, 'Vine uses /v/.'],
      ['Which word contains /ʃ/ ("sh") even though it is spelled with "s"?', ['sugar', 'sun', 'simple', 'song'], 0, 'Sugar starts with /ʃ/.'],
      ['Distinguish /z/ vs /dʒ/: which starts with /z/?', ['zoology', 'jam', 'jacket', 'general'], 0, 'Zoology starts with /z/.'],
      ['Which syllable carries stress in "deCIde"?', ['Second (-CIde)', 'First (de-)', 'Equal', 'Silent'], 0, 'Verbs with prefix de- usually stress root -cide.'],
      ['Where is primary stress in "phoTOGrapher"?', ['Second (-TOG-)', 'First (pho-)', 'Third (-ra-)', 'Fourth (-pher)'], 0, 'pho-TOG-ra-pher.'],
      ['What is the difference between /v/ and /w/?', ['Teeth touch lip for /v/; lips round without teeth for /w/', 'Tongue curls for /v/', '/w/ has vocal fold stop', 'Both use identical mouth shape'], 0, 'Distinct lip vs labiodental articulation.'],
      ['Which pair shows a real English minimal contrast?', ['zoo / jaw (actually /z/ vs /dʒ/) — or zeal / jeep', 'cat / cat', 'pen / pin vowel only', 'tree / three /t/ vs /θ/'], 0, 'Recognising consonant place/manner prevents homophone confusion.'],
      ['In "Every morning he wakes up", which syllables carry main sentence stress?', ['Content words: Every, morning, wakes', 'Pronoun he only', 'Auxiliary silent', 'Prepositions only'], 0, 'English sentence rhythm stresses key content words.'],
      ['Select the clearest pronunciation check habit:', ['Record 20 seconds, replay slowly, compare v/w and endings', 'Speak as rapidly as possible without pausing', 'Skip final -s consonants', 'Avoid checking stress'], 0, 'Focused comparison builds lasting accuracy.'],
    ],
  },
  {
    day: 7,
    slug: 'booster-day-07',
    title: 'Day 7 · Describing pictures; speak for 60 seconds',
    goal: 'Organise a 60-second image description smoothly from big picture -> details -> speculation.',
    warmup: 'Look out of your window or at a photo on your desk: how would you describe it in three steps rather than random pieces?',
    explanation:
      'Use a reliable 3-part frame when speaking for a full minute: (1) Overview ("This photograph shows a busy street market in winter..."), (2) Spatial details ("In the foreground, a vendor is arranging baskets; behind her, pedestrians carry umbrellas..."), (3) Impression/speculation ("It looks like early morning because shop shutters are half-open."). Keep speaking steadily using present continuous for visible actions.',
    nepali: 'सातौं दिन: तस्वीर वर्णन गर्दा ६० सेकेन्डसम्म नअड्किकन बोल्ने ३ चरणको ढाँचा (अवलोकन -> स्थानगत विवरण -> अनुमान)।',
    example: '"In the foreground two mechanics are inspecting a bicycle wheel, while in the background commuters wait beside a bright blue kiosk. They appear focused rather than hurried."',
    prompt: 'Describe an everyday scene you know well (a tea stall, library, or bus stand) for ~60 seconds using "In the foreground...", "Next to...", and "It looks as if...".',
    grammar: ['adjectives-adverbs'],
    guided: [
      ['Use ___ to refer to people close to the viewer at the front of a picture.', ['in the foreground', 'behind the corner', 'bottom under', 'for far'], 0, 'Standard visual framing phrase.'],
      ['When describing a person’s visible action in a photo, prefer ___ tense.', ['present continuous ("is holding")', 'future perfect', 'past simple', 'imperative'], 0, 'Photos capture an ongoing moment.'],
      ['Which phrase signals careful speculation?', ['They appear to be waiting', 'They definitely stayed last year', 'I know their passport numbers', 'Yesterday they bought'], 0, 'Appear/seem/might signal visual inference.'],
      ['Pick the accurate order for adjectives:', ['a small wooden table', 'a wooden small table', 'small table wooden a', 'a table wooden small'], 0, 'Size comes before material.'],
      ['Where does the main adverb go naturally?', ['She carefully places the cup down.', 'She places carefully down cup.', 'Carefully is she placing cup.', 'Places carefully she the cup.'], 0, 'Adverb sits neatly before main verb or after object.'],
    ],
    test: [
      ['Start a photo description best with:', ['This image captures a crowded train platform.', 'Image is train.', 'Here maybe a thing.', 'Train goes tomorrow.'], 0, 'Big-picture summary opens clearly.'],
      ['Opposite of "in the foreground" is:', ['in the background', 'in the front side', 'on the middle line', 'into the lower'], 0, 'Background = far plane of photo.'],
      ['Use ___ on the left/right edges:', ['on the left-hand side', 'at left corner belows', 'into left', 'to lefted'], 0, 'On the left-hand side / on the right.'],
      ['Which verb expresses uncertainty cleanly?', ['could be', 'must have saw', 'was be', 'are might'], 0, 'Modal could + base be expresses possibility.'],
      ['Choose the stronger sensory detail:', ['brightly painted wooden shutters', 'colourful wood things', 'nice things there', 'good painted wood stuff'], 0, 'Concrete adjective + noun adds precision.'],
      ['How should you keep speaking if you finish main objects at 40 seconds?', ['Add atmosphere, weather, lighting, or what might happen next', 'Stop silently for 20 seconds', 'Repeat the first sentence word for word', 'Spell your name aloud'], 0, 'Atmosphere and prediction extend fluency naturally.'],
      ['"She looks cheerful" uses "look" as a linking verb followed by an ___.', ['adjective', 'adverb', 'past participle only', 'preposition'], 0, 'Sensory linking verbs take adjectives.'],
      ['Which connector shifts smoothly to another corner of the scene?', ['Meanwhile, on the opposite side...', 'However yesterday...', 'Although because...', 'Lastly first...'], 0, 'Meanwhile shifts parallel scene focus.'],
      ['Pick the natural speculation about season:', ['Judging by their thick woollen coats, it may be winter.', 'Because winter coats, it was be.', 'Winter coat means snowing yesterday.', 'They wear coat so summer.'], 0, 'Judging by X, it may be Y is ideal for speaking tasks.'],
      ['In speaking exams, pausing briefly to think is:', ['fine when calm and followed by complete clauses', 'forbidden completely', 'worse than mumbling gibberish', 'only allowed after 55 seconds'], 0, 'Natural phrasing beats rushed fragments.'],
    ],
  },
  {
    day: 8,
    slug: 'booster-day-08',
    title: 'Day 8 · Linking ideas; write 100 words',
    goal: 'Connect cause, contrast, addition, and concession logically in a structured 100-word paragraph.',
    warmup: 'Look at these two ideas: "Public libraries are free. Many towns underfund them." How can you join them clearly?',
    explanation:
      'Strong writing links ideas intentionally rather than repeating "and... and... so...". Use "furthermore/moreover" to add support, "however/nevertheless" for contrast, "whereas" inside one sentence ("Rural clinics remain scarce, whereas city hospitals are crowded"), and "therefore/consequently" for results. Check clause grammar: "although" takes Subject + Verb; "despite" takes a noun or -ing phrase.',
    nepali: 'आठौं दिन: विचारहरू तर्कपूर्ण ढंगले जोड्न (however, furthermore, although, despite, therefore) र १०० शब्दको संगठित अनुच्छेद लेख्ने तरिका।',
    example: '"Although online courses widen access for rural students, reliable electricity remains essential; therefore, community study hubs offer practical support."',
    prompt: 'Write a single 90–120 word paragraph on whether secondary schools should teach practical budgeting, using at least three linking words (e.g. although, furthermore, therefore).',
    grammar: ['modal-verbs', 'punctuation-capitalization', 'clauses-relative', 'inversion-cleft-sentences', 'hedging-cohesion-ielts'],
    guided: [
      ['___ the heavy rainfall, the morning train arrived on time.', ['Despite', 'Although', 'Even though', 'Because'], 0, 'A noun phrase "the heavy rainfall" follows Despite.'],
      ['Solar panels require upfront funding; ___, they lower monthly electricity bills for years.', ['however', 'for example', 'such as', 'besides that of'], 0, 'However connects contrasting sentences after a semicolon or full stop.'],
      ['Pick accurate punctuation:', ['Costs rose; consequently, fewer students travelled.', 'Costs rose, consequently fewer students travelled.', 'Costs rose; consequently; fewer.', 'Costs rose consequently, fewer.'], 0, 'Conjunctive adverbs take semicolon + comma between two full clauses.'],
      ['The scholarship ___ covers tuition is open until May.', ['that', 'who', 'where', 'what'], 0, 'Thing subject in defining clause takes that/which.'],
      ['Which hedging modal fits balanced academic writing?', ['may help narrow', 'proves always without exception', 'must kill every problem', 'can’t never fail'], 0, 'Academic English prefers measured hedging like may help.'],
    ],
    test: [
      ['Complete: "___ public transport saves fuel, routes must stay punctual."', ['Although', 'Despite', 'In spite', 'Due'], 0, 'Full clause "public transport saves fuel" takes Although.'],
      ['Which pair joins a clause cleanly?', ['therefore, + full result', 'although, + noun only', 'despite + Subject + Verb', 'whereas + no main verb'], 0, 'Match linker type to grammatical structure.'],
      ['Choose the formal addition linker:', ['Furthermore', 'Anyhow', 'Plus like', 'And also too'], 0, 'Furthermore suits formal essays cleanly.'],
      ['Pick the relative pronoun for a person:', ['Students who revise weekly score more steadily.', 'Students which revise weekly score steadily.', 'Students what revise weekly.', 'Students where revise weekly.'], 0, 'People take who/that.'],
      ['In "Rarely do planners account for rural hills", why does "do" precede "planners"?', ['Subject-auxiliary inversion after negative/restrictive adverb', 'Spelling error', 'Question mark missing', 'Passive participle'], 0, 'Fronted negative/restrictive adverbs invert auxiliary and subject.'],
      ['Spot accurate comma use:', ['If funding increases, rural libraries can extend evening hours.', 'If funding increases rural libraries can extend, evening hours.', 'If, funding increases rural libraries extend.', 'If funding increases; rural libraries extend.'], 0, 'Comma follows an initial subordinate clause.'],
      ['What is the modal "ought to" closest to in meaning?', ['should', 'might not', 'used to', 'shall never'], 0, 'Ought to = moral or practical recommendation (should).'],
      ['Choose balanced hedging:', ['Small-group tutoring appears to boost retention.', 'Tutoring always guarantees 100% pass rates everywhere.', 'Tutoring must definitely fix everyone overnight.', 'Tutoring probably never might work.'], 0, 'Appears to + infinitive avoids overclaiming.'],
      ['Which linker gives an example cleanly inside a sentence?', [', such as soil testing and water harvesting.', ', moreover soil testing.', ', consequently soil testing.', ', although soil testing.'], 0, 'Such as introduces noun examples smoothly.'],
      ['When aiming for 100 clear words, best paragraph order is:', ['Topic claim -> explanation -> specific example -> brief consequence', 'Three unconnected facts -> greeting', 'Title -> bullet -> signature', 'Repeated thesis four times'], 0, 'Focused development creates coherence.'],
    ],
  },
  {
    day: 9,
    slug: 'booster-day-09',
    title: 'Day 9 · Main idea and detail; summarise a text',
    goal: 'Separate main arguments from supporting illustrations and paraphrase summaries in your own words.',
    warmup: 'When you read a long news report, how do you explain its point to a friend in just two sentences?',
    explanation:
      'Every dense paragraph holds one central claim and several examples, dates, or statistics supporting it. To summarise accurately, capture the author’s main claim plus one key qualification (contrast or condition), change sentence structure (for example active to passive or nominalisation), and omit tiny isolated numbers unless essential.',
    nepali: 'नवौं दिन: अनुच्छेदको मुख्य आशय र सहायक विवरण छुट्याएर आफ्नै शब्दमा संक्षेप (Summary) र अप्रत्यक्ष कथन लेख्ने सीप।',
    example: 'Source: "City cycle lanes doubled rider numbers, yet poor winter lighting kept evening commuters away." Summary: "Improved cycling infrastructure raised daytime ridership, though inadequate lighting limited evening use."',
    prompt: 'Summarise in 35–45 original words why bilingual note-taking helps exam revision without copying whole sentences from a textbook.',
    grammar: ['active-passive-voice', 'reported-speech', 'participle-nominalization', 'academic-vocabulary'],
    guided: [
      ['Which sentence paraphrases "The school reduced waste significantly"?', ['A substantial cut in waste was achieved by the school.', 'Waste is big in school now.', 'The school threw away twice as much.', 'Students disliked recycling bins.'], 0, 'Nominalisation + passive shifts grammar cleanly without changing meaning.'],
      ['Convert to reported speech: Asha said, "I will send the summary tomorrow." -> Asha said she ___ send the summary the next day.', ['would', 'will', 'can', 'is'], 0, 'Backshift will -> would in past reporting.'],
      ['What belongs in a 40-word summary?', ['Central claim and key caveat', 'Every single statistic and footnote', 'Your unrelated personal opinion', 'Copied verbatim clauses'], 0, 'Summaries condense main arguments + caveats.'],
      ['Choose the passive verb phrase:', ['Water samples were tested in the lab.', 'Chemists tested water samples.', 'The lab works fast.', 'Testing water is useful.'], 0, 'Were + past participle forms passive voice.'],
      ['Pick the precise academic synonym for "make clear":', ['clarify', 'confuse', 'shrink', 'delay'], 0, 'Clarify means make clear or explicit.'],
    ],
    test: [
      ['"The proposal was rejected due to rising fuel costs." What voice is this?', ['Passive voice', 'Future continuous', 'Direct imperative', 'Present perfect active'], 0, 'Was rejected = past passive.'],
      ['Turn into reported speech: "Did you finish?" -> He asked whether I ___.', ['had finished', 'finish', 'finishing', 'will finish'], 0, 'Reported yes/no question backshifts past simple -> past perfect/simple without do.'],
      ['What is nominalisation in "Frequent testing improved retention -> Frequent assessment led to better retention"?', ['Turning actions into noun phrases (assessment, retention)', 'Deleting subjects completely', 'Adding exclamation marks', 'Replacing verbs with slang'], 0, 'Academic summaries compress clauses via nouns.'],
      ['Which detail should usually be cut from a brief summary?', ['An anecdote about the speaker’s blue pen', 'The central cause and effect', 'The author’s concluding recommendation', 'Major scope limits'], 0, 'Minor illustrative trivia obscures the core argument.'],
      ['Choose accurate participle reduction: "Because it was published in 2024, the guide uses current figures."', ['Published in 2024, the guide uses current figures.', 'Publishing in 2024, the guide...', 'Having publish in 2024, the guide...', 'Be published in 2024, the guide...'], 0, 'Past participle clause cleanly condenses passive cause.'],
      ['Spot an accurate summary vs distortion: Source says "Some commuters prefer bicycles."', ['A section of travellers chooses cycling.', 'All commuters abandoned buses permanently.', 'Nobody rides bicycles anymore.', 'Bicycles cost more than cars for all users.'], 0, 'Preserve qualifiers like "some" accurately.'],
      ['What does "corroborate" mean in academic reading?', ['confirm with supporting evidence', 'deny angrily', 'translate word for word', 'postpone silently'], 0, 'Corroborate = confirm evidence.'],
      ['Pick accurate spelling in British academic prose:', ['summarise the findings', 'sumarize the findings', 'summaraise findings', 'sumarising finding'], 0, 'Double m, -ise ending in UK style (accepting -ize in answers).'],
      ['If a passage argues A yet concedes B, a good summary should:', ['State both A and the concession B briefly', 'Mention B only and ignore A', 'Turn concession B into the author’s main goal', 'Invent claim C'], 0, 'Concessions frame nuance accurately.'],
      ['Choose the best summary connector:', ['Overall, the study indicates that...', 'Once upon a time...', 'Write down below:', 'Wait a moment, see here...'], 0, 'Overall signals synthesis cleanly.'],
    ],
  },
  {
    day: 10,
    slug: 'booster-day-10',
    title: 'Day 10 · Review, mini test and next steps',
    goal: 'Synthesise tenses, articles, conditionals, future plans, and formal accuracy to plan your next level or exam pathway.',
    warmup: 'Look back across Days 1–9: which two rules improved your accuracy most, and which one still needs daily review?',
    explanation:
      'Consistent progress comes from spaced review plus one concrete target. Use conditionals and future tenses cleanly to plan next month: "If I practise twenty minutes each morning, I will have completed Unit A2 by March." Combine reading, listening, speaking, and writing each week rather than cramming one skill alone.',
    nepali: 'दसौं दिन: १०-दिने बुस्टरको समग्र पुनरावलोकन, भविष्य योजनाका काल (Future & Conditionals), मिनी परीक्षा र आगामी लक्ष्य चयन।',
    example: '"If the committee reviews the draft tomorrow, learners will have clear access before Friday; by next month we will have finished twenty lessons."',
    prompt: 'Write a 5-sentence study plan for the next 30 days using at least one future form ("will" or "will have") and one conditional ("If...").',
    grammar: ['future-simple', 'future-continuous', 'future-perfect', 'future-perfect-continuous', 'conditionals', 'subjunctive-mood'],
    guided: [
      ['By next Saturday, I ___ finished reading both short stories.', ['will have', 'will has', 'would had', 'have will'], 0, 'By + future point takes future perfect will have + V3.'],
      ['If the weather stays clear tomorrow, we ___ walk up the hill.', ['will', 'would have', 'had', 'were'], 0, 'First conditional realistic condition takes will + base verb.'],
      ['At 9:00 a.m. tomorrow, our cohort ___ taking a timed listening drill.', ['will be', 'will', 'was being', 'has been'], 0, 'Action in progress at future point uses will be + -ing.'],
      ['It is essential that every candidate ___ verified before testing.', ['be', 'is', 'was', 'being'], 0, 'Formal mandative subjunctive uses bare be.'],
      ['How often does spaced review reinforce memory best?', ['Increasing intervals after accurate recall (1d, 2d, 4d, 8d)', 'Never reviewing once seen', 'Memorising without context for 8 hours once', 'Deleting notes immediately'], 0, 'Expanding intervals strengthens long-term retention.'],
    ],
    test: [
      ['Complete first conditional: "If you revise daily, your accuracy ___ steadily."', ['will improve', 'would improved', 'improved', 'is improve'], 0, 'If + present simple -> will + base verb.'],
      ['Complete second conditional: "If I had four hours free, I ___ write two essays."', ['would', 'will', 'have', 'am'], 0, 'Hypothetical past condition -> would.'],
      ['Complete third conditional: "If she had checked the time, she ___ missed the briefing."', ['wouldn’t have', 'won’t have', 'didn’t had', 'wouldn’t has'], 0, 'Past unreal consequence uses would(n’t) have + V3.'],
      ['By 2028, she ___ been teaching English for a full decade.', ['will have', 'is', 'had', 'would be'], 0, 'Will have been + -ing tracks duration to a future point.'],
      ['Spot accurate subjunctive:', ['The dean recommended that the guide be updated.', 'The dean recommended that the guide is updating.', 'Recommended guide updating be.', 'The dean recommend update guide.'], 0, 'Recommend that + subject + base verb.'],
      ['Pick the right preposition + tense pair:', ['I look forward to hearing your feedback.', 'I look forward to hear your feedback.', 'I looking forward hearing.', 'I looked forward hear.'], 0, 'Look forward to + -ing.'],
      ['Choose UK-spelled formal conclusion:', ['I have organised my next study schedule.', 'I have organize my next schedule.', 'Schedule organized tomorrow I.', 'Organising I next week schedule.'], 0, 'Organised in UK English; have + V3 accurate.'],
      ['Notice accuracy check: "Each of the three tasks ___ a clear timer."', ['includes', 'include', 'including', 'were include'], 0, 'Head noun each is singular -> includes.'],
      ['What marks an assessment score on this studio?', ['Unofficial practice estimate', 'Guaranteed official government certificate', 'Random number', 'Permanent unchanging label'], 0, 'Practice scores remain unofficial estimates.'],
      ['What is the smartest step after passing a unit test at 80%+?', ['Move to the next unit and complete spaced reviews on schedule', 'Delete all previous answers', 'Stop practising completely for 6 months', 'Switch randomly without finishing tasks'], 0, 'Structured progression + spaced review builds fluency.'],
    ],
  },
];

export const TEN_DAY_BOOSTER_UNIT: UnitDraft = {
  slug: 'unit-10-day-english-booster',
  level: 'A2',
  track: '10-Day Booster',
  title: '10-day English booster',
  description: 'A focused 10-lesson progression moving from core sentence building and tenses to listening dictation, pronunciation contrasts, 60-second speaking, linked writing, summarising, and spaced review.',
  nepaliNotes: '१०-दिने अंग्रेजी बुस्टर पाठ्यक्रम: आधारभूत वाक्यदेखि उच्चारण, डिक्टेसन, लेखन र संक्षेपसम्म। (शिक्षक स्वीकृतिपछि प्रकाशित हुनेछ)',
  status: 'draft',
  lessons: BOOSTER_SPECS.map((s) => ({
    slug: s.slug,
    sortOrder: s.day,
    title: s.title,
    goal: s.goal,
    warmup: s.warmup,
    explanation: s.explanation,
    explanationNepali: s.nepali,
    audioUrl: '',
    workedExample: s.example,
    speakingWritingPrompt: s.prompt,
    grammarSlugs: s.grammar,
    guidedPractice: qs(s.guided),
    unitTest: qs(s.test),
  })),
};

export const INITIAL_CURRICULUM_DRAFTS: UnitDraft[] = [
  DAILY_ROUTINES_UNIT,
  TEN_DAY_BOOSTER_UNIT,
];

export const UNIT_TEST_PASS_PERCENT = 80;
