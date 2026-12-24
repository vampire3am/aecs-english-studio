import { GoogleGenAI } from '@google/genai';
import { localQuestion } from './exercise';
import crypto from 'node:crypto';
import { z } from 'zod';
import { GRAMMAR_TOPICS, type Difficulty } from '@/data/curriculum';

export const GeneratedQuestionSchema = z.object({
  id: z.string(),
  type: z.enum(['multiple_choice', 'tile_builder', 'fill_blank']),
  topicSlug: z.string(),
  difficulty: z.enum(['beginner', 'easy', 'intermediate', 'hard']),
  prompt: z.string(),
  instruction: z.string(),
  options: z.array(z.string()).optional(),
  tiles: z.array(z.string()).optional(),
  correctAnswer: z.string(),
  explanation: z.string(),
  funFact: z.string().optional(),
  aiPowered: z.boolean().optional(),
});

export type GeneratedQuestion = z.infer<typeof GeneratedQuestionSchema>;

const THEMES = [
  'space exploration and astronauts',
  'a bustling morning market',
  'Himalayan mountain trekking',
  'friendly robots and coding',
  'deep ocean creatures',
  'a school science fair',
  'cricket and football matches',
  'a cozy bakery and cooking',
  'music, guitars, and concerts',
  'ancient libraries and detectives',
  'wildlife photography in national parks',
  'eco-friendly cities of the future',
];

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey, httpOptions: { timeout: 20000 } });
}

export function hashQuestion(text: string): string {
  return crypto.createHash('sha256').update(text.trim().toLowerCase()).digest('hex').slice(0, 16);
}

export async function generateUniqueQuestion(params: {
  topicSlug: string;
  difficulty: Difficulty;
  age: number;
  preferredType?: 'multiple_choice' | 'tile_builder' | 'fill_blank';
  avoidPrompts?: string[];
  bookContext?: { title: string; excerpt: string };
}): Promise<GeneratedQuestion> {
  const { topicSlug, difficulty, age, preferredType, avoidPrompts = [], bookContext } = params;

  const topic = GRAMMAR_TOPICS.find((t) => t.slug === topicSlug) ?? GRAMMAR_TOPICS[0];
  const isKid = age < 13;
  const theme = THEMES[Math.floor(Math.random() * THEMES.length)];
  const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const chosenType: 'multiple_choice' | 'tile_builder' | 'fill_blank' =
    preferredType ??
    (isKid
      ? Math.random() > 0.45
        ? 'tile_builder'
        : 'multiple_choice'
      : (['multiple_choice', 'tile_builder', 'fill_blank'] as const)[
          Math.floor(Math.random() * 3)
        ]);

  const client = params.age < 13 ? null : getGeminiClient();

  if (client) {
    try {
      const avoidList =
        avoidPrompts.length > 0
          ? `NEVER repeat or closely paraphrase these previously asked prompts:\n${avoidPrompts
              .slice(0, 12)
              .map((p, i) => `${i + 1}. ${p}`)
              .join('\n')}`
          : '';

      const contextBlock = bookContext
        ? `Base this reading-comprehension & grammar question on the book "${bookContext.title}" using this excerpt:\n"${bookContext.excerpt}"`
        : `Topic: ${topic.title} (${topic.formula}). Rule: ${topic.shortRule}. Setting/Theme for freshness: ${theme}.`;

      const typeRules =
        chosenType === 'tile_builder'
          ? `type MUST be "tile_builder". Provide "tiles": an array of 5 to 9 shuffled individual words/phrases that form one exact grammatical English sentence, plus 1-2 extra distractor words if difficulty is intermediate/hard (or exact words for beginner/easy). "correctAnswer" MUST be the exact grammatically correct sentence joined by single spaces. "prompt" should be a fun instruction or incomplete cue (e.g. "Arrange the tiles to describe what happened yesterday:" or a Nepali/context clue).`
          : chosenType === 'fill_blank'
            ? `type MUST be "fill_blank". "prompt" must contain a clear sentence with "_____" where the target grammar word/verb phrase belongs (give the base verb in parentheses if needed, e.g., "(go)"). "correctAnswer" is the exact missing word/phrase.`
            : `type MUST be "multiple_choice". Provide "options": an array of exactly 4 distinct plausible choices. "correctAnswer" MUST match one of the 4 options verbatim.`;

      const systemPrompt = `You are a senior English assessment designer for AECS (Abroad Education Consultancy Services).
Generate ONE brand-new, high-rigor, non-repetitive English practice question.
Student age: ${age} (${
        isKid
          ? 'Youth under 13: clear, age-appropriate, engaging everyday English'
          : age >= 18
            ? 'Adult 18+ (Bachelor’s/Master’s/IELTS/PTE candidate): STRICTLY rigorous academic, professional, or IELTS Band 7.5–9.0 level. NEVER use childish characters, animals, or trivial elementary sentences.'
            : 'Teen 13–17: engaging, mature high-school and pre-university English'
      }).
Difficulty: ${difficulty}.
Unique seed: ${nonce}.
${contextBlock}
${typeRules}
${avoidList}

Return ONLY valid JSON matching this exact shape:
{
  "type": "${chosenType}",
  "prompt": "string",
  "instruction": "short 4-8 word instruction",
  "options": ["only for multiple_choice, 4 strings"],
  "tiles": ["only for tile_builder, shuffled word strings"],
  "correctAnswer": "exact answer string",
  "explanation": "clear 1-2 sentence explanation of why this is right",
  "funFact": "optional short encouraging tip"
}`;

      const response = await client.models.generateContent({
        model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
        contents: systemPrompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 1.0,
        },
      });

      const rawText = response.text?.trim() ?? '';
      const parsed = JSON.parse(rawText);

      const validated = GeneratedQuestionSchema.parse({
        id: `q-${nonce}`,
        type: chosenType,
        topicSlug,
        difficulty,
        prompt: String(parsed.prompt),
        instruction: String(parsed.instruction || 'Solve this challenge'),
        options: Array.isArray(parsed.options) ? parsed.options.map(String) : undefined,
        tiles: Array.isArray(parsed.tiles) ? parsed.tiles.map(String) : undefined,
        correctAnswer: String(parsed.correctAnswer),
        explanation: String(parsed.explanation),
        funFact: parsed.funFact ? String(parsed.funFact) : undefined,
        aiPowered: true,
      });

      if (
        !parsed.prompt ||
        !parsed.correctAnswer ||
        !parsed.explanation ||
        (chosenType === 'multiple_choice' &&
          !validated.options?.includes(validated.correctAnswer)) ||
        (chosenType === 'tile_builder' && !validated.tiles?.length)
      )
        throw Error('Incomplete question');
      return validated;
    } catch (err) {
      console.error('Gemini question generation error, using dynamic fallback:', err);
    }
  }

  return localQuestion(topic, Math.floor(Math.random() * topic.examples.length), chosenType);
}

