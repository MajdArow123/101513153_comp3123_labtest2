# SkyCheck: Weather App (101513153_comp3123_labtest2)

SkyCheck is a React weather app that shows the current weather and a 5-day forecast for any city in the world. Search a city by typing, pick one of the quick-pick or recent cities, or use your current location. The whole page changes with the weather: each condition (clear day, clear night, clouds, rain, thunderstorm, snow, mist) has its own background photo, colour theme and accent colour, and all times are shown in the searched city's own time zone.

**Course:** COMP3123 Full Stack Development I, Lab Test 2 (Week 13)
**Student:** Majd Arow, 101513153

- **Live demo:** https://101513153comp3123labtest2.vercel.app
- **GitHub repo:** https://github.com/MajdArow123/101513153_comp3123_labtest2

---

## API used

**OpenWeatherMap** (the primary option from the lab handout), free plan: https://openweathermap.org/api

| Endpoint | Used for |
|---|---|
| `GET https://api.openweathermap.org/data/2.5/weather?q={city}&appid={key}` | Current weather (also called with `lat`/`lon` for "My location") |
| `GET https://api.openweathermap.org/data/2.5/forecast?q={city}&appid={key}` | 5 day / 3 hour forecast, grouped into days in the app |

Weather icons come from OpenWeatherMap's icon set (https://openweathermap.org/weather-conditions), e.g. `https://openweathermap.org/img/wn/10d@4x.png`.

## Features

- Search by city with **live search while typing** (RxJS debounce) plus Enter / Search button
- **Everything from the API response**, formatted: location with country flag, day and date, city local time (live clock), condition icon, temperature, feels like, high / low, humidity, pressure, sea and ground level pressure, visibility, wind speed with compass direction and a rotated arrow, gusts, cloudiness, rain / snow volume (when reported), sunrise, sunset, day length with a sun-position bar, and coordinates
- **5-day forecast** with day name, icon, description, high / low and chance of precipitation
- **Dynamic theme**: background photo, gradient and accent colour change with the condition and with day / night, with a smooth cross-fade
- **°C / °F toggle** (no refetch, the conversion happens in the app), remembered between visits
- **Recent searches** (last 5, no duplicates, saved in `localStorage`) and quick-pick cities
- **My location** button using the browser Geolocation API (a denied permission shows a friendly message)
- Loading skeleton, friendly error messages (city not found, invalid key, rate limit, network problem) and an empty state
- Responsive: two columns on desktop, stacked on mobile; labelled search input, alt text on images, visible focus styles

## Tech stack

- React 19 with Vite
- axios (one configured instance, 10 s timeout)
- RxJS (search stream)
- Plain CSS with CSS variables (no UI framework), Google Font **Poppins**
- Playwright for the end-to-end checks and screenshots (`scripts/screenshots.mjs`)

## How each requirement is covered

| Requirement | Where |
|---|---|
| **State** (`useState`) | `src/App.jsx`: query, weather, forecast, units, loading, error, recent searches |
| **Effects** (`useEffect`) | `src/App.jsx`: load Toronto on mount, save recent searches and units, switch theme when the weather changes. `src/hooks/useWeatherSearch.js`: subscribe to the RxJS stream with cleanup |
| **Props** | `App` passes data and callbacks (`onSearch`, `onQueryChange`, `onToggleUnits`, `onSelectCity`, `onUseLocation`) to `SearchBar`, `UnitToggle`, `RecentSearches`, `CurrentWeather`, `WeatherDetails` → `DetailItem`, `Forecast` → `ForecastDay` |
| **RxJS observable** | `src/hooks/useWeatherSearch.js`: `Subject` → `map(trim)` → `filter` (min 2 chars) → `debounceTime(500)` → `distinctUntilChanged()` → `tap` (loading) → `switchMap` with `forkJoin` of two `from(axios…)` calls and `catchError` inside so one bad city does not stop the stream |
| **Class lifecycle** (optional) | `src/components/Clock.jsx`: `componentDidMount` / `componentWillUnmount` tick the city's local time every second |
| **API calls** (axios) | `src/api/weatherApi.js` |
| **Search / dynamic content** | `src/components/SearchBar.jsx`, `RecentSearches.jsx`, `UnitToggle.jsx`, "My location" in `App.jsx` |
| **Icons / images / theme / fonts** | OpenWeatherMap icons in `CurrentWeather.jsx` and `ForecastDay.jsx`; inline SVG detail icons in `Icons.jsx`; background photos in `Backdrop.jsx` + `utils/backgrounds.js`; themes in `src/index.css` (`data-theme`); Poppins loaded in `index.html` |
| **Formatting / conversions** | `src/utils/format.js` (Kelvin → °C/°F, m/s → km/h or mph, city time zone, compass direction, forecast grouping) |
| **Hosting** | Vercel: https://101513153comp3123labtest2.vercel.app |

## Setup

1. Clone the repo
   ```bash
   git clone https://github.com/MajdArow123/101513153_comp3123_labtest2.git
   cd 101513153_comp3123_labtest2
   ```
