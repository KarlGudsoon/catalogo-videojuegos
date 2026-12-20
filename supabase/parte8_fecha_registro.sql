-- Parte 8: fecha de registro de cada juego (momento en que se agregó).
-- Ejecutar en el SQL Editor de Supabase. Se puede volver a ejecutar.

alter table public.juegos
  add column if not exists fecha_registro timestamptz not null default now();

-- Los juegos que ya existían reciben la fecha de esta migración, porque no
-- había ningún campo que guardara su alta real. Los nuevos usan now().

create index if not exists juegos_fecha_registro_idx
  on public.juegos (fecha_registro desc);
