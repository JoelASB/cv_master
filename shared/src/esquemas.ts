import { z } from 'zod'

// Los textos opcionales se guardan como '' (nunca null): así el formulario,
// la API y la base de datos manejan exactamente la misma forma.
const req = (max: number) => z.string().trim().min(1, 'Campo obligatorio').max(max, `Máximo ${max} caracteres`)
const opc = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres`)

const MES = /^\d{4}-(0[1-9]|1[0-2])$/
const mes = z.string().regex(MES, 'Usa el formato AAAA-MM')
const mesOpc = z.string().refine((v) => v === '' || MES.test(v), 'Usa el formato AAAA-MM')

// Solo http(s): bloquea enlaces como "javascript:..." en la app y en el PDF.
function esEnlaceWeb(v: string) {
  try {
    return ['http:', 'https:'].includes(new URL(v).protocol)
  } catch {
    return false
  }
}
const enlace = opc(500).refine((v) => v === '' || esEnlaceWeb(v), 'Debe empezar con https:// o http://')
const etiquetas = z.array(req(40)).max(20, 'Máximo 20')
const email = z.string().trim().toLowerCase().pipe(z.email('Correo no válido').max(254, 'Máximo 254 caracteres'))

const finDespues = (d: { inicio: string; fin: string }) => !d.fin || d.fin >= d.inicio
const errFin = { path: ['fin'], message: 'La fecha de fin es anterior al inicio' }

export const registroSchema = z.object({
  nombre: req(120),
  email,
  // bcrypt ignora lo que pase de 72 bytes
  password: z
    .string()
    .min(8, 'Mínimo 8 caracteres')
    // y deja de leer en un byte nulo
    .refine((p) => !p.includes('\0'), 'Contiene un carácter no permitido')
    .refine((p) => new TextEncoder().encode(p).length <= 72, 'La contraseña es demasiado larga'),
})
export const loginSchema = z.object({ email, password: z.string().min(1, 'Campo obligatorio').max(200) })

export const perfilSchema = z.object({
  nombre: req(120),
  titular: opc(120),
  emailContacto: opc(254).refine((v) => v === '' || z.email().safeParse(v).success, 'Correo no válido'),
  telefono: opc(40),
  ciudad: opc(120),
  linkedin: enlace,
  github: enlace,
  web: enlace,
  resumenes: z
    .array(z.object({ sector: req(80), texto: req(1200) }))
    .max(10)
    .superRefine((lista, ctx) => {
      const vistos = new Set<string>()
      lista.forEach((r, i) => {
        const clave = normalizar(r.sector)
        if (vistos.has(clave))
          ctx.addIssue({ code: 'custom', path: [i, 'sector'], message: 'Ya hay un resumen para este sector' })
        vistos.add(clave)
      })
    }),
})

export const ESTADOS_ESTUDIO = ['EN_PROCESO', 'CONCLUIDO', 'EGRESADO', 'TITULADO'] as const
export const estudioSchema = z
  .object({ institucion: req(160), carrera: req(160), estado: z.enum(ESTADOS_ESTUDIO), inicio: mes, fin: mesOpc })
  .refine(finDespues, errFin)
  .refine((d) => d.estado === 'EN_PROCESO' || d.fin !== '', { path: ['fin'], message: 'Indica cuándo terminó' })
  .refine((d) => d.estado !== 'EN_PROCESO' || d.fin === '', { path: ['fin'], message: 'Déjalo vacío si está en proceso' })

export const experienciaSchema = z
  .object({ empresa: req(160), puesto: req(160), inicio: mes, fin: mesOpc, descripcion: opc(1000) })
  .refine(finDespues, errFin)

export const logroEditarSchema = z.object({ textoGeneral: req(400), textoTecnico: opc(400) })
export const logroSchema = logroEditarSchema.extend({ experienciaId: z.string().min(1) })

export const proyectoSchema = z.object({
  nombre: req(160),
  descripcion: opc(1000),
  tecnologias: etiquetas,
  urlRepo: enlace,
  urlDemo: enlace,
})
export const habilidadSchema = z.object({ nombre: req(80), etiquetas })

export const NIVELES_IDIOMA = ['BASICO', 'INTERMEDIO', 'AVANZADO', 'NATIVO'] as const
export const idiomaSchema = z.object({ idioma: req(60), nivel: z.enum(NIVELES_IDIOMA) })

export const certificadoSchema = z.object({
  nombre: req(160),
  institucion: req(160),
  nivel: opc(60),
  fecha: mes,
  etiqueta: opc(60),
  enlace,
})

export const TIPOS_ITEM = ['ESTUDIO', 'EXPERIENCIA', 'LOGRO', 'PROYECTO', 'HABILIDAD', 'IDIOMA', 'CERTIFICADO'] as const
export const VERSIONES = ['GENERAL', 'TECNICA'] as const
export const PLANTILLAS = ['CLASICA'] as const
export const LIMITE_CVS_GRATUITO = 3

export const cvItemSchema = z.object({
  tipo: z.enum(TIPOS_ITEM),
  itemId: z.string().min(1),
  version: z.enum(VERSIONES),
})
export const cvItemsSchema = z.object({
  items: z
    .array(cvItemSchema)
    .max(300)
    .refine((l) => new Set(l.map((i) => `${i.tipo}:${i.itemId}`)).size === l.length, 'Hay ítems repetidos'),
})
export const cvSchema = z.object({ nombre: req(80), sector: req(80), plantilla: z.enum(PLANTILLAS) })
export const cvGuardarSchema = cvSchema.extend({ items: cvItemsSchema.shape.items.optional() })

/** Para comparar textos sin importar mayúsculas, tildes ni espacios. */
export function normalizar(s: string) {
  return s.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
}

type Guardado<T> = T & { id: string }
export type Registro = z.infer<typeof registroSchema>
export type Login = z.infer<typeof loginSchema>
export type Perfil = z.infer<typeof perfilSchema>
export type Estudio = Guardado<z.infer<typeof estudioSchema>>
export type Experiencia = Guardado<z.infer<typeof experienciaSchema>>
export type Logro = Guardado<z.infer<typeof logroSchema>>
export type Proyecto = Guardado<z.infer<typeof proyectoSchema>>
export type Habilidad = Guardado<z.infer<typeof habilidadSchema>>
export type Idioma = Guardado<z.infer<typeof idiomaSchema>>
export type Certificado = Guardado<z.infer<typeof certificadoSchema>>
export type CvItem = z.infer<typeof cvItemSchema>
export type TipoItem = CvItem['tipo']
export type DatosCv = z.infer<typeof cvSchema>
export type CvResumen = Guardado<DatosCv> & { actualizadoEn: string; totalItems: number }
export type Cv = Guardado<DatosCv> & { actualizadoEn: string; items: CvItem[] }
export type Usuario = { id: string; email: string; plan: 'GRATUITO' | 'PREMIUM'; nombre: string }
export type Sesion = { token: string; usuario: Usuario }
export type ListaCvs = { cvs: CvResumen[]; limite: number | null }
export type Avance = { porcentaje: number; secciones: { clave: string; completa: boolean }[] }
export type Dashboard = { perfil: Perfil; recientes: CvResumen[]; totalCvs: number; limite: number | null; avance: Avance }

// --- Documentos subidos ---
/** RESPALDO: certificado o constancia. VISTA: imagen o PDF que se ve en la tarjeta. */
export const ROLES_DOCUMENTO = ['RESPALDO', 'VISTA'] as const
export type RolDocumento = (typeof ROLES_DOCUMENTO)[number]
export const MAX_ARCHIVO_MB = 8
/** Recursos del perfil que admiten documentos (ruta de la API → tipo). */
export const RUTAS_DOCUMENTO = {
  estudios: 'ESTUDIO',
  experiencias: 'EXPERIENCIA',
  proyectos: 'PROYECTO',
  habilidades: 'HABILIDAD',
  idiomas: 'IDIOMA',
  certificados: 'CERTIFICADO',
} as const satisfies Record<string, TipoItem>
export type RutaDocumento = keyof typeof RUTAS_DOCUMENTO
export type DocumentoMeta = { id: string; tipo: TipoItem; itemId: string; rol: RolDocumento; nombre: string; mime: string; tamano: number }
/** Respuesta de la lectura con IA: solo los campos que encontró. */
export type LecturaIa = { campos: Record<string, string | string[]> }
