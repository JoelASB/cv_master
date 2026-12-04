import {
  cvGuardarSchema, cvItemsSchema, LIMITE_CVS_GRATUITO,
  type CvItem, type CvResumen, type DatosCv, type ListaCvs,
} from '@cvmaster/shared'
import { Router } from 'express'
import { usuarioId } from './auth.ts'
import { delegado, RECURSOS } from './crud.ts'
import { bloquearUsuario, db, type Tx } from './db.ts'
import { ErrorApi, noEncontrado } from './errores.ts'

type Fila = { id: string; nombre: string; sector: string; plantilla: string; actualizadoEn: Date }
const base = (c: Fila) => ({
  id: c.id,
  nombre: c.nombre,
  sector: c.sector,
  plantilla: c.plantilla as DatosCv['plantilla'],
  actualizadoEn: c.actualizadoEn.toISOString(),
})

export async function listarCvs(uid: string): Promise<ListaCvs> {
  const u = await db.usuario.findUniqueOrThrow({
    where: { id: uid },
    include: { cvs: { orderBy: { actualizadoEn: 'desc' }, include: { _count: { select: { items: true } } } } },
  })
  const cvs: CvResumen[] = u.cvs.map((c) => ({ ...base(c), totalItems: c._count.items }))
  return { cvs, limite: u.plan === 'PREMIUM' ? null : LIMITE_CVS_GRATUITO }
}

async function detalle(tx: Tx, id: string, uid: string) {
  const cv = await tx.cv.findFirst({ where: { id, usuarioId: uid }, include: { items: { orderBy: { orden: 'asc' } } } })
  if (!cv) throw noEncontrado()
  return { ...base(cv), items: cv.items.map(({ tipo, itemId, version }) => ({ tipo, itemId, version })) }
}

/** Reemplaza la selección completa, comprobando que cada ítem sea del usuario. */
async function guardarItems(tx: Tx, cvId: string, uid: string, items: CvItem[]) {
  for (const { tipo, modelo } of RECURSOS) {
    const ids = items.filter((i) => i.tipo === tipo).map((i) => i.itemId)
    if (!ids.length) continue
    const filas = await delegado(tx, modelo).findMany({ where: { id: { in: ids }, usuarioId: uid } })
    if (filas.length !== ids.length) throw new ErrorApi(400, 'Uno de los ítems ya no existe en tu perfil')
    if (tipo === 'LOGRO') {
      const exps = new Set(items.filter((i) => i.tipo === 'EXPERIENCIA').map((i) => i.itemId))
      if (filas.some((l) => !exps.has(l.experienciaId as string)))
        throw new ErrorApi(400, 'Un logro necesita que su experiencia también esté en el CV')
    }
  }
  await tx.cvItem.deleteMany({ where: { cvId } })
  await tx.cvItem.createMany({ data: items.map((i, orden) => ({ ...i, cvId, orden })) })
}

export const cvs = Router()

cvs.get('/', async (_req, res) => {
  res.json(await listarCvs(usuarioId(res)))
})

cvs.post('/', async (req, res) => {
  const uid = usuarioId(res)
  const { items = [], ...data } = cvGuardarSchema.parse(req.body)
  const cv = await db.$transaction(async (tx) => {
    // Sin el bloqueo, dos solicitudes simultáneas podrían crear el 3.º y el 4.º
    await bloquearUsuario(tx, uid)
    const u = await tx.usuario.findUniqueOrThrow({ where: { id: uid }, include: { _count: { select: { cvs: true } } } })
    if (u.plan === 'GRATUITO' && u._count.cvs >= LIMITE_CVS_GRATUITO)
      throw new ErrorApi(403, `El plan gratuito permite hasta ${LIMITE_CVS_GRATUITO} CVs`, 'LIMITE_CVS')
    const nuevo = await tx.cv.create({ data: { ...data, usuarioId: uid } })
    await guardarItems(tx, nuevo.id, uid, items)
    return detalle(tx, nuevo.id, uid)
  })
  res.status(201).json(cv)
})

cvs.get('/:id', async (req, res) => {
  res.json(await detalle(db, req.params.id, usuarioId(res)))
})

cvs.put('/:id', async (req, res) => {
  const uid = usuarioId(res)
  const { id } = req.params
  // Con `items` se guardan datos y selección juntos: o todo, o nada
  const { items, ...data } = cvGuardarSchema.parse(req.body)
  const cv = await db.$transaction(async (tx) => {
    await bloquearUsuario(tx, uid)
    const { count } = await tx.cv.updateMany({ where: { id, usuarioId: uid }, data })
    if (!count) throw noEncontrado()
    if (items) await guardarItems(tx, id, uid, items)
    return detalle(tx, id, uid)
  })
  res.json(cv)
})

cvs.put('/:id/items', async (req, res) => {
  const uid = usuarioId(res)
  const { id } = req.params
  const { items } = cvItemsSchema.parse(req.body)
  const cv = await db.$transaction(async (tx) => {
    await bloquearUsuario(tx, uid)
    const { count } = await tx.cv.updateMany({ where: { id, usuarioId: uid }, data: { actualizadoEn: new Date() } })
    if (!count) throw noEncontrado()
    await guardarItems(tx, id, uid, items)
    return detalle(tx, id, uid)
  })
  res.json(cv)
})

cvs.delete('/:id', async (req, res) => {
  const { count } = await db.cv.deleteMany({ where: { id: req.params.id, usuarioId: usuarioId(res) } })
  if (!count) throw noEncontrado()
  res.status(204).end()
})
