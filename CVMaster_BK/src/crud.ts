import {
  certificadoSchema, estudioSchema, experienciaSchema, habilidadSchema, idiomaSchema,
  logroEditarSchema, logroSchema, proyectoSchema, type TipoItem,
} from '@cvmaster/shared'
import { Router } from 'express'
import type { ZodType } from 'zod'
import { usuarioId } from './auth.ts'
import { bloquearUsuario, db, type Tx } from './db.ts'
import { ErrorApi, noEncontrado } from './errores.ts'

type Modelo = 'estudio' | 'experiencia' | 'logro' | 'proyecto' | 'habilidad' | 'idioma' | 'certificado'

type Recurso = {
  ruta: string
  tipo: TipoItem
  modelo: Modelo
  crear: ZodType
  editar?: ZodType
  orden: object[]
}
const porCreacion = [{ creadoEn: 'asc' }]
const porInicio = [{ inicio: 'desc' }, { creadoEn: 'desc' }]
const porFecha = [{ fecha: 'desc' }, { creadoEn: 'desc' }]

export const RECURSOS: Recurso[] = [
  { ruta: 'estudios', tipo: 'ESTUDIO', modelo: 'estudio', crear: estudioSchema, orden: porInicio },
  { ruta: 'experiencias', tipo: 'EXPERIENCIA', modelo: 'experiencia', crear: experienciaSchema, orden: porInicio },
  { ruta: 'logros', tipo: 'LOGRO', modelo: 'logro', crear: logroSchema, editar: logroEditarSchema, orden: porCreacion },
  { ruta: 'proyectos', tipo: 'PROYECTO', modelo: 'proyecto', crear: proyectoSchema, orden: porCreacion },
  { ruta: 'habilidades', tipo: 'HABILIDAD', modelo: 'habilidad', crear: habilidadSchema, orden: porCreacion },
  { ruta: 'idiomas', tipo: 'IDIOMA', modelo: 'idioma', crear: idiomaSchema, orden: porCreacion },
  { ruta: 'certificados', tipo: 'CERTIFICADO', modelo: 'certificado', crear: certificadoSchema, orden: porFecha },
]

// Los delegados de Prisma no comparten un tipo común; este es el subconjunto usado.
type Delegado = {
  findMany(a: object): Promise<Record<string, unknown>[]>
  findFirst(a: object): Promise<Record<string, unknown> | null>
  create(a: object): Promise<Record<string, unknown>>
  updateMany(a: object): Promise<{ count: number }>
  deleteMany(a: object): Promise<{ count: number }>
}
export const delegado = (tx: Tx, m: Modelo) => tx[m] as unknown as Delegado

function publico({ usuarioId: _u, creadoEn: _c, ...resto }: Record<string, unknown>) {
  return resto
}

/** GET y POST en /, PUT y DELETE en /:id. Todo filtrado por el usuario de la sesión. */
export function crud({ tipo, modelo, crear, editar = crear, orden }: Recurso) {
  const r = Router()
  const d = delegado(db, modelo)

  r.get('/', async (_req, res) => {
    const filas = await d.findMany({ where: { usuarioId: usuarioId(res) }, orderBy: orden })
    res.json(filas.map(publico))
  })

  r.post('/', async (req, res) => {
    const uid = usuarioId(res)
    const data = crear.parse(req.body) as Record<string, unknown>
    const fila = await db.$transaction(async (tx) => {
      await bloquearUsuario(tx, uid)
      if (modelo === 'logro') {
        const exp = await tx.experiencia.findFirst({ where: { id: data.experienciaId as string, usuarioId: uid } })
        if (!exp) throw new ErrorApi(400, 'La experiencia no existe')
      }
      return delegado(tx, modelo).create({ data: { ...data, usuarioId: uid } })
    })
    res.status(201).json(publico(fila))
  })

  r.put('/:id', async (req, res) => {
    const where = { id: req.params.id, usuarioId: usuarioId(res) }
    const { count } = await d.updateMany({ where, data: editar.parse(req.body) as object })
    const fila = count ? await d.findFirst({ where }) : null
    if (!fila) throw noEncontrado()
    res.json(publico(fila))
  })

  r.delete('/:id', async (req, res) => {
    const { id } = req.params
    const uid = usuarioId(res)
    await db.$transaction(async (tx) => {
      await bloquearUsuario(tx, uid)
      const logros = modelo === 'experiencia'
        ? await tx.logro.findMany({ where: { experienciaId: id, usuarioId: uid }, select: { id: true } })
        : []
      const { count } = await delegado(tx, modelo).deleteMany({ where: { id, usuarioId: uid } })
      if (!count) throw noEncontrado()
      await tx.cvItem.deleteMany({
        where: {
          cv: { usuarioId: uid },
          OR: [{ tipo, itemId: id }, { tipo: 'LOGRO', itemId: { in: logros.map((l) => l.id) } }],
        },
      })
      await tx.documento.deleteMany({ where: { usuarioId: uid, tipo, itemId: id } })
    })
    res.status(204).end()
  })

  return r
}
