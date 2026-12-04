import { describe, expect, it } from 'vitest'
import { armarCv, calcularAvance, elegirResumen, estudioSchema, perfilSchema, periodo, proyectoSchema, registroSchema } from './index.ts'
import type { CvItem, Maestro } from './index.ts'

const perfil = {
  nombre: 'Ana', titular: '', emailContacto: '', telefono: '', ciudad: '', linkedin: '', github: '', web: '',
  resumenes: [{ sector: 'General', texto: 'base' }, { sector: 'Diseño Web', texto: 'web' }],
}
const exp = (id: string) => ({ id, empresa: id, puesto: 'p', inicio: '2024-01', fin: '', descripcion: '' })
const m: Maestro = {
  perfil, estudios: [], proyectos: [], habilidades: [], idiomas: [], certificados: [],
  experiencias: [exp('a'), exp('b')],
  logros: [
    { id: 'l1', experienciaId: 'a', textoGeneral: 'g1', textoTecnico: 't1' },
    { id: 'l2', experienciaId: 'a', textoGeneral: 'g2', textoTecnico: '' },
  ],
}
const ref = (tipo: CvItem['tipo'], itemId: string, version: CvItem['version'] = 'GENERAL') => ({ tipo, itemId, version })

describe('armarCv', () => {
  it('respeta el orden y la versión de texto, con general como respaldo', () => {
    const r = armarCv(m, 'x', [ref('EXPERIENCIA', 'b'), ref('EXPERIENCIA', 'a'), ref('LOGRO', 'l2', 'TECNICA'), ref('LOGRO', 'l1', 'TECNICA')])
    expect(r.experiencias.map((e) => e.id)).toEqual(['b', 'a'])
    expect(r.experiencias[1].logros).toEqual(['g2', 't1'])
  })
  it('enlaza, no copia: un cambio en el perfil aparece en el CV', () => {
    const otro = { ...m, experiencias: [{ ...exp('a'), empresa: 'Nueva' }] }
    expect(armarCv(otro, 'x', [ref('EXPERIENCIA', 'a')]).experiencias[0].empresa).toBe('Nueva')
  })
  it('ignora referencias inexistentes', () => {
    expect(armarCv(m, 'x', [ref('ESTUDIO', 'nada')]).estudios).toEqual([])
  })
})

describe('reglas', () => {
  it('elige el resumen por sector sin importar tildes ni mayúsculas', () => {
    expect(elegirResumen(perfil.resumenes, 'diseno web')).toBe('web')
    expect(elegirResumen(perfil.resumenes, '3D')).toBe('base')
    expect(elegirResumen([], '3D')).toBe('')
  })
  it('calcula el avance', () => {
    const n = { estudios: 1, experiencias: 1, proyectos: 1, habilidades: 0, idiomas: 0, certificados: 0 }
    expect(calcularAvance(perfil, n).porcentaje).toBe(50)
  })
  it('da formato al periodo', () => expect(periodo('2024-09', '')).toBe('set 2024 - actualidad'))
  it('valida fechas y estado del estudio', () => {
    const e = { institucion: 'SENATI', carrera: 'x', estado: 'CONCLUIDO', inicio: '2024-03', fin: '2025-12' }
    expect(estudioSchema.safeParse(e).success).toBe(true)
    expect(estudioSchema.safeParse({ ...e, fin: '2023-01' }).success).toBe(false)
    expect(estudioSchema.safeParse({ ...e, fin: '' }).success).toBe(false)
    expect(estudioSchema.safeParse({ ...e, estado: 'EN_PROCESO' }).success).toBe(false)
  })
  it('rechaza enlaces peligrosos', () => {
    const p = { nombre: 'x', descripcion: '', tecnologias: [], urlRepo: '', urlDemo: '' }
    expect(proyectoSchema.safeParse({ ...p, urlRepo: 'javascript:alert(1)' }).success).toBe(false)
    expect(proyectoSchema.safeParse({ ...p, urlRepo: 'https://a.pe' }).success).toBe(true)
  })
  it('rechaza resúmenes repetidos por sector', () => {
    const r = [{ sector: 'Web', texto: 'a' }, { sector: 'wéb ', texto: 'b' }]
    expect(perfilSchema.safeParse({ ...perfil, resumenes: r }).success).toBe(false)
  })
  it('limita la contraseña a 72 bytes', () => {
    const r = { nombre: 'A', email: ' ANA@X.PE ', password: 'ñ'.repeat(36) }
    expect(registroSchema.parse(r).email).toBe('ana@x.pe')
    expect(registroSchema.safeParse({ ...r, password: 'ñ'.repeat(37) }).success).toBe(false)
    expect(registroSchema.safeParse({ ...r, password: 'clave\0segura' }).success).toBe(false)
    expect(registroSchema.safeParse({ ...r, email: `a@${'b.'.repeat(200)}pe` }).success).toBe(false)
  })
})
