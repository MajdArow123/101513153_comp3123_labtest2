import DetailItem from './DetailItem'
import {
  ArrowIcon,
  CloudIcon,
  DropletIcon,
  EyeIcon,
  GaugeIcon,
  GlobeIcon,
  MountainIcon,
  SnowIcon,
  SunIcon,
  UmbrellaIcon,
  WindIcon,
} from './Icons'
import {
  formatCoord,
  formatDayLength,
  formatPercent,
  formatPrecip,
  formatPressure,
  formatTime,
  formatVisibility,
  formatWindSpeed,
  windDirection,
} from '../utils/format'

const has = (value) => typeof value === 'number' && Number.isFinite(value)

function Meter({ value, label }) {
  const pct = has(value) ? Math.min(100, Math.max(0, value)) : 0
  return (
    <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label}>
      <span style={{ width: `${pct}%` }} />
    </div>
  )
}

// Where the sun is between sunrise and sunset at the time of the reading.
function SunProgress({ sunrise, sunset, now }) {
  if (!has(sunrise) || !has(sunset) || !has(now)) return null
  const pct = Math.min(100, Math.max(0, ((now - sunrise) / (sunset - sunrise)) * 100))
  return (
    <div className="sun-track" aria-hidden="true">
      <span className="sun-track__fill" style={{ width: `${pct}%` }} />
      <span className="sun-track__dot" style={{ left: `${pct}%` }} />
    </div>
  )
}

function WeatherDetails({ weather, units }) {
  const { main = {}, wind = {}, clouds = {}, sys = {}, coord = {}, rain, snow, visibility, timezone = 0, dt } = weather
  const direction = windDirection(wind.deg)
  const rainAmount = rain?.['1h'] ?? rain?.['3h']
  const snowAmount = snow?.['1h'] ?? snow?.['3h']
  const hasLevels = has(main.sea_level) || has(main.grnd_level)

  return (
    <section className="details card" aria-labelledby="details-title">
      <h2 id="details-title" className="section-title">
        Today&apos;s details
      </h2>
      <ul className="details__grid">
        <DetailItem
          icon={<DropletIcon />}
          label="Humidity"
          value={formatPercent(main.humidity)}
          hint={main.humidity >= 70 ? 'High humidity' : main.humidity <= 30 ? 'Dry air' : 'Comfortable'}
        >
          <Meter value={main.humidity} label="Humidity" />
        </DetailItem>

        <DetailItem
          icon={<WindIcon />}
          label="Wind"
          value={formatWindSpeed(wind.speed, units)}
          hint={has(wind.gust) ? `Gusts up to ${formatWindSpeed(wind.gust, units)}` : undefined}
        >
          {has(wind.deg) && (
            <p className="wind-dir">
              <ArrowIcon
                size={16}
                className="wind-dir__arrow"
                style={{ transform: `rotate(${(wind.deg + 180) % 360}deg)` }}
              />
              From {direction} ({Math.round(wind.deg)}°)
            </p>
          )}
        </DetailItem>

        <DetailItem icon={<GaugeIcon />} label="Pressure" value={formatPressure(main.pressure)} />

        {hasLevels && (
          <DetailItem
            icon={<MountainIcon />}
            label="Sea level"
            value={has(main.sea_level) ? formatPressure(main.sea_level) : formatPressure(main.grnd_level)}
            hint={
              has(main.sea_level) && has(main.grnd_level)
                ? `Ground level ${formatPressure(main.grnd_level)}`
                : has(main.sea_level)
                  ? 'At sea level'
                  : 'At ground level'
            }
          />
        )}

        <DetailItem icon={<EyeIcon />} label="Visibility" value={formatVisibility(visibility)} />

        <DetailItem icon={<CloudIcon />} label="Cloudiness" value={formatPercent(clouds.all)}>
          <Meter value={clouds.all} label="Cloud cover" />
        </DetailItem>

        {has(rainAmount) && (
          <DetailItem
            icon={<UmbrellaIcon />}
            label="Rain"
            value={formatPrecip(rainAmount)}
            hint={rain?.['1h'] !== undefined ? 'In the last hour' : 'In the last 3 hours'}
          />
        )}

        {has(snowAmount) && (
          <DetailItem
            icon={<SnowIcon />}
            label="Snow"
            value={formatPrecip(snowAmount)}
            hint={snow?.['1h'] !== undefined ? 'In the last hour' : 'In the last 3 hours'}
          />
        )}

        <DetailItem
          icon={<SunIcon />}
          label="Sunrise & sunset"
          value={`${formatTime(sys.sunrise, timezone)} – ${formatTime(sys.sunset, timezone)}`}
          hint={`Day length ${formatDayLength(sys.sunrise, sys.sunset)}`}
          wide
        >
          <SunProgress sunrise={sys.sunrise} sunset={sys.sunset} now={dt} />
        </DetailItem>

        <DetailItem
          icon={<GlobeIcon />}
          label="Coordinates"
          value={
            <>
              {formatCoord(coord.lat, 'N', 'S')}
              <br />
              {formatCoord(coord.lon, 'E', 'W')}
            </>
          }
        />
      </ul>
    </section>
  )
}

export default WeatherDetails