2. Install dependencies
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and add a free OpenWeatherMap key (https://home.openweathermap.org/api_keys)
   ```bash
   cp .env.example .env
   # VITE_OPENWEATHER_API_KEY=your_key_here
   ```
4. Run the dev server
   ```bash
   npm run dev
   ```
5. Production build
   ```bash
   npm run build
   npm run preview
   ```
6. Optional: run the end-to-end checks and regenerate the screenshots (dev server must be running)
   ```bash
   npx playwright install chromium
   npm run screenshots
   ```

## Screenshots

All app screenshots are from the real API (nothing mocked).

**1. Home screen**: Toronto loads by default; cloudy theme with the clouds photo.
<br><img src="screenshots/01-home-default.png" width="800" alt="Home screen showing Toronto weather with a cloudy background" />

**2. Clear day**: searching New York switches to the clear-sky theme and the blue sky photo.
<br><img src="screenshots/02-search-clear.png" width="800" alt="New York with clear sky theme" />

**3. Rain**: Seattle in moderate rain; rain-on-window photo, rain volume tile appears.
<br><img src="screenshots/03-search-rain-or-clouds.png" width="800" alt="Seattle with rain theme" />

**4. Mist / haze**: Delhi at night in mist; foggy forest photo, darker night shade.
<br><img src="screenshots/03b-mist-theme.png" width="800" alt="Delhi with mist theme at night" />

**5. Snow**: Yellowknife in light snow (−12°C); snowy forest photo and snow icon.
<br><img src="screenshots/03c-snow-theme.png" width="800" alt="Yellowknife with snow theme" />

**6. Clear night**: Paris after sunset; starry sky photo and moon icon.
<br><img src="screenshots/04-night-theme.png" width="800" alt="Paris with clear night theme" />

**7. 5-day forecast**: forecast cards with icon, description, high / low and chance of precipitation.
<br><img src="screenshots/05-forecast.png" width="800" alt="Five day forecast section" />

**8. Fahrenheit**: the °F toggle converts every temperature and wind speed (mph) without a new request.
<br><img src="screenshots/06-fahrenheit.png" width="800" alt="Weather shown in Fahrenheit" />

**9. City not found**: a friendly error; the last result stays on screen and searching keeps working.
<br><img src="screenshots/07-error-city-not-found.png" width="800" alt="City not found error message" />

**10. Loading state**: skeleton cards and a spinner while the first request is in progress.
<br><img src="screenshots/08-loading.png" width="800" alt="Loading skeleton" />

**11. Mobile (390 × 844)**: stacked layout, no horizontal scrolling.
<br><img src="screenshots/09-mobile.png" width="300" alt="Mobile layout top of page" /> <img src="screenshots/09b-mobile-full.png" width="300" alt="Mobile layout full page" />

**12. Deployed on Vercel**: the same app running at https://101513153comp3123labtest2.vercel.app.
<br><img src="screenshots/10-deployed-vercel.png" width="800" alt="App running on the live Vercel URL" />

### Postman

**Current weather**: `GET /data/2.5/weather?q=Toronto&appid={{APIkey}}` → 200 OK
<br><img src="screenshots/postman-current-weather.png" width="800" alt="Postman current weather request" />

**Forecast**: `GET /data/2.5/forecast?q=Toronto&appid={{APIkey}}` → 200 OK
<br><img src="screenshots/postman-forecast.png" width="800" alt="Postman forecast request" />

**Wrong city**: `GET /data/2.5/weather?q=Qwertyuiopcity&appid={{APIkey}}` → 404 city not found
<br><img src="screenshots/postman-404.png" width="800" alt="Postman 404 response" />

## Notes and assumptions

- The handout shows `http://` URLs. I use `https://` for both the API and the icons, otherwise the deployed (HTTPS) site would block them as mixed content.
- The `forecast16` link in the handout is a paid endpoint, so I use the free **5 day / 3 hour** forecast and group the 3-hour entries into days in the city's time zone.
- The API key is kept in an environment variable (`VITE_OPENWEATHER_API_KEY`), not in the code. Because Vite builds it into the client bundle it is still visible in the browser, which is acceptable for this lab (a real app would call the API through a small backend).
- The app requests the default units (Kelvin) and converts in the browser, so switching °C / °F is instant.
- Default city is Toronto. Dates, times, sunrise and sunset are shown in the **searched city's** local time, not the viewer's.
- The thunderstorm theme is built (with its own photo) but no city I checked was reporting a thunderstorm when I took the screenshots, so it is not pictured.

## Credits

- Weather data and condition icons: [OpenWeatherMap](https://openweathermap.org/)
- Font: [Poppins](https://fonts.google.com/specimen/Poppins) (Google Fonts)
- Background photos (free [Unsplash License](https://unsplash.com/license)), resized to 1920 px WebP:
  - Clear day: [note thanun](https://unsplash.com/photos/a-clear-blue-sky-on-a-sunny-day-05RFXYa5_CI)
  - Clear night: [You Le](https://unsplash.com/photos/a-dark-sky-filled-with-countless-stars-o4qEeqSZvWQ)
  - Clouds: [Billy Huynh](https://unsplash.com/photos/cloudy-sky-at-daytime-v9bnfMCyKbg)
  - Rain: [Glenn Carstens-Peters](https://unsplash.com/photos/a-window-that-has-rain-drops-on-it-tT_SrSMhhgE)
  - Thunderstorm: [Slava Auchynnikau](https://unsplash.com/photos/lightning-streaks-across-the-dark-sky-3wnG56iHn2g)
  - Snow: [Cristina Gottardi](https://unsplash.com/photos/snow-covered-pine-trees-and-mountains-during-daytime-Tr55sj841Fg)
  - Mist: [Inggrid Koe](https://unsplash.com/photos/gray-forest-with-fog-kbKEuU-YEIw)
