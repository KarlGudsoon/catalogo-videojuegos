import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useAuth } from '../hooks/useAuth'

const esquema = z.object({
  email: z.string().min(1, 'Escribe tu correo').email('Correo no válido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
})

type Datos = z.infer<typeof esquema>

export function Login() {
  const { usuario, cargando, iniciarSesion } = useAuth()
  const navegar = useNavigate()
  const ubicacion = useLocation()
  const [errorServidor, setErrorServidor] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Datos>({ resolver: zodResolver(esquema) })

  const estado = ubicacion.state as { desde?: string } | null
  const desde = estado?.desde ?? '/'

  if (!cargando && usuario) {
    return <Navigate to={desde} replace />
  }

  const alEnviar = async (datos: Datos) => {
    setErrorServidor(null)
    try {
      await iniciarSesion(datos)
      navegar(desde, { replace: true })
    } catch (error) {
      setErrorServidor(
        error instanceof Error ? error.message : 'No se pudo iniciar sesión',
      )
    }
  }

  return (
    <div className="mx-auto max-w-md py-2 sm:py-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">
        Acceso
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">
        Iniciar sesión
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-400">
        Solo el equipo de la tienda puede gestionar el catálogo.
      </p>

      <form
        onSubmit={handleSubmit(alEnviar)}
        noValidate
        className="mt-8 space-y-5 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg shadow-slate-950/20 sm:p-6"
      >
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-slate-200">
            Correo electrónico
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? 'email-error' : undefined}
            {...register('email')}
            className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
            placeholder="tu@correo.com"
          />
          {errors.email && (
            <p id="email-error" role="alert" className="mt-2 text-xs text-rose-300">
              {errors.email.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-slate-200">
            Contraseña
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? 'password-error' : undefined}
            {...register('password')}
            className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
          />
          {errors.password && (
            <p id="password-error" role="alert" className="mt-2 text-xs text-rose-300">
              {errors.password.message}
            </p>
          )}
        </div>

        {errorServidor && (
          <div
            role="alert"
            className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-sm text-rose-200"
          >
            {errorServidor}
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? 'Entrando…' : 'Entrar'}
        </button>
      </form>

      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 rounded-md text-sm text-slate-400 transition hover:text-sky-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
      >
        <span aria-hidden="true">←</span>
        <span>Volver al catálogo</span>
      </Link>
    </div>
  )
}
