// Classement commun du jeu : garde le meilleur temps de chaque nom.
//   GET  /scores          le classement
//   POST /scores          { device, name, best, n }  enregistre un record (rejouable sans risque)
//   POST /scores/delete   { device, name }           efface les temps envoyés par cet appareil sous ce nom
// « device » est un identifiant tiré au hasard par le jeu. Il n'est jamais renvoyé.
import { DurableObject } from 'cloudflare:workers';

const GAME = 'https://9gnw9mmz74-lgtm.github.io/depart-aux-feux/';
const HIDDEN = []; // noms à masquer du classement, en minuscules
const TOP = 100, MAX_ROWS = 5000, PER_MINUTE = 60;
const HEADERS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'cache-control': 'no-store' };
const json = (o, status = 200) => Response.json(o, { status, headers: HEADERS });

export const cleanName = v => {
  if (typeof v !== 'string') return null;
  const s = [...v.normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 16).join('').trim();
  return /[\p{L}\p{N}]/u.test(s) ? s : null;
};

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: HEADERS });
    if (pathname === '/') return Response.redirect(GAME, 302);
    const db = env.SCORES.get(env.SCORES.idFromName('classement'), { locationHint: 'weur' });
    if (req.method === 'GET' && pathname === '/scores') return json(await db.top());
    if (req.method !== 'POST' || !['/scores', '/scores/delete'].includes(pathname)) return json({ error: 'introuvable' }, 404);

    const text = await req.text();
    let b = null;
    try { b = text.length < 1000 ? JSON.parse(text) : null; } catch {}
    const name = cleanName(b?.name), device = b?.device;
    if (!name || typeof device !== 'string' || !/^[\w-]{16,64}$/.test(device)) return json({ error: 'demande invalide' }, 400);
    const ip = req.headers.get('cf-connecting-ip') || '';
    let r;
    if (pathname === '/scores/delete') r = await db.remove(ip, device, name);
    else {
      const { best, n } = b;
      if (!(typeof best === 'number' && best >= 0.1 && best <= 10) || !(Number.isInteger(n) && n >= 1 && n <= 1e6)) return json({ error: 'temps invalide' }, 400);
      r = await db.save(ip, device, name, Math.round(best * 1000) / 1000, n);
    }
    return r.error ? json(r, r.status) : json(r);
  }
};

export class Scores extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS scores (key TEXT, device TEXT, name TEXT, best REAL, n INTEGER, PRIMARY KEY (key, device))');
    this.hits = new Map(); this.minute = 0;
  }
  limited(ip) {
    const m = Math.floor(Date.now() / 60000);
    if (m !== this.minute) { this.minute = m; this.hits.clear(); }
    const c = (this.hits.get(ip) || 0) + 1; this.hits.set(ip, c);
    return c > PER_MINUTE;
  }
  top() {
    // une ligne par nom, même s'il joue sur plusieurs appareils
    const rows = this.sql.exec('SELECT key, name, MIN(best) AS best, SUM(n) AS n FROM scores GROUP BY key ORDER BY best, key LIMIT ?', TOP + HIDDEN.length).toArray();
    return { top: rows.filter(r => !HIDDEN.includes(r.key)).slice(0, TOP).map(({ name, best, n }) => ({ name, best, n })) };
  }
  save(ip, device, name, best, n) {
    if (this.limited(ip)) return { error: 'trop de demandes', status: 429 };
    const key = name.toLowerCase();
    const known = this.sql.exec('SELECT 1 FROM scores WHERE key = ? AND device = ?', key, device).toArray().length;
    if (!known && this.sql.exec('SELECT COUNT(*) AS c FROM scores').one().c >= MAX_ROWS) return { error: 'classement plein', status: 507 };
    this.sql.exec('INSERT INTO scores VALUES (?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET best = MIN(best, excluded.best), n = MAX(n, excluded.n), name = excluded.name', key, device, name, best, n);
    return this.top();
  }
  remove(ip, device, name) {
    if (this.limited(ip)) return { error: 'trop de demandes', status: 429 };
    this.sql.exec('DELETE FROM scores WHERE key = ? AND device = ?', name.toLowerCase(), device);
    return this.top();
  }
}
