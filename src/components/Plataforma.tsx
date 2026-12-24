import { infoPlataforma } from "../lib/plataformas";

interface Props {
  nombre: string;
  className?: string;
  /** Clases extra para el texto; se añaden a las de la plataforma. */
  nombreClassName?: string;
  mostrarNombre?: boolean;
  mostrarIcono?: boolean;
  iconoGrande?: boolean;
}

export function Plataforma({
  nombre,
  className = "",
  nombreClassName = "",
  mostrarNombre = true,
  mostrarIcono = true,
  iconoGrande = false,
}: Props) {
  const { icono, className: clasePlataforma } = infoPlataforma(nombre);

  return (
    <div className={`inline-flex items-center ${className} `}>
      {icono && mostrarIcono ? (
        <div
          className={`${clasePlataforma} mr-2 ${iconoGrande ? "h-4 w-full block shrink-0 rounded-none" : "h-6"}`}
        >
          <span
            aria-hidden="true"
            className={`${iconoGrande ? "h-4 w-full block" : "h-6 w-8 min-w-8"} opacity-90`}
            style={{
              backgroundImage: `url("${icono}")`,
              backgroundRepeat: "no-repeat",
              backgroundPosition: "center",
              backgroundSize: "contain",
            }}
          />
        </div>
      ) : null}

      {mostrarNombre ? (
        <span className={`min-w-0 truncate ${nombreClassName}`}>{nombre}</span>
      ) : null}
      {!mostrarNombre && !icono ? (
        <span className={`px-2 py-2 block`}>{nombre}</span>
      ) : null}
    </div>
  );
}
