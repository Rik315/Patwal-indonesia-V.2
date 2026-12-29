const test = require('node:test'),
  assert = require('node:assert/strict'),
  { createBoard } = require('../board.cjs')
const { Readable } = require('node:stream')
test('Multi-player leaderboard, filters, pagination, session checks', async () => {
  let now = 0
  const handle = createBoard(':memory:', () => now)
  async function call(url, body, status = 200) {
    let r = Readable.from(body ? [JSON.stringify(body)] : [])
    Object.assign(r, {
      method: body ? 'POST' : 'GET',
      url: '/api/' + url,
      headers: { 'content-type': 'application/json' },
    })
    let data
    await handle(r, { writeHead: (n) => assert.equal(n, status), end: (s) => (data = JSON.parse(s)) })
    return data
  }
  let device
  for (let i = 0; i < 24; i++) {
    let a = await call('start', {
      device: i === 23 ? device : null,
      name: 'U' + i,
      role: i % 2,
      mission: 0,
      city: i > 20 ? 1 : 0,
      timed: false,
    })
    device = a.device
    const result = { ticket: a.ticket, time: 60, score: 70 + i, assisted: false }
    await call('finish', result, 400)
    now += 61000
    await call('finish', { ...result, assisted: true }, 400)
    await call('finish', { ...result, score: 999 }, 400)
    await call('finish', result, 201)
    await call('finish', result, 403)
  }
  await call('profile', { name: '   ' }, 400)
  await call('profile', { device, name: 'Tester Bekasi' })
  assert.equal((await call('rank?city=1'))[0].name, 'Tester Bekasi')
  assert.equal((await call('rank?city=0'))[0].name, 'U20')
  assert.equal((await call('rank?city=1')).length, 2)
  assert.equal((await call('rank?page=1')).length, 3)
  assert.equal((await call('rank?role=1&mode=0'))[0].stars, 5)
  assert.equal((await call('rank?mode=1')).length, 0)
})
