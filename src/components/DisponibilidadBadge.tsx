import { etiquetasDisponibilidad, type Disponibilidad } from '../data/juegos'

const estilos: Record<Disponibilidad, string> = {
  disponible: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  agotado: 'bg-rose-500/15 text-rose-300 ring-rose-500/30',
}

const puntos: Record<Disponibilidad, string> = {
  disponible: 'bg-emerald-400',
  agotado: 'bg-rose-400',
}

export function DisponibilidadBadge({
  disponibilidad,
}: {
  disponibilidad: Disponibilidad
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${estilos[disponibilidad]}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${puntos[disponibilidad]}`}
      />
      {etiquetasDisponibilidad[disponibilidad]}
    </span>
  )
}
