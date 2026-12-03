import Clock from './Clock'
import { PinIcon } from './Icons'
import {
  capitalize,
  flagEmoji,
  formatDayName,
  formatFullDate,
  formatTemp,
  formatTime,
  iconUrl,
} from '../utils/format'

// Dark "hero" card: day, date, place, big icon, big temperature, condition.
function CurrentWeather({ weather, units }) {
  const condition = weather.weather?.[0] ?? {}
  const { main = {}, sys = {}, timezone = 0, dt } = weather
  const description = capitalize(condition.description)
  const place = [weather.name, sys.country].filter(Boolean).join(', ')

  return (
    <section className="hero card" aria-labelledby="hero-place">
      <header className="hero__top">
        <p className="hero__day">{formatDayName(dt, timezone)}</p>
        <p className="hero__date">{formatFullDate(dt, timezone)}</p>
        <h2 id="hero-place" className="hero__place">
          <PinIcon size={16} />
          <span data-testid="city-name">{place || 'Unknown location'}</span>
          {sys.country && (
            <span className="hero__flag" role="img" aria-label={`Flag of ${sys.country}`}>
              {flagEmoji(sys.country)}
            </span>
          )}
        </h2>
        <p className="hero__time">
          Local time <Clock timezone={timezone} />
        </p>
      </header>

      <div className="hero__icon-wrap">
        {condition.icon && (
          <img
            className="hero__icon"
            src={iconUrl(condition.icon, '4x')}
            alt={description || condition.main || 'Weather icon'}
            width="200"
            height="200"
            data-testid="weather-icon"
          />
        )}
      </div>

      <div className="hero__bottom">
        <p className="hero__temp" data-testid="temperature">
          {formatTemp(main.temp, units)}
        </p>
        <p className="hero__main">{condition.main}</p>
        {description && description.toLowerCase() !== String(condition.main).toLowerCase() && (
          <p className="hero__desc" data-testid="description">
            {description}
          </p>
        )}
        <p className="hero__feels">Feels like {formatTemp(main.feels_like, units)}</p>
        <div className="hero__range">
          <span>
            <small>High</small> {formatTemp(main.temp_max, units)}
          </span>
          <span>
            <small>Low</small> {formatTemp(main.temp_min, units)}
          </span>
        </div>
        <p className="hero__updated">Updated {formatTime(dt, timezone)} local time</p>
      </div>
    </section>
  )
}

export default CurrentWeather
