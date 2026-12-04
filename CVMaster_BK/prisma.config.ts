import 'dotenv/config'
import { defineConfig } from 'prisma/config'

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // '' permite ejecutar `prisma generate` al instalar, cuando aún no hay .env
  datasource: { url: process.env.DATABASE_URL ?? '' },
})
