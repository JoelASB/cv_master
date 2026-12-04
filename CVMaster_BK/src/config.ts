import 'dotenv/config'
import { z } from 'zod'

const r = z
  .object({
    DATABASE_URL: z.string().min(1),
    JWT_SECRET: z.string().min(32, 'usa al menos 32 caracteres'),
    CLIENT_URL: z.string().default('http://localhost:5173'),
    PORT: z.coerce.number().default(4000),
    TRUST_PROXY: z.coerce.number().default(0),
  })
  .safeParse(process.env)

if (!r.success) {
  throw new Error('Configuración no válida; revisa CVMaster_BK/.env (hay un .env.example)\n' + z.prettifyError(r.error))
}
export const config = r.data
