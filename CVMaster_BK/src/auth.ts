import { loginSchema, registroSchema, type Sesion } from '@cvmaster/shared'
import bcrypt from 'bcrypt'
import { Router, type RequestHandler, type Response } from 'express'
import { rateLimit } from 'express-rate-limit'
import jwt from 'jsonwebtoken'
import { config } from './config.ts'
import { db } from './db.ts'
import { ErrorApi } from './errores.ts'

const RONDAS = 12
// Se compara contra este hash si el correo no existe, para que el tiempo de
// respuesta no revele qué correos están registrados.
const HASH_FALSO = bcrypt.hashSync('sin-usuario', RONDAS)

type Fila = { id: string; email: string; plan: 'GRATUITO' | 'PREMIUM' }
function sesion(u: Fila, nombre: string): Sesion {
  const token = jwt.sign({}, config.JWT_SECRET, { subject: u.id, expiresIn: '7d', algorithm: 'HS256' })
  return { token, usuario: { id: u.id, email: u.email, plan: u.plan, nombre } }
}

export const auth = Router()
// Cuenta también los registros correctos; holgado para un aula con una sola IP
const limiteRegistro = rateLimit({
  windowMs: 60 * 60_000,
  limit: 30,
  message: { error: 'Se crearon demasiadas cuentas desde esta red. Inténtalo más tarde.' },
})
auth.use(
  rateLimit({
    windowMs: 15 * 60_000,
    limit: 30,
    skipSuccessfulRequests: true,
    message: { error: 'Demasiados intentos. Espera unos minutos.' },
  }),
)

auth.post('/registro', limiteRegistro, async (req, res) => {
  const { nombre, email, password } = registroSchema.parse(req.body)
  const passwordHash = await bcrypt.hash(password, RONDAS)
  try {
    const u = await db.usuario.create({
      data: { email, passwordHash, perfil: { create: { nombre, emailContacto: email } } },
    })
    res.status(201).json(sesion(u, nombre))
  } catch (e) {
    if ((e as { code?: string }).code === 'P2002') throw new ErrorApi(409, 'Ya existe una cuenta con ese correo')
    throw e
  }
})

auth.post('/login', async (req, res) => {
  const { email, password } = loginSchema.parse(req.body)
  const u = await db.usuario.findUnique({ where: { email }, include: { perfil: true } })
  const ok = await bcrypt.compare(password, u?.passwordHash ?? HASH_FALSO)
  if (!u || !ok) throw new ErrorApi(401, 'Correo o contraseña incorrectos')
  res.json(sesion(u, u.perfil?.nombre ?? ''))
})

export const usuarioId = (res: Response) => res.locals.usuarioId as string

export const protegido: RequestHandler = async (req, res, next) => {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ')
  let id: string | undefined
  try {
    if (tipo === 'Bearer') id = jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] }).sub as string
  } catch {
    // token vencido o alterado
  }
  // La cuenta puede haberse eliminado con el token aún vigente
  if (!id || !(await db.usuario.findUnique({ where: { id }, select: { id: true } })))
    throw new ErrorApi(401, 'Inicia sesión para continuar')
  res.locals.usuarioId = id
  next()
}
