import { MAX_ARCHIVO_MB } from '@cvmaster/shared'
import type { RequestHandler } from 'express'
import multer from 'multer'
import { ErrorApi } from './errores.ts'

const carga = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_ARCHIVO_MB * 1024 * 1024, files: 1, fields: 0, parts: 1 },
}).single('archivo')

/** Recibe un único archivo en el campo `archivo` (multipart) y lo deja en req.file. */
export const recibirArchivo: RequestHandler = (req, res, next) => {
  carga(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      return next(err.code === 'LIMIT_FILE_SIZE'
        ? new ErrorApi(413, `El archivo supera los ${MAX_ARCHIVO_MB} MB`)
        : new ErrorApi(400, 'Envía un solo archivo'))
    }
    if (err) return next(err)
    if (!req.file?.size) return next(new ErrorApi(400, 'No llegó ningún archivo'))
    next()
  })
}

/**
 * Tipo real según los primeros bytes; no se confía en lo que declara el navegador.
 * Solo PDF e imágenes de mapa de bits (sin SVG, que puede llevar código).
 */
export function detectarTipo(b: Buffer): string | null {
  const hay = (desde: number, texto: string) => b.subarray(desde, desde + texto.length).toString('latin1') === texto
  if (hay(0, '%PDF-')) return 'application/pdf'
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  if (hay(0, '\x89PNG\r\n\x1a\n')) return 'image/png'
  if (hay(0, 'GIF87a') || hay(0, 'GIF89a')) return 'image/gif'
  if (hay(0, 'RIFF') && hay(8, 'WEBP')) return 'image/webp'
  if (hay(0, 'BM')) return 'image/bmp'
  if (hay(0, 'II*\0') || hay(0, 'MM\0*')) return 'image/tiff'
  if (hay(4, 'ftyp')) {
    const marca = b.subarray(8, 12).toString('latin1')
    if (marca === 'avif' || marca === 'avis') return 'image/avif'
    if (['heic', 'heix', 'hevc', 'heim', 'heis', 'mif1', 'msf1'].includes(marca)) return 'image/heic'
  }
  return null
}

/** Nombre original sin rutas ni caracteres de control, para mostrarlo y descargarlo. */
export function nombreSeguro(original: string) {
  // multer entrega el nombre como latin1; se recupera el UTF-8
  const utf8 = Buffer.from(original, 'latin1').toString('utf8')
  // eslint-disable-next-line no-control-regex
  const limpio = utf8.split(/[\\/]/).pop()!.replace(/[\x00-\x1f\x7f"]/g, '').trim()
  return limpio.slice(-150) || 'documento'
}
