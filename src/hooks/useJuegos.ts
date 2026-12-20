import { useCallback, useEffect, useState } from 'react'
import type { Juego } from '../data/juegos'
import { obtenerJuegos } from '../lib/juegos'

let cache: Juego[] | null = null
let promesa: Promise<Juego[]> | null = null
const listeners = new Set<(juegos: Juego[] | null) => void>()

function notificar(valor: Juego[] | null) {
  for (const listener of listeners) listener(valor)
}

async function cargar(forzar = false): Promise<Juego[]> {
  if (!forzar && cache) return cache
  if (!forzar && promesa) return promesa

  promesa = obtenerJuegos()
    .then((datos) => {
      cache = datos
      notificar(datos)
      return datos
    })
    .finally(() => {
      promesa = null
    })

  return promesa
}

export function invalidarJuegos() {
  cache = null
  promesa = null
  notificar(null)
  void cargar(true).catch(() => {
    // El siguiente render mostrará el error al recargar.
  })
}

/** Carga el catálogo una sola vez y lo comparte entre las páginas. */
export function useJuegos() {
  const [juegos, setJuegos] = useState<Juego[] | null>(cache)
  const [cargando, setCargando] = useState(cache === null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    listeners.add(setJuegos)
    return () => {
      listeners.delete(setJuegos)
    }
  }, [])

  useEffect(() => {
    let activo = true
    if (cache) {
      setJuegos(cache)
      setCargando(false)
      return
    }

    setCargando(true)
    cargar()
      .then((datos) => {
        if (activo) {
          setJuegos(datos)
          setError(null)
        }
      })
      .catch((e: unknown) => {
        if (activo) setError(e instanceof Error ? e.message : 'Error desconocido')
      })
      .finally(() => {
        if (activo) setCargando(false)
      })

    return () => {
      activo = false
    }
  }, [juegos === null])

  const recargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const datos = await cargar(true)
      setJuegos(datos)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error desconocido')
    } finally {
      setCargando(false)
    }
  }, [])

  return { juegos, cargando, error, recargar }
}
