import { NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, isDatabaseConfigured } from '@/db';
import { questionHistory } from '@/db/schema';
import { getStudentSession } from '@/lib/auth';
import { BOOKS_LIBRARY } from '@/data/books';
import { generateUniqueQuestion } from '@/lib/gemini';

const requestSchema = z.object({
  topicSlug: z.string().default('present-simple'),
  difficulty: z
    .enum(['beginner', 'easy', 'intermediate', 'hard'])
    .default('beginner'),
  preferredType: z
    .enum(['multiple_choice', 'tile_builder', 'fill_blank'])
    .optional(),
  avoidPrompts: z.array(z.string()).optional().default([]),
  bookSlug: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const session = await getStudentSession();
    const body = await req.json();
    const parsed = requestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid question request' },
        { status: 400 }
      );
    }

    const { topicSlug, difficulty, preferredType, avoidPrompts, bookSlug } =
      parsed.data;

    let dbAvoidPrompts: string[] = [];
    if (session && isDatabaseConfigured()) {
      try {
        const db = getDb();
        const recent = await db
          .select({ questionText: questionHistory.questionText })
          .from(questionHistory)
          .where(eq(questionHistory.studentId, session.studentId))
          .orderBy(desc(questionHistory.createdAt))
          .limit(20);
        dbAvoidPrompts = recent.map((r) => r.questionText);
      } catch {
        // Ignore DB read error for non-blocking question generation
      }
    }

    let bookContext: { title: string; excerpt: string } | undefined;
    if (bookSlug) {
      const book = BOOKS_LIBRARY.find((b) => b.slug === bookSlug);
      if (book && book.chapters.length > 0) {
        const chapter =
          book.chapters[Math.floor(Math.random() * book.chapters.length)];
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

    return NextResponse.json({ question });
  } catch (error) {
    console.error('Generate question error:', error);
    return NextResponse.json(
      { error: 'Failed to generate question' },
      { status: 500 }
    );
  }
}
