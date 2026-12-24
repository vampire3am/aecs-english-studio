import { NextResponse } from 'next/server';
import { isDatabaseConfigured } from '@/db';

export async function GET() {
  const hasGemini = Boolean(
    process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY
  );
  const hasDatabase = isDatabaseConfigured();

  return NextResponse.json({
    status: 'ok',
    service: 'AECS English Learning Platform (Abroad Education Consultancy Services)',
    databaseConfigured: hasDatabase,
    geminiConfigured: hasGemini,
    timestamp: new Date().toISOString(),
  });
}
