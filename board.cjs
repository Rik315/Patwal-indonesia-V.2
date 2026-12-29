const { randomBytes, createHash } = require('node:crypto')
const key = () => randomBytes(24).toString('hex')
const hash = (s) => createHash('sha256').update(s).digest('hex')
function storage(file) {
  const remote = process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY && !file
  if (remote) {
    const api = require('@supabase/supabase-js').createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { persistSession: false } },
    )
    async function run(q) {
      const { data, error } = await q
      if (error) throw error
      return data
    }
    return {
      profile: (player, name) => run(api.from('patwal_players').upsert({ player, name })),
      add: (r) => run(api.from('results').insert(r)),
      list: (city, role, mode, page) =>
        run(api.rpc('patwal_top', { region: city, job: role, race: mode, pg: page })),
    }
  }
  const { DatabaseSync } = require('node:sqlite')
  const db = new DatabaseSync(
    file ||
      process.env.DB_FILE ||
      require('node:path').join(require('node:os').homedir(), 'patwal-v2.sqlite'),
  )
  db.exec(
    'CREATE TABLE IF NOT EXISTS patwal_players(player TEXT PRIMARY KEY,name TEXT NOT NULL); CREATE TABLE IF NOT EXISTS results(id INTEGER PRIMARY KEY,player TEXT,name TEXT,city INTEGER,role INTEGER,mission INTEGER,score INTEGER,time INTEGER,stars INTEGER,timed INTEGER); CREATE INDEX IF NOT EXISTS by_player ON results(player,city,role)',
  )
  return {
    profile: (player, name) =>
      db
        .prepare(
          'INSERT INTO patwal_players VALUES(?,?) ON CONFLICT(player) DO UPDATE SET name=excluded.name',
        )
        .run(player, name),
    add: (r) =>
      db
        .prepare(
          'INSERT INTO results(player,name,city,role,mission,score,time,stars,timed) VALUES(?,?,?,?,?,?,?,?,?)',
        )
        .run(r.player, r.name, r.city, r.role, r.mission, r.score, r.time, r.stars, r.timed),
    list: (city, role, mode, page) =>
      db
        .prepare(
          `WITH best AS (
 SELECT *,ROW_NUMBER() OVER(PARTITION BY player ORDER BY score DESC,time,id) AS pos FROM results
 WHERE (city=? OR ?=-1) AND (role=? OR ?=-1) AND (timed=? OR ?=-1))
 SELECT coalesce(p.name,b.name) name,city,role,mission,score,time,stars,timed FROM best b LEFT JOIN patwal_players p using(player) WHERE pos=1 ORDER BY score DESC,time,id LIMIT 21 OFFSET ?`,
        )
        .all(city, city, role, role, mode, mode, page * 20),
  }
}
function validName(n) {
  return typeof n === 'string' && /^[\p{L}\p{N} ._-]{1,18}$/u.test(n) && n.trim() !== ''
}
function createBoard(file, now = Date.now) {
  const db = storage(file),
    runs = new Map()
  return async (req, res, next) => {
    const url = new URL(req.url, 'http://localhost')
    if (!url.pathname.startsWith('/api/')) return next()
    const send = (status, v) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(v))
    }
    try {
      if (req.method === 'GET' && url.pathname === '/api/rank') {
        const [city, role, mode, page] = ['city', 'role', 'mode', 'page'].map((k, i) =>
          Number(url.searchParams.get(k) ?? (i === 3 ? 0 : -1)),
        )
        if (
          ![city, role, mode].every((n) => [-1, 0, 1].includes(n)) ||
          !Number.isSafeInteger(page) ||
          page < 0 ||
          page > 10000
        )
          return send(400, {})
        return send(200, await db.list(city, role, mode, page))
      }
      if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json'))
        return send(405, {})
      let body = ''
      req.setEncoding('utf8')
      for await (const c of req) {
        body += c
        if (body.length > 1800) return send(413, {})
      }
      let r = JSON.parse(body)
      const device = typeof r?.device === 'string' && /^[a-f0-9]{48}$/.test(r.device) ? r.device : key()
      if (url.pathname === '/api/profile') {
        if (!validName(r?.name)) return send(400, {})
        await db.profile(hash(device), r.name.trim())
        return send(200, { device })
      }
      if (url.pathname === '/api/start') {
        for (const [k, v] of runs) if (now() - v.at > 3600000) runs.delete(k)
        if (runs.size > 5000) return send(429, {})
        if (
          ![0, 1].includes(r.role) ||
          ![0, 1].includes(r.city) ||
          !Number.isInteger(r.mission) ||
          r.mission < 0 ||
          r.mission > (r.role ? 4 : 2) ||
          typeof r.timed !== 'boolean' ||
          !validName(r.name)
        )
          return send(400, {})
        const ticket = key()
        runs.set(ticket, {
          at: now(),
          player: hash(device),
          name: r.name.trim(),
          role: r.role,
          city: r.city,
          mission: r.mission,
          timed: +r.timed,
        })
        return send(200, { ticket, device })
      }
      if (url.pathname === '/api/finish') {
        const match = runs.get(r.ticket)
        if (!match) return send(403, {})
        const { at, ...record } = match
        if (
          !Number.isInteger(r.time) ||
          r.time < 5 ||
          r.time > 3600 ||
          r.time > (now() - at) / 1000 + 2 ||
          !Number.isInteger(r.score) ||
          r.score < 0 ||
          r.score > 100 ||
          r.assisted !== false
        )
          return send(400, {})
        runs.delete(r.ticket)
        await db.add({ ...record, time: r.time, score: r.score, stars: Math.max(1, Math.ceil(r.score / 20)) })
        return send(201, { ok: true })
      }
      return send(404, {})
    } catch (e) {
      return send(e instanceof SyntaxError ? 400 : 503, { error: 'Peringkat tidak tersedia' })
    }
  }
}
module.exports = { createBoard }
