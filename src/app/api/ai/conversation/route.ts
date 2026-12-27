import { guarded } from '@/lib/guard';
import { getDb } from '@/db';
import { events } from '@/db/schema';
import { sql } from 'drizzle-orm';
import { practice, reward } from '@/lib/practice';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { generate } from '@/lib/provider';
import { getStudentSession } from '@/lib/auth';

const convSchema = z.object({
  scenario: z.string().max(300),
  age: z.number().int().min(5).max(99).default(16),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(3000),
      }),
    )
    .max(12)
    .default([]),
  userMessage: z.string().trim().min(1).max(1500),
});

async function handle(req: Request) {
  return practice(req, async (id) => {
    try {
      const session = await getStudentSession();
      const body = await req.json();
      const parsed = convSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Invalid conversation input' }, { status: 400 });
      }

      const { scenario, history, userMessage } = parsed.data;
      const age = session?.age ?? parsed.data.age;
      const isKid = age < 13;

      const key = 'conversation:' + id + ':' + new Date().toISOString().slice(0, 10);
      await getDb()
        .insert(events)
        .values({ key, studentId: id, kind: 'conversation' })
        .onConflictDoNothing();
      const student = await reward(id, key, 10, sql`activity as (select student_id from claimed)`);
      const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;

      if (apiKey && age >= 13) {
        try {
          const transcript = history
            .slice(-8)
            .map((m) => `${m.role === 'user' ? 'Student' : 'Partner'}: ${m.text}`)
            .join('\n');

          const prompt = `You are a supportive English tutor evaluating only text. Give one follow-up question and one correction tied to the history. Fluency means textual flow only. Use 0 absent, 25 limited, 50 developing, 75 clear, 100 consistent for each dimension. Never infer pronunciation. Act as a conversation partner at AECS (Abroad Education Consultancy Services).
Scenario: ${scenario}
Student age: ${age < 18 ? 'teen' : 'adult'} (${isKid ? 'Youth <13: simple, warm, playful' : '13+ / Adult: realistic international English'}).
Conversation so far:
${transcript || '(Start of conversation)'}
Student just said: "${userMessage}"

Respond naturally in character (1-3 sentences), score their last turn (0-100) on fluency, grammaticalRange, taskResponse, and cohesion, and give one concise coaching tip + a suggested next reply.
Return ONLY valid JSON:
{
  "reply": "your in-character conversational response",
  "coachingTip": "short encouraging grammar/fluency tip",
  "suggestedReply": "example of what the student could say next",
  "metrics": {
    "fluency": integer 0-100,
    "grammaticalRange": integer 0-100,
    "taskResponse": integer 0-100,
    "cohesion": integer 0-100
  }
}`;

          const res = { text: await generate('conversation', prompt) };

          const data = z
            .object({
              reply: z.string().min(1),
              coachingTip: z.string(),
              suggestedReply: z.string(),
              metrics: z.unknown(),
            })
            .parse(JSON.parse(res.text));
          const clamp = (v: unknown, d: number) => Math.min(100, Math.max(0, Number(v ?? d)));
          const m = z
            .object({
              fluency: z.number(),
              grammaticalRange: z.number(),
              taskResponse: z.number(),
              cohesion: z.number(),
            })
            .parse(data.metrics);
          return NextResponse.json({
            student,
            reply: String(data.reply ?? "That's great! Tell me more about that."),
            coachingTip: String(data.coachingTip ?? 'Nice natural phrasing!'),
            suggestedReply: String(data.suggestedReply ?? 'Could you explain a bit more?'),
            metrics: {
              fluency: clamp(m.fluency, 80),
              grammaticalRange: clamp(m.grammaticalRange, 78),
              taskResponse: clamp(m.taskResponse, 82),
              cohesion: clamp(m.cohesion, 80),
            },
            aiPowered: true,
          });
        } catch {
          console.error('Conversation error:');
        }
      }

      return NextResponse.json({
        student,
        reply: `That sounds great! In "${scenario}", how would you elaborate on your main reason?`,
        coachingTip:
          'Keep your sentences clear and connect your ideas with "furthermore" or "because".',
        suggestedReply: 'I chose this path because it aligns directly with my long-term goals.',
        metrics: null,
        aiPowered: false,
      });
    } catch {
      return NextResponse.json({ error: 'Conversation failed' }, { status: 500 });
    }
  });
}

export const POST = guarded('ai/conversation', handle);
