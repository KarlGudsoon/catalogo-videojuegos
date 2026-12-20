import type { Disponibilidad, Juego } from '../data/juegos'

export interface Filtros {
  busqueda: string
  genero: string
  plataforma: string
  disponibilidad: 'todos' | Disponibilidad
}

export const filtrosIniciales: Filtros = {
  busqueda: '',
  genero: 'todos',
  plataforma: 'todos',
  disponibilidad: 'todos',
}

/** Comparación sin distinción de mayúsculas ni acentos. */
function normalizar(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function filtrarJuegos(juegos: Juego[], filtros: Filtros): Juego[] {
  const texto = normalizar(filtros.busqueda)

  return juegos.filter((juego) => {
    if (filtros.genero !== 'todos' && juego.genero !== filtros.genero) {
      return false
    }
    if (filtros.plataforma !== 'todos' && juego.plataforma !== filtros.plataforma) {
      return false
    }
    if (
      filtros.disponibilidad !== 'todos' &&
      juego.disponibilidad !== filtros.disponibilidad
    ) {
      return false
    }
    if (!texto) return true

    const campos = [
      juego.titulo,
      juego.desarrollador,
      juego.genero,
      juego.plataforma,
    ]
    return campos.some((campo) => normalizar(campo).includes(texto))
  })
}

/** Opciones de los desplegables, calculadas a partir de los juegos cargados. */
export function obtenerOpciones(juegos: Juego[]) {
  const unicos = (valores: string[]) =>
    Array.from(new Set(valores.filter(Boolean))).sort((a, b) =>
      a.localeCompare(b, 'es'),
    )

  return {
    generos: unicos(juegos.map((juego) => juego.genero)),
    plataformas: unicos(juegos.map((juego) => juego.plataforma)),
  }
}
