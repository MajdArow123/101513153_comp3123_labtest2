// Skeleton shown while the first result loads.
function Loader() {
  return (
    <div className="loader" role="status" aria-live="polite">
      <span className="visually-hidden">Loading weather…</span>
      <div className="skeleton skeleton--hero" />
      <div className="skeleton skeleton--details">
        <span className="loader__spinner" aria-hidden="true" />
        <p>Fetching the latest weather…</p>
      </div>
    </div>
  )
}

export default Loader
