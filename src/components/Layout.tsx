import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { usandoSupabase } from '../lib/supabase'

const enlaceNav =
  'rounded-md text-sm font-medium text-slate-300 transition hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400'
const botonNav =
  'rounded-lg border border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-900 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400'

export function Layout({ children }: { children: ReactNode }) {
  const { usuario, esAdmin, cerrarSesion } = useAuth()
  const navegar = useNavigate()

  const alCerrar = async () => {
    try {
      await cerrarSesion()
      navegar('/', { replace: true })
    } catch {
      // Si falla la red, la sesión local se limpia igual en el proveedor.
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-950">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-sky-500 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-slate-950"
      >
        Saltar al contenido
      </a>

      <header className="border-b border-slate-800/90 bg-slate-950/85 backdrop-blur supports-[backdrop-filter]:bg-slate-950/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Link
            to="/"
            className="inline-flex w-fit items-center gap-2 rounded-md text-lg font-bold tracking-tight text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <span aria-hidden="true">🎮</span>
            <span>Catálogo de videojuegos</span>
          </Link>

          <nav
            aria-label="Principal"
            className="flex flex-wrap items-center gap-x-4 gap-y-2"
          >
            <Link to="/" className={enlaceNav}>
              Catálogo
            </Link>
            {esAdmin && (
              <Link to="/admin" className={enlaceNav}>
                Panel admin
              </Link>
            )}
            {usuario ? (
              <>
                <span
                  className="hidden max-w-48 truncate text-xs text-slate-500 sm:inline"
                  title={usuario.email ?? undefined}
                >
                  {usuario.email}
                </span>
                <button type="button" onClick={alCerrar} className={botonNav}>
                  Cerrar sesión
                </button>
              </>
            ) : (
              <Link to="/login" className={botonNav}>
                Iniciar sesión
              </Link>
            )}
          </nav>
        </div>
      </header>

      {!usandoSupabase && (
        <div
          role="status"
          className="border-b border-amber-500/25 bg-amber-500/10 px-4 py-2.5 text-center text-xs text-amber-200"
        >
          Modo demostración: datos locales. Configura <code>.env.local</code> para
          conectar Supabase.
        </div>
      )}

      <main
        id="contenido"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 outline-none sm:px-6 sm:py-10"
      >
        {children}
      </main>

      <footer className="border-t border-slate-800 px-4 py-6 text-center text-xs text-slate-500">
        <p>Catálogo de videojuegos · Precios en CLP</p>
      </footer>
    </div>
  )
}
