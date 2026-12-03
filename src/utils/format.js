// Formatting helpers. All API values arrive in standard units
// (Kelvin, m/s, metres, unix seconds) and are converted here for display.

const isNum = (value) => typeof value === 'number' && Number.isFinite(value)

export const UNITS = {
  metric: { temp: '°C', speed: 'km/h', label: 'Celsius' },
  imperial: { temp: '°F', speed: 'mph', label: 'Fahrenheit' },
}

export function convertTemp(kelvin, units = 'metric') {
  if (!isNum(kelvin)) return null
  const celsius = kelvin - 273.15
  return units === 'imperial' ? (celsius * 9) / 5 + 32 : celsius
}

// "3°C" / "37°F", or a dash when the value is missing.
export function formatTemp(kelvin, units = 'metric', { withUnit = true } = {}) {
  const value = convertTemp(kelvin, units)
  if (value === null) return '—'
  const rounded = Math.round(value)
  // avoid showing "-0"
  const clean = Object.is(rounded, -0) ? 0 : rounded
  return withUnit ? `${clean}${UNITS[units].temp}` : `${clean}°`
}

export function formatWindSpeed(metresPerSecond, units = 'metric') {
  if (!isNum(metresPerSecond)) return '—'
  const value = units === 'imperial' ? metresPerSecond * 2.23694 : metresPerSecond * 3.6
  return `${Math.round(value)} ${UNITS[units].speed}`
}

const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']

export function windDirection(deg) {
  if (!isNum(deg)) return ''
  return COMPASS[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16]
}

export function formatVisibility(metres) {
  if (!isNum(metres)) return '—'
  const km = metres / 1000
  return `${km >= 10 ? Math.round(km) : Number(km.toFixed(1))} km`
}

export function formatPressure(hpa) {
  return isNum(hpa) ? `${hpa} hPa` : '—'
}

export function formatPercent(value) {
  return isNum(value) ? `${Math.round(value)}%` : '—'
}

export function formatPrecip(mm) {
  return isNum(mm) ? `${Number(mm.toFixed(2))} mm` : '—'
}

export function formatCoord(value, positive, negative) {
  if (!isNum(value)) return '—'
  return `${Math.abs(value).toFixed(2)}° ${value >= 0 ? positive : negative}`
}

// ---- time helpers: always show the searched city's local time ----
// Shift the unix time by the city's UTC offset, then read it back as UTC.
function cityDate(unixSeconds, offsetSeconds = 0) {
  return new Date((unixSeconds + offsetSeconds) * 1000)
}

function formatCity(unixSeconds, offsetSeconds, options) {
  if (!isNum(unixSeconds)) return '—'
  return new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(
    cityDate(unixSeconds, isNum(offsetSeconds) ? offsetSeconds : 0),
  )
}

export const formatDayName = (dt, tz) => formatCity(dt, tz, { weekday: 'long' })
export const formatShortDay = (dt, tz) => formatCity(dt, tz, { weekday: 'short' })
export const formatFullDate = (dt, tz) => formatCity(dt, tz, { day: 'numeric', month: 'long', year: 'numeric' })
export const formatShortDate = (dt, tz) => formatCity(dt, tz, { day: 'numeric', month: 'short' })
export const formatTime = (dt, tz) => formatCity(dt, tz, { hour: 'numeric', minute: '2-digit' })

export function formatClock(nowMs, offsetSeconds = 0) {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(nowMs + offsetSeconds * 1000))
}

export function formatUtcOffset(offsetSeconds) {
  if (!isNum(offsetSeconds)) return ''
  const sign = offsetSeconds >= 0 ? '+' : '-'
  const abs = Math.abs(offsetSeconds)
  const hours = Math.floor(abs / 3600)
  const minutes = Math.round((abs % 3600) / 60)
  return `UTC${sign}${hours}${minutes ? `:${String(minutes).padStart(2, '0')}` : ''}`
}

export function formatDayLength(sunrise, sunset) {
  if (!isNum(sunrise) || !isNum(sunset) || sunset <= sunrise) return '—'
  const minutes = Math.round((sunset - sunrise) / 60)
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

// ---- text / icons ----
export function capitalize(text) {
  if (!text) return ''
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function iconUrl(icon, size = '2x') {
  return icon ? `https://openweathermap.org/img/wn/${icon}@${size}.png` : ''
}

// "CA" -> 🇨🇦 using regional indicator symbols
export function flagEmoji(countryCode) {
  if (!countryCode || countryCode.length !== 2) return ''
  return String.fromCodePoint(...[...countryCode.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))
}

// ---- theme: picks a theme from the weather condition and day/night ----
export function getTheme(weather) {
  const condition = weather?.weather?.[0]
  if (!condition) return { theme: 'default', isNight: false }

  const isNight = String(condition.icon ?? '').endsWith('n')
  const id = condition.id ?? 0
  let theme = 'clouds'
  if (id >= 200 && id < 300) theme = 'thunder'
  else if (id >= 300 && id < 600) theme = 'rain'
  else if (id >= 600 && id < 700) theme = 'snow'
  else if (id >= 700 && id < 800) theme = 'mist'
  else if (id === 800) theme = isNight ? 'clear-night' : 'clear-day'

  return { theme, isNight }
}

// ---- forecast: group the 3-hour entries into days (city local dates) ----
export function groupForecastByDay(forecast) {
  const list = forecast?.list
  if (!Array.isArray(list) || list.length === 0) return []
  const tz = forecast.city?.timezone ?? 0

  const days = new Map()
  for (const entry of list) {
    const local = cityDate(entry.dt, tz)
    const key = local.toISOString().slice(0, 10)
    if (!days.has(key)) days.set(key, [])
    days.get(key).push({ ...entry, localHour: local.getUTCHours() })
  }

  const grouped = [...days.entries()].map(([key, entries]) => {
    // the entry closest to midday represents the day
    const midday = entries.reduce((best, e) =>
      Math.abs(e.localHour - 12) < Math.abs(best.localHour - 12) ? e : best,
    )
    const mins = entries.map((e) => e.main?.temp_min).filter(isNum)
    const maxs = entries.map((e) => e.main?.temp_max).filter(isNum)
    const pops = entries.map((e) => e.pop).filter(isNum)
    return {
      key,
      dt: midday.dt,
      timezone: tz,
      icon: midday.weather?.[0]?.icon,
      main: midday.weather?.[0]?.main,
      description: midday.weather?.[0]?.description,
      min: mins.length ? Math.min(...mins) : null,
      max: maxs.length ? Math.max(...maxs) : null,
      pop: pops.length ? Math.max(...pops) : null,
      humidity: midday.main?.humidity,
    }
  })

  // Skip today when there are enough future days, then show the next 5.
  const upcoming = grouped.length > 5 ? grouped.slice(1) : grouped
  return upcoming.slice(0, 5)
}
