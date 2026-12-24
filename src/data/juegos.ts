export type Disponibilidad = 'disponible' | 'agotado'

export const etiquetasDisponibilidad: Record<Disponibilidad, string> = {
  disponible: 'Disponible',
  agotado: 'Agotado',
}

export type Condicion = 'nuevo' | 'usado'

export const etiquetasCondicion: Record<Condicion, string> = {
  nuevo: 'Nuevo',
  usado: 'Usado',
}

export interface ImagenJuego {
  id: string
  juegoId: string
  url: string
  /** Clave del objeto en R2; se usa para borrarlo al reemplazar. */
  ruta: string
  orden: number
  alt: string
}

export interface Juego {
  id: string
  slug: string
  titulo: string
  descripcion: string
  genero: string
  plataforma: string
  desarrollador: string
  anio: number
  precio: number
  /** Cantidad en stock. La disponibilidad se deriva de este valor. */
  cantidad: number
  disponibilidad: Disponibilidad
  /** Estado físico del ejemplar: nuevo o usado. */
  condicion: Condicion
  /** Par de colores para generar la portada de ejemplo. */
  colores: [string, string]
  /** URL pública de la portada (servida por /media o externa en demos). */
  caratula?: string | null
  /** Clave de la portada en R2. */
  caratulaRuta?: string | null
  /** Galería de capturas; se carga en el detalle/admin. */
  galeria?: ImagenJuego[]
  /** ISO de `fecha_registro`; ausente en datos demo o antes de la migración. */
  fechaRegistro?: string | null
}

function conDisponibilidad<
  T extends Omit<Juego, 'disponibilidad' | 'condicion'>,
>(juego: T): Juego {
  return {
    ...juego,
    disponibilidad: juego.cantidad > 0 ? 'disponible' : 'agotado',
    condicion: 'nuevo',
  }
}

