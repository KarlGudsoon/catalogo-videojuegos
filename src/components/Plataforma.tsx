import { infoPlataforma } from "../lib/plataformas";

interface Props {
  nombre: string;
  className?: string;
  iconClassName?: string;
  /** Clases extra para el texto; se añaden a las de la plataforma. */
  nombreClassName?: string;
  mostrarNombre?: boolean;
}

export function Plataforma({
  nombre,
  className = "",
  iconClassName = "h-6 w-8",
  nombreClassName = "",
  mostrarNombre = true,
}: Props) {
  const { icono, className: clasePlataforma } = infoPlataforma(nombre);

  return (
    <div className={`inline-flex items-center ${className} `}>
      <div className={`${clasePlataforma}`}>
        {icono ? (
          <span
            aria-hidden="true"
            className={`${iconClassName} shrink-0 opacity-90`}
            style={{
              backgroundImage: `url("${icono}")`,
              backgroundRepeat: "no-repeat",
              backgroundPosition: "center",
              backgroundSize: "contain",
            }}
          />
        ) : null}
      </div>
      {mostrarNombre ? (
        <span className={`min-w-0 truncate ml-2 ${nombreClassName}`}>
          {nombre}
        </span>
      ) : null}
      {!mostrarNombre && !icono ? (
        <span className={`px-2 py-2 block`}>{nombre}</span>
      ) : null}
    </div>
  );
}
