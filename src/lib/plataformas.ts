import pc from "../assets/plataformas/pc.svg";
import xbox from "../assets/plataformas/xbox.svg";
import xbox360 from "../assets/plataformas/xbox360.webp";
import xboxone from "../assets/plataformas/xboxone.svg";
import xboxseries from "../assets/plataformas/series.webp";
import playstation from "../assets/plataformas/playstation.svg";
import playstation2 from "../assets/plataformas/playstation-2.svg";
import playstation3 from "../assets/plataformas/playstation-3.svg";
import playstation4 from "../assets/plataformas/playstation-4.svg";
import playstation5 from "../assets/plataformas/playstation-5.svg";
import nintendo from "../assets/plataformas/nintendo.svg";
import nintendoSwitch from "../assets/plataformas/nintendo-switch.svg";
import nintendoSwitch2 from "../assets/plataformas/nintendo-switch-2.svg";
import mobile from "../assets/plataformas/mobile.svg";
import android from "../assets/plataformas/android.svg";
import apple from "../assets/plataformas/apple.svg";
import { PLATAFORMAS_RAWG } from "../data/plataformas";
import { obtenerPlataformasRawg } from "./rawg";
import { supabase } from "./supabase";

function normalizar(valor: string): string {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

const reglas: Array<{
  prueba: (n: string) => boolean;
  icono: string;
  nombre: string;
  /** Clases de Tailwind aplicadas al texto de la plataforma. */
  className: string;
}> = [
  {
    prueba: (n) => n === "playstation 5",
    icono: playstation5,
    nombre: "PlayStation 5",
    className:
      "flex h-6 min-w-8 px-2 py-4 items-center justify-center rounded-md bg-white",
  },
  {
    prueba: (n) => n === "playstation 4",
    icono: playstation4,
    nombre: "PlayStation 4",
    className:
      "flex h-6 min-w-8 px-2 py-4 items-center justify-center rounded-md bg-blue-800",
  },
  {
    prueba: (n) => n === "playstation 3",
    icono: playstation3,
    nombre: "PlayStation 3",
    className:
      "flex h-6 min-w-8 px-2 py-4 items-center justify-center rounded-md bg-black",
  },
  {
    prueba: (n) => n === "playstation 2",
    icono: playstation2,
    nombre: "PlayStation 2",
    className:
      "flex h-6 min-w-8 px-2 py-4 items-center justify-center rounded-md bg-black",
  },
  {
    prueba: (n) => n === "playstation",
    icono: playstation,
    nombre: "PlayStation",
    className:
      "flex h-6 min-w-8 px-2 py-4 items-center justify-center rounded-md bg-gray-700",
  },
  {
    prueba: (n) => n === "xbox",
    icono: xbox,
    nombre: "Xbox",
    className:
      "flex h-6 min-w-8 px-2 py-4 items-center justify-center rounded-md bg-black",
  },
  {
    prueba: (n) => n === "xbox 360",
    icono: xbox360,
    nombre: "Xbox 360",
    className:
      "flex h-6 min-w-8 px-2 py-4 items-center justify-center rounded-md bg-gray-300",
  },
  {
    prueba: (n) => n === "xbox one",
    icono: xboxone,
    nombre: "Xbox One",
    className:
      "flex h-6 min-w-8 px-2 py-4 items-center justify-center rounded-md bg-[#0F780F]",
  },
  {
    // n ya viene en minúsculas: cubre S|X, X|S, Series X y Series S.
    prueba: (n) => n.includes("xbox series"),
    icono: xboxseries,
    nombre: "Xbox Series",
    className:
      "flex h-6 min-w-8 px-2 py-4 items-center justify-center rounded-md invert bg-[#F089F0]",
  },
  {
    prueba: (n) => n === "nintendo switch",
    icono: nintendoSwitch,
    nombre: "Nintendo Switch",
    className:
      "flex h-6 min-w-8 px-2 py-4 items-center justify-center rounded-md bg-red-600",
  },
  {
    prueba: (n) => n === "nintendo switch 2",
    icono: nintendoSwitch2,
    nombre: "Nintendo Switch 2",
    className:
      "flex h-6 min-w-8 px-2 py-4 items-center justify-center rounded-md bg-red-600",
  },
  {
    prueba: (n) =>
      n.includes("nintendo") ||
      n.includes("wii") ||
      n.includes("game boy") ||
      n.includes("gamecube"),
    icono: nintendo,
    nombre: "Nintendo",
    className:
      "flex h-6 min-w-8 px-2 py-4 items-center justify-center rounded-md bg-red-600",
  },
  {
    prueba: (n) => n === "pc" || n.includes("windows"),
    icono: pc,
    nombre: "PC",
    className:
      "flex h-6 min-w-8 px-2 py-4 items-center justify-center rounded-md bg-cyan-600",
  },
  {
    prueba: (n) =>
      n.includes("mac") || n.includes("ios") || n.includes("apple"),
    icono: apple,
    nombre: "Apple",
    className: "text-zinc-200",
  },
  {
    prueba: (n) => n.includes("android"),
    icono: android,
    nombre: "Android",
    className: "text-lime-300",
  },
  {
    prueba: (n) => n.includes("mobile") || n.includes("celular"),
    icono: mobile,
    nombre: "Móvil",
    className: "text-slate-300",
  },
  {
    prueba: (n) => n.includes("linux") || n.includes("steam"),
    icono: pc,
    nombre: "PC",
    className: "text-cyan-200",
  },
];

export interface InfoPlataforma {
  icono: string | null;
  nombre: string;
  className: string;
}

/** Devuelve el icono y las clases de estilo de una plataforma. */
export function infoPlataforma(plataforma: string): InfoPlataforma {
  const n = normalizar(plataforma);
  if (n) {
    for (const regla of reglas) {
      if (regla.prueba(n)) {
        return {
          icono: regla.icono,
          nombre: regla.nombre,
          className: regla.className,
        };
      }
    }
  }
  return { icono: null, nombre: plataforma, className: "" };
}

export function iconoPlataforma(plataforma: string): string | null {
  return infoPlataforma(plataforma).icono;
}

interface FilaPlataforma {
  nombre: string;
}

/** Devuelve el listado guardado en Supabase (o el respaldo local). */
export async function obtenerPlataformas(): Promise<string[]> {
  if (!supabase) return [...PLATAFORMAS_RAWG];

  const { data, error } = await supabase
    .from("plataformas")
    .select("nombre")
    .order("orden", { ascending: true })
    .order("nombre", { ascending: true })
    .returns<FilaPlataforma[]>();

  if (error) {
    // Si aún no se ejecutó la migración, seguimos con el respaldo local.
    if (error.code === "42P01") return [...PLATAFORMAS_RAWG];
    throw new Error(`No se pudieron cargar las plataformas: ${error.message}`);
  }

  const nombres = (data ?? []).map((fila) => fila.nombre).filter(Boolean);
  return nombres.length > 0 ? nombres : [...PLATAFORMAS_RAWG];
}

/**
 * Trae los nombres que RAWG expone ahora mismo y los guarda en Supabase.
 * Las escrituras las autoriza la política RLS con public.es_admin().
 */
export async function sincronizarPlataformasConRawg(): Promise<number> {
  const nombres = await obtenerPlataformasRawg();
  if (!supabase) return nombres.length;

  const filas = nombres.map((nombre, indice) => ({
    nombre,
    orden: indice + 1,
  }));
  const { error } = await supabase
    .from("plataformas")
    .upsert(filas, { onConflict: "nombre" });

  if (error) {
    throw new Error(`No se pudieron guardar las plataformas: ${error.message}`);
  }
  return nombres.length;
}

const ALIASES: Record<string, string> = {
  "xbox series s|x": "Xbox Series S|X",
  "xbox series x|s": "Xbox Series S|X",
  "xbox series s/x": "Xbox Series S|X",
  "xbox series x/s": "Xbox Series S|X",
  "xbox series x": "Xbox Series X",
  "xbox series s": "Xbox Series S",
  ps5: "PlayStation 5",
  ps4: "PlayStation 4",
  "mac os": "macOS",
  mac: "macOS",
  "gameboy advance": "Game Boy Advance",
};

/**
 * Busca la plataforma del listado que coincide con el nombre que devuelve RAWG.
 * Devuelve '' si no hay correspondencia para dejar que el admin la elija.
 */
export function resolverPlataforma(
  valor: string,
  plataformas: string[],
): string {
  const buscado = normalizar(valor);
  if (!buscado) return "";

  const objetivo = ALIASES[buscado] ?? valor;
  const objetivoNormalizado = normalizar(objetivo);

  const exacta = plataformas.find(
    (nombre) => normalizar(nombre) === objetivoNormalizado,
  );
  if (exacta) return exacta;

  const parecida = plataformas.find((nombre) => {
    const n = normalizar(nombre);
    return n.includes(objetivoNormalizado) || objetivoNormalizado.includes(n);
  });
  return parecida ?? "";
}
