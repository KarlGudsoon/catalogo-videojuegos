import { etiquetasCondicion, type Juego } from '../data/juegos'
import { esTelefonoValido, normalizarTelefono } from './ajustes'
import { formatearPrecio } from './formato'

export function mensajeWhatsapp(juego: Juego): string {
  const detalles = [
    juego.plataforma,
    etiquetasCondicion[juego.condicion],
    formatearPrecio(juego.precio),
  ]
    .filter(Boolean)
    .join(', ')
  return `Hola, me interesa ${juego.titulo} — ${detalles}. ¿Está disponible?`
}

export function construirEnlaceWhatsapp(
  telefono: string,
  juego: Juego,
): string | null {
  const digitos = normalizarTelefono(telefono)
  if (!esTelefonoValido(digitos)) return null
  return `https://wa.me/${digitos}?text=${encodeURIComponent(mensajeWhatsapp(juego))}`
}
