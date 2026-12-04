import {
  normalizar,
  type Avance, type Certificado, type CvItem, type Estudio, type Experiencia, type Habilidad,
  type Idioma, type Logro, type Perfil, type Proyecto,
} from './esquemas.ts'

export type Maestro = {
  perfil: Perfil
  estudios: Estudio[]
  experiencias: Experiencia[]
  logros: Logro[]
  proyectos: Proyecto[]
  habilidades: Habilidad[]
  idiomas: Idioma[]
  certificados: Certificado[]
}

export type CvArmado = Omit<Maestro, 'experiencias' | 'logros'> & {
  resumen: string
  experiencias: (Experiencia & { logros: string[] })[]
}

/** Resumen del mismo sector; si no hay, el que se llame "General"; si no, ninguno. */
export function elegirResumen(resumenes: Perfil['resumenes'], sector: string) {
  const buscar = (s: string) => resumenes.find((r) => normalizar(r.sector) === normalizar(s))
  return (buscar(sector) ?? buscar('General'))?.texto ?? ''
}

/** Un CV solo guarda referencias: aquí se resuelven contra el perfil maestro actual. */
export function armarCv(m: Maestro, sector: string, items: CvItem[]): CvArmado {
  const elegir = <T extends { id: string }>(tipo: CvItem['tipo'], lista: T[]) =>
    items.filter((i) => i.tipo === tipo).flatMap((i) => lista.find((x) => x.id === i.itemId) ?? [])
  const version = new Map(items.map((i) => [`${i.tipo}:${i.itemId}`, i.version]))
  const logros = elegir('LOGRO', m.logros)

  return {
    perfil: m.perfil,
    resumen: elegirResumen(m.perfil.resumenes, sector),
    estudios: elegir('ESTUDIO', m.estudios),
    experiencias: elegir('EXPERIENCIA', m.experiencias).map((e) => ({
      ...e,
      logros: logros
        .filter((l) => l.experienciaId === e.id)
        .map((l) => (version.get(`LOGRO:${l.id}`) === 'TECNICA' && l.textoTecnico) || l.textoGeneral),
    })),
    proyectos: elegir('PROYECTO', m.proyectos),
    habilidades: elegir('HABILIDAD', m.habilidades),
    idiomas: elegir('IDIOMA', m.idiomas),
    certificados: elegir('CERTIFICADO', m.certificados),
  }
}

export function calcularAvance(
  perfil: Perfil,
  n: Record<'estudios' | 'experiencias' | 'proyectos' | 'habilidades' | 'idiomas' | 'certificados', number>,
): Avance {
  const secciones = [
    { clave: 'Datos personales', completa: !!(perfil.nombre && perfil.titular && perfil.telefono && perfil.emailContacto) },
    { clave: 'Resumen', completa: perfil.resumenes.length > 0 },
    { clave: 'Estudios', completa: n.estudios > 0 },
    { clave: 'Experiencia', completa: n.experiencias > 0 },
    { clave: 'Proyectos', completa: n.proyectos > 0 },
    { clave: 'Habilidades', completa: n.habilidades > 0 },
    { clave: 'Idiomas', completa: n.idiomas > 0 },
    { clave: 'Certificados', completa: n.certificados > 0 },
  ]
  return { secciones, porcentaje: Math.round((secciones.filter((s) => s.completa).length / secciones.length) * 100) }
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic']
export function formatoMes(v: string) {
  const [a, m] = v.split('-')
  return v ? `${MESES[Number(m) - 1]} ${a}` : ''
}
export const periodo = (inicio: string, fin: string, sinFin = 'actualidad') =>
  `${formatoMes(inicio)} - ${fin ? formatoMes(fin) : sinFin}`
