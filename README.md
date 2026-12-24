# Catálogo de videojuegos

Proyecto de ejemplo para un catálogo de tienda: cualquier persona puede consultar
los juegos, el precio y la disponibilidad. El acceso de administración se construye
por partes.

## Estado actual: preparado para despliegue

- Vite + React + TypeScript + Tailwind CSS v4
- React Router (`/` y `/juegos/:slug`)
- 20 juegos de ejemplo en `src/data/juegos.ts`
- Precios formateados en pesos chilenos (CLP) y badge de disponibilidad
- Lectura del catálogo desde Supabase, con datos locales como modo demostración
- Política RLS de lectura pública; escrituras de juegos/galería solo para admins
- View transitions de React: la carátula, el título y el precio viajan del catálogo al detalle
- Búsqueda por texto y filtros por género, plataforma y disponibilidad
- Login con Supabase Auth, sesión persistente y rol de administrador en la BD
- CRUD de juegos en `/admin` con subida de portada y galería a Cloudflare R2
- Stock por juego (`cantidad`) visible en detalle y editable en admin
- Descuento rápido (-1) desde la tabla admin; disponibilidad sincronizada automáticamente (`cantidad > 0` = disponible, `0` = agotado)
- Autocompletado de datos por título desde RAWG (vía Worker/admin, sin exponer la key)
- Plataformas guardadas en Supabase y seleccionables en el admin (sincronizables con RAWG)
- Fecha de registro por juego (`fecha_registro`) y orden configurable en la tabla admin
- Condición `nuevo` / `usado` por juego, editable en admin y filtrable en el catálogo
- Botón de contacto por WhatsApp en la ficha, con número configurable en `/admin`
- Pulido UI/accesibilidad: enlace “saltar al contenido”, foco visible consistente,
  estados de carga/error/vacío más claros, mejor maquetado responsive, etiquetas/ARIA
  en formularios y avisos, y detalles de galería/portadas más accesibles

## Puesta en marcha con Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En el SQL Editor, ejecuta `supabase/schema.sql`, `supabase/seed.sql`,
   `supabase/admin.sql`, `supabase/parte5.sql`, `supabase/parte6_cantidad.sql`,
   `supabase/parte7_plataformas.sql`, `supabase/parte8_fecha_registro.sql`,
   `supabase/parte9_condicion.sql` y `supabase/parte10_whatsapp.sql`.
3. Copia `.env.example` a `.env.local` y completa:

