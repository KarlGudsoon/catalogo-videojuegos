import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/**
 * Cliente público de Supabase. Solo se usa la publishable key: el control de
 * acceso lo hacen las políticas RLS, nunca un secreto en el navegador.
 */
export const supabase: SupabaseClient | null =
  url && publishableKey ? createClient(url, publishableKey) : null;

export const usandoSupabase = supabase !== null;
