import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Portada } from '../components/Portada'
import { CondicionBadge } from '../components/CondicionBadge'
import { DisponibilidadBadge } from '../components/DisponibilidadBadge'
import { Plataforma } from '../components/Plataforma'
import {
  etiquetasCondicion,
  type Condicion,
  type ImagenJuego,
  type Juego,
} from '../data/juegos'
import { useAuth } from '../hooks/useAuth'
import { useJuegos } from '../hooks/useJuegos'
import { invalidarJuegos } from '../hooks/useJuegos'
import {
  esTelefonoValido,
  guardarTelefonoWhatsapp,
  normalizarTelefono,
  useTelefonoWhatsapp,
} from '../lib/ajustes'
import { formatearFecha, formatearPrecio, formatearTamano } from '../lib/formato'
import {
  importarImagenDesdeUrl,
  limpiarImagenesRemotas,
  subirImagenes,
} from '../lib/imagenes'
import {
  actualizarJuego,
  cambiarCantidadJuego,
  crearJuego,
  eliminarJuego,
  obtenerGaleria,
  reemplazarGaleria,
  type DatosJuego,
} from '../lib/juegos'
import {
  obtenerPlataformas,
  resolverPlataforma,
  sincronizarPlataformasConRawg,
} from '../lib/plataformas'
import { optimizarImagen } from '../lib/optimizarImagen'
import { generarSlug } from '../lib/slug'
import { buscarJuegosRawg, obtenerJuegoRawg, type ResultadoRawg } from '../lib/rawg'

const esquema = z.object({
  titulo: z.string().trim().min(2, 'Escribe el título'),
  slug: z
    .string()
    .trim()
    .min(2, 'Escribe el slug')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Solo minúsculas, números y guiones'),
  descripcion: z.string().trim(),
  genero: z.string().trim().min(2, 'Indica el género'),
  plataforma: z.string().trim().min(2, 'Indica la plataforma'),
  desarrollador: z.string().trim().min(2, 'Indica el desarrollador'),
  anio: z.coerce
    .number()
    .int('Año entero')
    .min(1970, 'Año no válido')
    .max(2100, 'Año no válido'),
  precio: z.coerce.number().int('Usa pesos enteros').min(0, 'No puede ser negativo'),
  cantidad: z.coerce.number().int('Usa unidades enteras').min(0, 'No puede ser negativa'),
  condicion: z.enum(['nuevo', 'usado']),
  colorA: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color no válido'),
  colorB: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color no válido'),
})

type FormJuego = z.infer<typeof esquema>
type FormEntrada = z.input<typeof esquema>

interface ImagenFormulario {
  id: string
  url: string
  ruta: string | null
  archivo?: File
}

type OrdenAdmin = 'recientes' | 'antiguos' | 'titulo'

function crearId(): string {
  return crypto.randomUUID()
}

function aImagenFormulario(imagen: ImagenJuego): ImagenFormulario {
  return { id: imagen.id, url: imagen.url, ruta: imagen.ruta }
}

function valoresPorDefecto(): FormEntrada {
  return {
    titulo: '',
    slug: '',
    descripcion: '',
    genero: '',
    plataforma: '',
    desarrollador: '',
    anio: new Date().getFullYear(),
    precio: 0,
    cantidad: 0,
    condicion: 'nuevo',
    colorA: '#334155',
    colorB: '#0f172a',
  }
}

function valoresJuego(juego: Juego): FormEntrada {
  return {
    titulo: juego.titulo,
    slug: juego.slug,
    descripcion: juego.descripcion,
    genero: juego.genero,
    plataforma: juego.plataforma,
    desarrollador: juego.desarrollador,
    anio: juego.anio,
    precio: juego.precio,
    cantidad: juego.cantidad,
    condicion: juego.condicion,
    colorA: juego.colores[0],
    colorB: juego.colores[1],
  }
}

function liberarVistaPrevia(imagen: ImagenFormulario | null) {
  if (imagen?.archivo) URL.revokeObjectURL(imagen.url)
}

