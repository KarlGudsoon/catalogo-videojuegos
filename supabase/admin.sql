-- Parte 4: perfiles, rol de administrador y función de comprobación.
-- Ejecutar en el SQL Editor de Supabase. Se puede volver a ejecutar.

create table if not exists public.perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  rol text not null default 'usuario' check (rol in ('usuario', 'admin')),
  creado_en timestamptz not null default now()
);

alter table public.perfiles enable row level security;

drop policy if exists "Leer propio perfil" on public.perfiles;
create policy "Leer propio perfil"
  on public.perfiles
  for select
  to authenticated
  using (auth.uid() = id);

-- Cada usuario nuevo recibe un perfil con rol 'usuario'.
create or replace function public.crear_perfil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.perfiles (id, rol) values (new.id, 'usuario')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.crear_perfil();

-- La usa el frontend para saber si muestra el panel y, más adelante,
-- la usarán las políticas RLS de escritura en la Parte 5.
create or replace function public.es_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.perfiles
    where id = auth.uid() and rol = 'admin'
  );
$$;

grant execute on function public.es_admin() to anon, authenticated;

-- Para convertir en administrador a un usuario ya creado, ejecuta:
--
-- insert into public.perfiles (id, rol)
-- values ('UUID_DEL_USUARIO', 'admin')
-- on conflict (id) do update set rol = 'admin';
--
-- El UUID se ve en Supabase > Authentication > Users.
