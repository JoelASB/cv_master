import { PrismaPg } from '@prisma/adapter-pg'
import { config } from './config.ts'
import { PrismaClient, type Prisma } from './generated/prisma/client.ts'

export const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: config.DATABASE_URL }) })
export type Tx = Prisma.TransactionClient

/** Serializa las operaciones de un usuario que dependen de varias tablas
 *  (límite de CVs, selección de ítems, borrado de ítems). */
export const bloquearUsuario = (tx: Tx, id: string) => tx.$queryRaw`SELECT id FROM usuarios WHERE id = ${id} FOR UPDATE`
