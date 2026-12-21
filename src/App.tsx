import { lazy, Suspense, ViewTransition } from 'react'
import { BrowserRouter, Link, Outlet, Route, Routes } from 'react-router-dom'
import { GestorScroll } from './components/GestorScroll'
import { Layout } from './components/Layout'
import { RutaAdmin } from './components/RutaAdmin'
import { AuthProvider } from './hooks/useAuth'
import { Catalogo } from './pages/Catalogo'
import { DetalleJuego } from './pages/DetalleJuego'

const Login = lazy(() =>
  import('./pages/Login').then((modulo) => ({ default: modulo.Login })),
)
const Admin = lazy(() =>
  import('./pages/Admin').then((modulo) => ({ default: modulo.Admin })),
)

function NoEncontrado() {
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center sm:p-10">
      <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">
        Error 404
      </p>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
        Página no encontrada
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-400">
        La dirección que abriste no existe o ya no está disponible.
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

/**
 * La transición envolviendo <Outlet> permanece montada entre navegaciones:
 * React solo anima el contenido de la ruta, no la cabecera ni el pie.
 */
function Estructura() {
  return (
    <Layout>
      <ViewTransition default="vt-pagina">
        <Suspense
          fallback={
            <div
              className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
              aria-label="Cargando"
              role="status"
            />
          }
        >
          <Outlet />
        </Suspense>
      </ViewTransition>
    </Layout>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <GestorScroll />
        <Routes>
          <Route element={<Estructura />}>
            <Route path="/" element={<Catalogo />} />
            <Route path="/juegos/:slug" element={<DetalleJuego />} />
            <Route path="/login" element={<Login />} />
            <Route
              path="/admin"
              element={
                <RutaAdmin>
                  <Admin />
                </RutaAdmin>
              }
            />
            <Route path="*" element={<NoEncontrado />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
