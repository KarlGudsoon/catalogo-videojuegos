import { useEffect, useRef, type TouchEvent } from 'react'
import { createPortal } from 'react-dom'
import type { ImagenJuego } from '../data/juegos'

interface Props {
  imagenes: ImagenJuego[]
  indice: number
  onCambiar: (indice: number) => void
  onCerrar: () => void
}

const UMBRAL_DESLIZAMIENTO = 45

export function VisorImagenes({ imagenes, indice, onCambiar, onCerrar }: Props) {
  const total = imagenes.length
  const imagen = imagenes[indice]
  const dialogo = useRef<HTMLDivElement | null>(null)
  const botonCerrar = useRef<HTMLButtonElement | null>(null)
  const inicioTactil = useRef<{ x: number; y: number } | null>(null)
  const huboDeslizamiento = useRef(false)
  const cerrarRef = useRef(onCerrar)
  const cambiarRef = useRef(onCambiar)

  cerrarRef.current = onCerrar
  cambiarRef.current = onCambiar

  useEffect(() => {
    const enfocado = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    botonCerrar.current?.focus()

    return () => {
      document.body.style.overflow = overflow
      enfocado?.focus()
    }
  }, [])

  useEffect(() => {
    if (total === 0) return

    const alTeclar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        evento.preventDefault()
        cerrarRef.current()
      } else if (evento.key === 'ArrowLeft') {
        evento.preventDefault()
        cambiarRef.current((indice - 1 + total) % total)
      } else if (evento.key === 'ArrowRight') {
        evento.preventDefault()
        cambiarRef.current((indice + 1) % total)
      } else if (evento.key === 'Tab') {
        const botones = dialogo.current?.querySelectorAll<HTMLElement>('button:not([disabled])')
        if (!botones || botones.length === 0) return
        const primero = botones[0]
        const ultimo = botones[botones.length - 1]

        if (evento.shiftKey && document.activeElement === primero) {
          evento.preventDefault()
          ultimo.focus()
        } else if (!evento.shiftKey && document.activeElement === ultimo) {
          evento.preventDefault()
          primero.focus()
        }
      }
    }

    window.addEventListener('keydown', alTeclar)
    return () => window.removeEventListener('keydown', alTeclar)
  }, [indice, total])

  if (!imagen) return null

  const anterior = () => cambiarRef.current((indice - 1 + total) % total)
  const siguiente = () => cambiarRef.current((indice + 1) % total)

  const alIniciarTactil = (evento: TouchEvent) => {
    const toque = evento.touches[0]
    if (!toque) return
    inicioTactil.current = { x: toque.clientX, y: toque.clientY }
  }

  const alTerminarTactil = (evento: TouchEvent) => {
    const inicio = inicioTactil.current
    inicioTactil.current = null
    const toque = evento.changedTouches[0]
    if (!inicio || !toque) return

    const dx = toque.clientX - inicio.x
    const dy = toque.clientY - inicio.y
    if (Math.abs(dx) < UMBRAL_DESLIZAMIENTO || Math.abs(dx) < Math.abs(dy)) return
    huboDeslizamiento.current = true
    if (dx < 0) siguiente()
    else anterior()
  }

  return createPortal(
    <div
      ref={dialogo}
      role="dialog"
      aria-modal="true"
      aria-label="Visor de capturas"
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 backdrop-blur-sm"
      onClick={() => {
        if (huboDeslizamiento.current) {
          huboDeslizamiento.current = false
          return
        }
        onCerrar()
      }}
      onTouchStart={alIniciarTactil}
      onTouchEnd={alTerminarTactil}
    >
      <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm text-slate-300 sm:px-6">
        <span aria-live="polite">
          {indice + 1} / {total}
        </span>
        <button
          ref={botonCerrar}
          type="button"
          onClick={(evento) => {
            evento.stopPropagation()
            onCerrar()
          }}
          aria-label="Cerrar visor"
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          Cerrar ✕
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-8 sm:px-16">
        {total > 1 && (
          <button
            type="button"
            onClick={(evento) => {
              evento.stopPropagation()
              anterior()
            }}
            aria-label="Captura anterior"
            className="absolute left-2 z-10 rounded-full border border-slate-700 bg-slate-900/80 px-3 py-2 text-xl text-slate-200 transition hover:border-slate-500 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 sm:left-4"
          >
            ‹
          </button>
        )}

        <figure
          className="flex max-h-full max-w-full flex-col items-center gap-3"
          onClick={(evento) => evento.stopPropagation()}
        >
          <img
            key={imagen.id}
            src={imagen.url}
            alt={imagen.alt || `Captura ${indice + 1} de ${total}`}
            className="visor-imagen max-h-[80vh] max-w-full rounded-lg object-contain shadow-2xl shadow-black/60"
          />
          {imagen.alt && (
            <figcaption className="max-w-2xl text-center text-xs text-slate-400">
              {imagen.alt}
            </figcaption>
          )}
        </figure>

        {total > 1 && (
          <button
            type="button"
            onClick={(evento) => {
              evento.stopPropagation()
              siguiente()
            }}
            aria-label="Captura siguiente"
            className="absolute right-2 z-10 rounded-full border border-slate-700 bg-slate-900/80 px-3 py-2 text-xl text-slate-200 transition hover:border-slate-500 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 sm:right-4"
          >
            ›
          </button>
        )}
      </div>
    </div>,
    document.body,
  )
}
