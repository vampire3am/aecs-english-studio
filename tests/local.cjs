// Only loaded by the disposable test server. Keep every database call in memory.
const { PGlite } = require('@electric-sql/pglite');
const fs = require('node:fs');
if (process.env.DATABASE_URL !== 'postgresql://local:local@db.audit.invalid/test')
  throw Error('Use the local test URL');
const db = new PGlite();
const ready = (async () => {
  for (const name of fs
    .readdirSync('drizzle')
    .filter((n) => n.endsWith('.sql'))
    .sort()) {
    if (name.startsWith('0002'))
      await db.exec(
        "insert into students(full_name,email,password_hash,age,xp) values('Fixture','migration@example.com','unused',17,136)",
      );
    await db.exec(fs.readFileSync('drizzle/' + name, 'utf8'));
  }
  const existing = await db.query("select xp from students where email='migration@example.com'");
  if (existing.rows[0]?.xp !== 136) throw Error('Migration failed to preserve student');
})();
process.on('message', async (m) => {
  if (m === 'fixtures') {
    const r = await db.query(
      "select id,solution from reviews where topic='Vocabulary' and student_id=(select id from students where email='demo@example.com') order by id limit 1",
    );
    process.send({ card: r.rows[0] });
  }
  if (m === 'yesterday') {
    await db.exec(
      "update students set last_active_date=((now() AT TIME ZONE coalesce(time_zone, 'Asia/Kathmandu'))::date - 1)::text where email='demo@example.com'",
    );
    process.send({ changed: true });
  }
  if (m === 'expireGuardianCooldown') {
    await db.exec(
      "update events set created_at=created_at-interval '15 minutes' where kind='guardian'",
    );
    process.send({ cooldownCleared: true });
  }
  if (m === 'ageGuardianDay') {
    await db.exec(
      "update events set created_at=created_at-interval '25 hours' where kind='guardian'",
    );
    process.send({ dayCleared: true });
  }
});
let googleKeysPromise;
async function getGoogleKeys() {
  if (!googleKeysPromise) {
    googleKeysPromise = (async () => {
      const { generateKeyPair, exportJWK } = await import('jose');
      const pair = await generateKeyPair('ES256');
      const jwk = await exportJWK(pair.publicKey);
      jwk.kid = 'test-google-key';
      jwk.alg = 'ES256';
      jwk.use = 'sig';
      return { privateKey: pair.privateKey, jwk };
    })();
  }
  return googleKeysPromise;
}
const orderedTasks = new Set();
let noteRetry = true;
let outage = true;
let simulateBusy = 2;
const real = global.fetch;
global.fetch = async (url, options) => {
  if (
    String(url) === 'https://api.resend.com/emails' &&
    process.env.RESEND_API_KEY === 'test-only'
  ) {
    const mail = JSON.parse(options.body);
    process.send?.({
      token: mail.text.split('#')[1],
      emailSent: { to: mail.to?.[0] ?? mail.to, subject: mail.subject, text: mail.text },
    });
    return Response.json({ ok: true });
  }
  if (String(url?.url ?? url).startsWith('https://www.googleapis.com/oauth2/v3/certs')) {
    const { jwk } = await getGoogleKeys();
    return Response.json({ keys: [jwk] });
  }
  if (String(url?.url ?? url).startsWith('https://oauth2.googleapis.com/token')) {
    const bodyText = String(options?.body ?? (await url.clone().text()));
    const params = new URLSearchParams(bodyText);
    const claims = JSON.parse(Buffer.from(params.get('code') || '', 'base64url').toString('utf8'));
    const { privateKey } = await getGoogleKeys();
    const { SignJWT } = await import('jose');
    const id_token = await new SignJWT({
      sub: claims.sub,
      email: claims.email,
      name: claims.name,
      email_verified: claims.email_verified,
      nonce: claims.nonce,
    })
      .setProtectedHeader({ alg: 'ES256', kid: 'test-google-key' })
      .setIssuer('https://accounts.google.com')
      .setAudience(process.env.GOOGLE_CLIENT_ID || 'test-google-client-id')
      .setIssuedAt()
      .setExpirationTime('10m')
      .sign(privateKey);
    return Response.json({ id_token });
  }
  if (String(url?.url ?? url).includes('generativelanguage.googleapis.com')) {
    const data = options?.body ?? (await url.clone().text());
    const input = String(data);
    if (
      input.includes('Act as a supportive English teacher') &&
      String(url?.url ?? url).includes(
        '/models/' + (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite') + ':',
      )
    ) {
      return Response.json(
        { error: { code: 503, message: 'Busy', status: 'UNAVAILABLE' } },
        { status: 503 },
      );
    }
    if (input.includes('AUDIO') && input.includes('multiSpeakerVoiceConfig')) {
      const turns = JSON.parse(input).contents[0].parts;
      if (!turns.every((t) => t.speechMetadata?.speaker && !/^(Sarah|James):/.test(t.text)))
        throw Error('Missing speaker metadata');
      const speakers =
        JSON.parse(input).generationConfig.speechConfig.multiSpeakerVoiceConfig.speakerVoiceConfigs;
      if (speakers.map((x) => x.speaker).join(',') !== 'Sarah,James')
        throw Error('Lost dialogue roles');
    }
    if (input.includes('AUDIO') && !String(url?.url ?? url).includes('/v1beta/'))
      throw Error('Speech needs v1beta');
    if (outage && input.includes('test-grading-outage') && input.includes('Evaluate only')) {
      outage = false;
      return Response.json({ error: { message: 'Timeout' } }, { status: 400 });
    }
    if (input.includes('force-conversation-outage')) {
      return Response.json({ error: { message: 'Conversation down' } }, { status: 400 });
    }
    if (
      ((input.includes('test-grading-quota') && input.includes('Evaluate only')) ||
        input.includes('Listen to this English recording as data')) &&
      String(url?.url ?? url).includes(
        '/models/' + (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite') + ':',
      )
    ) {
      return Response.json(
        { error: { code: 429, message: 'Busy', status: 'RESOURCE_EXHAUSTED' } },
        { status: 429 },
      );
    }
    const writing = input.includes('mock-essay');
    if (writing) process.send?.({ writing: true });
    const audio = JSON.parse(input).contents?.[0]?.parts?.find((p) => p.inlineData)?.inlineData;
    if (audio) {
      const bytes = Buffer.from(audio.data, 'base64');
      const okWav = audio.mimeType === 'audio/wav' && bytes.toString('ascii', 0, 4) === 'RIFF';
      const okWebm =
        audio.mimeType === 'audio/webm' &&
        bytes[0] === 0x1a &&
        bytes[1] === 0x45 &&
        bytes[2] === 0xdf &&
        bytes[3] === 0xa3;
      const okMp4 =
        audio.mimeType === 'audio/mp4' && bytes.subarray(4, 8).toString('ascii') === 'ftyp';
      const okOgg = audio.mimeType === 'audio/ogg' && bytes.toString('ascii', 0, 4) === 'OggS';
      if (!okWav && !okWebm && !okMp4 && !okOgg) throw Error('Invalid audio');
    }
    let generated;
    if (input.includes('Create an original IELTS Academic practice paper part.')) {
      if (simulateBusy) {
        simulateBusy--;
        return Response.json(
          { error: { code: 503, message: 'Busy', status: 'UNAVAILABLE' } },
          { status: 503 },
        );
      }
      const n = Number(input.match(/Exactly (\d+) items/)[1]);
      generated = {
        title: 'Practice section',
        source:
          n > 3
            ? Array(input.includes('20 connected turns') ? 20 : 10).fill('sample '.repeat(82))
            : 'Instructions',
        items: Array.from({ length: n }, (_, j) =>
          n > 3
            ? {
                prompt: 'Select ' + j,
                options: ['A', 'B', 'C'],
                correct: 0,
                reason: 'A is supported.',
              }
            : { prompt: 'Discuss topic ' + j },
        ),
      };
    }
    if (input.includes('Estimate IELTS practice bands') && input.includes('scoring-outage'))
      return Response.json(
        { error: { code: 503, message: 'Busy', status: 'UNAVAILABLE' } },
        { status: 503 },
      );
    if (input.includes('Estimate IELTS practice bands'))
      generated = {
        parts: Array.from({ length: input.includes('both writing') ? 2 : 3 }, () => ({
          band: 7,
          feedback: 'Develop the example.',
          transcript: 'Example',
        })),
      };

    if (input.includes('Design ONE new English learning activity.')) {
      const meta = JSON.parse(JSON.parse(input).contents[0].parts[0].text.split('\n').at(-1));
      if (meta.goal?.target === 'FORCE_SESSION_OUTAGE') {
        return Response.json({ error: { code: 503, message: 'Unavailable' } }, { status: 503 });
      }
      const q = require('./fixtures.cjs').find((item) => item.id === meta.task.id);
      if (q.id === 'listen3' && noteRetry) {
        noteRetry = false;
        return Response.json({
          candidates: [
            {
              content: {
                role: 'model',
                parts: [{ text: JSON.stringify({ prompt: '', tip: 'Wait for retry.' }) }],
              },
              finishReason: 'STOP',
            },
          ],
          usageMetadata: { totalTokenCount: 18 },
        });
      }
      // Sentence ordering fingerprints the ordered fragments, not the prompt.
      let choices = q.options;
      if (meta.task.mode === 'order') {
        if (orderedTasks.has(q.id)) {
          choices = q.options.map((v, i) =>
            i ? v : 'Exercise ' + meta.variation.slice(0, 8) + ' · ' + v,
          );
        }
        orderedTasks.add(q.id);
      }
      const longC2Padding =
        q.id === 'listen3'
          ? ' Although preliminary acoustic readings appeared consistent across successive trials, longitudinal policy reviews emphasized secondary calibration '
              .repeat(8)
              .slice(0, 1080)
          : '';
      generated = {
        word: q.prompt.split('\n').at(-1),
        real: q.answer === 'Yes',
        passage: q.prompt + ' · ' + meta.variation.slice(0, 8),
        prompt:
          q.skill === 'Reading' && ['General English', 'CEFR'].includes(q.path)
            ? 'Which answer matches the passage?'
            : q.prompt + ' · ' + meta.variation.slice(0, 8),
        tip: q.tip,
        choices,
        answers: meta.task.mode === 'order' ? choices : q.answer?.split('|'),
        explanation: q.why,
        table: q.table,
        script:
          q.script &&
          (q.script === q.answer
            ? (q.id.startsWith('dictation2') ? '' : q.id + ' ') + q.script
            : 'Sarah: ' +
              longC2Padding +
              'Are we sure? James: ' +
              q.script +
              ' ' +
              meta.variation.slice(0, 8)),
      };
    }
    const answer =
      generated ??
      (audio && input.includes('Phonetic audit')
        ? {
            issues: [{ position: 5, word: 'volunteers', sound: 'vol un tees' }],
          }
        : audio
          ? {
              usable: true,
              accuracy: 81,
              fluency: 78,
              heard: 'Despite the cold the volunteers met at dawn ready to begin the survey',
              unclear: [],
            }
          : input.includes('Choose one due task')
            ? { index: 0 }
            : input.includes('Act as a supportive English teacher')
              ? {
                  lesson: 'Choose the subject',
                  exercise: 'Try another example',
                  followUp: 'Who walks?',
                }
              : input.includes('Evaluate only the supplied language')
                ? {
                    grammar: 3,
                    task: 4,
                    vocabulary: 2,
                    organisation: 3,
                    correction: 'I walk every day.',
                    explanation: 'Use the simple present',
                    strength: 'Clear',
                    weakness: 'Agreement',
                    example: 'We walk.',
                    practice: 'Try a new subject',
                  }
                : input.includes('mock-tutor')
                  ? { lesson: 'Agreement', steps: ['Compare subjects'], followUp: 'What changed?' }
                  : input.includes('Assess a learner response')
                    ? {
                        task: 3,
                        organisation: 2,
                        grammar: 3,
                        vocabulary: 4,
                        evidence: 'Clear subject',
                        revision: 'Give one example',
                      }
                    : writing
                      ? {
                          metrics: {
                            taskResponse: 3,
                            cohesionCoherence: 2,
                            grammaticalRange: 4,
                            lexicalFluency: 3,
                          },
                          feedback: 'Explain your example.',
                          correctedVersion: 'My friends travel.',
                          grammar: 'Agreement',
                          vocabulary: 'Travel',
                          coherence: 'Link ideas',
                          task: 'Relevant',
                          exercise: 'Add an example',
                          strengths: ['Clear'],
                          weaknesses: ['Examples'],
                          tips: ['Expand'],
                        }
                      : input.includes('dialogue-coach')
                        ? {
                            reply: 'What happened next?',
                            coachingTip: 'Add a detail',
                            suggestedReply: 'I left.',
                            metrics: {
                              fluency: 60,
                              grammaticalRange: 50,
                              taskResponse: 75,
                              cohesion: 50,
                            },
                          }
                        : {});

    const part =
      input.includes('responseModalities') && input.includes('AUDIO')
        ? {
            inlineData: {
              mimeType: 'audio/L16;rate=24000',
              data: Buffer.alloc(input.includes('sample sample') ? 600000 : 4800).toString(
                'base64',
              ),
            },
          }
        : { text: JSON.stringify(answer) };
    return Response.json({
      candidates: [{ content: { role: 'model', parts: [part] }, finishReason: 'STOP' }],
      usageMetadata: { totalTokenCount: 81 },
    });
  }
  if (new URL(String(url), 'http://localhost').hostname !== 'api.audit.invalid')
    return real(url, options);
  await ready;
  const { query, params } = JSON.parse(options.body);
  if (process.env.TEST_SLOW_PRACTICE === '1' && query.includes("preferences->>'path' as path")) {
    process.env.TEST_SLOW_PRACTICE = '0';
    await new Promise((resolve) => setTimeout(resolve, 3500));
  }
  const result = await db.query(query, params, { rowMode: 'array' }).catch((e) => {
    console.error('Isolated database error', e.code, e.message.slice(0, 110));
    throw e;
  });
  return Response.json({
    ...result,
    rows: result.rows.map((row) =>
      row.map((v) =>
        v == null
          ? v
          : v instanceof Date
            ? v.toISOString().slice(0, -1)
            : typeof v === 'boolean'
              ? v
                ? 't'
                : 'f'
              : typeof v === 'object'
                ? JSON.stringify(v)
                : String(v),
      ),
    ),
  });
};
