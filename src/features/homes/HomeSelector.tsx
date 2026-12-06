import { useHomes } from '../../app/providers/useHomes'

function HomeSelector() {
  const {
    status,
    homes,
    selectedHomeId,
    error,
    selectHome,
    retryHomes,
  } = useHomes()

  if (status === 'loading') {
    return (
      <div className="home-selector-state" role="status">
        Cargando hogares...
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="home-selector-error">
        <p role="alert">
          No se pudieron cargar los hogares: {error}
        </p>

        <button
          className="home-selector-retry"
          type="button"
          onClick={() => {
            void retryHomes()
          }}
        >
          Reintentar
        </button>
      </div>
    )
  }

  if (homes.length === 0) {
    return (
      <p className="home-selector-state">
        Esta cuenta todavía no tiene hogares disponibles.
      </p>
    )
  }

  return (
    <div className="home-selector">
      <label htmlFor="active-home">
        Hogar activo
      </label>

      <select
        id="active-home"
        value={selectedHomeId ?? ''}
        onChange={(event) => {
          selectHome(event.target.value)
        }}
      >
        {homes.map((home) => (
          <option
            key={home.homeId}
            value={home.homeId}
          >
            {home.name}
          </option>
        ))}
      </select>
    </div>
  )
}

export default HomeSelector
