import { useMemo } from 'react'
import { Filtros } from '../components/Filtros'
import { JuegoCard } from '../components/JuegoCard'
import { useFiltros } from '../hooks/useFiltros'
import { useJuegos } from '../hooks/useJuegos'
import { filtrosIniciales, filtrarJuegos, obtenerOpciones } from '../lib/filtros'

const clasesGrid =
  'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'

function SkeletonCatalogo() {
  return (
    <div aria-hidden="true">
      <div className="mb-8 h-[168px] animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60" />
      <div className={clasesGrid}>
        {Array.from({ length: 8 }, (_, i) => (
          <div
            key={i}
            className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60 p-4"
          >
            <div className="h-44 animate-pulse rounded-xl bg-slate-800 sm:h-40" />
            <div className="mt-4 h-4 w-3/4 animate-pulse rounded bg-slate-800" />
            <div className="mt-3 h-3 w-1/2 animate-pulse rounded bg-slate-800/80" />
            <div className="mt-6 h-6 w-24 animate-pulse rounded-full bg-slate-800/80" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function Catalogo() {
  const { juegos, cargando, error } = useJuegos()
  const { filtros, setFiltros } = useFiltros()

  const opciones = useMemo(() => obtenerOpciones(juegos ?? []), [juegos])
  const filtrados = useMemo(
    () => filtrarJuegos(juegos ?? [], filtros),
    [juegos, filtros],
  )

  return (
    <div>
      <section className="mb-8 sm:mb-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">
          Catálogo
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Todos los videojuegos
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400">
          Consulta la ficha, el precio y la disponibilidad de cada título.
          {juegos ? ` Actualmente hay ${juegos.length} juegos en el catálogo.` : ''}
        </p>
      </section>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          <p className="font-medium text-rose-100">No se pudo cargar el catálogo.</p>
          <p className="mt-1 text-rose-200/90">{error}</p>
        </div>
      )}

      {cargando && (
        <div role="status" aria-live="polite">
          <span className="sr-only">Cargando catálogo…</span>
          <SkeletonCatalogo />
        </div>
      )}

      {juegos && !cargando && (
        <>
          <div className="mb-8">
            <Filtros
              filtros={filtros}
              onChange={setFiltros}
              generos={opciones.generos}
              plataformas={opciones.plataformas}
              resultados={filtrados.length}
              total={juegos.length}
            />
          </div>

          {filtrados.length > 0 ? (
            <section aria-label="Listado de videojuegos" className={clasesGrid}>
              {filtrados.map((juego) => (
                <JuegoCard key={juego.id} juego={juego} />
              ))}
            </section>
          ) : (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 px-6 py-12 text-center">
              <p className="text-base font-semibold text-white">
                No hay juegos con estos filtros
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-400">
                Prueba con otra búsqueda o limpia los filtros para ver todo el
                catálogo.
              </p>
              <button
                type="button"
                onClick={() => setFiltros(filtrosIniciales)}
                className="mt-6 inline-flex items-center rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
              >
                Limpiar filtros
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
