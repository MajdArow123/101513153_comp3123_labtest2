import { LocateIcon, SearchIcon } from './Icons'

function SearchBar({ query, onQueryChange, onSearch, onUseLocation, loading, locating }) {
  const handleSubmit = (event) => {
    event.preventDefault()
    onSearch(query)
  }

  return (
    <form className="search" onSubmit={handleSubmit} role="search">
      <label htmlFor="city-search" className="visually-hidden">
        Search for a city
      </label>
      <div className="search__field">
        <SearchIcon className="search__icon" />
        <input
          id="city-search"
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search for a city…"
          autoComplete="off"
          spellCheck="false"
        />
        {loading && <span className="search__spinner" aria-hidden="true" />}
      </div>
      <button type="submit" className="btn btn--primary">
        Search
      </button>
      <button
        type="button"
        className="btn btn--ghost"
        onClick={onUseLocation}
        disabled={locating}
        title="Use my current location"
      >
        <LocateIcon size={18} />
        <span>{locating ? 'Locating…' : 'My location'}</span>
      </button>
    </form>
  )
}

export default SearchBar
