import { ROLES_DOCUMENTO, RUTAS_DOCUMENTO, type DocumentoMeta, type RolDocumento, type RutaDocumento } from '@cvmaster/shared'
import { Router } from 'express'
import { detectarTipo, nombreSeguro, recibirArchivo } from './archivos.ts'
import { usuarioId } from './auth.ts'
import { delegado, RECURSOS } from './crud.ts'
import { bloquearUsuario, db } from './db.ts'
import { ErrorApi, noEncontrado } from './errores.ts'

const META = { id: true, tipo: true, itemId: true, rol: true, nombre: true, mime: true, tamano: true } as const

export const documentos = Router()

/** Datos de todos los documentos del usuario, sin el contenido. */
documentos.get('/', async (_req, res) => {
  const filas: DocumentoMeta[] = await db.documento.findMany({ where: { usuarioId: usuarioId(res) }, select: META, orderBy: { creadoEn: 'asc' } })
  res.json(filas)
})

documentos.get('/:id', async (req, res) => {
  const doc = await db.documento.findFirst({ where: { id: req.params.id, usuarioId: usuarioId(res) } })
  if (!doc) throw noEncontrado()
  res.set({
    'Content-Type': doc.mime,
    'Content-Length': String(doc.tamano),
    'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(doc.nombre)}`,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
  })
  res.end(doc.datos)
})

/** Sube o reemplaza el documento de un ítem. PUT /documentos/estudios/:itemId/RESPALDO */
documentos.put('/:ruta/:itemId/:rol', recibirArchivo, async (req, res) => {
  const ruta = req.params.ruta as RutaDocumento
  const rol = req.params.rol as RolDocumento
  if (!Object.hasOwn(RUTAS_DOCUMENTO, ruta) || !ROLES_DOCUMENTO.includes(rol)) throw noEncontrado()
  const tipo = RUTAS_DOCUMENTO[ruta]
  const itemId = String(req.params.itemId)
  const archivo = req.file!
  const mime = detectarTipo(archivo.buffer)
  if (!mime) throw new ErrorApi(415, 'Solo se aceptan PDF o imágenes (JPG, PNG, WEBP, GIF, HEIC…)')

  const uid = usuarioId(res)
  const modelo = RECURSOS.find((r) => r.tipo === tipo)!.modelo
  const doc = await db.$transaction(async (tx) => {
    await bloquearUsuario(tx, uid)
    if (!(await delegado(tx, modelo).findFirst({ where: { id: itemId, usuarioId: uid } }))) throw noEncontrado()
    // Borrar y crear (no actualizar) da un id nuevo: así el navegador no reutiliza el archivo anterior
    await tx.documento.deleteMany({ where: { usuarioId: uid, tipo, itemId, rol } })
    return tx.documento.create({
      data: { usuarioId: uid, tipo, itemId, rol, mime, nombre: nombreSeguro(archivo.originalname), tamano: archivo.size, datos: new Uint8Array(archivo.buffer) },
      select: META,
    })
  })
  res.status(201).json(doc satisfies DocumentoMeta)
})

documentos.delete('/:id', async (req, res) => {
  const { count } = await db.documento.deleteMany({ where: { id: req.params.id, usuarioId: usuarioId(res) } })
  if (!count) throw noEncontrado()
  res.status(204).end()
})
