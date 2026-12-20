import {
  juegos as juegosEjemplo,
  type ImagenJuego,
  type Juego,
} from '../data/juegos'
import { supabase } from './supabase'

interface FilaJuego {
  id: string | number
  slug: string
  titulo: string
  descripcion: string | null
  genero: string | null
  plataforma: string | null
  desarrollador: string | null
  anio: number | null
  precio: number | string
  cantidad?: number | string | null
  disponibilidad: Juego['disponibilidad']
  colores: string[] | null
  caratula?: string | null
  caratula_ruta?: string | null
  fecha_registro?: string | null
}

interface FilaImagen {
  id: string | number
  juego_id: string | number
  url: string
  ruta: string
  orden: number | null
  alt: string | null
}

const columnasBase =
  'id, slug, titulo, descripcion, genero, plataforma, desarrollador, anio, precio, cantidad, disponibilidad, colores'

// Probamos primero con las columnas nuevas; si la migración aún no se ejecutó,
// caemos a las variantes anteriores para que la app no se rompa.
const columnasVariantes = [
  `${columnasBase}, fecha_registro, caratula, caratula_ruta`,
  `${columnasBase}, fecha_registro, caratula`,
  `${columnasBase}, fecha_registro`,
  `${columnasBase}, caratula, caratula_ruta`,
  `${columnasBase}, caratula`,
  columnasBase,
]

function normalizar(fila: FilaJuego): Juego {
  const cantidad = Math.max(0, Math.trunc(Number(fila.cantidad ?? 0)))
  const disponibilidad =
    fila.disponibilidad === 'agotado' || cantidad <= 0 ? 'agotado' : 'disponible'
  return {
    id: String(fila.id),
    slug: fila.slug,
    titulo: fila.titulo,
    descripcion: fila.descripcion ?? '',
    genero: fila.genero ?? '',
    plataforma: fila.plataforma ?? '',
    desarrollador: fila.desarrollador ?? '',
    anio: fila.anio ?? 0,
    precio: Number(fila.precio),
    cantidad,
    disponibilidad,
    colores: [fila.colores?.[0] ?? '#334155', fila.colores?.[1] ?? '#0f172a'],
    caratula: fila.caratula ?? null,
    caratulaRuta: fila.caratula_ruta ?? null,
    fechaRegistro: fila.fecha_registro ?? null,
  }
}

function normalizarImagen(fila: FilaImagen): ImagenJuego {
  return {
    id: String(fila.id),
    juegoId: String(fila.juego_id),
    url: fila.url,
    ruta: fila.ruta,
    orden: fila.orden ?? 0,
    alt: fila.alt ?? '',
  }
}

function esColumnaFaltante(error: { code?: string; message?: string }): boolean {
  return (
    error.code === '42703' ||
    error.code === 'PGRST204' ||
    (error.message?.includes('column') ?? false)
  )
}

/**
 * Devuelve el catálogo desde Supabase. Si todavía no hay credenciales,
 * usa los datos de ejemplo para que la aplicación siga siendo navegable.
 */
export async function obtenerJuegos(): Promise<Juego[]> {
  if (!supabase) return juegosEjemplo

  const variantes = columnasVariantes

  for (const columnas of variantes) {
    const { data, error } = await supabase
      .from('juegos')
      .select(columnas)
      .order('titulo', { ascending: true })
      .returns<FilaJuego[]>()

    if (!error) {
      return (data ?? []).map((fila) => normalizar(fila))
    }
    if (!esColumnaFaltante(error)) {
      throw new Error(`No se pudo cargar el catálogo: ${error.message}`)
    }
  }

  throw new Error('No se pudo cargar el catálogo.')
}

export async function obtenerJuegoPorSlug(
  slug: string,
): Promise<Juego | null> {
  if (!supabase) {
    return juegosEjemplo.find((juego) => juego.slug === slug) ?? null
  }

  const variantes = columnasVariantes

  for (const columnas of variantes) {
    const { data, error } = await supabase
      .from('juegos')
      .select(columnas)
      .eq('slug', slug)
      .maybeSingle<FilaJuego>()

    if (!error) return data ? normalizar(data) : null
    if (!esColumnaFaltante(error)) {
      throw new Error(`No se pudo cargar el juego: ${error.message}`)
    }
  }

  throw new Error('No se pudo cargar el juego.')
}

