import type { Juego } from "../data/juegos";
import { Plataforma } from "./Plataforma";

interface PortadaProps {
  juego: Juego;
  className?: string;
}

/**
 * Portada de ejemplo con degradado. Si el juego ya tiene carátula (R2/URL),
 * muestra la imagen encima. La transición compartida se aplica desde fuera.
 */
export function Portada({ juego, className = "" }: PortadaProps) {
  return (
    <div
      className={`relative flex items-end overflow-hidden rounded-xl border border-white/10 bg-slate-800 p-4 shadow-inner ${className}`}
      style={{
        backgroundImage: `linear-gradient(145deg, ${juego.colores[0]}, ${juego.colores[1]})`,
      }}
    >
      <Plataforma
        className="absolute top-2 left-2 z-50 rounded-md text-xs font-semibold text-center text-amber-50"
        nombre={juego.plataforma}
        mostrarNombre={false}
        iconoGrande={false}
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(255,255,255,0.25),transparent_55%)]" />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent" />

      {juego.caratula && (
        <>
          <img
            src={juego.caratula}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
        </>
      )}
    </div>
  );
}
