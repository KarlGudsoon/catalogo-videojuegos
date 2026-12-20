/**
 * Nombres de los elementos compartidos entre el catálogo y el detalle.
 * Deben ser únicos en toda la app: en cada navegación solo está montado
 * un juego con un mismo slug.
 */
export const nombrePortada = (slug: string) => `vt-portada-${slug}`
export const nombreTitulo = (slug: string) => `vt-titulo-${slug}`
export const nombrePrecio = (slug: string) => `vt-precio-${slug}`
