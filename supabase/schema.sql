-- Catálogo de videojuegos: esquema inicial (Parte 2)
-- Ejecutar una sola vez en el SQL Editor de Supabase.

create type public.disponibilidad as enum ('disponible', 'agotado', 'reservado');
create type public.condicion as enum ('nuevo', 'usado');

create table public.juegos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  titulo text not null,
  descripcion text not null default '',
  genero text not null default '',
  plataforma text not null default '',
  desarrollador text not null default '',
  anio integer not null default 0,
  precio numeric(10, 2) not null check (precio >= 0),
  disponibilidad public.disponibilidad not null default 'disponible',
  colores text[] not null default '{}',
  caratula text,
  fecha_registro timestamptz not null default now(),
  condicion public.condicion not null default 'nuevo'
);

alter table public.juegos enable row level security;

-- Cualquier visitante puede leer el catálogo. Las escrituras se añadirán
-- cuando se implemente el panel de administración (Partes 4 y 5).
create policy "Lectura pública del catálogo"
  on public.juegos
  for select
  to anon, authenticated
  using (true);
