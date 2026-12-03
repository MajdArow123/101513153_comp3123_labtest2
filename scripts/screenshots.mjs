// End-to-end checks + README screenshots, run against the real OpenWeatherMap API.
//
//   npm run dev                      (in another terminal)
//   node scripts/screenshots.mjs     (or BASE_URL=https://your-site.vercel.app node scripts/screenshots.mjs)
//
// Needs VITE_OPENWEATHER_API_KEY in .env (used here only to compare the UI with the raw API values).
import { chromium } from 'playwright'
import { readFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173'
const OUT = process.env.OUT_DIR ? path.resolve(process.env.OUT_DIR) : path.join(root, 'screenshots')
const ONLY_DEPLOYED = process.env.DEPLOYED_SHOT === '1'
mkdirSync(OUT, { recursive: true })

function readKey() {
  if (process.env.VITE_OPENWEATHER_API_KEY) return process.env.VITE_OPENWEATHER_API_KEY
  const env = readFileSync(path.join(root, '.env'), 'utf8')
  const line = env.split('\n').find((l) => l.startsWith('VITE_OPENWEATHER_API_KEY='))
  return line?.split('=').slice(1).join('=').trim().replace(/^["']|["']$/g, '')
}
const KEY = readKey()

async function api(city) {
  const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${KEY}`)
  if (!res.ok) throw new Error(`API ${res.status} for ${city}`)
  return res.json()
}

// ---------- tiny test harness ----------
const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`)
}
const near = (a, b, tol = 1) => Math.abs(a - b) <= tol
const toC = (k) => Math.round(k - 273.15)
const toF = (k) => Math.round(((k - 273.15) * 9) / 5 + 32)
const num = (text) => Number(String(text).replace(/[^\d.-]/g, ''))

function watch(page, label) {
  const problems = []
  page.on('console', (m) => {
    // the browser also logs the expected 404 from the "city not found" test
    if (m.type() === 'error' && !/q=Qwerty/i.test(m.location()?.url ?? '')) problems.push(`console: ${m.text()}`)
  })
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
  page.on('response', (r) => {
    const url = r.url()
    if (r.status() >= 400 && !/q=Qwerty/i.test(url)) problems.push(`HTTP ${r.status()} ${url.replace(KEY, '***')}`)
  })
  page.on('requestfailed', (r) => {
    const err = r.failure()?.errorText ?? ''
    // images aborted because a newer search replaced them are not real failures
    if (!(err.includes('ERR_ABORTED') && r.resourceType() === 'image')) {
      problems.push(`failed: ${r.url().replace(KEY, '***')} ${err}`)
    }
  })
  return () => {
    check(`${label}: no console errors / failed requests`, problems.length === 0, problems.join(' | '))
  }
}

async function noBadText(page, label) {
  const text = await page.evaluate(() => document.body.innerText)
  check(`${label}: no "undefined"/"NaN" on page`, !/\bundefined\b|\bNaN\b/.test(text))
}

async function settle(page) {
  await page.waitForLoadState('networkidle').catch(() => {})
  // let the background cross-fade and icons finish
  await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 10000 }).catch(() => {})
  await page.waitForTimeout(1500)
}

async function search(page, city, expectedName) {
  await page.fill('#city-search', city)
  await page.press('#city-search', 'Enter')
  await page.waitForFunction(
    (name) => document.querySelector('[data-testid=city-name]')?.textContent.startsWith(name),
    expectedName,
    { timeout: 15000 },
  )
  await settle(page)
}

const shot = (page, name, opts = {}) => page.screenshot({ path: path.join(OUT, name), ...opts })

// Find a city currently reporting a condition (real data, nothing mocked).
async function findCity(candidates, test) {
  for (const city of candidates) {
    try {
      const data = await api(city)
      if (test(data.weather[0])) return { city, data }
    } catch {
      // skip cities the API does not know
    }
  }
  return null
}