```bash
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

4. Para usar el panel admin con imágenes, copia `.dev.vars.example` a
   `.dev.vars` con las mismas credenciales de Supabase y crea el bucket R2:

```bash
npx wrangler r2 bucket create catalogo-caratulas
```

5. (Opcional, recomendado) agrega tu API key gratuita de RAWG en `.dev.vars` para
   usar el autocompletado del admin:

```bash
RAWG_API_KEY=tu_api_key_rawg
```

   La key se obtiene gratis en https://rawg.io/apidocs y **solo** la usa el Worker
   (nunca se expone al navegador).

6. Desarrollo local (frontend + Worker R2):
   - terminal 1: `npm run dev:worker`
   - terminal 2: `npm run dev:app`

   `npm run dev:app` hace proxy de `/api` y `/media` al Worker (`127.0.0.1:8787`).

7. Si las variables de Supabase están vacías, la app usa los datos locales y
   muestra un aviso (sin admin real).

La publishable key es pública y está diseñada para el navegador: el control de
acceso lo hacen las políticas RLS. La secret key (`sb_secret_...`) **nunca** se
debe poner en el frontend.

## Imágenes con Cloudflare R2 (Parte 5)

Las imágenes **no** se guardan en Supabase: se suben a un bucket R2 desde el
panel admin.

- El Worker (`worker/index.ts`) expone:
  - `POST /api/admin/imagenes` (multipart, solo admin)  sube a R2 y devuelve URL/ruta.
  - `DELETE /api/admin/imagenes` (solo admin)  borra el objeto.
  - `GET /media/*`  sirve la imagen desde R2 con caché larga.
- La autorización se hace con el JWT de Supabase del usuario y la función
  `public.es_admin()`; no se usa `service_role` ni claves S3 en el navegador.
- En la BD se guarda `caratula`/`caratula_ruta` y la tabla `juego_imagenes` para
  la galería (opcional, sin mínimo).
- El bucket configurado en `wrangler.json` se llama `catalogo-caratulas`. Cámbialo
  si usas otro nombre.

### Optimización antes de subir

`src/lib/optimizarImagen.ts` reduce las fotos en el navegador, antes del envío:

- Lado mayor máximo: **1200 px** (mantiene la proporción, no recorta).
- Formato: **WebP** con calidad **0.72**; si el navegador no lo soporta, usa JPEG.
- Respeta la rotación EXIF de fotos tomadas con el celular y elimina metadatos.
- El panel admin muestra el tamaño antes/después y el porcentaje ahorrado.
- Se optimizan la portada y la galería subidas desde el formulario. **No** se
  tocan las portadas importadas desde RAWG: ya llegan redimensionadas.
- Formatos aceptados: JPG, PNG, WebP y AVIF. **HEIC no es compatible**: configura
  la cámara del iPhone en JPEG/Compatible o convierte la foto antes.
- Las imágenes que ya estaban en R2 no se reprocesan automáticamente.
- El Worker mantiene su límite de 5 MB por archivo como red de seguridad.

## Stock y disponibilidad

- Cada juego tiene `cantidad` (entero >= 0).
- La disponibilidad se sincroniza automáticamente:
  - `cantidad > 0` => `disponible`
  - `cantidad === 0` => `agotado`
- En `/admin` puedes editar la cantidad en el formulario y también descontar rápido
  con `-1` desde la tabla.
- En la ficha `/juegos/:slug` se muestra la cantidad disponible.

## Autocompletado con RAWG

En el formulario admin hay un buscador “Autocompletar con RAWG”:

- busca por título usando un endpoint del Worker (`/api/admin/juegos/buscar`);
- al seleccionar un resultado carga detalles (`/api/admin/juegos/rawg/:id`) y rellena
  título, descripción, género, plataforma, desarrollador y año;
- traduce el género de RAWG al español con un mapa estático (si no hay traducción, deja el original);
- importa solo la **portada** desde RAWG a R2 (no la galería) y la deja lista en el formulario;
- precio y cantidad se mantienen manuales;
- la API key de RAWG se guarda como secreto del Worker (`RAWG_API_KEY`), no en el frontend.

## Plataformas

- `supabase/parte7_plataformas.sql` crea la tabla `public.plataformas` con los
  nombres que expone RAWG, lectura pública y escrituras solo para admins.
- En `/admin`, el campo Plataforma es un `select` cargado desde esa tabla. Si se
  autocompleta desde RAWG, se elige automáticamente la opción equivalente.
- El botón “Sincronizar plataformas con RAWG” consulta `GET /api/admin/plataformas/rawg`
  (Worker, con la key oculta) y actualiza la tabla. Requiere `RAWG_API_KEY`.
- Si aún no se ejecutó la migración o no hay Supabase, se usa la lista local de
  `src/data/plataformas.ts`, así que el formulario sigue funcionando.

## Fecha de registro

- `supabase/parte8_fecha_registro.sql` añade `juegos.fecha_registro`
  (`timestamptz not null default now()`). No hay que enviarla desde el admin:
  la base de datos la pone al insertar y no se modifica al editar.
- Los juegos que ya existían antes de la migración muestran la fecha en que se
  ejecutó el SQL, porque antes no se guardaba ese dato.
- En `/admin` hay una columna “Registro” y un selector de orden:
  **Más recientes** (por defecto), **Más antiguos** y **Título A-Z**.
- Si no hay fecha (modo demo o migración pendiente), esos juegos se agrupan al
  final y se ordenan por título.

## Condición (nuevo / usado)

- `supabase/parte9_condicion.sql` crea el enum `public.condicion` y añade
  `juegos.condicion` con valor por defecto `'nuevo'`. Los juegos existentes
  quedan como **Nuevo** al ejecutar la migración.
- Es independiente de `cantidad` y `disponibilidad`: no altera el trigger de
  stock.
- En `/admin` se selecciona en el formulario y se muestra en una columna de la
  tabla; el buscador del panel también encuentra “Nuevo” y “Usado”.
- En el catálogo hay filtro **Condición** y etiqueta en tarjetas y fichas.
- Si aún no se ejecutó el SQL, la app sigue funcionando con `'nuevo'` como
  valor de respaldo.

## Contacto por WhatsApp

- `supabase/parte10_whatsapp.sql` crea `public.ajustes`, una tabla de una sola
  fila con el teléfono de contacto: lectura pública y escrituras solo para
  administradores (`public.es_admin()`).
- En `/admin` hay una sección **Contacto / WhatsApp** donde se guarda un número
  único para todo el catálogo. Se normaliza a solo dígitos con código de país
  (ejemplo: `56912345678`, sin `+`, espacios ni guiones; 8 a 15 dígitos).
  Dejarlo vacío oculta el botón.
- En `/juegos/:slug` aparece **«Consultar por WhatsApp»** solo si el juego está
  disponible (`cantidad > 0`) y hay teléfono configurado. Abre
  `https://wa.me/<número>?text=...` en una pestaña nueva con el mensaje
  prellenado: `Hola, me interesa [Título] — [Plataforma], [Condición], $[precio]. ¿Está disponible?`
- Ten en cuenta que el número queda visible para quien abre el enlace `wa.me`;
  es inherente al botón de WhatsApp.
- Si la migración aún no se ejecutó, la ficha carga normalmente y el botón
  permanece oculto.

## Transiciones entre catálogo y detalle

Se usa `<ViewTransition>` de React 19.3. El contenido de la ruta está dentro de
una transición persistente en `src/App.tsx`, y la carátula, el título y el
precio comparten nombre (`src/lib/transiciones.ts`) entre la tarjeta y la ficha.
Al pulsar un juego, la imagen y esos datos se expanden suavemente hasta su
tamaño en el detalle; el resto de la ficha aparece con un fundido. Al volver,
hacen el camino inverso.

`Juego.caratula` y la galería usan URLs servidas por `/media/*` (R2). La
transición se mantiene igual porque envuelve al contenedor de portada.

Las capturas de la ficha abren un visor en la misma página
(`src/components/VisorImagenes.tsx`), sin pestañas nuevas: imagen a pantalla
completa, flechas, contador, `Escape`, teclas `←`/`→` y deslizamiento táctil.

`src/components/GestorScroll.tsx` corrige el scroll de navegación: las páginas de
detalle/admin/login abren arriba y el catálogo conserva la posición al volver
(los filtros ya se mantenían con `useFiltros`).

Las animaciones se desactivan con `prefers-reduced-motion`.

## Búsqueda y filtros

El panel de filtros está en `src/components/Filtros.tsx` y la lógica en
`src/lib/filtros.ts`. La búsqueda ignora mayúsculas y acentos y mira título,
desarrollador, género y plataforma. Los filtros se combinan entre sí con `AND`,
y las opciones de género y plataforma se calculan a partir de los juegos
cargados. Todo se aplica en el navegador, sin consultas extra a Supabase.

Los filtros se conservan al abrir un juego y volver al catálogo. Hay un botón
“Limpiar filtros” y un estado vacío cuando no hay resultados.

## Autenticación y roles

Hay una ruta pública `/login` y una ruta protegida `/admin`. La sesión la gestiona
Supabase Auth (localStorage) y `src/hooks/useAuth.tsx` la expone a toda la app.
El formulario usa React Hook Form + Zod y muestra los errores de Supabase
traducidos.

El rol **no** se guarda en el cliente: `src/lib/auth.ts` llama a la función
`public.es_admin()` de la base de datos. Mientras se comprueba, la ruta muestra
un skeleton; si no hay sesión redirige a `/login`, y si la cuenta no es admin
muestra “Sin permisos”. La cabecera solo enseña “Panel admin” a los admin.

Para crear el primer administrador:

1. En Supabase > Authentication > Users, crea un usuario (o regístralo desde la
   consola) y copia su UUID.
2. En el SQL Editor ejecuta:

```sql
insert into public.perfiles (id, rol)
values ('UUID_DEL_USUARIO', 'admin')
on conflict (id) do update set rol = 'admin';
```

3. Entra en `/login` con ese correo y contraseña. Deberías ver “Panel admin” en
   la cabecera.

Si no se ejecuta `supabase/admin.sql`, el login funciona pero nadie tendrá rol
de admin: la llamada a `es_admin` falla y se trata como `false`.

El panel `/admin` permite crear, editar y eliminar juegos. Al guardar, sube la
portada y la galería a R2 y luego guarda las rutas en Supabase. Las políticas
RLS de `parte5.sql` impiden escrituras a quien no sea admin aunque use la consola.

## Comandos

```bash
npm install
npm run dev:app     # frontend Vite (proxy /api y /media -> worker)
npm run dev:worker  # Worker local con R2 (wrangler dev, puerto 8787)
npm run build       # comprobación de tipos + dist/
npm run preview     # wrangler dev sirviendo dist/ (puerto 4173)
npm run deploy:check # build + wrangler deploy --dry-run
npm run deploy      # build + wrangler deploy
```

## Estructura

```
src/
  components/     Layout, JuegoCard, Portada, DisponibilidadBadge, CondicionBadge, BotonWhatsapp, Filtros, Plataforma, GestorScroll, VisorImagenes
  data/juegos.ts       tipos y datos de ejemplo
  data/plataformas.ts  respaldo local de plataformas RAWG
  hooks/          useJuegos, useFiltros y useAuth (sesión + rol)
  lib/            supabase, ajustes, whatsapp, datos, auth, imágenes R2, optimización de imágenes, RAWG, plataformas, slug, formateo, filtros
  pages/          Catalogo, DetalleJuego, Login y Admin (CRUD)
  App.tsx         rutas, proveedor de auth y transición persistente
worker/
  index.ts        API admin de imágenes/RAWG/plataformas + entrega /media/* desde R2
supabase/
  schema.sql      tabla juegos + RLS (incluye caratula)
  seed.sql        20 juegos de ejemplo
  caratula.sql    migración opcional para proyectos ya creados
  admin.sql       perfiles, rol de admin y función es_admin()
  parte5.sql      galería, caratula_ruta y políticas RLS de escritura
  parte6_cantidad.sql stock/cantidad y disponibilidad automática
  parte7_plataformas.sql tabla de plataformas RAWG + RLS
  parte8_fecha_registro.sql fecha de alta + índice para ordenar
  parte9_condicion.sql    condición nuevo/usado + índice
  parte10_whatsapp.sql    tabla de ajustes con teléfono de WhatsApp + RLS
wrangler.json     Worker + static assets + binding R2
```

## Despliegue (Parte 7 del plan original)

La app se publica como **un solo Worker** de Cloudflare: los Static Assets sirven
el frontend y el Worker atiende `/api/*` y `/media/*` (`run_worker_first` en
`wrangler.json`). Las rutas como `/juegos/:slug` funcionan con recarga directa
gracias a `not_found_handling: "single-page-application"`.

> Los archivos `supabase/parte*.sql` siguen siendo migraciones de funcionalidad;
> esta sección es la etapa de publicación del plan original.

### 1. Supabase

Ejecuta en el SQL Editor, en este orden:

```text
schema.sql → seed.sql → admin.sql → parte5.sql → parte6_cantidad.sql
           → parte7_plataformas.sql → parte8_fecha_registro.sql
           → parte9_condicion.sql → parte10_whatsapp.sql
```

Crea el usuario administrador con el SQL indicado en `admin.sql`.

### 2. Cloudflare

```bash
npx wrangler login
npx wrangler r2 bucket create catalogo-caratulas
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_PUBLISHABLE_KEY
npx wrangler secret put RAWG_API_KEY
```

- El bucket ya está declarado en `wrangler.json` como binding `BUCKET`. Si usas
  otro nombre, cambia `bucket_name`.
- `.dev.vars` solo aplica a `wrangler dev`; en producción los valores se ponen
  como secretos del Worker.
- `RAWG_API_KEY` es necesario solo para el autocompletado.

### 3. Variables del frontend

Antes de publicar, `.env.local` debe contener:

```bash
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Vite las hornea en `dist/` durante `npm run build`.

### 4. Verificar y publicar

```bash
npm run deploy:check   # build + wrangler deploy --dry-run
npm run deploy         # build + wrangler deploy
```

`wrangler deploy` muestra la URL pública del Worker.

### 5. Comprobación rápida después de publicar

- `/` muestra el catálogo y `/juegos/<slug>` funciona con recarga directa.
- `/login` y `/admin` accesibles; el rol admin se valida contra Supabase.
- En `/admin`, subir una portada y comprobar que la URL `/media/...` responde.
- Si configuraste `RAWG_API_KEY`, probar “Buscar en RAWG” y el botón de
  sincronización de plataformas.
- En `/admin`, guardar el teléfono de WhatsApp y comprobar «Consultar por
  WhatsApp» en un juego disponible (y que no aparece en uno agotado).



