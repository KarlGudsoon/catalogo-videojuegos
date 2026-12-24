-- Parte 10: número de WhatsApp configurable desde el panel admin.
-- Ejecutar en el SQL Editor de Supabase, después de admin.sql (usa public.es_admin()).
-- Se puede volver a ejecutar.

create table if not exists public.ajustes (
  id boolean primary key default true check (id),
  whatsapp text,
  actualizado_en timestamptz not null default now(),
  constraint ajustes_whatsapp_formato check (
    whatsapp is null
    or whatsapp = ''
    or (
      whatsapp ~ '^[+]?[0-9 ()-]+$'
      and length(regexp_replace(whatsapp, '[^0-9]', '', 'g')) between 8 and 15
    )
  )
);

-- Solo existe una fila de ajustes.
insert into public.ajustes (id)
values (true)
on conflict (id) do nothing;

alter table public.ajustes enable row level security;

-- El visitante necesita leer el teléfono para abrir el enlace wa.me.
drop policy if exists "Lectura pública de ajustes" on public.ajustes;
create policy "Lectura pública de ajustes"
  on public.ajustes
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admin inserta ajustes" on public.ajustes;
create policy "Admin inserta ajustes"
  on public.ajustes
  for insert
  to authenticated
  with check (public.es_admin());

drop policy if exists "Admin actualiza ajustes" on public.ajustes;
create policy "Admin actualiza ajustes"
  on public.ajustes
  for update
  to authenticated
  using (public.es_admin())
  with check (public.es_admin());

drop policy if exists "Admin borra ajustes" on public.ajustes;
create policy "Admin borra ajustes"
  on public.ajustes
  for delete
  to authenticated
  using (public.es_admin());
