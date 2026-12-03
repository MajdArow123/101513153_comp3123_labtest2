import { useCallback, useEffect, useState } from 'react'
import useWeatherSearch from './hooks/useWeatherSearch'
import { getTheme } from './utils/format'
import SearchBar from './components/SearchBar'
import UnitToggle from './components/UnitToggle'
import RecentSearches from './components/RecentSearches'
import CurrentWeather from './components/CurrentWeather'
import WeatherDetails from './components/WeatherDetails'
import Forecast from './components/Forecast'
import Loader from './components/Loader'
import ErrorMessage from './components/ErrorMessage'
import Backdrop from './components/Backdrop'
import { BACKGROUNDS } from './utils/backgrounds'
import './App.css'

const DEFAULT_CITY = 'Toronto'
const QUICK_PICKS = ['Toronto', 'London', 'Tokyo', 'Dubai', 'New York']
const MAX_RECENT = 5
const STORAGE_KEYS = { recent: 'weather.recentSearches', units: 'weather.units' }

// localStorage can throw (private mode, blocked storage), so always guard it.
function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ignore: the app still works without persistence
  }
}

function App() {
  // ---- state ----
  const [query, setQuery] = useState('')
  const [weather, setWeather] = useState(null)
  const [forecast, setForecast] = useState(null)
  const [units, setUnits] = useState(() => (readStorage(STORAGE_KEYS.units, 'metric') === 'imperial' ? 'imperial' : 'metric'))
  const [loading, setLoading] = useState(false)
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState('')
  const [recentSearches, setRecentSearches] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.recent, [])
    return Array.isArray(saved) ? saved.filter((c) => typeof c === 'string').slice(0, MAX_RECENT) : []
  })

  // ---- handlers the RxJS stream calls back into ----
  const handleStart = useCallback(() => {
    setLoading(true)
    setError('')
  }, [])

  const handleResult = useCallback(({ request, weather: current, forecast: nextForecast, error: message }) => {
    setLoading(false)
    if (message) {
      setError(message)
      return
    }
    setWeather(current)
    setForecast(nextForecast)

    // remember cities the user picked on purpose (not the default or half-typed text)
    if (request.source !== 'initial' && request.source !== 'typing' && current?.name) {
      const label = [current.name, current.sys?.country].filter(Boolean).join(', ')
      setRecentSearches((prev) =>
        [label, ...prev.filter((c) => c.toLowerCase() !== label.toLowerCase())].slice(0, MAX_RECENT),
      )
    }
  }, [])

  const { typeSearch, searchNow, searchByCoords } = useWeatherSearch({
    onStart: handleStart,
    onResult: handleResult,
  })

  // ---- effects ----
  // Load the default city once on mount.
  useEffect(() => {
    searchNow(DEFAULT_CITY, 'initial')
  }, [searchNow])

  // Persist recent searches and the unit choice.
  useEffect(() => {
    writeStorage(STORAGE_KEYS.recent, recentSearches)
  }, [recentSearches])

  useEffect(() => {
    writeStorage(STORAGE_KEYS.units, units)
  }, [units])

  // Switch the page theme whenever the weather changes.
  const { theme, isNight } = getTheme(weather)
  const photo = BACKGROUNDS[theme]

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    root.dataset.time = isNight ? 'night' : 'day'
  }, [theme, isNight])

  // ---- UI callbacks passed down as props ----
  const handleQueryChange = (text) => {
    setQuery(text)
    typeSearch(text) // live search as you type (debounced in the stream)
  }

  const handleSearch = (text) => {
    if (!text.trim()) {
      setError('Type a city name to search.')
      return
    }
    searchNow(text)
  }

  const handleSelectCity = (city) => {
    setQuery(city)
    searchNow(city, 'chip')
  }

  const handleUseLocation = () => {
    if (!('geolocation' in navigator)) {
      setError('Your browser does not support location. Search for a city instead.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false)
        setQuery('')
        searchByCoords(coords.latitude, coords.longitude)
      },
      (geoError) => {
        setLocating(false)
        setError(
          geoError.code === geoError.PERMISSION_DENIED
            ? 'Location permission was denied. You can still search for any city.'
            : 'Could not get your location. Try searching for a city instead.',
        )
      },
      { timeout: 10000, maximumAge: 600000 },
    )
  }

  return (
    <div className="page">
      <Backdrop theme={theme} />
      <header className="topbar">
        <div className="brand">
          <img src="/favicon.svg" alt="" width="36" height="36" />
          <div>
            <h1 className="brand__name">
              Sky<span>Check</span>
            </h1>
            <p className="brand__tag">Live weather for any city</p>
          </div>
        </div>
        <UnitToggle units={units} onToggleUnits={setUnits} />
      </header>

      <div className="controls card">
        <SearchBar
          query={query}
          onQueryChange={handleQueryChange}
          onSearch={handleSearch}
          onUseLocation={handleUseLocation}
          loading={loading}
          locating={locating}
        />
        <div className="controls__chips">
          <RecentSearches title="Quick picks" cities={QUICK_PICKS} onSelectCity={handleSelectCity} />
          <RecentSearches
            title="Recent"
            cities={recentSearches}
            onSelectCity={handleSelectCity}
            onClear={() => setRecentSearches([])}
            showIcon
          />
        </div>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      <main className={`content${loading && weather ? ' is-updating' : ''}`} aria-busy={loading}>
        {!weather && loading && <Loader />}

        {!weather && !loading && !error && (
          <div className="empty card">
            <p className="empty__title">Search for a city to see its weather</p>
            <p>Try one of the quick picks above, or use your location.</p>
          </div>
        )}

        {weather && (
          <div className="layout">
            <CurrentWeather weather={weather} units={units} />
            <WeatherDetails weather={weather} units={units} />
            <Forecast forecast={forecast} units={units} />
          </div>
        )}
      </main>

      <footer className="footer">
        Majd Arow · 101513153 · COMP3123 Lab Test 2 · Data from{' '}
        <a href="https://openweathermap.org/" target="_blank" rel="noreferrer">
          OpenWeatherMap
        </a>
        {photo && (
          <span className="footer__credit">
            {' '}
            · Background photo by{' '}
            <a href={photo.url} target="_blank" rel="noreferrer">
              {photo.author}
            </a>{' '}
            on Unsplash
          </span>
        )}
      </footer>
    </div>
  )
}

export default App
