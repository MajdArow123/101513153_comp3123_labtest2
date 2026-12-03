function ErrorMessage({ message, onDismiss }) {
  if (!message) return null
  return (
    <div className="error card" role="alert">
      <span className="error__icon" aria-hidden="true">!</span>
      <div className="error__body">
        <p className="error__title">Couldn&apos;t load the weather</p>
        <p className="error__text" data-testid="error-message">
          {message}
        </p>
      </div>
      {onDismiss && (
        <button type="button" className="error__close" onClick={onDismiss} aria-label="Dismiss message">
          ×
        </button>
      )}
    </div>
  )
}

export default ErrorMessage
