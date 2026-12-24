import type { Juego } from '../data/juegos'
import { useTelefonoWhatsapp } from '../lib/ajustes'
import { construirEnlaceWhatsapp } from '../lib/whatsapp'

export function BotonWhatsapp({ juego }: { juego: Juego }) {
  const { telefono } = useTelefonoWhatsapp()

  if (juego.cantidad <= 0) return null
  const enlace = construirEnlaceWhatsapp(telefono, juego)
  if (!enlace) return null

  return (
    <a
      href={enlace}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-6 inline-flex items-center gap-2.5 rounded-xl bg-[#25D366] px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-[#1fbe5c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
    >
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className="h-5 w-5 shrink-0"
      >
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 18.03a7.98 7.98 0 0 1-4.07-1.12l-.29-.17-3.12.82.83-3.04-.19-.31a7.95 7.95 0 0 1-1.22-4.3c0-4.4 3.58-7.98 7.99-7.98a7.93 7.93 0 0 1 5.64 2.34 7.93 7.93 0 0 1 2.34 5.64c0 4.4-3.58 7.98-7.91 7.98Zm4.38-5.97c-.24-.12-1.42-.7-1.64-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.01-.37-1.92-1.19-.71-.63-1.19-1.41-1.33-1.65-.14-.24-.02-.37.11-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.19-.46-.39-.4-.54-.41l-.46-.01c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.1 3.62.57.25 1.02.39 1.37.5.57.18 1.1.16 1.51.1.46-.07 1.42-.58 1.62-1.14.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28Z" />
      </svg>
      <span>Consultar por WhatsApp</span>
    </a>
  )
}
