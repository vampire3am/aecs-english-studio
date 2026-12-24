import { practice } from '@/lib/practice';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';
import { getStudentSession } from '@/lib/auth';

const vocabReqSchema = z.object({
  theme: z.string().max(150).default('Everyday & Global Travel'),
  difficulty: z.enum(['beginner', 'easy', 'intermediate', 'hard']).default('easy'),
  avoidWords: z.array(z.string().max(100)).max(100).default([]),
});

export async function POST(req: Request) {
  return practice(req, async () => {
    try {
      const session = await getStudentSession();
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
          const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: 20000 } });
          const prompt = `Generate 5 unique, high-value English vocabulary flashcards for a student (age ${age}, level: ${difficulty}) on the theme "${theme}".
Do NOT include these words: ${avoidWords.join(', ') || 'none'}.
Return ONLY valid JSON:
{
  "cards": [
    {
      "word": "word or phrasal verb",
      "phonetic": "/simple pronunciation/",
      "partOfSpeech": "noun/verb/adjective/etc",
      "meaning": "clear definition",
      "example": "natural example sentence"
    }
  ]
}`;
          const res = await ai.models.generateContent({
            model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
            contents: prompt,
            config: { responseMimeType: 'application/json', temperature: 1.0 },
          });
          const data = JSON.parse(res.text?.trim() ?? '{}');
          if (
            z
              .array(
                z.object({
                  word: z.string(),
                  meaning: z.string(),
                  example: z.string(),
                  partOfSpeech: z.string(),
                  phonetic: z.string(),
                }),
              )
              .min(1)
              .max(30)
              .safeParse(data.cards).success
          ) {
            return NextResponse.json({ cards: data.cards, aiPowered: true });
          }
        } catch (err) {
          console.error('Gemini vocab pack error:', err);
        }
      }

      return NextResponse.json({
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
      return NextResponse.json({ error: 'Failed to generate vocab pack' }, { status: 500 });
    }
  });
}
