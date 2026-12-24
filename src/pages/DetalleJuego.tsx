import { useEffect, useState } from 'react'
import { ViewTransition } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BotonWhatsapp } from '../components/BotonWhatsapp'
import { CondicionBadge } from '../components/CondicionBadge'
import { DisponibilidadBadge } from '../components/DisponibilidadBadge'
import { Portada } from '../components/Portada'
import type { ImagenJuego } from '../data/juegos'
import { useJuegos } from '../hooks/useJuegos'
import { formatearPrecio } from '../lib/formato'
import { obtenerGaleria } from '../lib/juegos'
import { nombrePortada, nombrePrecio, nombreTitulo } from '../lib/transiciones'
import { Plataforma } from '../components/Plataforma'
import { VisorImagenes } from '../components/VisorImagenes'

function DetalleSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="h-4 w-36 animate-pulse rounded bg-slate-800" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div className="h-72 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60 lg:h-96" />
        <div className="space-y-4 py-2">
          <div className="h-3 w-24 animate-pulse rounded bg-slate-800" />
          <div className="h-10 w-3/4 animate-pulse rounded bg-slate-800" />
          <div className="h-8 w-40 animate-pulse rounded bg-slate-800" />
          <div className="mt-6 space-y-2">
            <div className="h-4 w-full animate-pulse rounded bg-slate-800/80" />
            <div className="h-4 w-full animate-pulse rounded bg-slate-800/80" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-slate-800/80" />
          </div>
        </div>
      </div>
    </div>
  )
}

export function DetalleJuego() {
  const { slug } = useParams<{ slug: string }>()
  const { juegos, cargando, error } = useJuegos()
  const juego = juegos?.find((item) => item.slug === slug)
  const [galeria, setGaleria] = useState<ImagenJuego[]>([])
  const [cargandoGaleria, setCargandoGaleria] = useState(false)
  const [indiceVisor, setIndiceVisor] = useState<number | null>(null)

  useEffect(() => {
    if (!juego?.id) {
      setGaleria([])
      return
    }

    let activo = true
    setCargandoGaleria(true)
    obtenerGaleria(juego.id)
      .then((imagenes) => {
        if (activo) setGaleria(imagenes)
      })
      .catch(() => {
        if (activo) setGaleria([])
      })
      .finally(() => {
        if (activo) setCargandoGaleria(false)
      })

    return () => {
      activo = false
    }
  }, [juego?.id])

  if (cargando) {
    return (
      <div role="status" aria-live="polite">
        <span className="sr-only">Cargando juego…</span>
        <DetalleSkeleton />
      </div>
    )
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200 sm:p-8"
      >
        <p className="font-medium text-rose-100">No se pudo cargar el juego.</p>
        <p className="mt-1">{error}</p>
        <Link
          to="/"
          className="mt-5 inline-flex rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          Volver al catálogo
        </Link>
      </div>
    )
  }

  if (!juego) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">
          No encontrado
        </p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-white">
          Juego no encontrado
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          No existe un título con esa referencia en el catálogo.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
        >
          Volver al catálogo
        </Link>
      </div>
    )
  }

  return (
    <article>
      <Link
        to="/"
        className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-slate-400 transition hover:text-sky-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
      >
        <span aria-hidden="true">←</span>
        <span>Volver al catálogo</span>
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
        <ViewTransition
          name={nombrePortada(juego.slug)}
          default="none"
          share="vt-cover"
        >
          <Portada
            juego={juego}
            className="h-72 w-full sm:h-80 lg:sticky lg:top-6 lg:h-[28rem] lg:items-center lg:p-8"
          />
        </ViewTransition>

        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">
            {juego.genero}
          </p>
          <ViewTransition
            name={nombreTitulo(juego.slug)}
            default="none"
            share="vt-texto"
          >
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {juego.titulo}
            </h1>
          </ViewTransition>

          <div className="mt-6 flex flex-wrap items-center gap-3 sm:gap-4">
            <ViewTransition
              name={nombrePrecio(juego.slug)}
              default="none"
              share="vt-texto"
            >
              <span className="text-2xl font-bold text-white sm:text-3xl">
                {formatearPrecio(juego.precio)}
              </span>
            </ViewTransition>
            <DisponibilidadBadge disponibilidad={juego.disponibilidad} />
            <CondicionBadge condicion={juego.condicion} />
          </div>

          <p className="mt-6 max-w-3xl text-base leading-7 text-slate-300">
            {juego.descripcion.trim() || 'Sin descripción.'}
          </p>

          <dl className="mt-8 grid grid-cols-1 gap-x-6 gap-y-5 rounded-2xl border border-slate-800 bg-slate-900/40 p-5 sm:grid-cols-2 sm:p-6 xl:grid-cols-4">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Plataforma
              </dt>
              <dd className="mt-1.5 text-sm text-slate-200"><Plataforma nombre={juego.plataforma} /></dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Desarrollador
              </dt>
              <dd className="mt-1.5 text-sm text-slate-200">
                {juego.desarrollador}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Año
              </dt>
              <dd className="mt-1.5 text-sm text-slate-200">{juego.anio}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Cantidad
              </dt>
              <dd className="mt-1.5 text-sm text-slate-200">
                {juego.cantidad > 0
                  ? `${juego.cantidad} ${juego.cantidad === 1 ? 'unidad' : 'unidades'}`
                  : 'Sin stock'}
              </dd>
            </div>
          </dl>

          <BotonWhatsapp juego={juego} />
        </div>
      </div>

      <section className="mt-12 border-t border-slate-800 pt-10" aria-labelledby="galeria-titulo">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">
              Galería
            </p>
            <h2 id="galeria-titulo" className="mt-2 text-xl font-semibold text-white sm:text-2xl">
              Capturas del juego
            </h2>
          </div>
          {!cargandoGaleria && galeria.length > 0 && (
            <p className="text-sm text-slate-400">
              {galeria.length} {galeria.length === 1 ? 'imagen' : 'imágenes'}
            </p>
          )}
        </div>

        {cargandoGaleria && (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
            {Array.from({ length: 3 }, (_, i) => (
              <div
                key={i}
                className="aspect-video animate-pulse rounded-xl border border-slate-800 bg-slate-900/60"
              />
            ))}
          </div>
        )}

        {!cargandoGaleria && galeria.length > 0 && (
          <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {galeria.map((imagen, indice) => {
              const alt = imagen.alt || `Captura ${indice + 1} de ${juego.titulo}`
              return (
                <li key={imagen.id}>
                  <button
                    type="button"
                    onClick={() => setIndiceVisor(indice)}
                    aria-label={`Ampliar ${alt}`}
                    className="group relative block w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-left transition hover:border-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                  >
                    <img
                      src={imagen.url}
                      alt={alt}
                      loading="lazy"
                      decoding="async"
                      className="aspect-video w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute bottom-2 right-2 rounded-md bg-slate-950/80 px-2 py-1 text-xs text-slate-200 opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100"
                    >
                      Ampliar ⤢
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        {!cargandoGaleria && galeria.length === 0 && (
          <p className="mt-6 rounded-xl border border-dashed border-slate-800 bg-slate-900/20 px-6 py-8 text-sm text-slate-400">
            Este juego todavía no tiene imágenes en la galería.
          </p>
        )}
      </section>

      {indiceVisor !== null && galeria[indiceVisor] && (
        <VisorImagenes
          imagenes={galeria}
          indice={indiceVisor}
          onCambiar={setIndiceVisor}
          onCerrar={() => setIndiceVisor(null)}
        />
      )}
    </article>
  )
}

