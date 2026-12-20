-- Parte 7: catálogo de plataformas para el select del panel admin.
-- Ejecutar en el SQL Editor de Supabase, después de admin.sql (usa public.es_admin()).

create table if not exists public.plataformas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  orden integer not null default 0,
  creada_en timestamptz not null default now()
);

alter table public.plataformas enable row level security;

-- El catálogo público solo necesita leer los nombres.
drop policy if exists "Lectura pública de plataformas" on public.plataformas;
create policy "Lectura pública de plataformas"
  on public.plataformas
  for select
  to anon, authenticated
  using (true);

-- Solo los administradores pueden mantener el listado.
drop policy if exists "Admin inserta plataformas" on public.plataformas;
create policy "Admin inserta plataformas"
  on public.plataformas for insert
  to authenticated
  with check (public.es_admin());

drop policy if exists "Admin actualiza plataformas" on public.plataformas;
create policy "Admin actualiza plataformas"
  on public.plataformas for update
  to authenticated
  using (public.es_admin())
  with check (public.es_admin());

drop policy if exists "Admin borra plataformas" on public.plataformas;
create policy "Admin borra plataformas"
  on public.plataformas for delete
  to authenticated
  using (public.es_admin());

-- Nombres usados por RAWG (https://api.rawg.io/api/platforms).
-- Se puede volver a ejecutar: on conflict actualiza el orden sin duplicar.
insert into public.plataformas (nombre, orden) values
  ('PC', 1),
  ('PlayStation 5', 2),
  ('Xbox Series S|X', 3),
  ('Nintendo Switch', 4),
  ('PlayStation 4', 5),
  ('Xbox One', 6),
  ('macOS', 7),
  ('iOS', 8),
  ('Android', 9),
  ('Linux', 10),
  ('Web', 11),
  ('Nintendo Switch 2', 12),
  ('Xbox Series X', 13),
  ('Xbox Series S', 14),
  ('PlayStation 3', 15),
  ('PlayStation 2', 16),
  ('PlayStation', 17),
  ('PlayStation Vita', 18),
  ('PSP', 19),
  ('Xbox 360', 20),
  ('Xbox', 21),
  ('Nintendo Wii U', 22),
  ('Nintendo Wii', 23),
  ('Nintendo 3DS', 24),
  ('Nintendo DS', 25),
  ('Nintendo GameCube', 26),
  ('Nintendo 64', 27),
  ('Game Boy Advance', 28),
  ('Game Boy Color', 29),
  ('Game Boy', 30),
  ('Virtual Boy', 31),
  ('Sega Dreamcast', 32),
  ('Sega Saturn', 33),
  ('Sega Genesis', 34),
  ('Sega Master System', 35),
  ('Sega Game Gear', 36),
  ('Neo Geo', 37),
  ('Neo Geo Pocket Color', 38),
  ('Atari', 39),
  ('Atari 2600', 40),
  ('Atari 7800', 41),
  ('Atari 5200', 42),
  ('Commodore 64', 43),
  ('Commodore 128', 44),
  ('Amiga', 45),
  ('ZX Spectrum', 46),
  ('MSX', 47),
  ('Apple II', 48),
  ('3DO', 49),
  ('Atari Jaguar', 50),
  ('Atari Lynx', 51),
  ('PC Engine', 52),
  ('WonderSwan', 53),
  ('SteamOS', 54),
  ('Steam Deck', 55),
  ('Stadia', 56),
  ('GeForce Now', 57),
  ('PlayStation Now', 58),
  ('BlackBerry', 59),
  ('Windows Phone', 60),
  ('Symbian', 61),
  ('Ouya', 62)
on conflict (nombre) do update set orden = excluded.orden;