async function deployedShot(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const done = watch(page, 'deployed')
  await page.goto(BASE_URL)
  await page.waitForSelector('[data-testid=temperature]', { timeout: 20000 })
  await settle(page)
  // Show the address in the screenshot: a slim bar with the live URL at the top.
  await page.evaluate((url) => {
    const bar = document.createElement('div')
    bar.textContent = `🔒 ${url}`
    bar.style.cssText =
      'position:fixed;top:0;left:0;right:0;z-index:99;padding:8px 16px;font:14px system-ui;background:#e5e7eb;color:#111;border-bottom:1px solid #9ca3af'
    document.body.style.paddingTop = '38px'
    document.body.prepend(bar)
  }, BASE_URL)
  await shot(page, '10-deployed-vercel.png')
  done()
  await page.close()
}

async function main() {
  if (!KEY) throw new Error('No API key in .env')
  const browser = await chromium.launch()
  try {
    await run(browser)
  } finally {
    await browser.close()
  }

  const failed = results.filter((r) => !r.ok)
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
  if (failed.length) process.exitCode = 1
}

async function run(browser) {
  if (ONLY_DEPLOYED) {
    await deployedShot(browser)
    return
  }

  // ---------- desktop run ----------
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  const desktopDone = watch(page, 'desktop')

  await page.goto(BASE_URL)
  await page.waitForSelector('[data-testid=temperature]', { timeout: 20000 })
  await settle(page)
  const toronto = await api('Toronto')
  const cityText = await page.textContent('[data-testid=city-name]')
  check('default city loads on mount', cityText.startsWith('Toronto'), cityText)
  await shot(page, '01-home-default.png')

  // compare the rendered values with the raw API JSON
  const tempC = num(await page.textContent('[data-testid=temperature]'))
  check('Toronto temp matches API (K → °C)', near(tempC, toC(toronto.main.temp)), `${tempC} vs ${toC(toronto.main.temp)}`)
  const detailText = await page.textContent('.details')
  check('humidity matches API', detailText.includes(`${toronto.main.humidity}%`))
  check('pressure matches API', detailText.includes(`${toronto.main.pressure} hPa`))
  check(
    'wind m/s → km/h matches API',
    detailText.includes(`${Math.round(toronto.wind.speed * 3.6)} km/h`),
    `${toronto.wind.speed} m/s`,
  )
  check('visibility m → km matches API', detailText.includes(`${Math.round(toronto.visibility / 1000)} km`))

  // searching updates name, temp and icon
  for (const city of ['Toronto', 'London', 'Tokyo', 'Dubai']) {
    const data = await api(city)
    await search(page, city, data.name)
    const t = num(await page.textContent('[data-testid=temperature]'))
    const icon = await page.getAttribute('[data-testid=weather-icon]', 'src')
    check(
      `search "${city}" updates name/temp/icon`,
      near(t, toC(data.main.temp)) && icon.includes(data.weather[0].icon.slice(0, 2)),
      `${t}°C, ${icon.split('/').pop()}`,
    )
  }

  // live search while typing (RxJS debounce, no Enter)
  await page.fill('#city-search', '')
  await page.type('#city-search', 'Madrid', { delay: 60 })
  const liveOk = await page
    .waitForFunction(() => document.querySelector('[data-testid=city-name]')?.textContent.startsWith('Madrid'), null, {
      timeout: 8000,
    })
    .then(() => true)
    .catch(() => false)
  check('live debounced search while typing', liveOk)
  await settle(page)

  // condition screenshots (real data)
  const clearDay = await findCity(
    ['New York', 'Mexico City', 'Cape Town', 'Auckland', 'Los Angeles', 'Lima', 'Dubai', 'Cairo', 'Riyadh', 'Sydney'],
    (w) => w.id === 800 && w.icon.endsWith('d'),
  )
  if (clearDay) {
    await search(page, clearDay.city, clearDay.data.name)
    await shot(page, '02-search-clear.png')
    console.log(`      clear day: ${clearDay.data.name}`)
  } else console.log('SKIP  no city with clear sky in daylight right now')

  const rainy = await findCity(
    ['Seattle', 'Vancouver', 'Manaus', 'Bogota', 'Honolulu', 'Denver', 'London', 'Bergen'],
    (w) => w.id >= 300 && w.id < 600,
  )
  if (rainy) {
    await search(page, rainy.city, rainy.data.name)
    await shot(page, '03-search-rain-or-clouds.png')
    console.log(`      rain: ${rainy.data.name}`)
  }

  const misty = await findCity(['Delhi', 'Karachi', 'Dhaka', 'Kolkata', 'Mumbai', 'Lahore', 'San Francisco'], (w) => w.id >= 700 && w.id < 800)
  if (misty) {
    await search(page, misty.city, misty.data.name)
    await shot(page, '03b-mist-theme.png')
    console.log(`      mist/haze: ${misty.data.name}`)
  } else console.log('SKIP  no city with mist/haze right now')

  const snowy = await findCity(
    ['Yellowknife', 'Anchorage', 'Tromso', 'Novosibirsk', 'Harbin', 'Sapporo', 'Helsinki', 'Quebec'],
    (w) => w.id >= 600 && w.id < 700,
  )
  if (snowy) {
    await search(page, snowy.city, snowy.data.name)
    await shot(page, '03c-snow-theme.png')
    console.log(`      snow: ${snowy.data.name}`)
  } else console.log('SKIP  no snow candidate reports snow right now')

  const stormy = await findCity(
    ['Singapore', 'Kuala Lumpur', 'Jakarta', 'Darwin', 'Kinshasa', 'Manaus'],
    (w) => w.id >= 200 && w.id < 300,
  )
  if (stormy) {
    await search(page, stormy.city, stormy.data.name)
    await shot(page, '03d-thunderstorm-theme.png')
    console.log(`      thunderstorm: ${stormy.data.name}`)
  } else console.log('SKIP  no thunderstorm candidate reports a storm right now')

  const night = await findCity(['Paris', 'Seoul', 'Beijing', 'Doha', 'Cairo', 'Tokyo', 'Berlin'], (w) => w.id === 800 && w.icon.endsWith('n'))
  if (night) {
    await search(page, night.city, night.data.name)
    await shot(page, '04-night-theme.png')
    console.log(`      clear night: ${night.data.name}`)
    const theme = await page.evaluate(() => document.documentElement.dataset.theme)
    check('night city uses the clear-night theme', theme === 'clear-night', theme)
  }

  // forecast section
  await search(page, 'Toronto', 'Toronto')
  const days = await page.locator('.forecast-day').count()
  check('5-day forecast shows 5 days', days === 5, `${days} days`)
  await page.locator('.forecast').scrollIntoViewIfNeeded()
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(500)
  await shot(page, '05-forecast.png')
  await page.evaluate(() => window.scrollTo(0, 0))

  // °C → °F
  const k = (await api('Toronto')).main.temp
  const c = num(await page.textContent('[data-testid=temperature]'))
  await page.click('button[aria-pressed]:has-text("°F")')
  await page.waitForTimeout(400)
  const fText = await page.textContent('[data-testid=temperature]')
  const f = num(fText)
  check('°F toggle converts correctly', fText.includes('°F') && near(f, toF(k)) && near(f, (c * 9) / 5 + 32, 2), `${c}°C → ${f}°F`)
  await shot(page, '06-fahrenheit.png')
  await page.reload()
  await page.waitForSelector('[data-testid=temperature]')
  check('unit choice persists after reload', (await page.textContent('[data-testid=temperature]')).includes('°F'))
  await page.click('button[aria-pressed]:has-text("°C")')
  await settle(page)

  // city not found, then the app still works
  await page.fill('#city-search', 'Qwertyuiopcity')
  await page.press('#city-search', 'Enter')
  await page.waitForSelector('[data-testid=error-message]', { timeout: 10000 })
  const errText = await page.textContent('[data-testid=error-message]')
  check('nonsense city shows "City not found"', errText.includes('City not found'), errText)
  await page.waitForTimeout(500)
  await shot(page, '07-error-city-not-found.png')
  const tokyo = await api('Tokyo')
  await search(page, 'Tokyo', tokyo.name)
  check('app still works after an error', !(await page.isVisible('[data-testid=error-message]')))

  // recent search chip reloads that city (pick one that is not the city on screen)
  const chips = page.locator('.chips:has-text("Recent") .chip')
  check('recent searches list has chips', (await chips.count()) > 1, `${await chips.count()} chips`)
  const target = (await chips.nth(1).textContent()).trim()
  await chips.nth(1).click()
  const chipOk = await page
    .waitForFunction((t) => document.querySelector('[data-testid=city-name]')?.textContent === t, target, { timeout: 10000 })
    .then(() => true)
    .catch(() => false)
  check('recent chip click reloads that city', chipOk, target)
  await settle(page)
  const recent = await page.evaluate(() => JSON.parse(localStorage.getItem('weather.recentSearches')))
  check('recent searches saved, max 5, no duplicates', recent.length <= 5 && new Set(recent).size === recent.length, recent.join(', '))

  await noBadText(page, 'desktop')
  desktopDone()
  await context.close()

  // ---------- "use my location" (granted and denied) ----------
  const geoCtx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    geolocation: { latitude: 43.6532, longitude: -79.3832 },
    permissions: ['geolocation'],
  })
  const geoPage = await geoCtx.newPage()
  await geoPage.goto(BASE_URL)
  await geoPage.waitForSelector('[data-testid=temperature]')
  await geoPage.fill('#city-search', 'Tokyo')
  await geoPage.press('#city-search', 'Enter')
  await geoPage.waitForFunction(() => document.querySelector('[data-testid=city-name]')?.textContent.startsWith('Tokyo'))
  await geoPage.click('button:has-text("My location")')
  const geoOk = await geoPage
    .waitForFunction(() => !document.querySelector('[data-testid=city-name]')?.textContent.startsWith('Tokyo'), null, {
      timeout: 10000,
    })
    .then(() => true)
    .catch(() => false)
  check('"My location" loads weather for the coordinates', geoOk, await geoPage.textContent('[data-testid=city-name]'))
  await geoCtx.close()

  const deniedCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const deniedPage = await deniedCtx.newPage()
  await deniedPage.goto(BASE_URL)
  await deniedPage.waitForSelector('[data-testid=temperature]')
  await deniedPage.click('button:has-text("My location")')
  const deniedMsg = await deniedPage
    .waitForSelector('[data-testid=error-message]', { timeout: 15000 })
    .then((el) => el.textContent())
    .catch(() => '')
  check('denied location permission is handled', /location/i.test(deniedMsg), deniedMsg)
  await deniedCtx.close()

  // ---------- loading state (real request, held back for a moment) ----------
  const slowCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const slowPage = await slowCtx.newPage()
  await slowPage.route('**/data/2.5/**', async (route) => {
    await new Promise((r) => setTimeout(r, 4000))
    route.continue()
  })
  await slowPage.goto(BASE_URL)
  await slowPage.waitForSelector('.loader', { timeout: 5000 })
  await slowPage.waitForTimeout(800)
  check('loading skeleton shows while fetching', await slowPage.isVisible('.loader'))
  await shot(slowPage, '08-loading.png')
  await slowCtx.close()

  // ---------- mobile ----------
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const mPage = await mobile.newPage()
  const mobileDone = watch(mPage, 'mobile')
  await mPage.goto(BASE_URL)
  await mPage.waitForSelector('[data-testid=temperature]')
  await settle(mPage)
  const overflow = await mPage.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  check('mobile 390px has no horizontal overflow', overflow <= 0, `${overflow}px`)
  await shot(mPage, '09-mobile.png')
  await shot(mPage, '09b-mobile-full.png', { fullPage: true })
  await noBadText(mPage, 'mobile')
  mobileDone()
  await mobile.close()
}

main().catch((err) => {
  console.error(String(err.message || err).replace(KEY, '***'))
  process.exitCode = 1
})
