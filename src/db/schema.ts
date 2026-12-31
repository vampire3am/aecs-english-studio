import {
  pgTable,
  serial,
  jsonb,
  real,
  text,
  integer,
  boolean,
  timestamp,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';

export const students = pgTable('students', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull().unique(),
  blocked: boolean('blocked').default(false).notNull(),
  guardian: text('guardian'),
  consent: text('consent'),
  consentedAt: timestamp('consented_at'),
  withdrawnAt: timestamp('withdrawn_at'),
  goal: integer('goal').default(5).notNull(),
  track: text('track').default('General').notNull(),
  band: text('band'),
  verified: boolean('verified').default(false).notNull(),
  googleSub: text('google_sub').unique(),
  ageConfirmed: boolean('age_confirmed').default(false).notNull(),
  version: integer('version').default(0).notNull(),
  passwordHash: text('password_hash').notNull(),
  age: integer('age').notNull(),
  level: text('level').notNull().default('beginner'), // beginner | easy | intermediate | hard
  xp: integer('xp').notNull().default(0),
  streak: integer('streak').notNull().default(1),
  hearts: integer('hearts').notNull().default(5),
  timeZone: text('time_zone').notNull().default('Asia/Kathmandu'),
  lastActiveDate: text('last_active_date'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const grammarProgress = pgTable(
  'grammar_progress',
  {
    id: serial('id').primaryKey(),
    studentId: integer('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    topicSlug: text('topic_slug').notNull(),
    category: text('category').notNull(), // tenses | grammar | vocabulary | writing
    masteryScore: integer('mastery_score').notNull().default(0),
    lessonsCompleted: integer('lessons_completed').notNull().default(0),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('student_topic_idx').on(table.studentId, table.topicSlug)],
);

export const questionHistory = pgTable(
  'question_history',
  {
    id: serial('id').primaryKey(),
    studentId: integer('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    topicSlug: text('topic_slug').notNull(),
    questionHash: text('question_hash').notNull(),
    questionText: text('question_text').notNull(),
    isCorrect: boolean('is_correct').notNull(),
    xpEarned: integer('xp_earned').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('student_recent').on(t.studentId, t.createdAt)],
);

export const bookProgress = pgTable(
  'book_progress',
  {
    id: serial('id').primaryKey(),
    studentId: integer('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    bookSlug: text('book_slug').notNull(),
    difficulty: text('difficulty').notNull(), // beginner | easy | intermediate | hard
    chaptersCompleted: integer('chapters_completed').notNull().default(0),
    quizPassed: boolean('quiz_passed').notNull().default(false),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('student_book_idx').on(table.studentId, table.bookSlug)],
);

export const writingSubmissions = pgTable(
  'writing_submissions',
  {
    id: serial('id').primaryKey(),
    studentId: integer('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    prompt: text('prompt').notNull(),
    submission: text('submission').notNull(),
    analysis: jsonb('analysis'),
    aiFeedback: text('ai_feedback').notNull(),
    score: integer('score').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('writing_history').on(t.studentId, t.createdAt)],
);

export const examResults = pgTable(
  'exam_results',
  {
    id: serial('id').primaryKey(),
    studentId: integer('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    details: jsonb('details'),
    totalScore: integer('total_score').notNull(),
    maxScore: integer('max_score').notNull().default(20),
    grammarScore: integer('grammar_score').notNull(),
    structureScore: integer('structure_score').notNull(),
    vocabScore: integer('vocab_score').notNull(),
    readingScore: integer('reading_score').notNull(),
    examPrepScore: integer('exam_prep_score').notNull(),
    ieltsEstimate: text('ielts_estimate'),
    pteEstimate: integer('pte_estimate'),
    detEstimate: integer('det_estimate'),
    cefrLevel: text('cefr_level'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('exam_history').on(t.studentId, t.createdAt)],
);

export type Student = typeof students.$inferSelect;
export type NewStudent = typeof students.$inferInsert;

export const events = pgTable(
  'events',
  {
    key: text('key').primaryKey(),
    studentId: integer('student_id').references(() => students.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull(),
    data: text('data').notNull().default(''),
    points: integer('points').default(0).notNull(),
    claimedAt: timestamp('claimed_at'),
    used: boolean('used').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('events_recent').on(t.studentId, t.createdAt)],
);

const owner = () =>
  integer('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' });
const created = () => timestamp('created_at').defaultNow().notNull();
export const limits = pgTable(
  'limits',
  {
    key: text('key').primaryKey(),
    hits: integer('hits').default(1).notNull(),
    expires: timestamp('expires').notNull(),
  },
  (t) => [index('limit_expiry').on(t.expires)],
);
export const audit = pgTable('audit', {
  id: serial('id').primaryKey(),
  subject: text('subject').notNull(),
  action: text('action').notNull(),
  status: integer('status').notNull(),
  createdAt: created(),
});
export const usage = pgTable(
  'ai_usage',
  {
    id: serial('id').primaryKey(),
    studentId: owner(),
    feature: text('feature').notNull(),
    model: text('model').notNull(),
    version: text('version').notNull(),
    tokens: integer('tokens').default(0).notNull(),
    cost: real('cost'),
    state: text('state').notNull(),
    createdAt: created(),
  },
  (t) => [index('usage_by_student').on(t.studentId, t.createdAt)],
);
export const reviews = pgTable(
  'reviews',
  {
    id: serial('id').primaryKey(),
    studentId: owner(),
    topic: text('topic').notNull(),
    skill: text('skill').notNull(),
    prompt: text('prompt').notNull(),
    solution: text('solution').notNull(),
    difficulty: text('difficulty').notNull(),
    attempts: integer('attempts').notNull(),
    correct: integer('correct').notNull(),
    run: integer('run').notNull(),
    duration: integer('duration').notNull(),
    due: timestamp('due').notNull(),
    last: timestamp('last').defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('review_item').on(t.studentId, t.topic, t.prompt),
    index('due_queue').on(t.studentId, t.due),
  ],
);
// Validated Gemini content only. No learner answers, timing or personal data.
export const academicPapers = pgTable('academic_papers', {
  id: serial('id').primaryKey(),
  blocks: jsonb('blocks').notNull(),
  createdAt: created(),
});

export const runs = pgTable(
  'assessments',
  {
    key: text('key').primaryKey(),
    studentId: owner(),
    kind: text('kind').notNull(),
    paperId: integer('paper_id'),
    spec: jsonb('spec').notNull(),
    result: jsonb('result'),
    submitted: timestamp('submitted'),
    createdAt: created(),
  },
  (t) => [
    index('recent_tasks').on(t.studentId, t.createdAt),
    uniqueIndex('student_paper').on(t.studentId, t.paperId),
  ],
);
export const orgs = pgTable('organisations', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
});
const org = () =>
  integer('org_id')
    .notNull()
    .references(() => orgs.id);
export const members = pgTable(
  'members',
  { id: serial('id').primaryKey(), studentId: owner(), orgId: org(), role: text('role').notNull() },
  (t) => [uniqueIndex('member_per_org').on(t.orgId, t.studentId)],
);
export const classes = pgTable('classes', {
  id: serial('id').primaryKey(),
  orgId: org(),
  teacher: integer('teacher').references(() => students.id, { onDelete: 'set null' }),
  name: text('name').notNull(),
});
const group = () =>
  integer('class_id')
    .notNull()
    .references(() => classes.id);
export const enrolments = pgTable(
  'enrolments',
  { id: serial('id').primaryKey(), classId: group(), studentId: owner(), since: created() },
  (t) => [uniqueIndex('roster').on(t.classId, t.studentId)],
);
export const tasks = pgTable('tasks', {
  id: serial('id').primaryKey(),
  classId: group(),
  kind: text('kind').notNull(),
  instructions: text('instructions').notNull(),
  createdAt: created(),
});
export const work = pgTable(
  'class_work',
  {
    id: serial('id').primaryKey(),
    task: integer('task')
      .notNull()
      .references(() => tasks.id),
    studentId: owner(),
    submission: text('submission').notNull(),
    feedback: text('feedback'),
    createdAt: created(),
  },
  (t) => [uniqueIndex('one_response').on(t.task, t.studentId)],
);

export const goals = pgTable('learning_goals', {
  studentId: owner().primaryKey(),
  preferences: jsonb('preferences').notNull(),
  plan: jsonb('plan').notNull(),
  updated: timestamp('updated').defaultNow().notNull(),
});
export const notebook = pgTable(
  'notebook',
  {
    id: serial('id').primaryKey(),
    studentId: owner(),
    ref: text('ref').notNull(),
    entry: jsonb('entry').notNull(),
    misses: integer('misses').default(1).notNull(),
    resolved: boolean('resolved').default(false).notNull(),
    updated: timestamp('updated').defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('one_note').on(t.studentId, t.ref),
    index('open_notes').on(t.studentId, t.resolved, t.updated),
  ],
);
export const dictionary = pgTable(
  'dictionary',
  {
    id: serial('id').primaryKey(),
    studentId: owner(),
    word: text('word').notNull(),
    card: jsonb('card').notNull(),
    due: timestamp('due').defaultNow().notNull(),
    run: integer('run').default(0).notNull(),
  },
  (t) => [
    uniqueIndex('one_word').on(t.studentId, t.word),
    index('word_due').on(t.studentId, t.due),
  ],
);
export const recalls = pgTable(
  'recalls',
  {
    id: serial('id').primaryKey(),
    card: integer('card')
      .notNull()
      .references(() => dictionary.id, { onDelete: 'cascade' }),
    correct: boolean('correct').notNull(),
    createdAt: created(),
  },
  (t) => [index('card_history').on(t.card, t.createdAt)],
);
export const dialogue = pgTable(
  'dialogue',
  {
    id: serial('id').primaryKey(),
    studentId: owner(),
    key: text('key').notNull().unique(),
    question: text('question').notNull(),
    answer: jsonb('answer'),
    createdAt: created(),
  },
  (t) => [index('by_learner').on(t.studentId, t.createdAt)],
);

export const rehearsals = pgTable(
  'rehearsals',
  {
    key: text('key').primaryKey(),
    studentId: owner(),
    path: text('path').notNull(),
    sequence: jsonb('sequence').notNull(),
    position: integer('position').notNull().default(0),
    active: text('active'),
    createdAt: created(),
    finished: timestamp('finished'),
  },
  (t) => [index('rehearsal_history').on(t.studentId, t.createdAt)],
);

export const listeningClips = pgTable('listening_clips', {
  hash: text('hash').primaryKey(),
  mp3: text('mp3'),
  lease: text('lease').notNull(),
  started: timestamp('started').defaultNow().notNull(),
});

export const curriculumUnits = pgTable('curriculum_units', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  level: text('level').notNull(),
  track: text('track').notNull().default('CEFR'),
  title: text('title').notNull(),
  description: text('description').notNull(),
  nepaliNotes: text('nepali_notes').notNull().default(''),
  authorId: integer('author_id').references(() => students.id, { onDelete: 'set null' }),
  reviewerId: integer('reviewer_id').references(() => students.id, { onDelete: 'set null' }),
  status: text('status').notNull().default('draft'),
  version: integer('version').notNull().default(1),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const curriculumLessons = pgTable('curriculum_lessons', {
  id: serial('id').primaryKey(),
  unitId: integer('unit_id')
    .notNull()
    .references(() => curriculumUnits.id, { onDelete: 'cascade' }),
  slug: text('slug').notNull().unique(),
  sortOrder: integer('sort_order').notNull().default(1),
  title: text('title').notNull(),
  goal: text('goal').notNull(),
  warmup: text('warmup').notNull(),
  explanation: text('explanation').notNull(),
  explanationNepali: text('explanation_nepali').notNull().default(''),
  audioUrl: text('audio_url').notNull().default(''),
  workedExample: text('worked_example').notNull(),
  speakingWritingPrompt: text('speaking_writing_prompt').notNull(),
  grammarSlugs: jsonb('grammar_slugs').$type<string[]>().notNull().default([]),
  authorId: integer('author_id').references(() => students.id, { onDelete: 'set null' }),
  reviewerId: integer('reviewer_id').references(() => students.id, { onDelete: 'set null' }),
  status: text('status').notNull().default('draft'),
  version: integer('version').notNull().default(1),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const curriculumActivities = pgTable('curriculum_activities', {
  id: serial('id').primaryKey(),
  lessonId: integer('lesson_id')
    .notNull()
    .references(() => curriculumLessons.id, { onDelete: 'cascade' }),
  kind: text('kind').notNull(),
  sortOrder: integer('sort_order').notNull().default(1),
  prompt: text('prompt').notNull(),
  options: jsonb('options').$type<string[]>().notNull().default([]),
  answer: text('answer').notNull(),
  tip: text('tip').notNull().default(''),
  nepaliNotes: text('nepali_notes').notNull().default(''),
  authorId: integer('author_id').references(() => students.id, { onDelete: 'set null' }),
  reviewerId: integer('reviewer_id').references(() => students.id, { onDelete: 'set null' }),
  status: text('status').notNull().default('draft'),
  version: integer('version').notNull().default(1),
});

export const lessonProgress = pgTable(
  'lesson_progress',
  {
    id: serial('id').primaryKey(),
    studentId: owner(),
    lessonSlug: text('lesson_slug').notNull(),
    stage: text('stage').notNull().default('goal'),
    guidedScore: integer('guided_score').notNull().default(0),
    unitTestScore: integer('unit_test_score').notNull().default(0),
    passed: boolean('passed').notNull().default(false),
    productionResponse: text('production_response').notNull().default(''),
    spacedReviewDue: timestamp('spaced_review_due'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('lesson_progress_student_lesson_uidx').on(t.studentId, t.lessonSlug)],
);
