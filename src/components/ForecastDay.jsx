import { capitalize, formatShortDate, formatShortDay, formatTemp, iconUrl } from '../utils/format'

function ForecastDay({ day, units }) {
  const description = capitalize(day.description)
  return (
    <li className="forecast-day">
      <p className="forecast-day__name">{formatShortDay(day.dt, day.timezone)}</p>
      <p className="forecast-day__date">{formatShortDate(day.dt, day.timezone)}</p>
      {day.icon && (
        <img
          src={iconUrl(day.icon, '2x')}
          alt={description || day.main || 'Forecast icon'}
          width="64"
          height="64"
          loading="lazy"
        />
      )}
      <p className="forecast-day__desc">{description}</p>
      <p className="forecast-day__temps">
        <span className="forecast-day__max">{formatTemp(day.max, units, { withUnit: false })}</span>
        <span className="forecast-day__min">{formatTemp(day.min, units, { withUnit: false })}</span>
      </p>
      {typeof day.pop === 'number' && day.pop > 0 && (
        <p className="forecast-day__pop" title="Chance of precipitation">
          {Math.round(day.pop * 100)}% precip
        </p>
      )}
    </li>
  )
}

export default ForecastDay
