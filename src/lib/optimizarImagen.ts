// Optimización en el navegador: las fotos del celular se reducen antes de
// subirlas a R2. Así se ahorra ancho de banda, espacio y tráfico saliente.

const LADO_MAXIMO = 1200
const CALIDAD = 0.72

const TIPOS_ACEPTADOS = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif'])

const EXTENSIONES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
}

export interface ResultadoOptimizacion {
  archivo: File
  bytesOriginales: number
  bytesOptimizados: number
}

interface ImagenCargada {
  fuente: CanvasImageSource
  ancho: number
  alto: number
  limpiar: () => void
}

function validarTipo(archivo: File): void {
  const extension = archivo.name.split('.').pop()?.toLowerCase() ?? ''

  if (extension === 'heic' || extension === 'heif' || archivo.type.startsWith('image/he')) {
    throw new Error(
      `${archivo.name}: HEIC no es compatible. Configura la cámara del celular en JPEG o usa JPG, PNG, WebP o AVIF.`,
    )
  }

  if (!TIPOS_ACEPTADOS.has(archivo.type)) {
    throw new Error(`Formato no soportado: ${archivo.name}. Usa JPG, PNG, WebP o AVIF.`)
  }
}

async function cargarImagen(archivo: File): Promise<ImagenCargada> {
  if (typeof createImageBitmap === 'function') {
    try {
      //Respeta la rotación guardada en los EXIF de las fotos del celular.
      const bitmap = await createImageBitmap(archivo, { imageOrientation: 'from-image' })
      return {
        fuente: bitmap,
        ancho: bitmap.width,
        alto: bitmap.height,
        limpiar: () => bitmap.close(),
      }
    } catch {
      // Algunos navegadores no soportan imageOrientation; probamos con <img>.
    }
  }

  const url = URL.createObjectURL(archivo)
  try {
    const imagen = new Image()
    imagen.src = url
    await imagen.decode()
    return {
      fuente: imagen,
      ancho: imagen.naturalWidth,
      alto: imagen.naturalHeight,
      limpiar: () => URL.revokeObjectURL(url),
    }
  } catch {
    URL.revokeObjectURL(url)
    throw new Error(`No se pudo leer ${archivo.name}. Usa JPG, PNG, WebP o AVIF.`)
  }
}

function convertir(canvas: HTMLCanvasElement, tipo: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('No se pudo optimizar la imagen.'))),
      tipo,
      CALIDAD,
    )
  })
}

export async function optimizarImagen(archivo: File): Promise<ResultadoOptimizacion> {
  validarTipo(archivo)
  const { fuente, ancho, alto, limpiar } = await cargarImagen(archivo)

  try {
    if (ancho <= 0 || alto <= 0) {
      throw new Error(`No se pudo leer ${archivo.name}.`)
    }

    const escala = Math.min(1, LADO_MAXIMO / Math.max(ancho, alto))
    const nuevoAncho = Math.max(1, Math.round(ancho * escala))
    const nuevoAlto = Math.max(1, Math.round(alto * escala))

    const canvas = document.createElement('canvas')
    canvas.width = nuevoAncho
    canvas.height = nuevoAlto
    const contexto = canvas.getContext('2d')
    if (!contexto) throw new Error('No se pudo optimizar la imagen.')

    contexto.imageSmoothingEnabled = true
    contexto.imageSmoothingQuality = 'high'
    contexto.drawImage(fuente, 0, 0, nuevoAncho, nuevoAlto)

    let tipoFinal = 'image/webp'
    let blob = await convertir(canvas, tipoFinal)

    if (blob.type !== tipoFinal) {
      // Si el navegador no genera WebP, exportamos JPEG sobre fondo blanco.
      contexto.fillStyle = '#ffffff'
      contexto.fillRect(0, 0, nuevoAncho, nuevoAlto)
      contexto.drawImage(fuente, 0, 0, nuevoAncho, nuevoAlto)
      tipoFinal = 'image/jpeg'
      blob = await convertir(canvas, tipoFinal)
    }

    const base = archivo.name.replace(/\.[^.]+$/, '').trim() || 'imagen'
    const optimizado = new File([blob], `${base}.${EXTENSIONES[tipoFinal]}`, {
      type: tipoFinal,
    })

    return {
      archivo: optimizado,
      bytesOriginales: archivo.size,
      bytesOptimizados: optimizado.size,
    }
  } finally {
    limpiar()
  }
}
