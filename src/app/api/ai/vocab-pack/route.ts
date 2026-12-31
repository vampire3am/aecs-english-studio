import { getDb } from '@/db';
import { dictionary, reviews } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { guarded } from '@/lib/guard';
import { practice } from '@/lib/practice';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { generate } from '@/lib/provider';
import { getStudentSession } from '@/lib/auth';

const REVIEWED_VOCAB_BANK = {
  beginner: [
    { word: 'morning', phonetic: '/ˈmɔː.nɪŋ/', partOfSpeech: 'noun', meaning: 'The early part of the day before noon.', example: 'She drinks warm tea every morning.' },
    { word: 'kitchen', phonetic: '/ˈkɪtʃ.ɪn/', partOfSpeech: 'noun', meaning: 'The room where meals are prepared and cooked.', example: 'They cleaned the kitchen after dinner.' },
    { word: 'friend', phonetic: '/frend/', partOfSpeech: 'noun', meaning: 'Someone you know well and trust.', example: 'My friend walks to school with me.' },
    { word: 'collect', phonetic: '/kəˈlekt/', partOfSpeech: 'verb', meaning: 'To pick up or gather items from a place.', example: 'You can collect your parcel at the desk.' },
    { word: 'schedule', phonetic: '/ˈʃed.juːl/', partOfSpeech: 'noun', meaning: 'A planned list of times for tasks or classes.', example: 'Check the bus schedule before leaving.' },
  ],
  easy: [
    { word: 'resilient', phonetic: '/rɪˈzɪl.i.ənt/', partOfSpeech: 'adjective', meaning: 'Able to recover quickly from difficulties.', example: 'Resilient learners keep practising after mistakes.' },
    { word: 'journey', phonetic: '/ˈdʒɜː.ni/', partOfSpeech: 'noun', meaning: 'The act of travelling from one place to another.', example: 'The train journey took four hours.' },
    { word: 'advice', phonetic: '/ədˈvaɪs/', partOfSpeech: 'noun', meaning: 'Helpful guidance about what someone should do.', example: 'Her teacher gave practical study advice.' },
    { word: 'improve', phonetic: '/ɪmˈpruːv/', partOfSpeech: 'verb', meaning: 'To make something better or more effective.', example: 'Daily reading helps improve vocabulary.' },
    { word: 'reliable', phonetic: '/rɪˈlaɪ.ə.bəl/', partOfSpeech: 'adjective', meaning: 'Consistent and trustworthy when needed.', example: 'Take a reliable bus route in the morning.' },
  ],
  intermediate: [
    { word: 'articulate', phonetic: '/ɑːˈtɪk.jə.lət/', partOfSpeech: 'adjective', meaning: 'Able to express ideas clearly and effectively.', example: 'She gave an articulate explanation in the seminar.' },
    { word: 'compromise', phonetic: '/ˈkɒm.prə.maɪz/', partOfSpeech: 'noun', meaning: 'An agreement reached when both sides make concessions.', example: 'Both teams reached a workable compromise.' },
    { word: 'adequate', phonetic: '/ˈæd.ɪ.kwət/', partOfSpeech: 'adjective', meaning: 'Sufficient in quality or quantity for a purpose.', example: 'Allow adequate time to check your essay.' },
    { word: 'reluctant', phonetic: '/rɪˈlʌk.tənt/', partOfSpeech: 'adjective', meaning: 'Unwilling and hesitant to do something.', example: 'Many participants were reluctant to speak first.' },
    { word: 'evaluate', phonetic: '/ɪˈvæl.ju.eɪt/', partOfSpeech: 'verb', meaning: 'To judge the value or quality of evidence carefully.', example: 'Always evaluate the evidence before concluding.' },
  ],
  hard: [
    { word: 'corroborate', phonetic: '/kəˈrɒb.ə.reɪt/', partOfSpeech: 'verb', meaning: 'To confirm or support a statement with independent evidence.', example: 'Archival notes corroborate the witness account.' },
    { word: 'ostensibly', phonetic: '/ɒˈsten.sə.bli/', partOfSpeech: 'adverb', meaning: 'Apparently or stated as true, though perhaps not actually so.', example: 'The policy was ostensibly designed to save fuel.' },
    { word: 'mitigate', phonetic: '/ˈmɪt.ɪ.ɡeɪt/', partOfSpeech: 'verb', meaning: 'To make something harmful or severe less intense.', example: 'Trees help mitigate heat along paved streets.' },
    { word: 'conspicuous', phonetic: '/kənˈspɪk.ju.əs/', partOfSpeech: 'adjective', meaning: 'Standing out clearly and easily noticed.', example: 'His absence from the panel was conspicuous.' },
    { word: 'discrepancy', phonetic: '/dɪˈskrep.ən.si/', partOfSpeech: 'noun', meaning: 'An unexpected difference between figures or accounts.', example: 'Auditors noticed a discrepancy in the attendance totals.' },
  ],
} as const;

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

      const [savedDict, savedReviews] = await Promise.all([
        getDb().select({ word: dictionary.word }).from(dictionary).where(eq(dictionary.studentId, session.studentId)),
        getDb().select({ solution: reviews.solution }).from(reviews).where(eq(reviews.studentId, session.studentId)),
      ]);
      const exclude = new Set([
        ...avoidWords.map((w) => w.trim().toLowerCase()),
        ...savedDict.map((r) => r.word.trim().toLowerCase()),
        ...savedReviews.map((r) => r.solution.trim().toLowerCase()),
      ]);
      const pool = REVIEWED_VOCAB_BANK[difficulty].filter(
        (c) => !exclude.has(c.word.toLowerCase()),
      );
      const secondaryPool = Object.values(REVIEWED_VOCAB_BANK)
        .flat()
        .filter((c) => !exclude.has(c.word.toLowerCase()));
      const selectedCards = (pool.length ? pool : secondaryPool).slice(0, 3);
      if (!selectedCards.length) {
        return NextResponse.json(
          { error: 'All reviewed flashcards at this level are already in your deck.' },
          { status: 503 },
        );
      }

      return pack({
        cards: [...selectedCards],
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
