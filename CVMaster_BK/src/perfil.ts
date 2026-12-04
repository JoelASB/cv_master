import { calcularAvance, perfilSchema, type Dashboard, type Perfil } from '@cvmaster/shared'
import { Router } from 'express'
import { usuarioId } from './auth.ts'
import { listarCvs } from './cvs.ts'
import { db } from './db.ts'

async function leerPerfil(uid: string): Promise<Perfil> {
  const { usuarioId: _, ...p } = await db.perfil.findUniqueOrThrow({ where: { usuarioId: uid } })
  return { ...p, resumenes: p.resumenes as Perfil['resumenes'] }
}

export const perfil = Router()

perfil.get('/perfil', async (_req, res) => {
  res.json(await leerPerfil(usuarioId(res)))
})

perfil.put('/perfil', async (req, res) => {
  const uid = usuarioId(res)
  await db.perfil.update({ where: { usuarioId: uid }, data: perfilSchema.parse(req.body) })
  res.json(await leerPerfil(uid))
})

perfil.get('/dashboard', async (_req, res) => {
  const uid = usuarioId(res)
  const where = { usuarioId: uid }
  const [p, { cvs, limite }, estudios, experiencias, proyectos, habilidades, idiomas, certificados] = await Promise.all([
    leerPerfil(uid), listarCvs(uid), db.estudio.count({ where }), db.experiencia.count({ where }),
    db.proyecto.count({ where }), db.habilidad.count({ where }), db.idioma.count({ where }), db.certificado.count({ where }),
  ])
  const datos: Dashboard = {
    perfil: p,
    recientes: cvs.slice(0, 3),
    totalCvs: cvs.length,
    limite,
    avance: calcularAvance(p, { estudios, experiencias, proyectos, habilidades, idiomas, certificados }),
  }
  res.json(datos)
})
