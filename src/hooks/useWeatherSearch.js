import { useCallback, useEffect, useRef } from 'react'
import { Subject, merge, forkJoin, from, of } from 'rxjs'
import {
  map,
  filter,
  debounceTime,
  distinctUntilChanged,
  tap,
  switchMap,
  catchError,
} from 'rxjs/operators'
import {
  getCurrentWeather,
  getCurrentWeatherByCoords,
  getForecast,
  getForecastByCoords,
  getErrorMessage,
} from '../api/weatherApi'

// Builds the request (current weather + forecast in parallel) for one search.
function fetchWeather(request) {
  const calls =
    request.type === 'coords'
      ? {
          weather: from(getCurrentWeatherByCoords(request.lat, request.lon)),
          forecast: from(getForecastByCoords(request.lat, request.lon)),
        }
      : {
          weather: from(getCurrentWeather(request.query)),
          forecast: from(getForecast(request.query)),
        }

  return forkJoin(calls).pipe(
    map(({ weather, forecast }) => ({ request, weather, forecast, error: null })),
    // catchError lives inside switchMap so one bad city never kills the stream.
    catchError((error) => of({ request, weather: null, forecast: null, error: getErrorMessage(error) })),
  )
}

/**
 * RxJS search stream wrapped in a hook.
 *  - typeSearch(text): live search while typing (trimmed, min 2 chars, debounced 500ms)
 *  - searchNow(text, source): immediate search (Enter key, button, chips)
 *  - searchByCoords(lat, lon): "use my location"
 * Results are pushed back through the handlers passed in by the component.
 */
export default function useWeatherSearch({ onStart, onResult }) {
  // Subjects live in refs so they survive re-renders.
  const typing$ = useRef(new Subject())
  const immediate$ = useRef(new Subject())

  // Keep the latest handlers without re-subscribing on every render.
  const handlers = useRef({ onStart, onResult })
  useEffect(() => {
    handlers.current = { onStart, onResult }
  }, [onStart, onResult])

  useEffect(() => {
    let lastQuery = ''

    const typed = typing$.current.pipe(
      map((text) => text.trim()),
      filter((text) => text.length >= 2),
      debounceTime(500),
      distinctUntilChanged(),
      // skip if Enter already searched this exact text
      filter((text) => text.toLowerCase() !== lastQuery),
      map((query) => ({ type: 'city', query, source: 'typing' })),
    )

    const instant = immediate$.current.pipe(
      filter((request) => request.type === 'coords' || request.query.length > 0),
    )

    const subscription = merge(typed, instant)
      .pipe(
        tap((request) => {
          lastQuery = request.type === 'city' ? request.query.toLowerCase() : ''
          handlers.current.onStart?.(request)
        }),
        // switchMap drops an older request if a newer search comes in.
        switchMap((request) => fetchWeather(request)),
      )
      .subscribe((result) => handlers.current.onResult?.(result))

    // Cleanup: unsubscribe when the component unmounts.
    return () => subscription.unsubscribe()
  }, [])

  const typeSearch = useCallback((text) => typing$.current.next(text), [])

  const searchNow = useCallback((text, source = 'submit') => {
    immediate$.current.next({ type: 'city', query: String(text ?? '').trim(), source })
  }, [])

  const searchByCoords = useCallback((lat, lon) => {
    immediate$.current.next({ type: 'coords', lat, lon, source: 'location' })
  }, [])

  return { typeSearch, searchNow, searchByCoords }
}
