import type { ErrorRequestHandler } from 'express'
import { ZodError } from 'zod'

export class ErrorApi extends Error {
  status: number
  codigo?: string
  constructor(status: number, message: string, codigo?: string) {
    super(message)
    this.status = status
    this.codigo = codigo
  }
}
export const noEncontrado = () => new ErrorApi(404, 'No encontrado')

export const manejarErrores: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: err.issues[0]?.message ?? 'Datos no válidos',
      campos: err.issues.map((i) => ({ campo: i.path.join('.'), mensaje: i.message })),
    })
  } else if (err instanceof ErrorApi) {
    res.status(err.status).json({ error: err.message, codigo: err.codigo })
  } else if (err?.expose && err.status < 500) {
    // errores de express.json(): JSON mal formado o demasiado grande
    res.status(err.status).json({ error: 'Solicitud no válida' })
  } else {
    console.error(err)
    res.status(500).json({ error: 'Error interno del servidor' })
  }
}
