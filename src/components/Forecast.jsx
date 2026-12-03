import ForecastDay from './ForecastDay'
import { groupForecastByDay } from '../utils/format'

function Forecast({ forecast, units }) {
  const days = groupForecastByDay(forecast)
  if (days.length === 0) return null

  return (
    <section className="forecast card" aria-labelledby="forecast-title">
      <h2 id="forecast-title" className="section-title">
        Next {days.length} days
      </h2>
      <ul className="forecast__list">
        {days.map((day) => (
          <ForecastDay key={day.key} day={day} units={units} />
        ))}
      </ul>
    </section>
  )
}

export default Forecast
