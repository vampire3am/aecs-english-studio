import { warmNext } from './neuralAudio';
import { sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { type Block, type Paper, visible, counts } from '@/data/mock';
import { generateBlock } from './academic';

// Only server-generated question blocks enter the pool. Student work stays in assessments.
export function unseen(id: number) {
  return sql`select p.id from academic_papers p where p.id > 0
 and jsonb_array_length(p.blocks)=9 and not exists
 (select 1 from assessments a where a.student_id=${id} and a.paper_id=p.id)`;
}

// Preload only the candidate-facing Part 1 question sheet. Never serialise
// a raw paper, script, solution or explanation into the route payload.
export async function firstSheet(id: number) {
  const result = await getDb().execute(
    sql`select id, (blocks->0)::text as sheet from academic_papers where id=(${unseen(id)} order by random() limit 1)`,
  );
  const row = result.rows[0];
  if (!row) return null;
  const { title, items }: Block = JSON.parse(String(row.sheet));
  return {
    id: Number(row.id),
    block: {
      title,
      source: '',
      items: items.map(({ prompt, options }) => ({ prompt, options, correct: -1, reason: '' })),
    },
  };
}

export async function startReady(id: number, key: string, paper?: number) {
  const initial: Paper = {
    blocks: [],
    reviews: [],
    start: 0,
    draft: Array(counts.slice(0, 4).reduce((a, b) => a + b, 0)).fill(''),
    revision: 1,
    played: [],
  };
  // Claim and start in one statement. Unique (student_id, paper_id) protects concurrent tabs.
  const result = await getDb().execute(sql`
 with candidate as ( ${unseen(id)} and (${paper ?? null}::int is null or p.id=${paper ?? null}::int) order by random() limit 1 ),
 taken as (insert into assessments(key,student_id,kind,paper_id,spec)
 select ${key},${id},'Academic mock',p.id,
 ${JSON.stringify(initial)}::jsonb || jsonb_build_object('blocks',p.blocks,'start',floor(extract(epoch from clock_timestamp())*1000)::bigint)
 from academic_papers p join candidate c on c.id=p.id
 on conflict do nothing returning spec)
 select spec::text from taken union all
 select spec::text from assessments where student_id=${id} and key=${key} and kind='Academic mock' and paper_id is not null limit 1`);
  const spec = result.rows[0]?.spec;
  return spec ? visible(key, JSON.parse(String(spec)), Date.now()) : null;
}

// One shared draft, leased for at most the function timeout. No database lock during generation.
export async function replenish(id: number, key: string) {
  const db = getDb();
  const claim = await db.execute(sql`
 insert into academic_papers(id,blocks,created_at)
 select 0,'[]'::jsonb,now() where exists
 (select 1 from assessments where key=${key} and student_id=${id} and kind='Academic mock' and jsonb_array_length(spec->'blocks')=9)
 and not exists (${unseen(id)})
 on conflict (id) do update set created_at=now()
 where academic_papers.created_at < now()-interval '120 seconds'
 returning blocks::text,created_at::text as lease`);
  const row = claim.rows[0];
  if (!row) return false;
  const blocks: Block[] = JSON.parse(String(row.blocks));
  const lease = String(row.lease);
  if (await warmNext(blocks.slice(0, 4).map((b) => b.source))) {
    await db.execute(
      sql`update academic_papers set created_at=now()-interval '121 seconds' where id=0 and created_at=${lease}::timestamp`,
    );
    return true;
  }
  const recent = await db.execute(
    sql`select blocks->${blocks.length}::integer->>'title' title from academic_papers where id>0 order by id desc limit 8`,
  );
  const block = await generateBlock(blocks.length, [
    ...blocks.map((b) => b.title),
    ...recent.rows.map((r) => String(r.title)),
  ]);
  // A different example or topic must not conceal a repeated question with the same choices.
  const duplicate = await db.execute(sql`
    select 1 from academic_papers p
    cross join lateral jsonb_array_elements(p.blocks->${blocks.length}::int->'items') prior
    join jsonb_array_elements(${JSON.stringify(block.items)}::jsonb) fresh
      on lower(prior->>'prompt')=lower(fresh->>'prompt')
      and (prior->'options') @> (fresh->'options')
    where p.id>0 limit 1`);
  if (duplicate.rows.length) {
    await db.execute(
      sql`update academic_papers set created_at=now()-interval '121 seconds' where id=0 and created_at=${lease}::timestamp`,
    );
    throw Error('Duplicate question');
  }
  const updated = await db.execute(sql`
 update academic_papers set blocks=${JSON.stringify([...blocks, block])}::jsonb,
 id=case when ${blocks.length}::int=8 then nextval(pg_get_serial_sequence('academic_papers','id'))::int else 0 end,
 created_at=case when ${blocks.length}::int=8 then now() else now()-interval '121 seconds' end
 where id=0 and created_at=${lease}::timestamp returning id`);
  return updated.rows[0]?.id === 0;
}
