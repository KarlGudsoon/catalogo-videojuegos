-- Parte 5: galería de imágenes, soporte R2 y políticas de escritura admin.
-- Ejecutar en el SQL Editor de Supabase.

-- Portada: guardamos la ruta del objeto en R2 para poder borrarlo al reemplazar.
alter table public.juegos
  add column if not exists caratula_ruta text;

-- Galería de imágenes extra del juego.
create table if not exists public.juego_imagenes (
  id uuid primary key default gen_random_uuid(),
  juego_id uuid not null references public.juegos(id) on delete cascade,
  url text not null,
  ruta text not null,
  orden integer not null default 0,
  alt text not null default '',
  creada_en timestamptz not null default now()
);

create index if not exists juego_imagenes_juego_orden_idx
  on public.juego_imagenes (juego_id, orden);

alter table public.juego_imagenes enable row level security;

-- Lectura pública (catálogo).
drop policy if exists "Lectura pública de imágenes" on public.juego_imagenes;
create policy "Lectura pública de imágenes"
  on public.juego_imagenes
  for select
  to anon, authenticated
  using (true);

-- Escrituras solo para administradores. La función public.es_admin() viene de
-- supabase/admin.sql y comprueba el rol en la base de datos.
drop policy if exists "Admin inserta juegos" on public.juegos;
create policy "Admin inserta juegos"
  on public.juegos for insert
  to authenticated
  with check (public.es_admin());

drop policy if exists "Admin actualiza juegos" on public.juegos;
create policy "Admin actualiza juegos"
  on public.juegos for update
  to authenticated
  using (public.es_admin())
  with check (public.es_admin());

drop policy if exists "Admin borra juegos" on public.juegos;
create policy "Admin borra juegos"
  on public.juegos for delete
  to authenticated
  using (public.es_admin());

drop policy if exists "Admin inserta imágenes" on public.juego_imagenes;
create policy "Admin inserta imágenes"
  on public.juego_imagenes for insert
  to authenticated
  with check (public.es_admin());

drop policy if exists "Admin actualiza imágenes" on public.juego_imagenes;
create policy "Admin actualiza imágenes"
  on public.juego_imagenes for update
  to authenticated
  using (public.es_admin())
  with check (public.es_admin());

drop policy if exists "Admin borra imágenes" on public.juego_imagenes;
create policy "Admin borra imágenes"
  on public.juego_imagenes for delete
  to authenticated
  using (public.es_admin());