export const juegos: Juego[] = [
  conDisponibilidad({
    id: '1',
    slug: 'the-legend-of-zelda-breath-of-the-wild',
    titulo: 'The Legend of Zelda: Breath of the Wild',
    descripcion:
      'Explora un mundo abierto lleno de ruinas, templos y secretos mientras intentas descubrir cómo salvar Hyrule del despertar del Rey Demonio.',
    genero: 'Acción y aventura',
    plataforma: 'Nintendo Switch',
    desarrollador: 'Nintendo',
    anio: 2017,
    precio: 59990,
    cantidad: 5,
    colores: ['#16a34a', '#065f46'],
  }),
  conDisponibilidad({
    id: '2',
    slug: 'hollow-knight',
    titulo: 'Hollow Knight',
    descripcion:
      'Un metroidvania atmosférico en el reino insectoide de Hallownest. Explora cuevas, derrota jefes y desvela la historia de un mundo olvidado.',
    genero: 'Metroidvania',
    plataforma: 'PC',
    desarrollador: 'Team Cherry',
    anio: 2017,
    precio: 14990,
    cantidad: 8,
    colores: ['#2563eb', '#1e3a8a'],
  }),
  conDisponibilidad({
    id: '3',
    slug: 'stardew-valley',
    titulo: 'Stardew Valley',
    descripcion:
      'Deja la ciudad y empieza una nueva vida en el campo: cultiva, cría animales, pesca y haz amigos en el pueblo de Pelican Town.',
    genero: 'Simulación',
    plataforma: 'PC',
    desarrollador: 'ConcernedApe',
    anio: 2016,
    precio: 14990,
    cantidad: 10,
    colores: ['#65a30d', '#365314'],
  }),
  conDisponibilidad({
    id: '4',
    slug: 'elden-ring',
    titulo: 'Elden Ring',
    descripcion:
      'Una epopeya de mundo abierto creada por FromSoftware y George R. R. Martin. Recorre Las Tierras Intermedias y transforma tu destino.',
    genero: 'Rol',
    plataforma: 'PlayStation 5',
    desarrollador: 'FromSoftware',
    anio: 2022,
    precio: 69990,
    cantidad: 0,
    colores: ['#b45309', '#78350f'],
  }),
  conDisponibilidad({
    id: '5',
    slug: 'cyberpunk-2077',
    titulo: 'Cyberpunk 2077',
    descripcion:
      'Un RPG de mundo abierto en la megalópolis de Night City. Encarna a V, un mercenario que busca un implante capaz de alterar la mente.',
    genero: 'Rol',
    plataforma: 'PC',
    desarrollador: 'CD Projekt Red',
    anio: 2020,
    precio: 49990,
    cantidad: 4,
    colores: ['#eab308', '#7e22ce'],
  }),
  conDisponibilidad({
    id: '6',
    slug: 'celeste',
    titulo: 'Celeste',
    descripcion:
      'Ayuda a Madeline a escalar la montaña Celeste en un plataformas exigente que aborda la ansiedad y la superación personal.',
    genero: 'Plataformas',
    plataforma: 'PC',
    desarrollador: 'Maddy Makes Games',
    anio: 2018,
    precio: 19990,
    cantidad: 6,
    colores: ['#db2777', '#4c1d95'],
  }),
  conDisponibilidad({
    id: '7',
    slug: 'hades',
    titulo: 'Hades',
    descripcion:
      'Escapa del inframundo en cada partida de este roguelike narrativo. Cada muerte revela nuevas conversaciones y caminos hacia la libertad.',
    genero: 'Roguelike',
    plataforma: 'PC',
    desarrollador: 'Supergiant Games',
    anio: 2020,
    precio: 24990,
    cantidad: 7,
    colores: ['#dc2626', '#7f1d1d'],
  }),
  conDisponibilidad({
    id: '8',
    slug: 'disco-elysium',
    titulo: 'Disco Elysium',
    descripcion:
      'Un detective amnésico investiga un asesinato en Revachol. Un RPG conversacional donde tus pensamientos son tan importantes como tus acciones.',
    genero: 'Rol',
    plataforma: 'PC',
    desarrollador: 'ZA/UM',
    anio: 2019,
    precio: 39990,
    cantidad: 1,
    colores: ['#0891b2', '#164e63'],
  }),
  conDisponibilidad({
    id: '9',
    slug: 'red-dead-redemption-2',
    titulo: 'Red Dead Redemption 2',
    descripcion:
      'Vive el ocaso del Oeste como Arthur Morgan, un forajido de la banda Van der Linde que intenta sobrevivir a un mundo que cambia.',
    genero: 'Acción y aventura',
    plataforma: 'PlayStation 4',
    desarrollador: 'Rockstar Games',
    anio: 2018,
    precio: 59990,
    cantidad: 3,
    colores: ['#a16207', '#451a03'],
  }),
  conDisponibilidad({
    id: '10',
    slug: 'portal-2',
    titulo: 'Portal 2',
    descripcion:
      'Resuelve puzles con el dispositivo de portales mientras GLaDOS te observa. Una secuela ingeniosa llena de humor y mecánicas memorables.',
    genero: 'Puzle',
    plataforma: 'PC',
    desarrollador: 'Valve',
    anio: 2011,
    precio: 9990,
    cantidad: 9,
    colores: ['#0d9488', '#134e4a'],
  }),
  conDisponibilidad({
    id: '11',
    slug: 'terraria',
    titulo: 'Terraria',
    descripcion:
      'Cava, construye y pelea en un mundo 2D infinito. Cada exploración trae nuevos materiales, enemigos y jefes que vencer.',
    genero: 'Aventura',
    plataforma: 'PC',
    desarrollador: 'Re-Logic',
    anio: 2011,
    precio: 9990,
    cantidad: 12,
    colores: ['#16a34a', '#14532d'],
  }),
  conDisponibilidad({
    id: '12',
    slug: 'factorio',
    titulo: 'Factorio',
    descripcion:
      'Construye y optimiza fábricas en un planeta alienígena. Diseña líneas de producción cada vez más complejas para lanzar tu cohete.',
    genero: 'Simulación',
    plataforma: 'PC',
    desarrollador: 'Wube Software',
    anio: 2020,
    precio: 34990,
    cantidad: 0,
    colores: ['#ca8a04', '#713f12'],
  }),
  conDisponibilidad({
    id: '13',
    slug: 'baldurs-gate-3',
    titulo: "Baldur's Gate 3",
    descripcion:
      'Reúne a tu grupo y viaja por Faerûn en una aventura de rol con decisiones que cambian la historia. Basado en Dungeons & Dragons.',
    genero: 'Rol',
    plataforma: 'PC',
    desarrollador: 'Larian Studios',
    anio: 2023,
    precio: 59990,
    cantidad: 5,
    colores: ['#7c3aed', '#3b0764'],
  }),
  conDisponibilidad({
    id: '14',
    slug: 'god-of-war',
    titulo: 'God of War',
    descripcion:
      'Kratos y su hijo Atreus recorren la Midgard nórdica en un viaje de redención lleno de mitología y combate intenso.',
    genero: 'Acción',
    plataforma: 'PlayStation 4',
    desarrollador: 'Santa Monica Studio',
    anio: 2018,
    precio: 49990,
    cantidad: 1,
    colores: ['#475569', '#0f172a'],
  }),
  conDisponibilidad({
    id: '15',
    slug: 'minecraft',
    titulo: 'Minecraft',
    descripcion:
      'Construye cualquier cosa en un mundo de bloques. Explora, sobrevive a la noche y crea desde una simple casa hasta ciudades enteras.',
    genero: 'Sandbox',
    plataforma: 'PC',
    desarrollador: 'Mojang Studios',
    anio: 2011,
    precio: 26950,
    cantidad: 15,
    colores: ['#4d7c0f', '#1a2e05'],
  }),
  conDisponibilidad({
    id: '16',
    slug: 'super-mario-odyssey',
    titulo: 'Super Mario Odyssey',
    descripcion:
      'Viaja por reinos llenos de secretos con Cappy, un sombrero que te permite poseer a tus enemigos y usar sus habilidades.',
    genero: 'Plataformas',
    plataforma: 'Nintendo Switch',
    desarrollador: 'Nintendo',
    anio: 2017,
    precio: 59990,
    cantidad: 4,
    colores: ['#dc2626', '#7f1d1d'],
  }),
  conDisponibilidad({
    id: '17',
    slug: 'undertale',
    titulo: 'Undertale',
    descripcion:
      'Un RPG subterráneo donde puedes elegir perdonar o derrotar a tus enemigos. Tus decisiones afectan a todos los personajes.',
    genero: 'Rol',
    plataforma: 'PC',
    desarrollador: 'Toby Fox',
    anio: 2015,
    precio: 9990,
    cantidad: 11,
    colores: ['#0f172a', '#334155'],
  }),
  conDisponibilidad({
    id: '18',
    slug: 'cuphead',
    titulo: 'Cuphead',
    descripcion:
      'Un plataformas de jefes con animación dibujada a mano estilo años 30. Precisión, ritmo y mucha paciencia para saldar una deuda.',
    genero: 'Plataformas',
    plataforma: 'Xbox One',
    desarrollador: 'Studio MDHR',
    anio: 2017,
    precio: 19990,
    cantidad: 0,
    colores: ['#f59e0b', '#7c2d12'],
  }),
  conDisponibilidad({
    id: '19',
    slug: 'outer-wilds',
    titulo: 'Outer Wilds',
    descripcion:
      'Un astronauta explora un sistema solar que se reinicia cada 22 minutos. La curiosidad es tu única herramienta para entender el universo.',
    genero: 'Exploración',
    plataforma: 'PC',
    desarrollador: 'Mobius Digital',
    anio: 2019,
    precio: 24990,
    cantidad: 6,
    colores: ['#d97706', '#1e293b'],
  }),
  conDisponibilidad({
    id: '20',
    slug: 'divinity-original-sin-2',
    titulo: 'Divinity: Original Sin 2',
    descripcion:
      'Un RPG táctico por turnos donde el fuego, el agua y la electricidad cambian el campo de batalla. Cada decisión tiene consecuencias.',
    genero: 'Rol',
    plataforma: 'PC',
    desarrollador: 'Larian Studios',
    anio: 2017,
    precio: 44990,
    cantidad: 2,
    colores: ['#0ea5e9', '#1e3a8a'],
  }),
]
