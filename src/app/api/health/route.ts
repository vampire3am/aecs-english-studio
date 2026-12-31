import { getDb } from '@/db';
import { sql } from 'drizzle-orm';
export async function GET() {
  try {
    if ((process.env.AUTH_SECRET || process.env.JWT_SECRET || '').length < 32) throw Error();
    await getDb().execute(
      sql`select students.consent,students.google_sub,students.age_confirmed,students.time_zone,events.points,reviews.due,assessments.spec,limits.hits,learning_goals.plan,dictionary.card,notebook.entry,dialogue.answer,recalls.correct,rehearsals.position,curriculum_units.slug from students,events,reviews,assessments,limits,learning_goals,dictionary,notebook,dialogue,recalls,rehearsals,curriculum_units limit 0`,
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
