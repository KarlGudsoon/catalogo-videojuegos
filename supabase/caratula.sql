-- Migración opcional para proyectos que ya ejecutaron schema.sql.
-- Prepara la columna que usará Supabase Storage en la Parte 5.
-- La app funciona igual sin ella: detecta que falta y consulta sin carátula.
alter table public.juegos add column if not exists caratula text;
