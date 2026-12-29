const pw = require('playwright-core'),
  assert = require('node:assert/strict')
async function run() {
  const opts = {
    executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  }
  const b = await pw.chromium.launch(opts)
  try {
    const p = await b.newPage({ viewport: { width: 1000, height: 640 }, hasTouch: true })
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.stack)
    })
    await p.addInitScript(() =>
      localStorage.setItem('lintas.v2', JSON.stringify({ quality: 0, detail: 0, density: 20 })),
    )
    await p.goto('http://127.0.0.1:4178')
    const btn = (s) => p.getByRole('button', { name: s, exact: true }),
      option = (i) => p.locator('.option').nth(i).click()
    const done = () => p.locator('.primary').click()
    const shot = async (n) => {
      if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + n + '.jpg' })
    }
    await p.waitForSelector('#start')
    await shot('fresh')
    await btn('Galeri 3D').click()
    await p.evaluate(() => window.cityAssets)
    await btn('Kota').click()
    await p.locator('#photoTitle', { hasText: 'Monas' }).waitFor()
    await btn('‹ Kembali').click()
    await p.locator('.identity').click()
    await p.locator('input').fill('Rik Test')
    await btn('Simpan nama').click()
    await p.getByText('Nama tersimpan di server.').waitFor()
    await done()
    await option(0)
    await p.locator('.tile').nth(1).click()
    await done()
    await option(1)
    await p.locator('select').nth(0).selectOption('1')
    await p.locator('select').nth(1).selectOption('2')
    await done()
    await option(2)
    await p.locator('.tile').nth(2).click()
    await shot('character')
    await done()
    await option(3)
    await p.locator('select').first().selectOption('3')
    await p.locator('input').fill('PWL 123')
    await shot('lancer')
    await done()
    await option(4)
    await p.locator('input').check()
    await p.locator('.tile').last().click()
    await done()
    await p.setViewportSize({ width: 844, height: 390 })
    await p.locator('#start').click()
    await p.waitForSelector('#intro')
    await shot('opening')
    await btn('Lewati ›').click()
    await p.waitForFunction(() => getActiveGame().time > 0)
    assert.equal(await p.evaluate(() => getActiveGame().x), 163.5)
    await btn('Sirene').click()
    assert.equal(await p.evaluate(() => getActiveGame().siren), 1)
    await shot('play')
    const gas = await btn('Gas').boundingBox(),
      session = await p.context().newCDPSession(p)
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: gas.x + 12, y: gas.y + 12 }],
    })
    await p.waitForFunction(() => getActiveGame().v > 1)
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await btn('Kamera').click()
    await shot('kokpit')
    await p.waitForFunction(() => getActiveGame().cam === 1)
    await btn('Radio').click()
    await p.locator('#content button').first().click()
    await btn('Jeda').click()
    await btn('Menu utama').click()
    await p.setViewportSize({ width: 390, height: 844 })
    await btn('Peringkat').click()
    await p.getByText(/Server •/).waitFor()
    await done()
    await option(3)
    await shot('phoneGarage')
    await done()
    await option(0)
    await p.locator('.tile').first().click()
    await done()
    await p.locator('#start').click()
    await btn('Lewati ›').click()
    await p.keyboard.down('w')
    await p.waitForFunction(() => getActiveGame().v > 1)
    await p.keyboard.up('w')
    await shot('phoneHUD')
    assert.deepEqual(errors, [])
    console.log('Chrome OK • 2 roles, Jakarta, rain, garage, radio, siren, keyboard + touch')
  } finally {
    await b.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
