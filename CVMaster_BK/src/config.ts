import 'dotenv/config'
import { z } from 'zod'

const r = z
  .object({
    DATABASE_URL: z.string().min(1),
    JWT_SECRET: z.string().min(32, 'usa al menos 32 caracteres'),
    CLIENT_URL: z.string().default('http://localhost:5173'),
    PORT: z.coerce.number().default(4000),
    TRUST_PROXY: z.coerce.number().default(0),
    // La lectura de documentos con IA (Gemini) se activa al poner la clave
    GEMINI_API_KEY: z.string().trim().optional(),
    GEMINI_MODELO: z.string().trim().min(1).default('gemini-3.8-flash'),
  })
  .safeParse(process.env)

if (!r.success) {
  throw new Error('Configuración no válida; revisa CVMaster_BK/.env (hay un .env.example)\n' + z.prettifyError(r.error))
}
export const config = r.data
export const iaActiva = !!config.GEMINI_API_KEY
