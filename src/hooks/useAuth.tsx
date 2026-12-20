import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { User } from '@supabase/supabase-js'
import {
  cerrarSesion,
  consultarEsAdmin,
  iniciarSesion,
  type DatosAcceso,
} from '../lib/auth'
import { supabase } from '../lib/supabase'

interface AuthContexto {
  usuario: User | null
  esAdmin: boolean
  cargando: boolean
  iniciarSesion: (datos: DatosAcceso) => Promise<void>
  cerrarSesion: () => Promise<void>
}

const Contexto = createContext<AuthContexto | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<User | null>(null)
  const [esAdmin, setEsAdmin] = useState(false)
  const [cargandoSesion, setCargandoSesion] = useState(true)
  const [cargandoRol, setCargandoRol] = useState(false)

  useEffect(() => {
    if (!supabase) {
      setCargandoSesion(false)
      return
    }

    let activo = true

    supabase.auth.getSession().then(({ data }) => {
      if (!activo) return
      setUsuario(data.session?.user ?? null)
      setCargandoSesion(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      if (!activo) return
      setUsuario(sesion?.user ?? null)
      setCargandoSesion(false)
    })

    return () => {
      activo = false
      subscription.unsubscribe()
    }
  }, [])

  const idUsuario = usuario?.id ?? null

  useEffect(() => {
    if (!idUsuario) {
      setEsAdmin(false)
      setCargandoRol(false)
      return
    }

    let activo = true
    setCargandoRol(true)

    consultarEsAdmin().then((resultado) => {
      if (!activo) return
      setEsAdmin(resultado)
      setCargandoRol(false)
    })

    return () => {
      activo = false
    }
  }, [idUsuario])

  const valor = useMemo<AuthContexto>(
    () => ({
      usuario,
      esAdmin,
      cargando: cargandoSesion || (idUsuario !== null && cargandoRol),
      iniciarSesion,
      cerrarSesion,
    }),
    [usuario, esAdmin, cargandoSesion, cargandoRol, idUsuario],
  )

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useAuth(): AuthContexto {
  const contexto = useContext(Contexto)
  if (!contexto) {
    throw new Error('useAuth debe usarse dentro de AuthProvider')
  }
  return contexto
}
