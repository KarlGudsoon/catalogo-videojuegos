import {
  etiquetasCondicion,
  etiquetasDisponibilidad,
  type Condicion,
  type Disponibilidad,
} from '../data/juegos'
import { type Filtros, filtrosIniciales } from '../lib/filtros'

interface FiltrosProps {
  filtros: Filtros
  onChange: (filtros: Filtros) => void
  generos: string[]
  plataformas: string[]
  resultados: number
  total: number
}

const claseControl =
  'w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30'
const claseEtiqueta =
  'mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-400'

export function Filtros({
  filtros,
  onChange,
  generos,
  plataformas,
  resultados,
  total,
}: FiltrosProps) {
  const actualizar = (cambios: Partial<Filtros>) =>
    onChange({ ...filtros, ...cambios })

  const hayFiltros =
    filtros.busqueda.trim() !== '' ||
    filtros.genero !== 'todos' ||
    filtros.plataforma !== 'todos' ||
    filtros.disponibilidad !== 'todos' ||
    filtros.condicion !== 'todos'

  return (
    <section
      aria-label="Búsqueda y filtros"
      className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5"
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_repeat(4,minmax(0,1fr))]">
        <div className="sm:col-span-2 xl:col-span-1">
          <label htmlFor="busqueda" className={claseEtiqueta}>
            Buscar
          </label>
          <input
            id="busqueda"
            type="search"
            value={filtros.busqueda}
            onChange={(e) => actualizar({ busqueda: e.target.value })}
            placeholder="Título, desarrollador, género..."
            autoComplete="off"
            spellCheck={false}
            className={claseControl}
          />
        </div>

        <div>
          <label htmlFor="genero" className={claseEtiqueta}>
            Género
          </label>
          <select
            id="genero"
            value={filtros.genero}
            onChange={(e) => actualizar({ genero: e.target.value })}
            className={claseControl}
          >
            <option value="todos">Todos</option>
            {generos.map((genero) => (
              <option key={genero} value={genero}>
                {genero}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="plataforma" className={claseEtiqueta}>
            Plataforma
          </label>
          <select
            id="plataforma"
            value={filtros.plataforma}
            onChange={(e) => actualizar({ plataforma: e.target.value })}
            className={claseControl}
          >
            <option value="todos">Todas</option>
            {plataformas.map((plataforma) => (
              <option key={plataforma} value={plataforma}>
                {plataforma}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="disponibilidad" className={claseEtiqueta}>
            Disponibilidad
          </label>
          <select
            id="disponibilidad"
            value={filtros.disponibilidad}
            onChange={(e) =>
              actualizar({
                disponibilidad: e.target.value as Filtros['disponibilidad'],
              })
            }
            className={claseControl}
          >
            <option value="todos">Todas</option>
            {(
              Object.keys(etiquetasDisponibilidad) as Disponibilidad[]
            ).map((valor) => (
              <option key={valor} value={valor}>
                {etiquetasDisponibilidad[valor]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="condicion" className={claseEtiqueta}>
            Condición
          </label>
          <select
            id="condicion"
            value={filtros.condicion}
            onChange={(e) =>
              actualizar({ condicion: e.target.value as Filtros['condicion'] })
            }
            className={claseControl}
          >
            <option value="todos">Todas</option>
            {(Object.keys(etiquetasCondicion) as Condicion[]).map((valor) => (
              <option key={valor} value={valor}>
                {etiquetasCondicion[valor]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
        <p className="text-sm text-slate-400" aria-live="polite">
          Mostrando{' '}
          <span className="font-medium text-slate-200">{resultados}</span> de{' '}
          <span className="font-medium text-slate-200">{total}</span> juegos
        </p>
        {hayFiltros && (
          <button
            type="button"
            onClick={() => onChange(filtrosIniciales)}
            className="rounded-md text-sm font-medium text-sky-400 transition hover:text-sky-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            Limpiar filtros
          </button>
        )}
      </div>
    </section>
  )
}
