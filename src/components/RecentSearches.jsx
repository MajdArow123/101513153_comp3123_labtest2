import { HistoryIcon } from './Icons'

// Clickable city chips. Used for both the quick picks and the recent searches.
function RecentSearches({ title, cities, onSelectCity, onClear, showIcon = false }) {
  if (!cities?.length) return null

  return (
    <div className="chips">
      <span className="chips__title">
        {showIcon && <HistoryIcon size={14} />}
        {title}
      </span>
      <ul className="chips__list">
        {cities.map((city) => (
          <li key={city}>
            <button type="button" className="chip" onClick={() => onSelectCity(city)}>
              {city}
            </button>
          </li>
        ))}
      </ul>
      {onClear && (
        <button type="button" className="chips__clear" onClick={onClear}>
          Clear
        </button>
      )}
    </div>
  )
}

export default RecentSearches