export async function obtenerGaleria(juegoId: string): Promise<ImagenJuego[]> {
  if (!supabase) return []

  const { data, error } = await supabase
    .from('juego_imagenes')
    .select('id, juego_id, url, ruta, orden, alt')
    .eq('juego_id', juegoId)
    .order('orden', { ascending: true })
    .returns<FilaImagen[]>()

  if (error) {
    // Si la tabla aún no existe (antes de ejecutar parte5.sql), no rompemos la ficha.
    if (error.code === '42P01') return []
    throw new Error(`No se pudo cargar la galería: ${error.message}`)
  }

  return (data ?? []).map(normalizarImagen)
}

export interface DatosJuego {
  slug: string
  titulo: string
  descripcion: string
  genero: string
  plataforma: string
  desarrollador: string
  anio: number
  precio: number
  cantidad: number
  disponibilidad: Juego['disponibilidad']
  colores: [string, string]
  caratula: string | null
  caratulaRuta: string | null
}

function aFila(datos: DatosJuego) {
  const cantidad = Math.max(0, Math.trunc(datos.cantidad))
  return {
    slug: datos.slug,
    titulo: datos.titulo,
    descripcion: datos.descripcion,
    genero: datos.genero,
    plataforma: datos.plataforma,
    desarrollador: datos.desarrollador,
    anio: datos.anio,
    precio: datos.precio,
    cantidad,
    disponibilidad: cantidad > 0 ? 'disponible' : 'agotado',
    colores: datos.colores,
    caratula: datos.caratula,
    caratula_ruta: datos.caratulaRuta,
  }
}

export async function crearJuego(datos: DatosJuego): Promise<Juego> {
  if (!supabase) throw new Error('Supabase no está configurado.')
  const { data, error } = await supabase
    .from('juegos')
    .insert(aFila(datos))
    .select(`${columnasBase}, caratula, caratula_ruta`)
    .single<FilaJuego>()

  if (error || !data) {
    throw new Error(error?.message ?? 'No se pudo crear el juego.')
  }
  return normalizar(data)
}

export async function actualizarJuego(
  id: string,
  datos: DatosJuego,
): Promise<Juego> {
  if (!supabase) throw new Error('Supabase no está configurado.')
  const { data, error } = await supabase
    .from('juegos')
    .update(aFila(datos))
    .eq('id', id)
    .select(`${columnasBase}, caratula, caratula_ruta`)
    .single<FilaJuego>()

  if (error || !data) {
    throw new Error(error?.message ?? 'No se pudo actualizar el juego.')
  }
  return normalizar(data)
}

export async function cambiarCantidadJuego(
  id: string,
  cantidad: number,
): Promise<Juego> {
  if (!supabase) throw new Error('Supabase no está configurado.')
  const cantidadFinal = Math.max(0, Math.trunc(cantidad))
  const { data, error } = await supabase
    .from('juegos')
    .update({
      cantidad: cantidadFinal,
      disponibilidad: cantidadFinal > 0 ? 'disponible' : 'agotado',
    })
    .eq('id', id)
    .select(`${columnasBase}, caratula, caratula_ruta`)
    .single<FilaJuego>()

  if (error || !data) {
    throw new Error(error?.message ?? 'No se pudo actualizar la cantidad.')
  }
  return normalizar(data)
}

export async function eliminarJuego(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase no está configurado.')
  const { error } = await supabase.from('juegos').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

export async function reemplazarGaleria(
  juegoId: string,
  imagenes: Array<{ url: string; ruta: string; orden: number; alt: string }>,
): Promise<ImagenJuego[]> {
  if (!supabase) throw new Error('Supabase no está configurado.')

  const { error: errorBorrado } = await supabase
    .from('juego_imagenes')
    .delete()
    .eq('juego_id', juegoId)
  if (errorBorrado) throw new Error(errorBorrado.message)

  if (imagenes.length === 0) return []

  const filas = imagenes.map((imagen) => ({
    juego_id: juegoId,
    url: imagen.url,
    ruta: imagen.ruta,
    orden: imagen.orden,
    alt: imagen.alt,
  }))

  const { data, error } = await supabase
    .from('juego_imagenes')
    .insert(filas)
    .select('id, juego_id, url, ruta, orden, alt')
    .order('orden', { ascending: true })
    .returns<FilaImagen[]>()

  if (error) throw new Error(error.message)
  return (data ?? []).map(normalizarImagen)
}
