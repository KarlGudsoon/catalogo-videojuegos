import { ViewTransition } from "react";
import { Link } from "react-router-dom";
import type { Juego } from "../data/juegos";
import { formatearPrecio } from "../lib/formato";
import { nombrePortada, nombrePrecio, nombreTitulo } from "../lib/transiciones";
import { CondicionBadge } from "./CondicionBadge";
import { DisponibilidadBadge } from "./DisponibilidadBadge";
import { Plataforma } from "./Plataforma";
import { Portada } from "./Portada";

export function JuegoCard({ juego }: { juego: Juego }) {
  return (
    <article className="group flex h-full flex-col rounded-2xl border border-slate-800 bg-slate-900/60 transition duration-200 hover:-translate-y-0.5 hover:border-slate-600 hover:bg-slate-900 hover:shadow-lg hover:shadow-slate-950/40">
      <Link
        to={`/juegos/${juego.slug}`}
        className="flex h-full flex-col rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
      >
        <div>
          <ViewTransition
            name={nombrePortada(juego.slug)}
            default="none"
            share="vt-cover"
          >
            <Portada juego={juego} className="aspect-9/16 max-h-72 w-full" />
          </ViewTransition>

          <div className="mt-2 flex flex-1 flex-col px-4 py-4 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              <DisponibilidadBadge disponibilidad={juego.disponibilidad} />
              <CondicionBadge condicion={juego.condicion} />
            </div>
            <Plataforma
              nombre={juego.plataforma}
              mostrarIcono={false}
              className="text-xs mt-3 mb-1"
            />
            <div className="flex mb-1 items-start justify-between gap-3">
              <ViewTransition
                name={nombreTitulo(juego.slug)}
                default="none"
                share="vt-texto"
              >
                <h2 className="text-xl font-bold leading-snug text-white transition group-hover:text-sky-100">
                  {juego.titulo}
                </h2>
              </ViewTransition>
            </div>

            <ViewTransition
              name={nombrePrecio(juego.slug)}
              default="none"
              share="vt-texto"
            >
              <p className="shrink-0 text-md font-semibold text-slate-100">
                {formatearPrecio(juego.precio)}
              </p>
            </ViewTransition>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs mt-2 font-medium text-slate-500 transition group-hover:text-sky-300">
                Ver detalle <span aria-hidden="true">→</span>
              </span>
            </div>
          </div>
        </div>
      </Link>
    </article>
  );
}
