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
    .sort())
    await db.exec(fs.readFileSync('drizzle/' + name, 'utf8'));
})();
const real = global.fetch;
global.fetch = async (url, options) => {
  if (
    String(url) === 'https://api.resend.com/emails' &&
    process.env.RESEND_API_KEY === 'test-only'
  ) {
    process.send?.({ token: JSON.parse(options.body).text.split('#')[1] });
    return Response.json({ ok: true });
  }
  if (new URL(String(url), 'http://localhost').hostname !== 'api.audit.invalid')
    return real(url, options);
  await ready;
  const { query, params } = JSON.parse(options.body);
  const result = await db.query(query, params, { rowMode: 'array' });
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
              : String(v),
      ),
    ),
  });
};
