/// <reference types="@cloudflare/workers-types" />

export interface Env {
  ASSETS: Fetcher
  BUCKET: R2Bucket
  SUPABASE_URL: string
  SUPABASE_PUBLISHABLE_KEY: string
  RAWG_API_KEY?: string
}

interface SupabaseUser {
  id: string
  email?: string
}

interface ErrorSupabase {
  message?: string
  code?: string
}

interface RawgGame {
  id: number
  name: string
  released: string | null
  background_image: string | null
  description_raw?: string | null
  genres?: Array<{ name: string }>
  platforms?: Array<{ platform: { name: string } }>
  developers?: Array<{ name: string }>
  short_screenshots?: Array<{ image: string }>
}

interface RawgSearchResponse {
  results?: RawgGame[]
}

interface RawgPlataforma {
  id: number
  name: string
}

interface RawgPlataformasResponse {
  results?: RawgPlataforma[]
  next?: string | null
}

const TIPOS_PERMITIDOS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
}

const MAX_BYTES = 5 * 1024 * 1024

const GENEROS_ES: Record<string, string> = {
  Action: 'Acción',
  Adventure: 'Aventura',
  RPG: 'Rol',
  Shooter: 'Disparos',
  Puzzle: 'Puzle',
  Platformer: 'Plataformas',
  Simulation: 'Simulación',
  Racing: 'Carreras',
  Sports: 'Deportes',
  Strategy: 'Estrategia',
  Indie: 'Indie',
  Casual: 'Casual',
  Arcade: 'Arcade',
  Fighting: 'Lucha',
  Family: 'Familiar',
  'Board Games': 'Juegos de mesa',
  Card: 'Cartas',
  Educational: 'Educativo',
  'Massively Multiplayer': 'Multijugador masivo',
}

function traducirGenero(nombre: string): string {
  const limpio = nombre.trim()
  return GENEROS_ES[limpio] ?? limpio
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

function errorJson(mensaje: string, status = 400): Response {
  return json({ error: mensaje }, status)
}

function obtenerBearer(request: Request): string | null {
  const cabecera = request.headers.get('authorization')
  if (!cabecera?.startsWith('Bearer ')) return null
  return cabecera.slice('Bearer '.length).trim() || null
}

async function leerJson<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T
  } catch {
    return null
  }
}

async function leerJsonRequest<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T
  } catch {
    return null
  }
}

async function obtenerUsuario(
  env: Env,
  token: string,
): Promise<SupabaseUser | null> {
  const response = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: env.SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${token}`,
    },
  })
  if (!response.ok) return null
  return leerJson<SupabaseUser>(response)
}

async function esAdmin(env: Env, token: string): Promise<boolean> {
  const response = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/es_admin`, {
    method: 'POST',
    headers: {
      apikey: env.SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: '{}',
  })
  if (!response.ok) return false
  const data = await leerJson<boolean | ErrorSupabase>(response)
  return data === true
}

async function exigirAdmin(request: Request, env: Env): Promise<string | Response> {
  const token = obtenerBearer(request)
  if (!token) return errorJson('Falta la sesión. Inicia sesión de nuevo.', 401)

  const usuario = await obtenerUsuario(env, token)
  if (!usuario) return errorJson('Sesión no válida. Inicia sesión de nuevo.', 401)

  const admin = await esAdmin(env, token)
  if (!admin) return errorJson('No tienes permisos de administrador.', 403)

  return token
}

