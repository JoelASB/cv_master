import { MAX_ARCHIVO_MB, type DocumentoMeta, type RolDocumento, type TipoItem } from '@cvmaster/shared'
import { useEffect, useState } from 'react'
import { api, useLista } from './api.ts'

export const ACEPTA = 'application/pdf,image/*'
export const useDocumentos = () => useLista<DocumentoMeta>('/documentos')

export type DocsItem = Partial<Record<RolDocumento, DocumentoMeta>>
export function docsDe(docs: DocumentoMeta[] | undefined, tipo: TipoItem, itemId: string): DocsItem {
  const r: DocsItem = {}
  for (const d of docs ?? []) if (d.tipo === tipo && d.itemId === itemId) r[d.rol] = d
  return r
}

export function validarArchivo(f: File) {
  if (f.type !== 'application/pdf' && !f.type.startsWith('image/')) return 'Elige un PDF o una imagen'
  if (f.type === 'image/svg+xml') return 'Las imágenes SVG no se aceptan; usa JPG o PNG'
  if (f.size > MAX_ARCHIVO_MB * 1024 * 1024) return `El archivo supera los ${MAX_ARCHIVO_MB} MB`
  return ''
}

// Cada documento tiene un id nuevo al reemplazarse, así que se puede guardar en memoria
const archivos = new Map<string, Promise<string>>()
/** URL local (blob:) del archivo completo. */
function urlArchivo(id: string) {
  let p = archivos.get(id)
  if (!p) {
    p = api.blob(`/documentos/${id}`).then((b) => URL.createObjectURL(b))
    p.catch(() => archivos.delete(id))
    archivos.set(id, p)
  }
  return p
}

/** Abre el documento en otra pestaña. La pestaña se abre antes de descargar para que el navegador no la bloquee. */
export async function abrirDocumento(d: DocumentoMeta) {
  const w = window.open('', '_blank')
  try {
    const url = await urlArchivo(d.id)
    if (w) w.location.href = url
    else location.assign(url)
  } catch (e) {
    w?.close()
    throw e
  }
}

const miniaturas = new Map<string, Promise<string>>()
/** Imagen pequeña para la tarjeta; de un PDF se dibuja la primera página. */
function urlMiniatura(d: DocumentoMeta) {
  let p = miniaturas.get(d.id)
  if (!p) {
    p = d.mime === 'application/pdf' ? urlArchivo(d.id).then(primeraPagina) : urlArchivo(d.id)
    p.catch(() => miniaturas.delete(d.id))
    miniaturas.set(d.id, p)
  }
  return p
}

async function primeraPagina(url: string) {
  // pdf.js pesa: solo se descarga cuando hay un PDF que mostrar
  const [pdfjs, { default: trabajador }] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')])
  pdfjs.GlobalWorkerOptions.workerSrc = trabajador
  const carga = pdfjs.getDocument({ url })
  const doc = await carga.promise
  try {
    const pagina = await doc.getPage(1)
    const base = pagina.getViewport({ scale: 1 })
    const viewport = pagina.getViewport({ scale: 640 / base.width })
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)
    await pagina.render({ canvas, viewport }).promise
    const img = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', 0.85))
    if (!img) throw new Error('No se pudo dibujar el PDF')
    return URL.createObjectURL(img)
  } finally {
    await carga.destroy()
  }
}

export function useMiniatura(d?: DocumentoMeta) {
  const [estado, setEstado] = useState<{ id?: string; url?: string; error?: boolean }>({})
  useEffect(() => {
    if (!d) return
    let vigente = true
    urlMiniatura(d).then(
      (url) => vigente && setEstado({ id: d.id, url }),
      () => vigente && setEstado({ id: d.id, error: true }),
    )
    return () => {
      vigente = false
    }
  }, [d])
  // Mientras carga otro documento no se muestra la imagen anterior
  return d && estado.id === d.id ? estado : {}
}

const PARA_IA = ['image/jpeg', 'image/png', 'image/webp']
/**
 * La IA lee PDF, JPG, PNG y WEBP. Otras imágenes (HEIC, GIF, BMP, TIFF, AVIF…) y las
 * muy grandes se pasan a JPG aquí, si el navegador sabe abrirlas.
 */
export async function prepararParaIa(f: File): Promise<File> {
  if (f.type === 'application/pdf') return f
  if (PARA_IA.includes(f.type) && f.size <= 3.5 * 1024 * 1024) return f
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(f)
  } catch {
    throw new Error('Tu navegador no puede abrir esta imagen. Conviértela a JPG o PNG para leerla con IA.')
  }
  const escala = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * escala)
  canvas.height = Math.round(bitmap.height * escala)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff' // fondo blanco para imágenes con transparencia
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const jpg = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', 0.9))
  if (!jpg) throw new Error('No se pudo preparar la imagen')
  return new File([jpg], f.name.replace(/\.[^.]*$/, '') + '.jpg', { type: 'image/jpeg' })
}

let ia: Promise<boolean> | undefined
/** Si el servidor tiene configurada la lectura con IA. */
export function useIaDisponible() {
  const [disponible, setDisponible] = useState(false)
  useEffect(() => {
    ia ??= api.get<{ disponible: boolean }>('/ia').then((r) => r.disponible, () => {
      ia = undefined
      return false
    })
    let vigente = true
    ia.then((v) => vigente && setDisponible(v))
    return () => {
      vigente = false
    }
  }, [])
  return disponible
}
