import { guarded } from '@/lib/guard';
import { GRAMMAR_TOPICS } from '@/data/curriculum';
import { practice, issue, fail } from '@/lib/practice';
import { NextResponse } from 'next/server';
import { desc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, isDatabaseConfigured } from '@/db';
import { questionHistory } from '@/db/schema';
import { getStudentSession } from '@/lib/auth';
import { BOOKS_LIBRARY } from '@/data/books';
import { generateUniqueQuestion } from '@/lib/gemini';

const requestSchema = z.object({
  chapter: z.number().int().min(0).default(0),
  mode: z.enum(['reading', 'listening']).default('reading'),
  topicSlug: z.string().max(120).default('present-simple'),
  difficulty: z.enum(['beginner', 'easy', 'intermediate', 'hard']).default('beginner'),
  preferredType: z.enum(['multiple_choice', 'tile_builder', 'fill_blank']).optional(),
  avoidPrompts: z.array(z.string().max(2000)).max(30).optional().default([]),
  bookSlug: z.string().optional(),
});

async function handle(req: Request) {
  return practice(req, async (id, ageLimit) => {
    try {
      const session = await getStudentSession();
      const body = await req.json();
      const parsed = requestSchema.safeParse(body);

      if (!parsed.success) {
        return NextResponse.json({ error: 'Invalid question request' }, { status: 400 });
      }

      const { topicSlug, difficulty, preferredType, avoidPrompts, bookSlug } = parsed.data;

      const topic = GRAMMAR_TOPICS.find((t) => t.slug === topicSlug);
      if (!topic || (ageLimit < 13 && topic.difficulty === 'hard' && !bookSlug))
        return fail('Choose a different topic.');
      let dbAvoidPrompts: string[] = [];
      if (session && isDatabaseConfigured()) {
        try {
          const db = getDb();
          const [recent, pending] = await Promise.all([
            db
              .select({ questionText: questionHistory.questionText })
              .from(questionHistory)
              .where(eq(questionHistory.studentId, session.studentId))
              .orderBy(desc(questionHistory.createdAt))
              .limit(35),
            db.execute(
              sql`select data::jsonb->>'prompt' as prompt from events where student_id=${session.studentId} and kind='quiz' and not used and created_at>now()-interval '4 hours' order by created_at desc limit 15`,
            ),
          ]);
          dbAvoidPrompts = [
            ...recent.map((r) => r.questionText),
            ...pending.rows.map((r) => String(r.prompt || '')).filter(Boolean),
          ];
        } catch {
          // Ignore DB read error for non-blocking question generation
        }
      }

      let bookContext: { title: string; excerpt: string } | undefined;
      if (bookSlug) {
        const book = BOOKS_LIBRARY.find((b) => b.slug === bookSlug);
        if (!book || book.minAge > ageLimit || !book.chapters[parsed.data.chapter]) return fail();
        {
          const chapter = book.chapters[parsed.data.chapter];
          bookContext = { title: book.title, excerpt: chapter.content };
        }
      }

      const question = await generateUniqueQuestion({
        topicSlug,
        difficulty,
        age: session?.age ?? 12,
        preferredType,
        avoidPrompts: [...new Set([...avoidPrompts, ...dbAvoidPrompts])],
        bookContext,
      });

      if (bookContext && !question.aiPowered) {
        const passage =
          bookContext.excerpt.split(/(?<=[.!?])\s+/).find((s) => /[A-Za-z]{5,}/.test(s)) ??
          bookContext.excerpt;
        const words = passage.match(/\b[A-Za-z]{5,}\b/g);
        const word =
          words?.[Math.floor(Math.random() * Math.min(8, words.length))] || passage.split(' ')[0];
        const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        Object.assign(question, {
          type: 'fill_blank',
          prompt: passage.replace(new RegExp(`\\b${escaped}\\b`), '____'),
          instruction: 'Complete this line from the chapter.',
          correctAnswer: word,
          explanation: 'From ' + bookContext.title,
          tiles: undefined,
          options: undefined,
        });
      }
      const { correctAnswer, explanation, ...visible } = question;
      const key = await issue(id, 'quiz', {
        difficulty,
        slug: bookSlug ? [parsed.data.mode, bookSlug, parsed.data.chapter].join(':') : topicSlug,
        category: bookSlug ? parsed.data.mode : topic.category,
        bookSlug,
        correctAnswer,
        explanation,
        prompt: question.prompt,
      });
      return NextResponse.json({ question: { ...visible, key } });
    } catch {
      console.error('Generate question error:');
      return NextResponse.json(
        { error: 'Retry this question or choose another topic.' },
        { status: 500 },
      );
    }
  });
}

export const POST = guarded('ai/generate-question', handle);
