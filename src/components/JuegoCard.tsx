import { ViewTransition } from "react";
import { Link } from "react-router-dom";
import type { Juego } from "../data/juegos";
import { formatearPrecio } from "../lib/formato";
import { nombrePortada, nombrePrecio, nombreTitulo } from "../lib/transiciones";
import { DisponibilidadBadge } from "./DisponibilidadBadge";
import { Plataforma } from "./Plataforma";
import { Portada } from "./Portada";

export function JuegoCard({ juego }: { juego: Juego }) {
  return (
    <article className="group flex h-full flex-col rounded-2xl border border-slate-800 bg-slate-900/60 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-slate-600 hover:bg-slate-900 hover:shadow-lg hover:shadow-slate-950/40">
      <Link
        to={`/juegos/${juego.slug}`}
        className="flex h-full flex-col rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
      >
        <ViewTransition
          name={nombrePortada(juego.slug)}
          default="none"
          share="vt-cover"
        >
          <Portada juego={juego} className="aspect-9/16 max-h-72 w-full" />
        </ViewTransition>

        <div className="mt-4 flex flex-1 flex-col">
          <div className="flex items-start justify-between gap-3">
            <ViewTransition
              name={nombreTitulo(juego.slug)}
              default="none"
              share="vt-texto"
            >
              <h2 className="text-base font-semibold leading-snug text-white transition group-hover:text-sky-100">
                {juego.titulo}
              </h2>
            </ViewTransition>
            <ViewTransition
              name={nombrePrecio(juego.slug)}
              default="none"
              share="vt-texto"
            >
              <p className="shrink-0 text-sm font-semibold text-slate-100">
                {formatearPrecio(juego.precio)}
              </p>
            </ViewTransition>
          </div>

          <p className="mt-2 text-sm text-slate-400">
            <Plataforma nombre={juego.plataforma} />
          </p>

          <div className="mt-4 flex items-center justify-between gap-3">
            <DisponibilidadBadge disponibilidad={juego.disponibilidad} />
            <span className="text-xs font-medium text-slate-500 transition group-hover:text-sky-300">
              Ver detalle <span aria-hidden="true">→</span>
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
