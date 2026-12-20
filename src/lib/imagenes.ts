import { supabase } from './supabase'

export interface ImagenSubida {
  url: string
  ruta: string
  nombre: string
}

async function tokenSesion(): Promise<string> {
  if (!supabase) throw new Error('Supabase no está configurado.')
  const { data, error } = await supabase.auth.getSession()
  if (error || !data.session?.access_token) {
    throw new Error('Tu sesión expiró. Inicia sesión de nuevo.')
  }
  return data.session.access_token
}

async function leerError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string }
    if (data.error) return data.error
  } catch {
    // respuesta no JSON
  }
  return `Error de servidor (${response.status}).`
}

export async function subirImagenes(
  archivos: File[],
  prefijo: string,
): Promise<ImagenSubida[]> {
  const token = await tokenSesion()
  const form = new FormData()
  form.set('prefijo', prefijo)
  for (const archivo of archivos) form.append('archivos', archivo)

  const response = await fetch('/api/admin/imagenes', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  })

  if (!response.ok) throw new Error(await leerError(response))
  const data = (await response.json()) as { archivos: ImagenSubida[] }
  return data.archivos
}

export async function importarImagenDesdeUrl(
  url: string,
  prefijo: string,
): Promise<ImagenSubida> {
  const token = await tokenSesion()
  const response = await fetch('/api/admin/imagenes/importar', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ url, prefijo }),
  })

  if (!response.ok) throw new Error(await leerError(response))
  return (await response.json()) as ImagenSubida
}

export async function borrarImagenRemota(ruta: string): Promise<void> {
  if (!ruta) return
  const token = await tokenSesion()
  const response = await fetch('/api/admin/imagenes', {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ ruta }),
  })
  if (!response.ok) throw new Error(await leerError(response))
}

/** Borra objetos de R2 sin interrumpir el flujo si alguno falla. */
export async function limpiarImagenesRemotas(rutas: string[]): Promise<void> {
  const unicas = Array.from(new Set(rutas.filter(Boolean)))
  await Promise.allSettled(unicas.map((ruta) => borrarImagenRemota(ruta)))
}