function sanearNombre(nombre: string): string {
  return nombre
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

function claveObjeto(prefijo: string, archivo: File): string {
  const extension = TIPOS_PERMITIDOS[archivo.type]
  const base = sanearNombre(archivo.name.replace(/\.[^.]+$/, '')) || 'imagen'
  const id = crypto.randomUUID()
  const carpeta = sanearNombre(prefijo) || 'juegos'
  return `juegos/${carpeta}/${base}-${id}.${extension}`
}

async function subirImagen(request: Request, env: Env): Promise<Response> {
  const auth = await exigirAdmin(request, env)
  if (auth instanceof Response) return auth

  const contentType = request.headers.get('content-type') ?? ''
  if (!contentType.includes('multipart/form-data')) {
    return errorJson('Se esperaba multipart/form-data.')
  }

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return errorJson('No se pudo leer el formulario.')
  }

  const prefijo = String(form.get('prefijo') ?? 'general')
  const archivos = form.getAll('archivos').filter((v): v is File => v instanceof File)

  if (archivos.length === 0) {
    return errorJson('Selecciona al menos una imagen.')
  }
  if (archivos.length > 10) {
    return errorJson('Máximo 10 imágenes por subida.')
  }

  const subidas: Array<{ url: string; ruta: string; nombre: string }> = []

  for (const archivo of archivos) {
    if (!TIPOS_PERMITIDOS[archivo.type]) {
      return errorJson(`Formato no permitido: ${archivo.name}. Usa JPG, PNG, WebP o AVIF.`)
    }
    if (archivo.size <= 0 || archivo.size > MAX_BYTES) {
      return errorJson(`La imagen ${archivo.name} supera el máximo de 5 MB.`)
    }

    const ruta = claveObjeto(prefijo, archivo)
    await env.BUCKET.put(ruta, await archivo.arrayBuffer(), {
      httpMetadata: { contentType: archivo.type },
    })

    subidas.push({
      ruta,
      url: `/media/${ruta}`,
      nombre: archivo.name,
    })
  }

  return json({ archivos: subidas }, 201)
}

async function borrarImagen(request: Request, env: Env): Promise<Response> {
  const auth = await exigirAdmin(request, env)
  if (auth instanceof Response) return auth

  const body = await leerJsonRequest<{ ruta?: string }>(request)
  const ruta = body?.ruta?.trim()

  if (!ruta || !ruta.startsWith('juegos/')) {
    return errorJson('Ruta de imagen no válida.')
  }

  await env.BUCKET.delete(ruta)
  return json({ ok: true })
}

function extensionDesdeUrl(url: string): string | null {
  try {
    const pathname = new URL(url).pathname.toLowerCase()
    const m = pathname.match(/\.([a-z0-9]+)$/)
    if (!m) return null
    const ext = m[1] === 'jpeg' ? 'jpg' : m[1]
    return Object.values(TIPOS_PERMITIDOS).includes(ext) ? ext : null
  } catch {
    return null
  }
}

function tipoDesdeExtension(ext: string): string | null {
  const entrada = Object.entries(TIPOS_PERMITIDOS).find(([, value]) => value === ext)
  return entrada?.[0] ?? null
}

async function importarImagen(request: Request, env: Env): Promise<Response> {
  const auth = await exigirAdmin(request, env)
  if (auth instanceof Response) return auth

  const body = await leerJsonRequest<{ url?: string; prefijo?: string }>(request)
  const origen = body?.url?.trim()
  const prefijo = body?.prefijo?.trim() || 'juegos'

  if (!origen) return errorJson('Falta la URL de la imagen.')

  let url: URL
  try {
    url = new URL(origen)
  } catch {
    return errorJson('La URL de la imagen no es válida.')
  }

  if (url.protocol !== 'https:') {
    return errorJson('Solo se permiten imágenes HTTPS.')
  }
  const host = url.hostname.toLowerCase()
  if (host !== 'rawg.io' && !host.endsWith('.rawg.io')) {
    return errorJson('Solo se permiten imágenes desde RAWG.')
  }

  const respuesta = await fetch(url.toString(), {
    headers: { accept: 'image/avif,image/webp,image/png,image/jpeg,image/*,*/*' },
  })
  if (!respuesta.ok) {
    return errorJson('No se pudo descargar la imagen desde RAWG.', 502)
  }

  const contentType = (respuesta.headers.get('content-type') ?? '')
    .split(';')[0]
    .trim()
    .toLowerCase()
  let extension = TIPOS_PERMITIDOS[contentType]
  if (!extension) {
    extension = extensionDesdeUrl(url.toString()) ?? ''
  }
  const tipo = TIPOS_PERMITIDOS[contentType] ? contentType : tipoDesdeExtension(extension)
  if (!extension || !tipo) {
    return errorJson('El formato de la imagen de RAWG no está permitido.', 415)
  }

  const buffer = await respuesta.arrayBuffer()
  if (buffer.byteLength <= 0 || buffer.byteLength > MAX_BYTES) {
    return errorJson('La imagen de RAWG supera el máximo de 5 MB.')
  }

  const base = sanearNombre(url.pathname.split('/').pop()?.replace(/\.[^.]+$/, '') || 'portada')
  const carpeta = sanearNombre(prefijo) || 'juegos'
  const ruta = `juegos/${carpeta}/${base}-${crypto.randomUUID()}.${extension}`

  await env.BUCKET.put(ruta, buffer, {
    httpMetadata: { contentType: tipo },
  })

  return json({ ruta, url: `/media/${ruta}`, nombre: `${base}.${extension}` }, 201)
}

