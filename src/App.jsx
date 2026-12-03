import { useCallback, useEffect, useState } from 'react'
import useWeatherSearch from './hooks/useWeatherSearch'
import { formatTemp } from './utils/format'
import './App.css'

function App() {
  const [query, setQuery] = useState('')
  const [weather, setWeather] = useState(null)
  const [forecast, setForecast] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleStart = useCallback(() => {
    setLoading(true)
    setError('')
  }, [])

  const handleResult = useCallback((result) => {
    setLoading(false)
    if (result.error) {
      setError(result.error)
      return
    }
    setWeather(result.weather)
    setForecast(result.forecast)
  }, [])

  const { typeSearch, searchNow } = useWeatherSearch({ onStart: handleStart, onResult: handleResult })

  useEffect(() => {
    searchNow('Toronto', 'initial')
  }, [searchNow])

  return (
    <main className="app">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          searchNow(query)
        }}
      >
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            typeSearch(e.target.value)
          }}
          placeholder="Search city"
        />
      </form>
      {loading && <p>Loading…</p>}
      {error && <p role="alert">{error}</p>}
      {weather && (
        <p>
          {weather.name}: {formatTemp(weather.main?.temp)} ({forecast?.list?.length} forecast entries)
        </p>
      )}
    </main>
  )
}

export default App
