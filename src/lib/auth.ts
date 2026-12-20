import { supabase } from './supabase'

export interface DatosAcceso {
  email: string
  password: string
}

const errores: Record<string, string> = {
  'Invalid login credentials': 'Correo o contraseña incorrectos.',
  'Email not confirmed': 'Confirma tu correo antes de entrar.',
  'Too many requests': 'Demasiados intentos. Espera un momento e inténtalo de nuevo.',
}

function traducir(mensaje: string): string {
  return errores[mensaje] ?? mensaje
}

export async function iniciarSesion({
  email,
  password,
}: DatosAcceso): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase no está configurado. Revisa .env.local.')
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw new Error(traducir(error.message))
}

export async function cerrarSesion(): Promise<void> {
  if (!supabase) return

  const { error } = await supabase.auth.signOut()
  if (error) throw new Error(traducir(error.message))
}

/** El rol se comprueba en la base de datos, nunca se fía del cliente. */
export async function consultarEsAdmin(): Promise<boolean> {
  if (!supabase) return false

  const { data, error } = await supabase.rpc('es_admin')
  if (error) return false

  return data === true
}
