import { available, generate, structured, version, model } from '@/lib/provider';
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

  const client = params.age < 13 ? null : available();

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
Audience: ${age < 18 ? 'teen' : 'adult'} (${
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

      const response = { text: await generate('question', systemPrompt) };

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
    } catch {
      console.warn('Question fallback');
    }
  }

  return localQuestion(topic, Math.floor(Math.random() * topic.examples.length), chosenType);
}

const criterion = z.number().int().min(0).max(4);
const note = z.string().trim().min(1).max(4000);
export const feedbackSchema = z.object({
  metrics: z.object({
    taskResponse: criterion,
    cohesionCoherence: criterion,
    grammaticalRange: criterion,
    lexicalFluency: criterion,
  }),
  feedback: note,
  correctedVersion: z.string().min(1).max(14000),
  grammar: note,
  vocabulary: note,
  coherence: note,
  task: note,
  exercise: note,
  strengths: z.array(note).max(5),
  tips: z.array(note).min(1).max(5),
  weaknesses: z.array(note).max(5),
});
export async function evaluateWritingWithAI(params: {
  prompt: string;
  submission: string;
  age: number;
  level: Difficulty;
}) {
  if (params.age < 13 || !available()) return null;
  const result = await structured(
    'writing',
    `Assess this writing for its stated genre, audience and level. For exam tasks use the specified format and register. Each metric is 0 missing, 1 major barriers, 2 partly effective, 3 clear with minor lapses, 4 consistently effective. Give specific evidence. Preserve the learner's ideas and voice, make minimal corrections, explain paragraph structure and register and provide a targeted revision exercise. Return JSON only with metrics {taskResponse,cohesionCoherence,grammaticalRange,lexicalFluency}, string fields feedback, correctedVersion, grammar, vocabulary, coherence, task, exercise and string arrays strengths, weaknesses, tips. Learner data: ${JSON.stringify({ prompt: params.prompt, text: params.submission, level: params.level })}`,
    feedbackSchema,
  );
  const score = Math.round((Object.values(result.metrics).reduce((a, b) => a + b, 0) * 100) / 16);
  const metrics = { ...result.metrics };
  for (const key of Object.keys(metrics) as (keyof typeof metrics)[]) metrics[key] *= 25;
  return { ...result, metrics, score, aiPowered: true, model, version };
}
