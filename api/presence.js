// Vercel serverless function: how many people have Tronzard's List open right now.
//
// Each visible browser tab POSTs /api/presence?id=<random browser id> every 30 seconds.
// Ids are kept in a Redis sorted set scored by "last seen" time; anything older than
// WINDOW_MS is dropped, and the number left is the online count.
//
// Needs a free Upstash Redis database connected to the Vercel project
// (Vercel dashboard → your project → Storage → Upstash / Redis → Connect).
// Connecting it adds the env vars below automatically; no npm packages are needed.

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const KEY = 'tl:online';
const WINDOW_MS = 70 * 1000; // two missed pings and you're gone

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!REDIS_URL || !REDIS_TOKEN) return res.status(501).json({ error: 'Redis is not connected' });
  if (req.method !== 'POST' && req.method !== 'GET') return res.status(405).end();

  const id = String((req.query && req.query.id) || '');
  const leaving = !!(req.query && req.query.leave);
  const now = Date.now();

  const cmds = [];
  if (/^[a-z0-9]{8,40}$/.test(id)) cmds.push(leaving ? ['ZREM', KEY, id] : ['ZADD', KEY, now, id]);
  cmds.push(['ZREMRANGEBYSCORE', KEY, '-inf', now - WINDOW_MS]);
  cmds.push(['ZCARD', KEY]);
  cmds.push(['EXPIRE', KEY, 300]);

  try {
    const r = await fetch(REDIS_URL.replace(/\/$/, '') + '/pipeline', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + REDIS_TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify(cmds)
    });
    if (!r.ok) throw new Error('Redis responded ' + r.status);
    const out = await r.json();
    const online = Number(out[cmds.length - 2] && out[cmds.length - 2].result) || 0;
    res.status(200).json({ online });
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: 'presence store unavailable' });
  }
};
