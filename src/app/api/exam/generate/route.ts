import { shuffled } from '@/lib/exercise';
import { practice, issue } from '@/lib/practice';
import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { getStudentSession } from '@/lib/auth';

export type ExamDomain = 'grammar' | 'structure' | 'vocab' | 'reading' | 'exam_prep';

export interface ExamQuestion {
  id: string;
  domain: ExamDomain;
  domainLabel: string;
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

const ExamResponseSchema = z.object({
  questions: z
    .array(
      z.object({
        domain: z.enum(['grammar', 'structure', 'vocab', 'reading', 'exam_prep']),
        prompt: z.string(),
        options: z.array(z.string()).length(4),
        correctAnswer: z.string(),
        explanation: z.string(),
      }),
    )
    .min(10),
});

const DOMAIN_LABELS: Record<ExamDomain, string> = {
  grammar: 'Grammatical Range & Accuracy',
  structure: 'Cohesion & Coherence',
  vocab: 'Vocabulary and register',
  reading: 'Meaning and natural expression',
  exam_prep: 'Pronunciation & Phonetics',
};

const FALLBACK_20: Omit<ExamQuestion, 'id' | 'domainLabel'>[] = [
  // 1. GRAMMATICAL RANGE & ACCURACY (4)
  {
    domain: 'grammar',
    prompt:
      'By the time the university committee reviews her application next month, she _____ all prerequisite courses.',
    options: ['will have completed', 'has completed', 'completes', 'was completing'],
    correctAnswer: 'will have completed',
    explanation:
      'Future Perfect ("will have + V3") expresses an action completed before a future point.',
  },
  {
    domain: 'grammar',
    prompt: 'Had the team conducted a pilot study earlier, they _____ the methodological flaw.',
    options: ['would have avoided', 'will avoid', 'avoided', 'would avoid'],
    correctAnswer: 'would have avoided',
    explanation:
      'Inverted Third Conditional ("Had + S + V3, S + would have + V3") expresses an unreal past result.',
  },
  {
    domain: 'grammar',
    prompt: 'Which sentence demonstrates a grammatically accurate Complex Sentence?',
    options: [
      'Although the scholarship was competitive, Maya secured full funding.',
      'Although the scholarship was competitive, but Maya secured full funding.',
      'Despite the scholarship was competitive, Maya secured full funding.',
      'Maya secured full funding, although competitive was.',
    ],
    correctAnswer: 'Although the scholarship was competitive, Maya secured full funding.',
    explanation: 'Never pair "Although" with "but" in the same sentence.',
  },
  {
    domain: 'grammar',
    prompt: 'Not only _____ high marks in reading, but he also excelled in speaking.',
    options: ['did he achieve', 'he achieved', 'achieved he', 'was he achieve'],
    correctAnswer: 'did he achieve',
    explanation:
      'Negative inversion ("Not only") at the start requires auxiliary-subject inversion ("did he achieve").',
  },

  // 2. COHESION & COHERENCE (4)
  {
    domain: 'structure',
    prompt: 'Select the best cohesive device to show contrast between two academic arguments:',
    options: ['Nevertheless,', 'Furthermore,', 'Consequently,', 'Similarly,'],
    correctAnswer: 'Nevertheless,',
    explanation: '"Nevertheless" clearly signals contrast or concession between ideas.',
  },
  {
    domain: 'structure',
    prompt: 'Choose the sentence with the clearest logical flow and punctuation:',
    options: [
      'The university offers three intakes; however, autumn remains the most popular.',
      'The university offers three intakes, however, autumn remains the most popular.',
      'The university offers three intakes however; autumn remains the most popular.',
      'The university offers three intakes: however autumn remains.',
    ],
    correctAnswer: 'The university offers three intakes; however, autumn remains the most popular.',
    explanation:
      'A semicolon before "however" and a comma after it cleanly connects two independent clauses.',
  },
  {
    domain: 'structure',
    prompt:
      'Which opening sentence best establishes paragraph coherence for an essay on renewable energy?',
    options: [
      'Transitioning to solar power reduces both carbon emissions and long-term grid costs.',
      'Solar panels are blue and sit on roofs sometimes.',
      'I like energy because electricity is useful for phones.',
      'However, this is why we should think about it.',
    ],
    correctAnswer:
      'Transitioning to solar power reduces both carbon emissions and long-term grid costs.',
    explanation:
      'A strong topic sentence states a clear central claim that the rest of the paragraph supports.',
  },
  {
    domain: 'structure',
    prompt: 'Which pronoun reference avoids ambiguity?',
    options: [
      'When the advisor met the student, she handed over the updated syllabus.',
      'The advisor handed the updated syllabus to the student during their meeting.',
      'They told them that it would be ready by then.',
      'This shows that it is important for them.',
    ],
    correctAnswer: 'The advisor handed the updated syllabus to the student during their meeting.',
    explanation: 'Naming the actors and objects directly prevents unclear pronoun antecedents.',
  },

  // 3. TASK RESPONSE & ACHIEVEMENT (4)
  {
    domain: 'vocab',
    prompt:
      'Prompt: "Summarize the main benefit of bilingual education in one formal sentence." Which response achieves the task best?',
    options: [
      'Bilingual education strengthens cognitive flexibility while expanding global career opportunities.',
      'Many schools exist around the world today.',
      'Learning two languages is nice and my friend speaks Spanish.',
      'Schools should definitely build bigger libraries for students.',
    ],
    correctAnswer:
      'Bilingual education strengthens cognitive flexibility while expanding global career opportunities.',
    explanation:
      'It directly, concisely, and formally answers the exact prompt without drifting off-topic.',
  },
  {
    domain: 'vocab',
    prompt:
      'In an IELTS/PTE Writing Task asking "To what extent do you agree?", what is required for full Task Response?',
    options: [
      'State a clear position in the introduction and support it consistently throughout.',
      'List unrelated facts without taking any position.',
      'Copy the prompt word-for-word in every paragraph.',
      'Write only one-word bullet points.',
    ],
    correctAnswer:
      'State a clear position in the introduction and support it consistently throughout.',
    explanation:
      'Task Response requires a clear, well-developed position addressing every part of the prompt.',
  },
  {
    domain: 'vocab',
    prompt:
      'Choose the most precise academic verb to replace "make less severe" in a formal report:',
    options: ['mitigate', 'aggravate', 'proliferate', 'exaggerate'],
    correctAnswer: 'mitigate',
    explanation: '"Mitigate" means to reduce the severity or impact of a problem.',
  },
  {
    domain: 'vocab',
    prompt:
      'Prompt: "Politely decline an interview slot and request an alternative time." Which reply best fulfills the task?',
    options: [
      'Thank you for the invitation; unfortunately, I have a conflict at 2 PM—could we reschedule for Thursday morning?',
      'I cannot come at 2 PM. Bye.',
      'Yes, I will see you at 2 PM sharp.',
      'Interviews are always scheduled too early in the day.',
    ],
    correctAnswer:
      'Thank you for the invitation; unfortunately, I have a conflict at 2 PM—could we reschedule for Thursday morning?',
    explanation: 'It politely declines, explains briefly, and proposes a clear alternative.',
  },

  // 4. FLUENCY & NATURAL EXPRESSION (4)
  {
    domain: 'reading',
    prompt: 'Which collocation sounds most natural to fluent English speakers?',
    options: [
      'conduct empirical research',
      'make a strong research',
      'do a heavy research',
      'perform a tall research',
    ],
    correctAnswer: 'conduct empirical research',
    explanation: '"Conduct research" is the standard, fluent academic collocation.',
  },
  {
    domain: 'reading',
    prompt:
      'Choose the most natural, fluent response in a speaking interview: "Why did you choose this university?"',
    options: [
      'I was drawn to its hands-on research labs and supportive international community.',
      'University is good and I want to go there for study.',
      'Because yes, my cousin told me it has buildings.',
      'The reason of choosing is very much high quality.',
    ],
    correctAnswer:
      'I was drawn to its hands-on research labs and supportive international community.',
    explanation:
      'Natural phrasing ("I was drawn to...", "hands-on") demonstrates high spoken fluency.',
  },
  {
    domain: 'reading',
    prompt: 'What does the idiom "hit the ground running" mean in a workplace context?',
    options: [
      'Start a new role with immediate energy and effectiveness',
      'Trip while walking to the office',
      'Postpone a project until next month',
      'Quit a job unexpectedly',
    ],
    correctAnswer: 'Start a new role with immediate energy and effectiveness',
    explanation: 'Idiomatic fluency helps you understand and speak naturally in global workplaces.',
  },
  {
    domain: 'reading',
    prompt: 'Which sentence avoids awkward wordiness while keeping natural flow?',
    options: [
      'Consistent daily reading steadily expands your vocabulary.',
      'Reading on a daily basis consistently is a thing that makes vocabulary bigger over time.',
      'Due to the fact that you read every day, your words become more.',
      'In order to have more words, reading daily is what you do.',
    ],
    correctAnswer: 'Consistent daily reading steadily expands your vocabulary.',
    explanation: 'Concise, active phrasing sounds fluent and authoritative.',
  },

  // 5. PRONUNCIATION & PHONETICS (4)
  {
    domain: 'exam_prep',
    prompt: 'Which word contains a SILENT letter when pronounced in standard English?',
    options: ['honest', 'history', 'hospital', 'habit'],
    correctAnswer: 'honest',
    explanation:
      'In "honest" (/ˈɒn.ɪst/), the initial "h" is silent, which is why we say "an honest answer".',
  },
  {
    domain: 'exam_prep',
    prompt: 'In the noun "PRE-sent" (a gift) vs. the verb "pre-SENT" (to give), what changes?',
    options: [
      'Syllable stress shifts from the first syllable to the second syllable',
      'The spelling of the word changes completely',
      'Both syllables are pronounced silently',
      'The final "t" becomes silent in the verb',
    ],
    correctAnswer: 'Syllable stress shifts from the first syllable to the second syllable',
    explanation:
      'Many two-syllable English words stress the 1st syllable for nouns and the 2nd for verbs.',
  },
  {
    domain: 'exam_prep',
    prompt: 'Which pair of words has the SAME vowel sound?',
    options: ['see / sea', 'bat / bite', 'cat / car', 'hot / hope'],
    correctAnswer: 'see / sea',
    explanation: '"See" and "sea" are homophones sharing the long /iː/ vowel sound.',
  },
  {
    domain: 'exam_prep',
    prompt: 'How is the "-ed" ending pronounced in the Past Simple verb "worked"?',
    options: ['/t/ (like "workt")', '/ɪd/ (two syllables)', '/d/ (voiced)', '/z/'],
    correctAnswer: '/t/ (like "workt")',
    explanation: 'After voiceless consonants like /k/, "-ed" is pronounced as a crisp /t/ sound.',
  },
];

export async function POST(req: Request) {
  return practice(req, async (id) => {
    const session = await getStudentSession();
    const age = session?.age ?? 18;
    async function send(questions: ExamQuestion[]) {
      questions = questions.map((q) => ({ ...q, options: shuffled(q.options) }));
      const key = await issue(id, 'exam', { questions });
      return NextResponse.json({
        key,
        questions: questions.map(({ id, domain, domainLabel, prompt, options }) => ({
          id,
          domain,
          domainLabel,
          prompt,
          options,
        })),
      });
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;

    if (apiKey && age >= 13) {
      try {
        const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: 20000 } });
        const seed = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const prompt = `Create a 20-question comprehensive English proficiency assessment for AECS (Abroad Education Consultancy Services) covering Easy to Master's Admission level (IELTS, PTE, Duolingo readiness).
Student age: ${age}. Unique seed: ${seed}.
Generate EXACTLY 20 questions: 4 for each of these 5 domains:
1. "grammar" (Grammatical Range & Accuracy: tenses, complex clauses, conditionals, inversion)
2. "structure" (Cohesion & Coherence: discourse markers, paragraph flow, punctuation, clear reference)
3. "vocab" (Task Response & Achievement: answering prompts accurately, formal register, precise verbs)
4. "reading" (Fluency & Natural Expression: natural collocations, idiomatic clarity, concise phrasing)
5. "exam_prep" (Pronunciation & Phonetics: silent letters, word stress, vowel sounds, -ed/-s endings)

Each question must have 4 options, and "correctAnswer" MUST match one option verbatim.
Return ONLY valid JSON: { "questions": [ { "domain": "...", "prompt": "...", "options": ["...","...","...","..."], "correctAnswer": "...", "explanation": "..." } ] }`;

        const res = await ai.models.generateContent({
          model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
          contents: prompt,
          config: { responseMimeType: 'application/json', temperature: 0.9 },
        });

        const parsed = ExamResponseSchema.safeParse(JSON.parse(res.text?.trim() ?? '{}'));
        if (
          parsed.success &&
          parsed.data.questions.length === 20 &&
          Object.keys(DOMAIN_LABELS).every(
            (d) => parsed.data.questions.filter((q) => q.domain === d).length === 4,
          ) &&
          parsed.data.questions.every(
            (q) => q.options.includes(q.correctAnswer) && new Set(q.options).size === 4,
          )
        ) {
          const questions: ExamQuestion[] = parsed.data.questions.slice(0, 20).map((q, idx) => ({
            id: `ex-${idx + 1}`,
            domain: q.domain,
            domainLabel: DOMAIN_LABELS[q.domain],
            prompt: q.prompt,
            options: q.options,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
          }));
          return send(questions);
        }
      } catch (err) {
        console.error('Exam generation fallback used:', err);
      }
    }

    const questions: ExamQuestion[] = FALLBACK_20.map((q, idx) => ({
      ...q,
      id: `ex-${idx + 1}`,
      domainLabel: DOMAIN_LABELS[q.domain],
    }));

    return send(questions);
  });
}