export async function evaluateWritingWithAI(params: {
  prompt: string;
  submission: string;
  age: number;
  level: Difficulty;
}): Promise<{
  score: number;

  metrics: {
    taskResponse: number;
    cohesionCoherence: number;
    grammaticalRange: number;
    lexicalFluency: number;
  };
  feedback: string;
  correctedVersion: string;
  strengths: string[];
  tips: string[];
  aiPowered: boolean;
} | null> {
  const client = params.age < 13 ? null : getGeminiClient();
  const isKid = params.age < 13;

  if (client) {
    try {
      const systemPrompt = `You are a senior IELTS/PTE/Academic writing examiner at AECS (Abroad Education Consultancy Services).
Student age: ${params.age} (${isKid ? 'Youth under 13: warm, encouraging language' : '13+ / Adult: rigorous IELTS/PTE/Master’s evaluation'}).
Level: ${params.level}.
Writing Prompt: "${params.prompt}"
Student's Writing: "${params.submission}"

Score each of the 4 writing metrics from 0 to 100:
- taskResponse (prompt relevance, completeness, clear position)
- cohesionCoherence (logical flow, paragraph unity, linking devices)
- grammaticalRange (variety of simple/compound/complex/inverted structures + accuracy)
- lexicalFluency (academic register, collocations, natural phrasing)

Return ONLY valid JSON:
{
  "score": integer 0-100,
  "metrics": {
    "taskResponse": integer 0-100,
    "cohesionCoherence": integer 0-100,
    "grammaticalRange": integer 0-100,
    "lexicalFluency": integer 0-100
  },
  "feedback": "2-3 sentences evaluating all 4 metrics clearly",
  "correctedVersion": "the student's text polished to Band 8+ natural academic English",
  "strengths": ["1-2 specific strengths"],
  "tips": ["1-2 actionable improvements"]
}`;

      const response = await client.models.generateContent({
        model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
        contents: systemPrompt,
        config: { responseMimeType: 'application/json', temperature: 0.4 },
      });

      const metric = z.number().int().min(0).max(100);
      const parsed = z
        .object({
          score: metric,
          metrics: z.object({
            taskResponse: metric,
            cohesionCoherence: metric,
            grammaticalRange: metric,
            lexicalFluency: metric,
          }),
          feedback: z.string(),
          correctedVersion: z.string(),
          strengths: z.array(z.string()),
          tips: z.array(z.string()),
        })
        .parse(JSON.parse(response.text?.trim() ?? '{}'));
      const clamp = (v: unknown, d: number) => Math.min(100, Math.max(0, Number(v ?? d)));
      const score = clamp(parsed.score, 78);
      const m = parsed.metrics ?? {};

      return {
        score,

        metrics: {
          taskResponse: clamp(m.taskResponse, score),
          cohesionCoherence: clamp(m.cohesionCoherence, score - 2),
          grammaticalRange: clamp(m.grammaticalRange, score - 3),
          lexicalFluency: clamp(m.lexicalFluency, score),
        },
        feedback: String(parsed.feedback ?? 'Solid structured response.'),
        correctedVersion: String(parsed.correctedVersion ?? params.submission),
        strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String) : [],
        tips: Array.isArray(parsed.tips) ? parsed.tips.map(String) : [],
        aiPowered: true,
      };
    } catch (err) {
      console.error('Writing evaluation error:', err);
    }
  }

  return null;
}
