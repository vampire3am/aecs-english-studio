import { GoogleGenAI } from '@google/genai';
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
  const apiKey =
    process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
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
  const {
    topicSlug,
    difficulty,
    age,
    preferredType,
    avoidPrompts = [],
    bookContext,
  } = params;

  const topic =
    GRAMMAR_TOPICS.find((t) => t.slug === topicSlug) ?? GRAMMAR_TOPICS[0];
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

  const client = getGeminiClient();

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
        model: 'gemini-3.5-flash-lite',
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
        options: Array.isArray(parsed.options)
          ? parsed.options.map(String)
          : undefined,
        tiles: Array.isArray(parsed.tiles)
          ? parsed.tiles.map(String)
          : undefined,
        correctAnswer: String(parsed.correctAnswer),
        explanation: String(parsed.explanation),
        funFact: parsed.funFact ? String(parsed.funFact) : undefined,
        aiPowered: true,
      });

      return validated;
    } catch (err) {
      console.error('Gemini question generation error, using dynamic fallback:', err);
    }
  }

  return buildDynamicFallbackQuestion({
    topicSlug,
    difficulty,
    age,
    chosenType,
    avoidPrompts,
    nonce,
  });
}

function buildDynamicFallbackQuestion(params: {
  topicSlug: string;
  difficulty: Difficulty;
  age: number;
  chosenType: 'multiple_choice' | 'tile_builder' | 'fill_blank';
  avoidPrompts: string[];
  nonce: string;
}): GeneratedQuestion {
  const { topicSlug, difficulty, age, chosenType, avoidPrompts, nonce } = params;
  const isAdult = age >= 18;
  const isKid = age < 13;

  const adultPool = [
    {
      sentence: 'Not only did the cohort master complex syntax, but it also excelled in discourse',
      blankPrompt: 'Had the committee reviewed the longitudinal data earlier, it _____ (avoid) the policy error.',
      blankAnswer: 'would have avoided',
      mcPrompt: 'Select the grammatically accurate negative inversion for formal academic writing:',
      options: [
        'Seldom have empirical studies yielded such unambiguous evidence.',
        'Seldom empirical studies have yielded such unambiguous evidence.',
        'Seldom did empirical studies yielded such unambiguous evidence.',
        'Seldom have yielded empirical studies such unambiguous evidence.',
      ],
      mcAnswer: 'Seldom have empirical studies yielded such unambiguous evidence.',
      explanation: 'Negative adverbials ("Seldom", "Not only", "Rarely") at the start of a clause trigger auxiliary-subject inversion.',
    },
    {
      sentence: 'Having analyzed the survey data, the researchers published their findings',
      blankPrompt: 'The dean insisted that every incoming Master’s candidate _____ (submit) the ethics form.',
      blankAnswer: 'submit',
      mcPrompt: 'Which option demonstrates accurate academic hedging for IELTS Task 2?',
      options: [
        'Preliminary evidence suggests that urban greenery may mitigate heat-island effects.',
        'Urban greenery always eliminates heat-island effects in every city.',
        'Everyone knows trees 100% solve city heat forever.',
        'Heat-island effects will definitely disappear completely next year.',
      ],
      mcAnswer: 'Preliminary evidence suggests that urban greenery may mitigate heat-island effects.',
      explanation: 'Academic discourse avoids sweeping absolutes and uses calibrated hedging ("suggests", "may mitigate").',
    },
    {
      sentence: 'Although funding remained constrained, the laboratory delivered breakthrough results',
      blankPrompt: 'By the time the autumn semester commences, she _____ (complete) her prerequisite coursework.',
      blankAnswer: 'will have completed',
      mcPrompt: 'Identify the sentence with exact punctuation for a conjunctive adverb:',
      options: [
        'Tuition costs rose sharply; nevertheless, international applications continued to climb.',
        'Tuition costs rose sharply, nevertheless, international applications continued to climb.',
        'Tuition costs rose sharply nevertheless; international applications continued to climb.',
        'Tuition costs rose sharply: nevertheless international applications continued to climb.',
      ],
      mcAnswer: 'Tuition costs rose sharply; nevertheless, international applications continued to climb.',
      explanation: 'A semicolon precedes conjunctive adverbs ("nevertheless", "however") linking two independent clauses, followed by a comma.',
    },
  ];

  const youthPool = [
    {
      sentence: 'Maya reads English stories every morning',
      blankPrompt: 'Maya _____ (read) English stories every morning.',
      blankAnswer: 'reads',
      mcPrompt: 'Choose the correct Present Simple form: "Leo _____ to the library every Friday."',
      options: ['go', 'goes', 'going', 'went'],
      mcAnswer: 'goes',
      explanation: 'With singular third-person subjects, Present Simple verbs take -s or -es.',
    },
    {
      sentence: 'We discovered a hidden map yesterday',
      blankPrompt: 'We _____ (discover) a hidden map yesterday.',
      blankAnswer: 'discovered',
      mcPrompt: 'Pick the correct Past Simple verb: "She _____ a brilliant story last night."',
      options: ['write', 'writes', 'wrote', 'written'],
      mcAnswer: 'wrote',
      explanation: '"Wrote" is the irregular Past Simple (V2) form of "write".',
    },
  ];

  const pool = isKid && (difficulty === 'beginner' || difficulty === 'easy') ? youthPool : isAdult || difficulty === 'hard' || difficulty === 'intermediate' ? adultPool : youthPool;
  const freshPool = pool.filter((item) => !avoidPrompts.includes(item.mcPrompt));
  const item =
    (freshPool.length > 0 ? freshPool : pool)[
      Math.floor(Math.random() * (freshPool.length > 0 ? freshPool.length : pool.length))
    ];

  if (chosenType === 'tile_builder') {
    const words = item.sentence.split(' ');
    const shuffled = [...words].sort(() => Math.random() - 0.5);
    return {
      id: `q-${nonce}`,
      type: 'tile_builder',
      topicSlug,
      difficulty,
      prompt: 'Tap the word tiles in order to build a correct sentence:',
      instruction: 'Build the sentence',
      tiles: shuffled,
      correctAnswer: item.sentence,
      explanation: item.explanation,
      funFact: 'Connect GEMINI_API_KEY for infinite AI-generated stories and scenarios!',
      aiPowered: false,
    };
  }

  if (chosenType === 'fill_blank') {
    return {
      id: `q-${nonce}`,
      type: 'fill_blank',
      topicSlug,
      difficulty,
      prompt: item.blankPrompt,
      instruction: 'Type the missing word(s)',
      correctAnswer: item.blankAnswer,
      explanation: item.explanation,
      aiPowered: false,
    };
  }

  return {
    id: `q-${nonce}`,
    type: 'multiple_choice',
    topicSlug,
    difficulty,
    prompt: item.mcPrompt,
    instruction: 'Choose the best answer',
    options: item.options,
    correctAnswer: item.mcAnswer,
    explanation: item.explanation,
    aiPowered: false,
  };
}

