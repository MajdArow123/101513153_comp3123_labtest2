import { Component } from 'react'
import { formatClock, formatUtcOffset } from '../utils/format'

// Class component on purpose: shows the lifecycle methods.
// Ticks every second and shows the searched city's local time using its UTC offset.
class Clock extends Component {
  constructor(props) {
    super(props)
    this.state = { now: Date.now() }
  }

  componentDidMount() {
    this.timerId = setInterval(this.tick, 1000)
  }

  tick = () => {
    this.setState({ now: Date.now() })
  }

  componentWillUnmount() {
    clearInterval(this.timerId)
  }

  render() {
    const { timezone = 0 } = this.props
    return (
      <span className="clock">
        <time>{formatClock(this.state.now, timezone)}</time>
        <span className="clock__offset">{formatUtcOffset(timezone)}</span>
      </span>
    )
  }
}

export default Clock
