import { createHash, randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { Mp3Encoder } from '@breezystack/lamejs';
import { getDb } from '@/db';
import { generate } from './provider';
import { listeningSpeech, listeningTurns } from './listening';

export function pieces(source: string) {
  const turns = listeningTurns(source);
  // Keep whole turns together. Short legacy monologues are not split mid-sentence.
  const groups = Math.min(4, turns.length);
  return Array.from({ length: groups }, (_, i) => {
    const lines = turns.slice(
      Math.floor((i * turns.length) / groups),
      Math.floor(((i + 1) * turns.length) / groups),
    );
    const text =
      lines.length === 1 ? lines[0].text : lines.map((t) => t.speaker + ': ' + t.text).join('\n');
    return {
      text,
      hash: createHash('sha256')
        .update('sarah-james-1:' + text)
        .digest('hex'),
    };
  });
}
function compress(raw: string, words: number) {
  const pcm = Buffer.from(raw, 'base64');
  if (pcm.length % 2 || pcm.length < Math.min(10, words / 6) * 48000 || pcm.length > 12000000)
    throw Error('Invalid recording');
  const samples = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2);
  const encoder = new Mp3Encoder(1, 24000, 48);
  const out: Uint8Array[] = [];
  for (let i = 0; i < samples.length; i += 1152)
    out.push(encoder.encodeBuffer(samples.subarray(i, i + 1152)));
  out.push(encoder.flush());
  return Buffer.concat(out.map((chunk) => Buffer.from(chunk)));
}
export async function renderClip(piece: ReturnType<typeof pieces>[number]) {
  const { text, hash } = piece,
    db = getDb(),
    lease = randomUUID();
  const row = (await db.execute(sql`select mp3 from listening_clips where hash=${hash}`)).rows[0];
  if (row?.mp3) return Buffer.from(String(row.mp3), 'base64');
  const claimed =
    await db.execute(sql`insert into listening_clips(hash,lease) values(${hash},${lease})
 on conflict(hash) do update set started=now(),lease=excluded.lease where listening_clips.mp3 is null and listening_clips.started<now()-interval '120 seconds' returning hash`);
  if (!claimed.rows.length) return null;
  try {
    const raw = await generate(
      'listening',
      listeningSpeech(text),
      true,
      undefined,
      undefined,
      undefined,
      { budget: 'system' },
    );
    const mp3 = compress(raw, text.split(/\s+/).length);
    await db.execute(
      sql`update listening_clips set mp3=${mp3.toString('base64')} where hash=${hash} and lease=${lease}`,
    );
    return mp3;
  } catch (e) {
    console.warn('clip.failed', e instanceof Error ? e.message.slice(0, 95) : 'unknown');
    await db.execute(
      sql`delete from listening_clips where hash=${hash} and lease=${lease} and mp3 is null`,
    );
    throw e;
  }
}

export async function cachedPart(source: string) {
  const chunks = pieces(source);
  const rows = (
    await getDb().execute(
      sql`select hash,mp3 from listening_clips where hash in (${sql.join(
        chunks.map((c) => sql`${c.hash}`),
        sql`,`,
      )}) and mp3 is not null`,
    )
  ).rows;
  const files = new Map(rows.map((r) => [r.hash, String(r.mp3)]));
  if (chunks.some((c) => !files.has(c.hash))) return null;
  const data = Buffer.concat(chunks.map((c) => Buffer.from(files.get(c.hash)!, 'base64')));
  return data.length < 4000000 ? data : null;
}
export async function warmNext(sources: string[]) {
  const clips = sources.flatMap(pieces);
  if (!clips.length) return false;
  const ready = (
    await getDb().execute(
      sql`select hash from listening_clips where hash in (${sql.join(
        clips.map((c) => sql`${c.hash}`),
        sql`,`,
      )}) and mp3 is not null`,
    )
  ).rows;
  const next = clips.find((c) => !ready.some((r) => r.hash === c.hash));
  if (!next) return false;
  if (!(await renderClip(next))) throw Error('Audio preparation in progress');
  return true;
}
