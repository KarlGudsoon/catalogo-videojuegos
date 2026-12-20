import { useState } from 'react'
import { type Filtros, filtrosIniciales } from '../lib/filtros'

// Se conservan al entrar en el detalle y volver al catálogo.
let guardados: Filtros = filtrosIniciales

export function useFiltros() {
  const [filtros, setFiltrosLocal] = useState<Filtros>(guardados)

  const setFiltros = (siguientes: Filtros) => {
    guardados = siguientes
    setFiltrosLocal(siguientes)
  }

  return { filtros, setFiltros }
}
