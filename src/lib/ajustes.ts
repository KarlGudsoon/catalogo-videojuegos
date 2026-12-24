import { useEffect, useState } from 'react'
import { supabase } from './supabase'

interface FilaAjustes {
  whatsapp: string | null
}

// null = aún no cargado; '' = cargado pero sin teléfono configurado.
let cache: string | null = null
let promesa: Promise<string> | null = null
const listeners = new Set<(telefono: string) => void>()

function notificar(valor: string) {
  for (const listener of listeners) listener(valor)
}

/** Deja solo los dígitos, listos para wa.me (sin +, espacios ni guiones). */
export function normalizarTelefono(valor: string): string {
  return valor.replace(/\D/g, '')
}

export function esTelefonoValido(valor: string): boolean {
  const digitos = normalizarTelefono(valor)
  return digitos.length >= 8 && digitos.length <= 15
}

function esTablaOAccesoFaltante(error: { code?: string; message?: string }): boolean {
  return (
    error.code === '42P01' ||
    error.code === '42501' ||
    error.code === 'PGRST205' ||
    (error.message?.includes('ajustes') ?? false)
  )
}

async function cargar(forzar = false): Promise<string> {
  if (!forzar && cache !== null) return cache
  if (!forzar && promesa) return promesa
  const cliente = supabase
  if (!cliente) {
    cache = ''
    notificar('')
    return ''
  }

  promesa = (async () => {
    const { data, error } = await cliente
      .from('ajustes')
      .select('whatsapp')
      .eq('id', true)
      .maybeSingle<FilaAjustes>()

    if (error) {
      // Si parte10_whatsapp.sql aún no se ejecutó, la ficha sigue funcionando sin botón.
      if (esTablaOAccesoFaltante(error)) {
        cache = ''
        notificar('')
        return ''
      }
      throw new Error(`No se pudo cargar el teléfono de contacto: ${error.message}`)
    }
    const valor = normalizarTelefono(data?.whatsapp ?? '')
    cache = valor
    notificar(valor)
    return valor
  })().finally(() => {
    promesa = null
  })

  return promesa
}

export function invalidarTelefono() {
  cache = null
  promesa = null
  void cargar(true).catch(() => {
    // El hook expondrá el error al recargar.
  })
}

export async function obtenerTelefonoWhatsapp(): Promise<string> {
  return cargar()
}

export async function guardarTelefonoWhatsapp(valor: string): Promise<string> {
  if (!supabase) throw new Error('Supabase no está configurado.')
  const digitos = normalizarTelefono(valor)
  if (digitos && !esTelefonoValido(digitos)) {
    throw new Error('Ingresa un número válido de 8 a 15 dígitos, con código de país.')
  }

  const { error } = await supabase.from('ajustes').upsert(
    {
      id: true,
      whatsapp: digitos,
      actualizado_en: new Date().toISOString(),
    },
    { onConflict: 'id' },
  )
  if (error) {
    throw new Error(`No se pudo guardar el teléfono: ${error.message}`)
  }

  cache = digitos
  notificar(digitos)
  return digitos
}

/** Teléfono de contacto compartido entre el admin y el detalle del juego. */
export function useTelefonoWhatsapp() {
  const [telefono, setTelefono] = useState<string>(cache ?? '')
  const [cargando, setCargando] = useState<boolean>(cache === null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const listener = (valor: string) => {
      setTelefono(valor)
      setCargando(false)
      setError(null)
    }
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }, [])

  useEffect(() => {
    let activo = true
    if (cache !== null) {
      setTelefono(cache)
      setCargando(false)
      return
    }

    setCargando(true)
    cargar()
      .then((valor) => {
        if (activo) {
          setTelefono(valor)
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
  }, [])

  const recargar = async () => {
    setCargando(true)
    setError(null)
    try {
      const valor = await cargar(true)
      setTelefono(valor)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error desconocido')
    } finally {
      setCargando(false)
    }
  }

  return { telefono, cargando, error, recargar }
}
