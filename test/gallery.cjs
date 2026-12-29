const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const folder = process.env.SHOTS || 'screenshots'
const width = Number(process.env.WIDTH || 1200)
async function capture() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  try {
    const page = await browser.newPage({ viewport: { width, height: Math.round(width * 0.5625) } })
    const errors = []
    page.on('pageerror', (e) => {
      console.log(e.stack)
      errors.push(e.message)
    })
    page.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().slice(0, 200))
    })
    await page.goto('http://127.0.0.1:4178')
    await page.waitForSelector('#start')
    await page.evaluate(async () => {
      await window.cityAssets
      window.tour()
    })
    // Omit the controls only. Capture the live game canvas at the gallery camera.
    await page.addStyleTag({ content: '#gallery,#back{opacity:0!important}' })
    const views = [
      ...Array(23).keys(),
      ...Array.from({ length: 13 }, (_, i) => i + '-1'),
      ...Array.from({ length: 13 }, (_, i) => i + '-2'),
    ]
    for (let i of (process.env.PHOTOS || views.join(',')).split(',')) {
      let [index, angle] = i.split('-').map(Number)
      await page.evaluate(
        ([n, a]) => {
          showPhoto(n, a || 0)
          return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
        },
        [index, angle],
      )
      await page.screenshot({ path: folder + '/' + i + '.jpg', quality: 94 })
      console.log(i, await page.locator('#photoTitle').textContent())
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
capture().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
