import { etiquetasCondicion, type Condicion } from "../data/juegos";

const estilos: Record<Condicion, string> = {
  nuevo: "bg-sky-500/15 text-sky-300 ring-sky-500/30",
  usado: "bg-amber-500/15 text-amber-300 ring-amber-500/30",
};

export function CondicionBadge({ condicion }: { condicion: Condicion }) {
  return (
    <span
      className={`inline-flex w-fit items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${estilos[condicion]}`}
    >
      {etiquetasCondicion[condicion]}
    </span>
  );
}
