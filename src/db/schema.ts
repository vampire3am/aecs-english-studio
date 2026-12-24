import {
  pgTable,
  serial,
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
  verified: boolean('verified').default(false).notNull(),
  version: integer('version').default(0).notNull(),
  passwordHash: text('password_hash').notNull(),
  age: integer('age').notNull(),
  level: text('level').notNull().default('beginner'), // beginner | easy | intermediate | hard
  xp: integer('xp').notNull().default(0),
  streak: integer('streak').notNull().default(1),
  hearts: integer('hearts').notNull().default(5),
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

export const writingSubmissions = pgTable('writing_submissions', {
  id: serial('id').primaryKey(),
  studentId: integer('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  prompt: text('prompt').notNull(),
  submission: text('submission').notNull(),
  aiFeedback: text('ai_feedback').notNull(),
  score: integer('score').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const examResults = pgTable('exam_results', {
  id: serial('id').primaryKey(),
  studentId: integer('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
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
});

export type Student = typeof students.$inferSelect;
export type NewStudent = typeof students.$inferInsert;

export const events = pgTable(
  'events',
  {
    key: text('key').primaryKey(),
    studentId: integer('student_id').references(() => students.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull(),
    data: text('data').notNull().default(''),
    used: boolean('used').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('events_recent').on(t.studentId, t.createdAt)],
);
