import { NextResponse } from 'next/server';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';
import { getStudentSession } from '@/lib/auth';

const convSchema = z.object({
  scenario: z.string(),
  age: z.number().int().min(5).max(99).default(16),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string(),
      })
    )
    .default([]),
  userMessage: z.string().min(1),
});

export async function POST(req: Request) {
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

    const apiKey =
      process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;

    if (apiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const transcript = history
          .slice(-8)
          .map((m) => `${m.role === 'user' ? 'Student' : 'Partner'}: ${m.text}`)
          .join('\n');

        const prompt = `You are a friendly English conversation examiner at AECS (Abroad Education Consultancy Services).
Scenario: ${scenario}
Student age: ${age} (${isKid ? 'Youth <13: simple, warm, playful' : '13+ / Adult: realistic international English'}).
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

        const res = await ai.models.generateContent({
          model: 'gemini-3.5-flash-lite',
          contents: prompt,
          config: { responseMimeType: 'application/json', temperature: 0.7 },
        });

        const data = JSON.parse(res.text?.trim() ?? '{}');
        const clamp = (v: unknown, d: number) => Math.min(100, Math.max(0, Number(v ?? d)));
        const m = data.metrics ?? {};
        return NextResponse.json({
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
      } catch (err) {
        console.error('Conversation error:', err);
      }
    }

    return NextResponse.json({
      reply: `That sounds great! In "${scenario}", how would you elaborate on your main reason?`,
      coachingTip: 'Keep your sentences clear and connect your ideas with "furthermore" or "because".',
      suggestedReply: 'I chose this path because it aligns directly with my long-term goals.',
      metrics: { fluency: 78, grammaticalRange: 76, taskResponse: 80, cohesion: 77 },
      aiPowered: false,
    });
  } catch {
    return NextResponse.json({ error: 'Conversation failed' }, { status: 500 });
  }
}
