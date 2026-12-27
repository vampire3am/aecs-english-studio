import { getDb } from '@/db';
import { sql } from 'drizzle-orm';
export async function GET() {
  try {
    if ((process.env.AUTH_SECRET || process.env.JWT_SECRET || '').length < 32) throw Error();
    await getDb().execute(
      sql`select students.consent,events.points,reviews.due,assessments.spec,limits.hits,learning_goals.plan,dictionary.card,notebook.entry,dialogue.answer,recalls.correct,rehearsals.position from students,events,reviews,assessments,limits,learning_goals,dictionary,notebook,dialogue,recalls,rehearsals limit 0`,
    );
    return Response.json({
      status: 'ready',
      geminiConfigured: Boolean(
        process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY,
      ),
    });
  } catch {
    return Response.json({ status: 'unavailable' }, { status: 503 });
  }
}
