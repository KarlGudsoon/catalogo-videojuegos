-- Parte 6: cantidad de stock + disponibilidad automática (solo disponible/agotado).
-- Ejecutar en el SQL Editor de Supabase.

-- 1) Cantidad
alter table public.juegos
  add column if not exists cantidad integer not null default 0;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'juegos_cantidad_check'
      and conrelid = 'public.juegos'::regclass
  ) then
    alter table public.juegos
      add constraint juegos_cantidad_check check (cantidad >= 0);
  end if;
end $$;

-- Backfill: los reservados/disponibles pasan a 1, los agotados a 0.
update public.juegos
set cantidad = case
  when disponibilidad::text = 'agotado' then 0
  else 1
end;

-- 2) Normalizar disponibilidad y eliminar el valor "reservado" del enum.
update public.juegos
set disponibilidad = 'disponible'
where disponibilidad::text = 'reservado';

do $$
begin
  if exists (
    select 1
    from pg_type t
    join pg_enum e on e.enumtypid = t.oid
    where t.typname = 'disponibilidad' and e.enumlabel = 'reservado'
  ) then
    alter type public.disponibilidad rename to disponibilidad_old;
    create type public.disponibilidad as enum ('disponible', 'agotado');

    alter table public.juegos
      alter column disponibilidad drop default,
      alter column disponibilidad type public.disponibilidad using (
        case
          when disponibilidad::text = 'agotado' then 'agotado'::public.disponibilidad
          else 'disponible'::public.disponibilidad
        end
      ),
      alter column disponibilidad set default 'disponible';

    drop type public.disponibilidad_old;
  end if;
end $$;

-- 3) Sincronización automática: la cantidad manda.
create or replace function public.sincronizar_disponibilidad_juego()
returns trigger
language plpgsql
as $$
begin
  new.disponibilidad := case
    when coalesce(new.cantidad, 0) > 0 then 'disponible'::public.disponibilidad
    else 'agotado'::public.disponibilidad
  end;
  return new;
end;
$$;

drop trigger if exists trg_sincronizar_disponibilidad_juego on public.juegos;
create trigger trg_sincronizar_disponibilidad_juego
before insert or update of cantidad, disponibilidad on public.juegos
for each row execute function public.sincronizar_disponibilidad_juego();

-- Reaplicar por si hubiera filas inconsistentes.
update public.juegos
set disponibilidad = case
  when cantidad > 0 then 'disponible'::public.disponibilidad
  else 'agotado'::public.disponibilidad
end;