function exigirRawg(env: Env): string | Response {
  const key = env.RAWG_API_KEY?.trim()
  if (!key) {
    return errorJson(
      'Falta RAWG_API_KEY. Configúrala en .dev.vars (local) o como secreto en Cloudflare.',
      503,
    )
  }
  return key
}

function mapearRawg(juego: RawgGame) {
  return {
    id: juego.id,
    nombre: juego.name,
    anio: juego.released ? Number(juego.released.slice(0, 4)) : null,
    imagen: juego.background_image ?? null,
    descripcion: juego.description_raw ?? '',
    generos: (juego.genres ?? []).map((g) => traducirGenero(g.name)).filter(Boolean),
    plataformas: (juego.platforms ?? []).map((p) => p.platform.name).filter(Boolean),
    desarrolladores: (juego.developers ?? []).map((d) => d.name).filter(Boolean),
    capturas: (juego.short_screenshots ?? [])
      .map((s) => s.image)
      .filter((url): url is string => Boolean(url) && url !== juego.background_image),
  }
}

async function buscarRawg(request: Request, env: Env): Promise<Response> {
  const auth = await exigirAdmin(request, env)
  if (auth instanceof Response) return auth
  const key = exigirRawg(env)
  if (key instanceof Response) return key

  const url = new URL(request.url)
  const titulo = url.searchParams.get('titulo')?.trim() ?? ''
  if (titulo.length < 2) return errorJson('Escribe un título para buscar.')

  const consulta = new URL('https://api.rawg.io/api/games')
  consulta.searchParams.set('key', key)
  consulta.searchParams.set('search', titulo)
  consulta.searchParams.set('page_size', '6')

  const response = await fetch(consulta.toString(), {
    headers: { accept: 'application/json' },
  })
  if (!response.ok) {
    return errorJson('No se pudo consultar RAWG en este momento.', 502)
  }

  const data = await leerJson<RawgSearchResponse>(response)
  const resultados = (data?.results ?? []).map((juego) => {
    const mapeado = mapearRawg(juego)
    return {
      id: mapeado.id,
      nombre: mapeado.nombre,
      anio: mapeado.anio,
      imagen: mapeado.imagen,
      plataformas: mapeado.plataformas.slice(0, 4),
      generos: mapeado.generos.slice(0, 3),
    }
  })

  return json({ resultados })
}

