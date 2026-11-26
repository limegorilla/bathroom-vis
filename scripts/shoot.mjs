// Dev-only: renders the scene to a PNG so changes can be verified without a human.
// Usage: node scripts/shoot.mjs <outfile> [viewId] [w] [h]
import puppeteer from 'puppeteer-core'

const [, , out = '/tmp/shot.png', viewId = 'plan', w = '1500', h = '950'] = process.argv
const URL = process.env.SHOT_URL ?? 'http://localhost:3000/'

const browser = await puppeteer.launch({
  executablePath: '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  headless: 'shell',
  args: [
    '--no-sandbox',
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--use-gl=angle',
    '--hide-scrollbars',
    '--window-size=' + w + ',' + h,
  ],
  defaultViewport: { width: Number(w), height: Number(h), deviceScaleFactor: 2 },
})

const page = await browser.newPage()
const errors = []
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('console: ' + m.text())
})

await page.goto(URL, { waitUntil: 'networkidle2', timeout: 45000 })

// Click through to the requested camera preset.
const clicked = await page.evaluate((id) => {
  const buttons = [...document.querySelectorAll('button')]
  const labels = {
    plan: 'Plan',
    door: 'doorway',
    corner: 'Corner',
    shower: 'shower',
    bath: 'bath',
  }
  const needle = labels[id] ?? id
  const btn = buttons.find((b) => b.textContent?.includes(needle))
  if (btn) {
    btn.click()
    return true
  }
  return false
}, viewId)

// Optionally set the wall mode: full | cutaway | hidden
if (process.env.WALLS) {
	await page.evaluate((want) => {
		const map = { full: 'Full height', xray: 'See-through', hidden: 'Hidden' }
		const label = map[want]
		if (!label) return
		const btn = [...document.querySelectorAll('button')].find(
			(b) => b.textContent.trim() === label,
		)
		btn?.click()
	}, process.env.WALLS)
}

// Optionally toggle the door before capturing.
if (process.env.DOOR === 'open' || process.env.DOOR === 'closed') {
	await page.evaluate((want) => {
		const btn = document.querySelector('[data-door-toggle]')
		if (!btn) return
		const isOpen = btn.textContent.includes('Close door')
		if (isOpen !== (want === 'open')) btn.click()
	}, process.env.DOOR)
}

// Let the canvas settle and a few frames render.
await new Promise((r) => setTimeout(r, 4000))
await page.screenshot({ path: out })

console.log(JSON.stringify({ out, viewId, clicked, errors }, null, 2))
await browser.close()
