import cors from 'cors'
import express from 'express'
import { auth, protegido } from './auth.ts'
import { config } from './config.ts'
import { crud, RECURSOS } from './crud.ts'
import { cvs } from './cvs.ts'
import { documentos } from './documentos.ts'
import { ErrorApi, manejarErrores, noEncontrado } from './errores.ts'
import { ia } from './ia.ts'
import { perfil } from './perfil.ts'

export const app = express()
app.disable('x-powered-by')
app.set('trust proxy', config.TRUST_PROXY)
app.use(cors({ origin: config.CLIENT_URL.split(',').map((u) => u.trim().replace(/\/+$/, '')) }))

// PostgreSQL no admite el carácter nulo: se rechaza aquí para responder 400 y no 500
app.use((req, _res, next) => {
  let ruta = '\0'
  try {
    ruta = decodeURIComponent(req.path)
  } catch {
    // ruta mal codificada
  }
  if (ruta.includes('\0')) throw new ErrorApi(400, 'Solicitud no válida')
  next()
})
app.use(
  express.json({
    limit: '200kb',
    reviver: (_clave, v) => {
      if (typeof v === 'string' && v.includes('\0')) throw new SyntaxError('Carácter nulo')
      return v
    },
  }),
)

app.get('/api/salud', (_req, res) => {
  res.json({ ok: true })
})
app.use('/api/auth', auth)
app.use('/api', protegido, perfil) // desde aquí todo exige sesión
app.use('/api/cvs', cvs)
app.use('/api/documentos', documentos)
app.use('/api/ia', ia)
for (const r of RECURSOS) app.use(`/api/${r.ruta}`, crud(r))

app.use(() => {
  throw noEncontrado()
})
app.use(manejarErrores)