async function detalleRawg(
  request: Request,
  env: Env,
  id: string,
): Promise<Response> {
  const auth = await exigirAdmin(request, env)
  if (auth instanceof Response) return auth
  const key = exigirRawg(env)
  if (key instanceof Response) return key

  if (!/^\d+$/.test(id)) return errorJson('ID de RAWG no válido.')

  const consulta = new URL(`https://api.rawg.io/api/games/${id}`)
  consulta.searchParams.set('key', key)

  const response = await fetch(consulta.toString(), {
    headers: { accept: 'application/json' },
  })
  if (response.status === 404) return errorJson('Juego no encontrado en RAWG.', 404)
  if (!response.ok) {
    return errorJson('No se pudo consultar RAWG en este momento.', 502)
  }

  const data = await leerJson<RawgGame>(response)
  if (!data?.id) return errorJson('Respuesta de RAWG no válida.', 502)

  const juego = mapearRawg(data)
  return json({
    juego: {
      titulo: juego.nombre,
      descripcion: juego.descripcion,
      genero: juego.generos[0] ?? '',
      plataforma: juego.plataformas[0] ?? '',
      desarrollador: juego.desarrolladores[0] ?? '',
      anio: juego.anio ?? new Date().getFullYear(),
      imagen: juego.imagen,
      capturas: juego.capturas.slice(0, 6),
      fuente: 'RAWG',
    },
  })
}

async function plataformasRawg(request: Request, env: Env): Promise<Response> {
  const auth = await exigirAdmin(request, env)
  if (auth instanceof Response) return auth
  const key = exigirRawg(env)
  if (key instanceof Response) return key

  const nombres: string[] = []
  let pagina: string | null =
    `https://api.rawg.io/api/platforms?key=${encodeURIComponent(key)}&page_size=100`
  let consultas = 0

  while (pagina && consultas < 5) {
    const response: Response = await fetch(pagina, {
      headers: { accept: 'application/json' },
    })
    if (!response.ok) {
      return errorJson('No se pudieron consultar las plataformas de RAWG.', 502)
    }
    const data: RawgPlataformasResponse | null =
      await leerJson<RawgPlataformasResponse>(response)
    for (const plataforma of data?.results ?? []) {
      const nombre = plataforma.name?.trim()
      if (nombre && !nombres.includes(nombre)) nombres.push(nombre)
    }
    pagina = data?.next ?? null
    consultas += 1
  }

  if (nombres.length === 0) {
    return errorJson('RAWG no devolvió plataformas.', 502)
  }
  nombres.sort((a, b) => a.localeCompare(b, 'es'))

  return json({ plataformas: nombres })
}

async function servirMedia(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url)
  const ruta = decodeURIComponent(url.pathname.replace(/^\/media\//, ''))

  if (!ruta || ruta.includes('..')) {
    return errorJson('Ruta no válida.', 400)
  }

  const objeto = await env.BUCKET.get(ruta)
  if (!objeto) return errorJson('Imagen no encontrada.', 404)

  const cabeceras = new Headers()
  objeto.writeHttpMetadata(cabeceras)
  cabeceras.set('etag', objeto.httpEtag)
  cabeceras.set('cache-control', 'public, max-age=31536000, immutable')

  return new Response(objeto.body, { headers: cabeceras })
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const { pathname } = url

    if (pathname === '/api/admin/juegos/buscar' && request.method === 'GET') {
      return buscarRawg(request, env)
    }

    const detalle = pathname.match(/^\/api\/admin\/juegos\/rawg\/(\d+)$/)
    if (detalle && request.method === 'GET') {
      return detalleRawg(request, env, detalle[1])
    }

    if (pathname === '/api/admin/plataformas/rawg' && request.method === 'GET') {
      return plataformasRawg(request, env)
    }

    if (pathname === '/api/admin/imagenes/importar' && request.method === 'POST') {
      return importarImagen(request, env)
    }

    if (pathname.startsWith('/api/admin/imagenes')) {
      if (request.method === 'POST') return subirImagen(request, env)
      if (request.method === 'DELETE') return borrarImagen(request, env)
      return errorJson('Método no permitido.', 405)
    }

    if (pathname.startsWith('/media/') && request.method === 'GET') {
      return servirMedia(request, env)
    }

    if (pathname.startsWith('/api/')) {
      return errorJson('No encontrado.', 404)
    }

    return env.ASSETS.fetch(request)
  },
}

