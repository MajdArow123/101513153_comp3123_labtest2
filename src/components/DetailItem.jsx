// One tile in the details panel: icon, label, value and an optional hint/extra.
function DetailItem({ icon, label, value, hint, children, wide = false }) {
  return (
    <li className={`detail${wide ? ' detail--wide' : ''}`}>
      <div className="detail__head">
        <span className="detail__icon">{icon}</span>
        <span className="detail__label">{label}</span>
      </div>
      <p className="detail__value">{value}</p>
      {children}
      {hint && <p className="detail__hint">{hint}</p>}
    </li>
  )
}

export default DetailItem
