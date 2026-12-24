import { useEffect, useLayoutEffect } from 'react'
import { useLocation } from 'react-router-dom'

// Posición guardada por ruta. Se conserva entre navegaciones del panel y al
// usar los botones Atrás/Adelante del navegador.
const posiciones = new Map<string, number>()
let rutaActual = ''
let bloqueos = 0

/** Impide guardar el scroll recortado mientras se cambia de página. */
function bloquearGuardado(): () => void {
  bloqueos += 1
  let liberado = false
  return () => {
    if (liberado) return
    liberado = true
    bloqueos = Math.max(0, bloqueos - 1)
  }
}

function guardarPosicion() {
  if (bloqueos === 0 && rutaActual) posiciones.set(rutaActual, window.scrollY)
}

/**
 * BrowserRouter no restaura el scroll por sí solo (ScrollRestoration exige un
 * data router). Hay que guardar la posición ANTES de navegar: cuando React
 * monta la ficha (más corta), el navegador recorta el scroll y leer window.scrollY
 * en ese momento daría 0 en vez de la posición real del catálogo.
 */
export function GestorScroll() {
  const { pathname } = useLocation()

  useEffect(() => {
    rutaActual = pathname
    const restoration = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'

    const alClic = (evento: MouseEvent) => {
      if (
        evento.defaultPrevented ||
        evento.button !== 0 ||
        evento.metaKey ||
        evento.ctrlKey ||
        evento.shiftKey ||
        evento.altKey
      ) {
        return
      }

      const objetivo = (evento.target as Element | null)?.closest?.('a[href]')
      if (!(objetivo instanceof HTMLAnchorElement)) return
      if (objetivo.target && objetivo.target !== '_self') return
      if (objetivo.hasAttribute('download')) return

      try {
        const url = new URL(objetivo.href, window.location.href)
        if (url.origin !== window.location.origin) return
      } catch {
        return
      }

      guardarPosicion()
      const liberar = bloquearGuardado()
      // Por si el clic no llega a navegar (enlace a la misma ruta, etc.).
      window.setTimeout(liberar, 1000)
    }

    const alPopState = () => {
      guardarPosicion()
      const liberar = bloquearGuardado()
      window.setTimeout(liberar, 1000)
    }

    const alScroll = () => guardarPosicion()

    // Fase de captura: se ejecuta antes de que React Router cambie de ruta.
    document.addEventListener('click', alClic, true)
    window.addEventListener('popstate', alPopState, true)
    window.addEventListener('scroll', alScroll, { passive: true })

    return () => {
      document.removeEventListener('click', alClic, true)
      window.removeEventListener('popstate', alPopState, true)
      window.removeEventListener('scroll', alScroll)
      window.history.scrollRestoration = restoration
    }
  }, [])

  useLayoutEffect(() => {
    const liberar = bloquearGuardado()
    rutaActual = pathname

    const destino = pathname === '/' ? (posiciones.get('/') ?? 0) : 0
    window.scrollTo(0, destino)

    // Si el contenido tarda en medirse (Suspense/ViewTransition), reaplicamos.
    const cuadro = requestAnimationFrame(() => {
      window.scrollTo(0, destino)
      window.setTimeout(liberar, 100)
    })

    return () => {
      cancelAnimationFrame(cuadro)
      liberar()
    }
  }, [pathname])

  return null
}
