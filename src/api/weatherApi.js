import axios from 'axios'

// The key comes from .env (VITE_OPENWEATHER_API_KEY) and is never hardcoded.
const API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY

// One configured axios instance for every OpenWeatherMap call.
// No "units" param on purpose: responses come back in Kelvin (like the sample JSON)
// and are converted in utils/format.js, so the °C/°F toggle never needs a refetch.
const weatherClient = axios.create({
  baseURL: 'https://api.openweathermap.org/data/2.5',
  timeout: 10000,
  params: { appid: API_KEY },
})

export async function getCurrentWeather(city) {
  const { data } = await weatherClient.get('/weather', { params: { q: city } })
  return data
}

export async function getCurrentWeatherByCoords(lat, lon) {
  const { data } = await weatherClient.get('/weather', { params: { lat, lon } })
  return data
}

// Free 5 day / 3 hour forecast (the 16 day "forecast16" endpoint is paid).
export async function getForecast(city) {
  const { data } = await weatherClient.get('/forecast', { params: { q: city } })
  return data
}

export async function getForecastByCoords(lat, lon) {
  const { data } = await weatherClient.get('/forecast', { params: { lat, lon } })
  return data
}

// Turns an axios error into a message that makes sense to the user.
export function getErrorMessage(error) {
  if (!API_KEY) return 'API key is missing. Add VITE_OPENWEATHER_API_KEY to your .env file.'

  const status = error?.response?.status
  if (status === 404) return 'City not found. Check the spelling and try again.'
  if (status === 401) return 'API key is invalid or not active yet.'
  if (status === 429) return 'Too many requests. Please wait a minute and try again.'
  if (status >= 500) return 'The weather service is having trouble right now. Try again shortly.'
  if (error?.code === 'ECONNABORTED' || !error?.response) {
    return 'Network problem. Check your connection.'
  }
  return 'Something went wrong while loading the weather.'
}