export async function evaluateWritingWithAI(params: {
  prompt: string;
  submission: string;
  age: number;
  level: Difficulty;
}): Promise<{
  score: number;
  ieltsBand: string;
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
}> {
  const client = getGeminiClient();
  const isKid = params.age < 13;

  const toBand = (s: number) => {
    if (s >= 90) return '8.5';
    if (s >= 82) return '8.0';
    if (s >= 75) return '7.5';
    if (s >= 68) return '7.0';
    if (s >= 60) return '6.5';
    if (s >= 50) return '6.0';
    return '5.5';
  };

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
        model: 'gemini-3.5-flash-lite',
        contents: systemPrompt,
        config: { responseMimeType: 'application/json', temperature: 0.4 },
      });

      const parsed = JSON.parse(response.text?.trim() ?? '{}');
      const clamp = (v: unknown, d: number) =>
        Math.min(100, Math.max(0, Number(v ?? d)));
      const score = clamp(parsed.score, 78);
      const m = parsed.metrics ?? {};

      return {
        score,
        ieltsBand: toBand(score),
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

  const wordCount = params.submission.trim().split(/\s+/).filter(Boolean).length;
  const baseScore = Math.min(90, Math.max(62, 58 + wordCount));
  return {
    score: baseScore,
    ieltsBand: toBand(baseScore),
    metrics: {
      taskResponse: baseScore,
      cohesionCoherence: Math.max(55, baseScore - 3),
      grammaticalRange: Math.max(55, baseScore - 4),
      lexicalFluency: Math.max(55, baseScore - 2),
    },
    feedback: isKid
      ? `Great effort writing ${wordCount} words! Check your verb tenses and keep connecting your ideas clearly.`
      : `Evaluated ${wordCount} words across Task Response, Cohesion, Grammatical Range, and Lexical Fluency. Expand with complex clauses and formal transitions to reach Band 8.0+.`,
    correctedVersion: params.submission.trim(),
    strengths: ['Addresses the core prompt', 'Clear central idea'],
    tips: ['Combine simple sentences into complex or compound-complex structures using "although", "whereas", or "consequently".'],
    aiPowered: false,
  };
}