export function Admin() {
  const { usuario } = useAuth()
  const { juegos, cargando, error, recargar } = useJuegos()
  const {
    telefono,
    cargando: cargandoTelefono,
    error: errorCargaTelefono,
  } = useTelefonoWhatsapp()
  const [telefonoForm, setTelefonoForm] = useState('')
  const [guardandoTelefono, setGuardandoTelefono] = useState(false)
  const [errorTelefono, setErrorTelefono] = useState<string | null>(null)
  const [mensajeTelefono, setMensajeTelefono] = useState<string | null>(null)
  const [editando, setEditando] = useState<Juego | null>(null)
  const [creando, setCreando] = useState(false)
  const [portada, setPortada] = useState<ImagenFormulario | null>(null)
  const [galeria, setGaleria] = useState<ImagenFormulario[]>([])
  const [galeriaOriginal, setGaleriaOriginal] = useState<ImagenJuego[]>([])
  const [cargandoGaleria, setCargandoGaleria] = useState(false)
  const [optimizando, setOptimizando] = useState(false)
  const [ahorro, setAhorro] = useState<{ antes: number; despues: number } | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)
  const [errorForm, setErrorForm] = useState<string | null>(null)
  const [guardandoCantidadId, setGuardandoCantidadId] = useState<string | null>(null)
  const [busquedaRawg, setBusquedaRawg] = useState('')
  const [resultadosRawg, setResultadosRawg] = useState<ResultadoRawg[]>([])
  const [buscandoRawg, setBuscandoRawg] = useState(false)
  const [aplicandoRawgId, setAplicandoRawgId] = useState<number | null>(null)
  const [errorRawg, setErrorRawg] = useState<string | null>(null)
  const [plataformas, setPlataformas] = useState<string[]>([])
  const [cargandoPlataformas, setCargandoPlataformas] = useState(true)
  const [sincronizandoPlataformas, setSincronizandoPlataformas] = useState(false)
  const portadaImportadaRef = useRef<string | null>(null)

  const descartarPortadaImportada = (exceptoRuta?: string | null) => {
    const ruta = portadaImportadaRef.current
    if (!ruta || ruta === exceptoRuta) return
    portadaImportadaRef.current = null
    void limpiarImagenesRemotas([ruta])
  }

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormEntrada, undefined, FormJuego>({
    resolver: zodResolver(esquema),
    defaultValues: valoresPorDefecto(),
  })

  const titulo = watch('titulo')
  const slugActual = watch('slug')

  useEffect(() => {
    if (!editando && titulo && !slugActual) {
      setValue('slug', generarSlug(titulo), { shouldValidate: true })
    }
  }, [editando, titulo, slugActual, setValue])

  useEffect(() => {
    let activo = true
    setCargandoPlataformas(true)
    obtenerPlataformas()
      .then((lista) => {
        if (activo) setPlataformas(lista)
      })
      .catch((e: unknown) => {
        if (activo) {
          setErrorForm(
            e instanceof Error ? e.message : 'No se pudieron cargar las plataformas.',
          )
        }
      })
      .finally(() => {
        if (activo) setCargandoPlataformas(false)
      })
    return () => {
      activo = false
    }
  }, [])

  useEffect(() => {
    if (!cargandoTelefono) setTelefonoForm(telefono)
  }, [cargandoTelefono, telefono])

  const plataformaActual = watch('plataforma')
  const opcionesPlataforma = useMemo(() => {
    if (!plataformaActual || plataformas.includes(plataformaActual)) {
      return plataformas
    }
    // Juegos creados antes de la tabla: conservamos su valor al editar.
    return [...plataformas, plataformaActual]
  }, [plataformas, plataformaActual])

  const sincronizarPlataformas = async () => {
    setErrorForm(null)
    setMensaje(null)
    setSincronizandoPlataformas(true)
    try {
      const total = await sincronizarPlataformasConRawg()
      setPlataformas(await obtenerPlataformas())
      setMensaje(`${total} plataformas sincronizadas desde RAWG.`)
    } catch (e: unknown) {
      setErrorForm(
        e instanceof Error ? e.message : 'No se pudieron sincronizar las plataformas.',
      )
    } finally {
      setSincronizandoPlataformas(false)
    }
  }

  const guardarWhatsapp = async () => {
    setErrorTelefono(null)
    setMensajeTelefono(null)
    const digitos = normalizarTelefono(telefonoForm)
    if (digitos && !esTelefonoValido(digitos)) {
      setErrorTelefono('Ingresa un número válido de 8 a 15 dígitos, con código de país.')
      return
    }

    setGuardandoTelefono(true)
    try {
      const guardado = await guardarTelefonoWhatsapp(digitos)
      setTelefonoForm(guardado)
      setMensajeTelefono(
        guardado ? 'Número de WhatsApp guardado.' : 'Número de WhatsApp eliminado.',
      )
    } catch (e: unknown) {
      setErrorTelefono(
        e instanceof Error ? e.message : 'No se pudo guardar el teléfono.',
      )
    } finally {
      setGuardandoTelefono(false)
    }
  }

  const [busquedaAdmin, setBusquedaAdmin] = useState('')
  const [ordenAdmin, setOrdenAdmin] = useState<OrdenAdmin>('recientes')

  const juegosOrdenados = useMemo(() => {
    const copia = [...(juegos ?? [])]
    if (ordenAdmin === 'titulo') {
      return copia.sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'))
    }

    const fecha = (juego: Juego) => {
      const valor = juego.fechaRegistro ? new Date(juego.fechaRegistro).getTime() : 0
      return Number.isFinite(valor) ? valor : 0
    }

    return copia.sort((a, b) => {
      const diferencia = fecha(b) - fecha(a)
      const orden = ordenAdmin === 'recientes' ? diferencia : -diferencia
      return orden !== 0 ? orden : a.titulo.localeCompare(b.titulo, 'es')
    })
  }, [juegos, ordenAdmin])

  const juegosVisibles = useMemo(() => {
    const texto = busquedaAdmin
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
    if (!texto) return juegosOrdenados
    return juegosOrdenados.filter((juego) =>
      [
        juego.titulo,
        juego.desarrollador,
        juego.genero,
        juego.plataforma,
        juego.slug,
        etiquetasCondicion[juego.condicion],
      ].some(
        (campo) =>
          campo
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .includes(texto),
      ),
    )
  }, [juegosOrdenados, busquedaAdmin])

  const abrirNuevo = () => {
    descartarPortadaImportada()
    liberarVistaPrevia(portada)
    for (const imagen of galeria) liberarVistaPrevia(imagen)
    setEditando(null)
    setCreando(true)
    setPortada(null)
    setGaleria([])
    setGaleriaOriginal([])
    setAhorro(null)
    setErrorForm(null)
    setErrorRawg(null)
    setResultadosRawg([])
    setBusquedaRawg('')
    reset(valoresPorDefecto())
  }

  const abrirEdicion = async (juego: Juego) => {
    descartarPortadaImportada()
    liberarVistaPrevia(portada)
    for (const imagen of galeria) liberarVistaPrevia(imagen)
    setCreando(false)
    setEditando(juego)
    setAhorro(null)
    setErrorForm(null)
    setErrorRawg(null)
    setResultadosRawg([])
    setBusquedaRawg(juego.titulo)
    setMensaje(null)
    reset(valoresJuego(juego))
    setPortada(
      juego.caratula
        ? { id: 'portada', url: juego.caratula, ruta: juego.caratulaRuta ?? null }
        : null,
    )
    setGaleria([])
    setGaleriaOriginal([])
    setCargandoGaleria(true)
    try {
      const actual = await obtenerGaleria(juego.id)
      setGaleriaOriginal(actual)
      setGaleria(actual.map(aImagenFormulario))
    } catch (e: unknown) {
      setErrorForm(e instanceof Error ? e.message : 'No se pudo cargar la galería.')
    } finally {
      setCargandoGaleria(false)
    }
  }

  const cerrarFormulario = () => {
    descartarPortadaImportada()
    liberarVistaPrevia(portada)
    for (const imagen of galeria) liberarVistaPrevia(imagen)
    setCreando(false)
    setEditando(null)
    setPortada(null)
    setGaleria([])
    setGaleriaOriginal([])
    setAhorro(null)
    setErrorForm(null)
    setErrorRawg(null)
    setResultadosRawg([])
    setBusquedaRawg('')
    reset(valoresPorDefecto())
  }

  const alCambiarPortada = async (evento: ChangeEvent<HTMLInputElement>) => {
    const archivo = evento.target.files?.[0]
    evento.target.value = ''
    if (!archivo) return

    setErrorForm(null)
    setOptimizando(true)
    try {
      const optimizado = await optimizarImagen(archivo)
      descartarPortadaImportada()
      liberarVistaPrevia(portada)
      setPortada({
        id: crearId(),
        url: URL.createObjectURL(optimizado.archivo),
        ruta: null,
        archivo: optimizado.archivo,
      })
      setAhorro({
        antes: optimizado.bytesOriginales,
        despues: optimizado.bytesOptimizados,
      })
    } catch (e: unknown) {
      setErrorForm(e instanceof Error ? e.message : 'No se pudo optimizar la imagen.')
    } finally {
      setOptimizando(false)
    }
  }

  const quitarPortada = () => {
    descartarPortadaImportada()
    liberarVistaPrevia(portada)
    setPortada(null)
  }

  const alAgregarGaleria = async (evento: ChangeEvent<HTMLInputElement>) => {
    const archivos = Array.from(evento.target.files ?? [])
    evento.target.value = ''
    if (archivos.length === 0) return

    setErrorForm(null)
    setOptimizando(true)
    const nuevas: ImagenFormulario[] = []
    let antes = 0
    let despues = 0
    let primerError: string | null = null

    try {
      for (const archivo of archivos) {
        try {
          const optimizado = await optimizarImagen(archivo)
          antes += optimizado.bytesOriginales
          despues += optimizado.bytesOptimizados
          nuevas.push({
            id: crearId(),
            url: URL.createObjectURL(optimizado.archivo),
            ruta: null,
            archivo: optimizado.archivo,
          })
        } catch (e: unknown) {
          primerError ??= e instanceof Error ? e.message : 'No se pudo optimizar la imagen.'
        }
      }

      if (nuevas.length > 0) setGaleria((actual) => [...actual, ...nuevas])
      if (antes > 0) setAhorro({ antes, despues })
      if (primerError) setErrorForm(primerError)
    } finally {
      setOptimizando(false)
    }
  }

  const quitarImagenGaleria = (id: string) => {
    setGaleria((actual) => {
      const imagen = actual.find((item) => item.id === id)
      liberarVistaPrevia(imagen ?? null)
      return actual.filter((item) => item.id !== id)
    })
  }

  const moverImagen = (id: string, direccion: -1 | 1) => {
    setGaleria((actual) => {
      const indice = actual.findIndex((item) => item.id === id)
      const destino = indice + direccion
      if (indice < 0 || destino < 0 || destino >= actual.length) return actual
      const copia = [...actual]
      const [item] = copia.splice(indice, 1)
      copia.splice(destino, 0, item)
      return copia
    })
  }

  const buscarRawg = async () => {
    const tituloBusqueda = (busquedaRawg || watch('titulo')).trim()
    if (tituloBusqueda.length < 2) {
      setErrorRawg('Escribe un título para buscar en RAWG.')
      return
    }
    setErrorRawg(null)
    setBuscandoRawg(true)
    try {
      const resultados = await buscarJuegosRawg(tituloBusqueda)
      setResultadosRawg(resultados)
      if (resultados.length === 0) {
        setErrorRawg('No se encontraron juegos en RAWG para ese título.')
      }
    } catch (e: unknown) {
      setErrorRawg(e instanceof Error ? e.message : 'No se pudo buscar en RAWG.')
    } finally {
      setBuscandoRawg(false)
    }
  }

  const aplicarRawg = async (resultado: ResultadoRawg) => {
    setErrorRawg(null)
    setAplicandoRawgId(resultado.id)
    try {
      const detalle = await obtenerJuegoRawg(resultado.id)
      setValue('titulo', detalle.titulo, { shouldDirty: true, shouldValidate: true })
      if (!editando) {
        setValue('slug', generarSlug(detalle.titulo), { shouldDirty: true, shouldValidate: true })
      }
      setValue('descripcion', detalle.descripcion || watch('descripcion'), {
        shouldDirty: true,
        shouldValidate: true,
      })
      setValue('genero', detalle.genero || watch('genero'), { shouldDirty: true, shouldValidate: true })
      const plataformaDetectada = resolverPlataforma(detalle.plataforma, plataformas)
      setValue('plataforma', plataformaDetectada || watch('plataforma'), {
        shouldDirty: true,
        shouldValidate: true,
      })
      setValue('desarrollador', detalle.desarrollador || watch('desarrollador'), {
        shouldDirty: true,
        shouldValidate: true,
      })
      setValue('anio', detalle.anio || watch('anio'), { shouldDirty: true, shouldValidate: true })

      let portadaImportada = false
      if (detalle.imagen) {
        try {
          const prefijo = watch('slug') || generarSlug(detalle.titulo)
          const subida = await importarImagenDesdeUrl(detalle.imagen, prefijo)
          descartarPortadaImportada(subida.ruta)
          liberarVistaPrevia(portada)
          setPortada({
            id: crearId(),
            url: subida.url,
            ruta: subida.ruta,
          })
          portadaImportadaRef.current = subida.ruta
          portadaImportada = true
        } catch (e: unknown) {
          const motivo = e instanceof Error ? e.message : 'no se pudo importar la portada'
          setErrorRawg('Datos cargados, pero la portada de RAWG no se pudo importar: ' + motivo)
        }
      }

      setBusquedaRawg(detalle.titulo)
      setMensaje(
        portadaImportada
          ? 'Datos y portada importados desde RAWG: ' + detalle.titulo + '. Revisa y guarda.'
          : 'Datos cargados desde RAWG: ' + detalle.titulo + '. Revisa y guarda.',
      )
    } catch (e: unknown) {
      setErrorRawg(e instanceof Error ? e.message : 'No se pudo cargar el juego desde RAWG.')
    } finally {
      setAplicandoRawgId(null)
    }
  }

  const guardar = handleSubmit(async (datos) => {
    setErrorForm(null)
    setMensaje(null)

    if (!portada) {
      setErrorForm('La portada es obligatoria.')
      return
    }

    const prefijo = datos.slug || generarSlug(datos.titulo)
    const rutasSubidas: string[] = []
    let portadaFinal = { url: portada.url, ruta: portada.ruta }
    let galeriaFinal: Array<{ url: string; ruta: string; orden: number; alt: string }> = []
    let juegoGuardadoId: string | null = editando?.id ?? null
    let portadaPersistida = false
    let galeriaPersistida = false

    try {
      if (portada.archivo) {
        const [subida] = await subirImagenes([portada.archivo], prefijo)
        rutasSubidas.push(subida.ruta)
        portadaFinal = { url: subida.url, ruta: subida.ruta }
      } else if (!portadaFinal.ruta || !portadaFinal.url) {
        throw new Error('La portada no es válida.')
      }

      const nuevas = galeria.filter(
        (imagen): imagen is ImagenFormulario & { archivo: File } => Boolean(imagen.archivo),
      )
      const subidasGaleria =
        nuevas.length > 0 ? await subirImagenes(nuevas.map((i) => i.archivo), prefijo) : []
      rutasSubidas.push(...subidasGaleria.map((imagen) => imagen.ruta))

      let indiceSubida = 0
      galeriaFinal = galeria.map((imagen, orden) => {
        if (imagen.archivo) {
          const subida = subidasGaleria[indiceSubida++]
          return { url: subida.url, ruta: subida.ruta, orden, alt: datos.titulo }
        }
        if (!imagen.ruta) throw new Error('Una imagen de la galería no es válida.')
        return { url: imagen.url, ruta: imagen.ruta, orden, alt: datos.titulo }
      })

      const cantidad = Math.max(0, Math.trunc(datos.cantidad))
      const payload: DatosJuego = {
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
        condicion: datos.condicion,
        colores: [datos.colorA, datos.colorB],
        caratula: portadaFinal.url,
        caratulaRuta: portadaFinal.ruta,
      }

      const juegoGuardado = editando
        ? await actualizarJuego(editando.id, payload)
        : await crearJuego(payload)
      juegoGuardadoId = juegoGuardado.id
      portadaPersistida = true

      await reemplazarGaleria(juegoGuardado.id, galeriaFinal)
      galeriaPersistida = true

      const rutasAEliminar: string[] = []
      if (editando?.caratulaRuta && editando.caratulaRuta !== portadaFinal.ruta) {
        rutasAEliminar.push(editando.caratulaRuta)
      }
      const rutasFinales = new Set(galeriaFinal.map((imagen) => imagen.ruta))
      for (const imagen of galeriaOriginal) {
        if (!rutasFinales.has(imagen.ruta)) rutasAEliminar.push(imagen.ruta)
      }
      if (portadaImportadaRef.current && portadaImportadaRef.current !== portadaFinal.ruta) {
        rutasAEliminar.push(portadaImportadaRef.current)
      }
      await limpiarImagenesRemotas(rutasAEliminar)
      portadaImportadaRef.current = null

      invalidarJuegos()
      await recargar()
      setMensaje(editando ? 'Juego actualizado.' : 'Juego creado.')
      cerrarFormulario()
    } catch (e: unknown) {
      // Si falló la BD, borra solo los archivos nuevos que no quedaron referenciados.
      const referenciadas = new Set<string>()
      if (portadaPersistida && portadaFinal.ruta) referenciadas.add(portadaFinal.ruta)
      if (galeriaPersistida) {
        for (const imagen of galeriaFinal) referenciadas.add(imagen.ruta)
      }
      if (portadaImportadaRef.current) referenciadas.add(portadaImportadaRef.current)
      // Si ni siquiera se creó el juego, no debe quedar basura en R2.
      if (!juegoGuardadoId && !portadaPersistida) {
        await limpiarImagenesRemotas(rutasSubidas)
      } else {
        await limpiarImagenesRemotas(rutasSubidas.filter((ruta) => !referenciadas.has(ruta)))
      }
      setErrorForm(e instanceof Error ? e.message : 'No se pudo guardar el juego.')
    }
  })

  const borrar = async (juego: Juego) => {
    const confirmado = window.confirm(
      `¿Eliminar "${juego.titulo}"? Se borrarán también sus imágenes.`,
    )
    if (!confirmado) return

    setErrorForm(null)
    setMensaje(null)
    try {
      const galeriaJuego = await obtenerGaleria(juego.id)
      const rutas = [juego.caratulaRuta ?? '', ...galeriaJuego.map((i) => i.ruta)]
      await eliminarJuego(juego.id)
      await limpiarImagenesRemotas(rutas)
      invalidarJuegos()
      await recargar()
      setMensaje('Juego eliminado.')
      if (editando?.id === juego.id) cerrarFormulario()
    } catch (e: unknown) {
      setErrorForm(e instanceof Error ? e.message : 'No se pudo eliminar el juego.')
    }
  }

  const descontar = async (juego: Juego) => {
    if (juego.cantidad <= 0) return
    setErrorForm(null)
    setMensaje(null)
    setGuardandoCantidadId(juego.id)
    try {
      await cambiarCantidadJuego(juego.id, juego.cantidad - 1)
      invalidarJuegos()
      await recargar()
      setMensaje(`Se descontó 1 unidad de "${juego.titulo}".`)
    } catch (e: unknown) {
      setErrorForm(e instanceof Error ? e.message : 'No se pudo descontar la cantidad.')
    } finally {
      setGuardandoCantidadId(null)
    }
  }

  const mostrandoFormulario = creando || editando !== null
  const cantidadActual = Math.max(0, Math.trunc(Number(watch('cantidad') || 0)))
  const borrador: Juego = {
    id: editando?.id ?? 'borrador',
    slug: watch('slug') || 'borrador',
    titulo: watch('titulo') || 'Título del juego',
    descripcion: watch('descripcion') || '',
    genero: watch('genero') || 'Género',
    plataforma: watch('plataforma') || 'Plataforma',
    desarrollador: watch('desarrollador') || '',
    anio: Number(watch('anio') || new Date().getFullYear()),
    precio: Number(watch('precio') || 0),
    cantidad: cantidadActual,
    disponibilidad: cantidadActual > 0 ? 'disponible' : 'agotado',
    condicion: watch('condicion') || 'nuevo',
    colores: [watch('colorA') || '#334155', watch('colorB') || '#0f172a'],
    caratula: portada?.url ?? null,
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">
            Administración
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Juegos
          </h1>
          <p className="mt-3 text-sm text-slate-400">
            Sesión: <span className="text-slate-200">{usuario?.email}</span>. Las
            imágenes se guardan en Cloudflare R2.
          </p>
        </div>
        {!mostrandoFormulario && (
          <button
            type="button"
            onClick={abrirNuevo}
            className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400"
          >
            Nuevo juego
          </button>
        )}
      </div>

      {mensaje && (
        <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
          {mensaje}
        </div>
      )}
      {error && (
        <div className="mt-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {mostrandoFormulario ? (
        <form
          onSubmit={guardar}
          className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_22rem]"
        >
          <div className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold text-white">
                {editando ? 'Editar juego' : 'Nuevo juego'}
              </h2>
              <button
                type="button"
                onClick={cerrarFormulario}
                className="text-sm text-slate-400 hover:text-white"
              >
                Cancelar
              </button>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <label className="block flex-1">
                  <span className="block text-sm font-medium text-slate-200">
                    Autocompletar con RAWG
                  </span>
                  <span className="mt-1 block text-xs text-slate-400">
                    Busca por título y rellena los datos (precio y cantidad quedan manuales).
                  </span>
                  <input
                    value={busquedaRawg}
                    onChange={(e) => setBusquedaRawg(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        void buscarRawg()
                      }
                    }}
                    className={claseInput}
                    placeholder="Ej: Hollow Knight"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => void buscarRawg()}
                  disabled={buscandoRawg}
                  className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-4 py-2 text-sm font-medium text-sky-200 hover:bg-sky-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {buscandoRawg ? 'Buscando…' : 'Buscar en RAWG'}
                </button>
              </div>
              {errorRawg && (
                <p role="alert" className="mt-3 text-xs text-rose-300">
                  {errorRawg}
                </p>
              )}
              {resultadosRawg.length > 0 && (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {resultadosRawg.map((resultado) => (
                    <button
                      key={resultado.id}
                      type="button"
                      onClick={() => void aplicarRawg(resultado)}
                      disabled={aplicandoRawgId === resultado.id}
                      className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-left transition hover:border-slate-600 hover:bg-slate-900 disabled:cursor-wait disabled:opacity-70"
                    >
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-800">
                        {resultado.imagen ? (
                          <img src={resultado.imagen} alt="" className="h-full w-full object-cover" loading="lazy" />
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-100">
                          {resultado.nombre}
                        </p>
                        <p className="mt-1 truncate text-xs text-slate-400">
                          {[resultado.anio, resultado.plataformas[0], resultado.generos[0]]
                            .filter(Boolean)
                            .join(' · ') || 'Sin detalles'}
                        </p>
                      </div>
                      <span className="text-xs text-sky-300">
                        {aplicandoRawgId === resultado.id ? 'Cargando…' : 'Usar'}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Campo label="Título" error={errors.titulo?.message}>
                <input
                  {...register('titulo')}
                  className={claseInput}
                  onBlur={(e) => {
                    register('titulo').onBlur(e)
                    if (!editando && !watch('slug')) {
                      setValue('slug', generarSlug(e.target.value), {
                        shouldValidate: true,
                      })
                    }
                  }}
                />
              </Campo>
              <Campo label="Slug" error={errors.slug?.message}>
                <input {...register('slug')} className={claseInput} />
              </Campo>
              <Campo label="Género" error={errors.genero?.message}>
                <input {...register('genero')} className={claseInput} />
              </Campo>
              <div>
                <Campo label="Plataforma" error={errors.plataforma?.message}>
                  <select
                    {...register('plataforma')}
                    className={claseSelect}
                    disabled={cargandoPlataformas}
                  >
                    <option value="">
                      {cargandoPlataformas ? 'Cargando plataformas…' : 'Selecciona una plataforma'}
                    </option>
                    {opcionesPlataforma.map((nombre) => (
                      <option key={nombre} value={nombre}>
                        {nombre}
                      </option>
                    ))}
                  </select>
                </Campo>
                <button
                  type="button"
                  onClick={() => void sincronizarPlataformas()}
                  disabled={sincronizandoPlataformas}
                  className="mt-2 text-xs text-sky-300 hover:text-sky-200 disabled:cursor-wait disabled:opacity-60"
                >
                  {sincronizandoPlataformas
                    ? 'Sincronizando…'
                    : 'Sincronizar plataformas con RAWG'}
                </button>
              </div>
              <Campo label="Desarrollador" error={errors.desarrollador?.message}>
                <input {...register('desarrollador')} className={claseInput} />
              </Campo>
              <Campo label="Año" error={errors.anio?.message}>
                <input type="number" {...register('anio')} className={claseInput} />
              </Campo>
              <Campo label="Precio (CLP)" error={errors.precio?.message}>
                <input type="number" min={0} step={1} {...register('precio')} className={claseInput} />
              </Campo>
              <Campo label="Cantidad" error={errors.cantidad?.message}>
                <input type="number" min={0} step={1} {...register('cantidad')} className={claseInput} />
              </Campo>
              <Campo label="Condición" error={errors.condicion?.message}>
                <select {...register('condicion')} className={claseInput}>
                  {(Object.keys(etiquetasCondicion) as Condicion[]).map((valor) => (
                    <option key={valor} value={valor}>
                      {etiquetasCondicion[valor]}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo label="Color portada 1" error={errors.colorA?.message}>
                <input type="color" {...register('colorA')} className={claseColor} />
              </Campo>
              <Campo label="Color portada 2" error={errors.colorB?.message}>
                <input type="color" {...register('colorB')} className={claseColor} />
              </Campo>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/40 px-4 py-3 text-sm text-slate-300">
              <span className="text-slate-400">Disponibilidad automática: </span>
              {cantidadActual > 0 ? (
                <span className="font-medium text-emerald-300">Disponible (hay stock)</span>
              ) : (
                <span className="font-medium text-rose-300">Agotado (sin stock)</span>
              )}
            </div>

            <Campo label="Descripción" error={errors.descripcion?.message}>
              <textarea
                {...register('descripcion')}
                rows={4}
                className={claseInput}
              />
            </Campo>

            <div>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="block text-sm font-medium text-slate-200">Portada</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Imagen principal. Se optimiza a WebP (máx. 1200 px) antes de subir a R2.
                  </p>
                </div>
                {portada && (
                  <button
                    type="button"
                    onClick={quitarPortada}
                    className="text-xs text-rose-300 hover:text-rose-200"
                  >
                    Quitar portada
                  </button>
                )}
              </div>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={alCambiarPortada}
                className="mt-3 block w-full text-sm text-slate-400 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-2 file:text-sm file:text-slate-200 hover:file:bg-slate-700"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="block text-sm font-medium text-slate-200">
                    Galería ({galeria.length})
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Capturas o imágenes extra del juego (opcional). También se optimizan.
                  </p>
                </div>
                <label className="cursor-pointer rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white">
                  Añadir imágenes
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    multiple
                    onChange={alAgregarGaleria}
                    className="sr-only"
                  />
                </label>
              </div>

              {cargandoGaleria ? (
                <p className="mt-4 text-sm text-slate-400">Cargando galería…</p>
              ) : galeria.length === 0 ? (
                <p className="mt-4 rounded-xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-500">
                  No hay imágenes en la galería.
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {galeria.map((imagen, indice) => (
                    <div
                      key={imagen.id}
                      className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950"
                    >
                      <img
                        src={imagen.url}
                        alt={`Imagen ${indice + 1}`}
                        className="h-32 w-full object-cover"
                      />
                      <div className="flex items-center justify-between gap-2 p-2 text-xs">
                        <span className="text-slate-500">#{indice + 1}</span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => moverImagen(imagen.id, -1)}
                            className="text-slate-400 hover:text-white"
                            aria-label="Mover izquierda"
                          >
                            ←
                          </button>
                          <button
                            type="button"
                            onClick={() => moverImagen(imagen.id, 1)}
                            className="text-slate-400 hover:text-white"
                            aria-label="Mover derecha"
                          >
                            →
                          </button>
                          <button
                            type="button"
                            onClick={() => quitarImagenGaleria(imagen.id)}
                            className="text-rose-300 hover:text-rose-200"
                          >
                            Quitar
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {optimizando && (
              <p
                role="status"
                className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-3 text-sm text-sky-200"
              >
                Optimizando imágenes…
              </p>
            )}

            {!optimizando && ahorro && ahorro.antes > 0 && (
              <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                Imágenes optimizadas: {formatearTamano(ahorro.antes)} →{' '}
                {formatearTamano(ahorro.despues)} (
                {Math.round((1 - ahorro.despues / ahorro.antes) * 100)}% menos)
              </p>
            )}

            {errorForm && (
              <div
                role="alert"
                className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200"
              >
                {errorForm}
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear juego'}
              </button>
              <button
                type="button"
                onClick={cerrarFormulario}
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:border-slate-500 hover:text-white"
              >
                Cancelar
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
              Vista previa
            </p>
            <Portada juego={borrador} className="h-72 w-full" />
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
              <p className="text-lg font-semibold text-white">{borrador.titulo}</p>
              <p className="mt-1 text-sm text-slate-400">
                {formatearPrecio(borrador.precio)}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <DisponibilidadBadge disponibilidad={borrador.disponibilidad} />
                <span className="text-xs text-slate-400">
                  Cantidad: {borrador.cantidad}
                </span>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div className="mt-8 space-y-4">
          <section
            className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6"
            aria-labelledby="whatsapp-titulo"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">
                  Contacto
                </p>
                <h2
                  id="whatsapp-titulo"
                  className="mt-1.5 text-lg font-semibold text-white"
                >
                  WhatsApp
                </h2>
                <label className="mt-3 block max-w-sm">
                  <span className="block text-sm font-medium text-slate-200">
                    Número de teléfono
                  </span>
                  <span className="mt-1 block text-xs text-slate-400">
                    Con código de país, sin + (ej: 56912345678). Se usa en los
                    juegos disponibles; déjalo vacío para ocultar el botón.
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    value={telefonoForm}
                    disabled={cargandoTelefono || guardandoTelefono}
                    onChange={(e) => setTelefonoForm(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        void guardarWhatsapp()
                      }
                    }}
                    placeholder="56912345678"
                    className={claseInput}
                  />
                </label>
                {(errorTelefono || (!cargandoTelefono && errorCargaTelefono)) && (
                  <p role="alert" className="mt-2 text-xs text-rose-300">
                    {errorTelefono || errorCargaTelefono}
                  </p>
                )}
                {mensajeTelefono && (
                  <p role="status" className="mt-2 text-xs text-emerald-300">
                    {mensajeTelefono}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => void guardarWhatsapp()}
                disabled={cargandoTelefono || guardandoTelefono}
                className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {guardandoTelefono ? 'Guardando…' : 'Guardar teléfono'}
              </button>
            </div>
          </section>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-400">
              {juegosVisibles.length} de {juegosOrdenados.length} juegos
            </p>
            <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-end sm:max-w-xl">
              <label className="block w-full sm:max-w-xs">
                <span className="sr-only">Buscar juego</span>
                <input
                  type="search"
                  value={busquedaAdmin}
                  onChange={(e) => setBusquedaAdmin(e.target.value)}
                  placeholder="Buscar por título, plataforma, género…"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </label>
              <label className="block w-full sm:w-44">
                <span className="sr-only">Ordenar juegos</span>
                <select
                  value={ordenAdmin}
                  onChange={(e) => setOrdenAdmin(e.target.value as OrdenAdmin)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                >
                  <option value="recientes">Más recientes</option>
                  <option value="antiguos">Más antiguos</option>
                  <option value="titulo">Título A-Z</option>
                </select>
              </label>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-slate-800 bg-slate-950/50 text-xs uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Juego</th>
                    <th className="px-4 py-3">Registro</th>
                    <th className="px-4 py-3">Plataforma</th>
                    <th className="px-4 py-3">Precio</th>
                    <th className="px-4 py-3">Cantidad</th>
                    <th className="px-4 py-3">Condición</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {cargando && (
                    <tr>
                      <td className="px-4 py-6 text-slate-400" colSpan={8}>
                        Cargando juegos…
                      </td>
                    </tr>
                  )}
                  {!cargando && juegosOrdenados.length === 0 && (
                    <tr>
                      <td className="px-4 py-6 text-slate-400" colSpan={8}>
                        No hay juegos. Crea el primero.
                      </td>
                    </tr>
                  )}
                  {!cargando && juegosOrdenados.length > 0 && juegosVisibles.length === 0 && (
                    <tr>
                      <td className="px-4 py-6 text-slate-400" colSpan={8}>
                        No hay juegos que coincidan con “{busquedaAdmin}”.
                      </td>
                    </tr>
                  )}
                  {juegosVisibles.map((juego) => (
                  <tr key={juego.id} className="border-t border-slate-800 align-middle">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-10 overflow-hidden rounded-md bg-slate-800">
                          {juego.caratula ? (
                            <img
                              src={juego.caratula}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div>
                          <p className="font-medium text-slate-100">{juego.titulo}</p>
                          <p className="text-xs text-slate-500">{juego.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {formatearFecha(juego.fechaRegistro)}
                    </td>
                    <td className="px-4 py-3 text-slate-300"><Plataforma nombre={juego.plataforma} /></td>
                    <td className="px-4 py-3 text-slate-300">
                      {formatearPrecio(juego.precio)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="min-w-6 text-slate-200">{juego.cantidad}</span>
                        <button
                          type="button"
                          onClick={() => void descontar(juego)}
                          disabled={juego.cantidad <= 0 || guardandoCantidadId === juego.id}
                          className="rounded-md border border-slate-700 px-2 py-1 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label={`Descontar una unidad de ${juego.titulo}`}
                          title="Descontar 1"
                        >
                          {guardandoCantidadId === juego.id ? '…' : '-1'}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <CondicionBadge condicion={juego.condicion} />
                    </td>
                    <td className="px-4 py-3">
                      <DisponibilidadBadge disponibilidad={juego.disponibilidad} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => void abrirEdicion(juego)}
                          className="text-sky-300 hover:text-sky-200"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => void borrar(juego)}
                          className="text-rose-300 hover:text-rose-200"
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <Link
        to="/"
        className="mt-8 inline-block text-sm text-slate-400 hover:text-sky-300"
      >
        ← Volver al catálogo
      </Link>
    </div>
  )
}

const claseInput =
  'mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500'
const claseColor =
  'mt-2 h-10 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1'
const claseSelect =
  'mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 disabled:cursor-wait disabled:opacity-60'

function Campo({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-slate-200">{label}</span>
      {children}
      {error && (
        <p role="alert" className="mt-1 text-xs text-rose-300">
          {error}
        </p>
      )}
    </label>
  )
}























