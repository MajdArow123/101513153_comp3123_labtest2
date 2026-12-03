import { useState } from 'react'
import { BACKGROUNDS } from '../utils/backgrounds'

// Full-page photo that cross-fades when the weather theme changes.
// A layer is only added once its theme has been shown, so photos load on demand.
function Backdrop({ theme }) {
  const [shown, setShown] = useState([])
  if (BACKGROUNDS[theme] && !shown.includes(theme)) {
    setShown([...shown, theme])
  }

  return (
    <div className="backdrop" aria-hidden="true" data-testid="backdrop" data-active={theme}>
      {shown.map((name) => (
        <div
          key={name}
          className={`backdrop__layer${name === theme ? ' is-active' : ''}`}
          style={{ backgroundImage: `url(${BACKGROUNDS[name].src})` }}
        />
      ))}
    </div>
  )
}

export default Backdrop
