import {
  juegos as juegosEjemplo,
  type Condicion,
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
  condicion?: string | null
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
  `${columnasBase}, fecha_registro, caratula, caratula_ruta, condicion`,
  `${columnasBase}, fecha_registro, caratula, condicion`,
  `${columnasBase}, fecha_registro, condicion`,
  `${columnasBase}, caratula, caratula_ruta, condicion`,
  `${columnasBase}, caratula, condicion`,
  `${columnasBase}, condicion`,
  `${columnasBase}, fecha_registro, caratula, caratula_ruta`,
  `${columnasBase}, fecha_registro, caratula`,
  `${columnasBase}, fecha_registro`,
  `${columnasBase}, caratula, caratula_ruta`,
  `${columnasBase}, caratula`,
  columnasBase,
]

const columnasEscritura = [
  `${columnasBase}, caratula, caratula_ruta, condicion`,
  `${columnasBase}, caratula, caratula_ruta`,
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
    condicion: fila.condicion === 'usado' ? 'usado' : 'nuevo',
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
  condicion: Condicion
  colores: [string, string]
  caratula: string | null
  caratulaRuta: string | null
}

interface ErrorConsulta {
  code?: string
  message?: string
}

function aFila(datos: DatosJuego, incluirCondicion = true) {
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
    ...(incluirCondicion ? { condicion: datos.condicion } : {}),
    colores: datos.colores,
    caratula: datos.caratula,
    caratula_ruta: datos.caratulaRuta,
  }
}

// Si la migración de condicion aún no se ejecutó, reintentamos sin esa columna.
async function escribirConFallback(
  ejecutar: (fila: ReturnType<typeof aFila>) => PromiseLike<{ error: ErrorConsulta | null }>,
  datos: DatosJuego,
): Promise<void> {
  for (const incluirCondicion of [true, false]) {
    const { error } = await ejecutar(aFila(datos, incluirCondicion))
    if (!error) return
    if (!incluirCondicion || !esColumnaFaltante(error)) {
      throw new Error(error.message ?? 'No se pudo guardar el juego.')
    }
  }
}

async function leerFilaTrasEscribir(
  consulta: (columnas: string) => PromiseLike<{
    data: FilaJuego | null
    error: ErrorConsulta | null
  }>,
  mensaje: string,
): Promise<Juego> {
  for (const columnas of columnasEscritura) {
    const { data, error } = await consulta(columnas)
    if (!error && data) return normalizar(data)
    if (error && !esColumnaFaltante(error)) {
      throw new Error(error.message ?? mensaje)
    }
  }
  throw new Error(mensaje)
}

export async function crearJuego(datos: DatosJuego): Promise<Juego> {
  const cliente = supabase
  if (!cliente) throw new Error('Supabase no está configurado.')
  await escribirConFallback(
    (fila) => cliente.from('juegos').insert(fila),
    datos,
  )
  return leerFilaTrasEscribir(
    (columnas) =>
      cliente
        .from('juegos')
        .select(columnas)
        .eq('slug', datos.slug)
        .single<FilaJuego>(),
    'No se pudo leer el juego creado.',
  )
}

export async function actualizarJuego(
  id: string,
  datos: DatosJuego,
): Promise<Juego> {
  const cliente = supabase
  if (!cliente) throw new Error('Supabase no está configurado.')
  await escribirConFallback(
    (fila) => cliente.from('juegos').update(fila).eq('id', id),
    datos,
  )
  return leerFilaTrasEscribir(
    (columnas) =>
      cliente
        .from('juegos')
        .select(columnas)
        .eq('id', id)
        .single<FilaJuego>(),
    'No se pudo leer el juego actualizado.',
  )
}

export async function cambiarCantidadJuego(
  id: string,
  cantidad: number,
): Promise<Juego> {
  const cliente = supabase
  if (!cliente) throw new Error('Supabase no está configurado.')
  const cantidadFinal = Math.max(0, Math.trunc(cantidad))
  const { error } = await cliente
    .from('juegos')
    .update({
      cantidad: cantidadFinal,
      disponibilidad: cantidadFinal > 0 ? 'disponible' : 'agotado',
    })
    .eq('id', id)

  if (error) throw new Error(error.message)

  return leerFilaTrasEscribir(
    (columnas) =>
      cliente
        .from('juegos')
        .select(columnas)
        .eq('id', id)
        .single<FilaJuego>(),
    'No se pudo leer el juego tras actualizar la cantidad.',
  )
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
