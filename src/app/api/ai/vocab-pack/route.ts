import { getDb } from '@/db';
import { reviews } from '@/db/schema';
import { guarded } from '@/lib/guard';
import { practice } from '@/lib/practice';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { generate } from '@/lib/provider';
import { getStudentSession } from '@/lib/auth';

const vocabReqSchema = z.object({
  theme: z.string().max(150).default('Everyday & Global Travel'),
  difficulty: z.enum(['beginner', 'easy', 'intermediate', 'hard']).default('easy'),
  avoidWords: z.array(z.string().max(100)).max(100).default([]),
});

async function handle(req: Request) {
  return practice(req, async () => {
    try {
      const session = await getStudentSession();
      if (!session) return NextResponse.json({ error: 'Sign in again.' }, { status: 401 });
      const pack = async (result: {
        cards: {
          word: string;
          meaning: string;
          example: string;
          phonetic: string;
          partOfSpeech: string;
        }[];
        aiPowered: boolean;
      }) => {
        await getDb()
          .insert(reviews)
          .values(
            result.cards.map((c) => ({
              studentId: session.studentId,
              topic: 'Vocabulary',
              skill: 'vocabulary',
              prompt: 'Recall the word · ' + c.meaning + ' (' + c.word[0] + '…)',
              solution: c.word,
              difficulty,
              attempts: 0,
              correct: 0,
              run: 0,
              duration: 0,
              due: new Date(),
            })),
          )
          .onConflictDoNothing();
        return NextResponse.json(result);
      };
      const body = await req.json();
      const parsed = vocabReqSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
      }

      const { theme, difficulty, avoidWords } = parsed.data;
      const age = session?.age ?? 14;
      const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;

      if (apiKey && age >= 13) {
        try {
          const prompt = `Generate 5 unique, high-value English vocabulary flashcards for a student (age ${age < 18 ? 'teen' : 'adult'}, level: ${difficulty}) on the theme "${theme}".
Do NOT include these words: ${avoidWords.join(', ') || 'none'}.
Return ONLY valid JSON:
{
  "cards": [
    {
      "word": "word or phrasal verb",
      "phonetic": "/simple pronunciation/",
      "partOfSpeech": "noun/verb/adjective/etc",
      "meaning":"definition, synonyms, contrasting words and common collocations",
      "example": "natural example sentence"
    }
  ]
}`;
          const res = { text: await generate('vocabulary', prompt) };
          const data = JSON.parse(res.text?.trim() ?? '{}');
          if (
            z
              .array(
                z.object({
                  word: z.string().trim().min(1).max(90),
                  meaning: z.string().trim().min(1).max(350),
                  example: z.string(),
                  partOfSpeech: z.string(),
                  phonetic: z.string(),
                }),
              )
              .min(1)
              .max(30)
              .safeParse(data.cards).success
          ) {
            return pack({
              cards: data.cards.map((c: Record<string, string>) => ({
                word: c.word,
                meaning: c.meaning,
                phonetic: c.phonetic,
                partOfSpeech: c.partOfSpeech,
                example: c.example,
              })),
              aiPowered: true,
            });
          }
        } catch {
          console.error('Gemini vocab pack error:');
        }
      }

      return pack({
        cards: [
          {
            word: 'resilient',
            phonetic: '/rɪˈzɪl.i.ənt/',
            partOfSpeech: 'adjective',
            meaning: 'Able to recover quickly from difficulties.',
            example: 'Resilient learners keep practicing even after making mistakes.',
          },
          {
            word: 'articulate',
            phonetic: '/ɑːrˈtɪk.jə.lət/',
            partOfSpeech: 'adjective / verb',
            meaning: 'Able to express thoughts and ideas clearly and effectively.',
            example: 'She gave an articulate presentation at the international conference.',
          },
        ],
        aiPowered: false,
      });
    } catch {
      return NextResponse.json(
        { error: 'Retry the word pack or review your saved words.' },
        { status: 500 },
      );
    }
  });
}

export const POST = guarded('ai/vocab-pack', handle);
