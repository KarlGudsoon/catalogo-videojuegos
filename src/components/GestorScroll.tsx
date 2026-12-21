import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

// Posición guardada por ruta. Se conserva entre navegaciones del panel y al
// usar los botones Atrás/Adelante del navegador.
const posiciones = new Map<string, number>()

/**
 * BrowserRouter no restaura el scroll por sí solo (ScrollRestoration exige un
 * data router). Las fichas de juego empiezan arriba y el catálogo recupera el
 * punto donde estaba el visitante, igual que ocurre con los filtros.
 */
export function GestorScroll() {
  const { pathname } = useLocation()
  const rutaAnterior = useRef<string | null>(null)

  useEffect(() => {
    const restoration = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    return () => {
      window.history.scrollRestoration = restoration
    }
  }, [])

  useLayoutEffect(() => {
    if (rutaAnterior.current !== null && rutaAnterior.current !== pathname) {
      posiciones.set(rutaAnterior.current, window.scrollY)
    }
    rutaAnterior.current = pathname

    const destino = pathname === '/' ? (posiciones.get('/') ?? window.scrollY) : 0
    window.scrollTo(0, destino)

    // Si el contenido llega después (Suspense/ViewTransition), corregimos una vez.
    const cuadro = requestAnimationFrame(() => window.scrollTo(0, destino))
    return () => cancelAnimationFrame(cuadro)
  }, [pathname])

  return null
}
