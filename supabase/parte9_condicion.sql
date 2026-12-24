-- Parte 9: condición de cada juego (nuevo / usado).
-- Ejecutar en el SQL Editor de Supabase. Se puede volver a ejecutar.

do $$
begin
  if not exists (
    select 1
    from pg_type
    where typname = 'condicion'
      and typnamespace = 'public'::regnamespace
  ) then
    create type public.condicion as enum ('nuevo', 'usado');
  end if;
end $$;

-- Los juegos que ya existían quedan como "nuevo"; los nuevos también por defecto.
alter table public.juegos
  add column if not exists condicion public.condicion not null default 'nuevo';

create index if not exists juegos_condicion_idx
  on public.juegos (condicion);
