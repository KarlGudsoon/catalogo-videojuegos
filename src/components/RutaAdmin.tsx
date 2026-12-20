import type { ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export function RutaAdmin({ children }: { children: ReactNode }) {
  const { usuario, esAdmin, cargando } = useAuth()
  const ubicacion = useLocation()

  if (cargando) {
    return (
      <div
        className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
        aria-label="Comprobando permisos"
        role="status"
      />
    )
  }

  if (!usuario) {
    return (
      <Navigate to="/login" state={{ desde: ubicacion.pathname }} replace />
    )
  }

  if (!esAdmin) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
          Acceso restringido
        </p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-white">
          Sin permisos
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          Tu cuenta no tiene rol de administrador.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
        >
          Volver al catálogo
        </Link>
      </div>
    )
  }

  return <>{children}</>
}
