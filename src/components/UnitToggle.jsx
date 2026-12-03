function UnitToggle({ units, onToggleUnits }) {
  return (
    <div className="unit-toggle" role="group" aria-label="Temperature units">
      <button
        type="button"
        aria-pressed={units === 'metric'}
        className={units === 'metric' ? 'is-active' : ''}
        onClick={() => onToggleUnits('metric')}
      >
        °C
      </button>
      <button
        type="button"
        aria-pressed={units === 'imperial'}
        className={units === 'imperial' ? 'is-active' : ''}
        onClick={() => onToggleUnits('imperial')}
      >
        °F
      </button>
    </div>
  )
}

export default UnitToggle
