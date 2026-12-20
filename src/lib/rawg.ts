export interface ResultadoRawg {
  id: number
  nombre: string
  anio: number | null
  imagen: string | null
  plataformas: string[]
  generos: string[]
}

export interface DetalleRawg {
  titulo: string
  descripcion: string
  genero: string
  plataforma: string
  desarrollador: string
  anio: number
  imagen: string | null
  capturas: string[]
  fuente: string
}

import { supabase } from './supabase'

async function tokenAdmin(): Promise<string> {
  if (!supabase) throw new Error('Supabase no está configurado.')
  const { data, error } = await supabase.auth.getSession()
  if (error || !data.session?.access_token) {
    throw new Error('Tu sesión expiró. Inicia sesión de nuevo.')
  }
  return data.session.access_token
}

async function pedir<T>(ruta: string): Promise<T> {
  const token = await tokenAdmin()
  const response = await fetch(ruta, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = (await response.json().catch(() => null)) as
    | T
    | { error?: string }
    | null
  if (!response.ok) {
    const mensaje =
      data && typeof data === 'object' && 'error' in data && data.error
        ? String(data.error)
        : 'No se pudo completar la solicitud.'
    throw new Error(mensaje)
  }
  return data as T
}

export async function buscarJuegosRawg(titulo: string): Promise<ResultadoRawg[]> {
  const params = new URLSearchParams({ titulo })
  const data = await pedir<{ resultados: ResultadoRawg[] }>(
    `/api/admin/juegos/buscar?${params.toString()}`,
  )
  return data.resultados ?? []
}

export async function obtenerJuegoRawg(id: number): Promise<DetalleRawg> {
  const data = await pedir<{ juego: DetalleRawg }>(`/api/admin/juegos/rawg/${id}`)
  return data.juego
}

export async function obtenerPlataformasRawg(): Promise<string[]> {
  const data = await pedir<{ plataformas: string[] }>('/api/admin/plataformas/rawg')
  return data.plataformas ?? []
}
