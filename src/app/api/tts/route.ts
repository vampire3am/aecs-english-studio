import { z } from 'zod';
import { guarded, consume } from '@/lib/guard';
import { getStudentSession } from '@/lib/auth';
import { threshold } from '@/lib/consent';
import { fail } from '@/lib/practice';
import { available, generate } from '@/lib/provider';
import { wav } from '@/lib/wav';

const bodySchema = z.object({
  text: z.string().trim().min(1).max(1200),
  accent: z.enum(['en-US', 'en-GB', 'en-AU']).optional().default('en-US'),
  rate: z.number().min(0.6).max(1.4).optional().default(1.0),
});

export const POST = guarded('tts', async (req) => {
  const user = await getStudentSession();
  if (!user) return fail('Sign in again.', 401);
  if (!user.ageConfirmed || user.age < threshold || !available())
    return fail('Neural voice unavailable.', 503);

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail('Provide valid speech text.', 400);

  if (!(await consume('tts:' + user.studentId, 60, 3600))) {
    return fail('Hourly voice limit reached. Using device voice.', 429);
  }

  const { text, accent, rate } = parsed.data;
  const accentLabel =
    accent === 'en-GB'
      ? 'natural British English'
      : accent === 'en-AU'
        ? 'natural Australian English'
        : 'natural American English';
  const paceLabel = rate < 0.88 ? 'slowly and clearly' : rate > 1.08 ? 'briskly' : 'at a relaxed, natural pace';

  try {
    const raw = await generate(
      'tts',
      `Speak the following text aloud in a warm, realistic female ${accentLabel} voice, ${paceLabel}. Read only the text naturally:\n${text}`,
      true,
    );
    return Response.json({ audio: wav(raw), voice: process.env.GEMINI_SPEECH_VOICE || 'Aoede' });
  } catch {
    return fail('Neural voice temporarily unavailable.', 503);
  }
});
