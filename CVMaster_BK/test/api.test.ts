import 'dotenv/config'
import type { Express } from 'express'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// Requiere una base aparte, ya migrada. Sin TEST_DATABASE_URL se omiten.
const url = process.env.TEST_DATABASE_URL

describe.skipIf(!url)('API', { timeout: 20_000 }, () => {
  let app: Express
  let db: (typeof import('../src/db.ts'))['db']
  const correos: string[] = []

  async function usuario() {
    const email = `t${crypto.randomUUID()}@prueba.pe`
    correos.push(email)
    const r = await request(app).post('/api/auth/registro').send({ nombre: 'Test', email, password: 'clave-segura' })
    expect(r.status).toBe(201)
    const pedir = (m: 'get' | 'post' | 'put' | 'delete', ruta: string, body?: object) =>
      request(app)[m]('/api' + ruta).set('Authorization', `Bearer ${r.body.token}`).send(body)
    return { email, pedir, registro: r.body }
  }
  const exp = { empresa: 'ACME', puesto: 'Dev', inicio: '2024-01', fin: '', descripcion: '' }
  const cv = { nombre: 'CV', sector: 'Web', plantilla: 'CLASICA' }
  const ref = (tipo: string, itemId: string) => ({ tipo, itemId, version: 'GENERAL' })

  beforeAll(async () => {
    process.env.DATABASE_URL = url
    process.env.JWT_SECRET = 'x'.repeat(40)
    ;({ app } = await import('../src/app.ts'))
    ;({ db } = await import('../src/db.ts'))
  }, 30_000)
  afterAll(async () => {
    await db.usuario.deleteMany({ where: { email: { in: correos } } })
    await db.$disconnect()
  })

  it('protege las rutas', async () => {
    for (const r of ['perfil', 'estudios', 'cvs', 'dashboard']) expect((await request(app).get('/api/' + r)).status).toBe(401)
    const r = await request(app).get('/api/cvs').set('Authorization', 'Bearer falso')
    expect(r.status).toBe(401)
  })

  it('inicia sesión y no expone ni guarda la contraseña', async () => {
    const u = await usuario()
    expect(JSON.stringify(u.registro)).not.toContain('assword')
    const fila = await db.usuario.findUniqueOrThrow({ where: { email: u.email } })
    expect(fila.passwordHash).toMatch(/^\$2b\$12\$/)
    const login = (password: string) => request(app).post('/api/auth/login').send({ email: u.email.toUpperCase(), password })
    expect((await login('clave-segura')).status).toBe(200)
    expect((await login('otra')).status).toBe(401)
    const dup = await request(app).post('/api/auth/registro').send({ nombre: 'X', email: u.email, password: 'clave-segura' })
    expect(dup.status).toBe(409)
  })

  it('hace CRUD de los siete recursos', async () => {
    const { pedir } = await usuario()
    const e = (await pedir('post', '/experiencias', exp)).body
    const casos: [string, object][] = [
      ['estudios', { institucion: 'SENATI', carrera: 'Software', estado: 'EN_PROCESO', inicio: '2024-03', fin: '' }],
      ['experiencias', exp],
      ['logros', { experienciaId: e.id, textoGeneral: 'Logro', textoTecnico: '' }],
      ['proyectos', { nombre: 'P', descripcion: '', tecnologias: ['React'], urlRepo: '', urlDemo: '' }],
      ['habilidades', { nombre: 'TS', etiquetas: ['Web'] }],
      ['idiomas', { idioma: 'Inglés', nivel: 'BASICO' }],
      ['certificados', { nombre: 'C', institucion: 'I', nivel: '', fecha: '2024-01', etiqueta: '', enlace: '' }],
    ]
    for (const [ruta, datos] of casos) {
      const c = await pedir('post', '/' + ruta, datos)
      expect(c.status, ruta).toBe(201)
      expect(c.body).toMatchObject(datos)
      expect(c.body.usuarioId).toBeUndefined()
      expect((await pedir('put', `/${ruta}/${c.body.id}`, datos)).status, ruta).toBe(200)
      expect((await pedir('delete', `/${ruta}/${c.body.id}`)).status, ruta).toBe(204)
      expect((await pedir('delete', `/${ruta}/${c.body.id}`)).status, ruta).toBe(404)
      expect((await pedir('post', '/' + ruta, {})).status, ruta).toBe(400)
    }
  })

  it('cada usuario ve y modifica solo lo suyo', async () => {
    const a = await usuario()
    const b = await usuario()
    const e = (await a.pedir('post', '/experiencias', exp)).body
    const c = (await a.pedir('post', '/cvs', cv)).body
    expect((await b.pedir('get', '/experiencias')).body).toEqual([])
    expect((await b.pedir('put', `/experiencias/${e.id}`, exp)).status).toBe(404)
    expect((await b.pedir('delete', `/experiencias/${e.id}`)).status).toBe(404)
    expect((await b.pedir('post', '/logros', { experienciaId: e.id, textoGeneral: 'x', textoTecnico: '' })).status).toBe(400)
    expect((await b.pedir('get', `/cvs/${c.id}`)).status).toBe(404)
    expect((await b.pedir('put', `/cvs/${c.id}`, cv)).status).toBe(404)
    expect((await b.pedir('put', `/cvs/${c.id}/items`, { items: [] })).status).toBe(404)
    expect((await b.pedir('delete', `/cvs/${c.id}`)).status).toBe(404)
    const suyo = (await b.pedir('post', '/cvs', cv)).body
    expect((await b.pedir('put', `/cvs/${suyo.id}/items`, { items: [ref('EXPERIENCIA', e.id)] })).status).toBe(400)
  })

  it('rechaza el 4.º CV incluso con solicitudes simultáneas', async () => {
    const { pedir, email } = await usuario()
    const r = await Promise.all(Array.from({ length: 6 }, () => pedir('post', '/cvs', cv)))
    expect(r.filter((x) => x.status === 201)).toHaveLength(3)
    expect(r.filter((x) => x.body.codigo === 'LIMITE_CVS')).toHaveLength(3)
    await db.usuario.update({ where: { email }, data: { plan: 'PREMIUM' } })
    expect((await pedir('post', '/cvs', cv)).status).toBe(201)
  })

  it('guarda el orden y limpia las referencias al borrar una experiencia', async () => {
    const { pedir } = await usuario()
    const e1 = (await pedir('post', '/experiencias', exp)).body
    const e2 = (await pedir('post', '/experiencias', exp)).body
    const l = (await pedir('post', '/logros', { experienciaId: e1.id, textoGeneral: 'x', textoTecnico: '' })).body
    const items = [ref('EXPERIENCIA', e2.id), ref('EXPERIENCIA', e1.id), ref('LOGRO', l.id)]
    const c = (await pedir('post', '/cvs', { ...cv, items })).body
    expect(c.items).toEqual(items)
    expect((await pedir('put', `/cvs/${c.id}/items`, { items: [items[2]] })).status).toBe(400)
    expect((await pedir('get', `/cvs/${c.id}`)).body.items).toEqual(items)
    await pedir('delete', `/experiencias/${e1.id}`)
    expect((await pedir('get', `/cvs/${c.id}`)).body.items).toEqual([items[0]])
  })

  it('guarda datos e ítems del CV de forma atómica', async () => {
    const { pedir } = await usuario()
    const e = (await pedir('post', '/experiencias', exp)).body
    const c = (await pedir('post', '/cvs', cv)).body
    const malo = { ...cv, nombre: 'Nuevo', items: [ref('EXPERIENCIA', 'no-existe')] }
    expect((await pedir('put', `/cvs/${c.id}`, malo)).status).toBe(400)
    expect((await pedir('get', `/cvs/${c.id}`)).body.nombre).toBe('CV')
    const items = [ref('EXPERIENCIA', e.id)]
    expect((await pedir('put', `/cvs/${c.id}`, { ...cv, items })).body.items).toEqual(items)
    expect((await pedir('put', `/cvs/${c.id}`, cv)).body.items).toEqual(items)
  })

  it('responde 400 ante caracteres nulos y rutas mal codificadas', async () => {
    const { pedir } = await usuario()
    expect((await pedir('post', '/habilidades', { nombre: 'a\0', etiquetas: [] })).status).toBe(400)
    expect((await pedir('delete', '/estudios/a%00')).status).toBe(400)
    expect((await pedir('get', '/cvs/%E0')).status).toBe(400)
  })

  it('actualiza el perfil y el avance del dashboard', async () => {
    const { pedir } = await usuario()
    const p = (await pedir('get', '/perfil')).body
    const nuevo = { ...p, titular: 'Dev', telefono: '999', resumenes: [{ sector: 'General', texto: 'Hola' }] }
    expect((await pedir('put', '/perfil', nuevo)).body).toEqual(nuevo)
    expect((await pedir('get', '/dashboard')).body.avance.porcentaje).toBe(25)
  })
})
